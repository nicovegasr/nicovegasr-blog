import { applyBindings, bindEvents, collectBindings } from './binder';
import { greetingFor } from './greeting';
import { trailFrame, type TrailActions } from './scene/trail-frame';
import { isAchievement, type AchievementId } from './scene/achievements';
import { unlockAchievements, unlockedAchievements } from '@/shared/achievements/store';
import {
  advance,
  initialTrailState,
  stokeFire,
  throwStoneAt,
  toggleDesk,
  type Bindings,
  type TrailState,
} from './scene/trail-state';
import { TRAIL, trailLength } from './scene/trail-timeline';
import type { TrailContent } from './trail-content';
import { followScroll } from './trail-scroll';
import { ROOMY_MEDIA } from './roomy';
import { STAGE } from './scene/scene-parts';

/**
 * Runs the trail: the scroll moves a 1280 × 720 scene scaled to fit under the header.
 * Only where there is room for it and motion is welcome; elsewhere the page shows the same
 * content as a plain, stacked page (see CampTrail.astro).
 */

const savedAchievements = (): AchievementId[] =>
  unlockedAchievements().flatMap((id) => {
    const local = id.replace(/^home\//, '');
    return id.startsWith('home/') && isAchievement(local) ? [local] : [];
  });

/**
 * Past the camp, a frame depends only on T: once the scroll has settled and nothing is playing
 * (rain, the wolf, an achievement notice), the next frame would be the same one.
 */
const isStill = (state: TrailState, previousT: number, seconds: number): boolean =>
  // With no time gone by T could not move yet: that says nothing about the scroll having settled.
  seconds > 0 &&
  state.T === previousT &&
  state.T >= TRAIL.campEnd &&
  !state.raining &&
  state.wolf < 0 &&
  state.achievements.toast === '';

const start = (root: HTMLElement, stage: HTMLElement, content: TrailContent, roomy: MediaQueryList) => {
  let state = initialTrailState(savedAchievements());
  // The loop sleeps while the scene is still, and anything that can change it wakes it up.
  let sleeping = false;
  let previous = performance.now();
  const wake = () => {
    if (!sleeping) return;
    sleeping = false;
    previous = performance.now();
    requestAnimationFrame(frame);
  };
  const act = (change: (current: TrailState) => TrailState) => {
    const before = state.achievements.unlocked;
    state = change(state);
    if (state.achievements.unlocked !== before)
      unlockAchievements(state.achievements.unlocked.map((id) => `home/${id}` as const));
    wake();
  };
  const actions: TrailActions = {
    stokeFire: () => act(stokeFire),
    throwStoneAt: (bush) => act((current) => throwStoneAt(current, bush)),
    toggleDesk: () => act(toggleDesk),
  };
  const greeting = greetingFor(new Date().getHours(), content.greetings);
  const group = collectBindings(stage, null);
  let values: Bindings = trailFrame(state, content, greeting, actions);
  bindEvents(stage, () => values);
  // Painted now, not on the next frame: until then the stage stays hidden (is-ready).
  applyBindings(group, values);

  // The header is fixed: the scene takes the space left under it.
  const header = document.querySelector('.site-header');
  const fit = () => {
    const top = header?.getBoundingClientRect().height ?? 0;
    const scale = Math.min(window.innerWidth / STAGE.width, (window.innerHeight - top) / STAGE.height);
    root.style.setProperty('--camp-top', `${top}px`);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  fit();
  window.addEventListener('resize', () => {
    fit();
    wake();
  });

  const scroll = followScroll(root, trailLength(content.hasGitHub), () => roomy.matches);
  function frame(now: number) {
    // A frame's time can come just before the moment it was asked for, on waking up.
    const seconds = Math.min(0.1, Math.max(0, (now - previous) / 1000));
    previous = now;
    if (!roomy.matches) {
      sleeping = true;
      return;
    }
    const previousT = state.T;
    state = advance({ ...state, T: scroll.step(seconds) }, seconds);
    values = trailFrame(state, content, greeting, actions);
    applyBindings(group, values);
    if (isStill(state, previousT, seconds)) sleeping = true;
    else requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', wake, { passive: true });
  // The section can change height with nothing scrolling (late fonts, a layout change): its T moves too.
  new ResizeObserver(wake).observe(root);
  roomy.addEventListener('change', wake);
  requestAnimationFrame(frame);
  root.classList.add('is-ready');
};

const root = document.querySelector<HTMLElement>('[data-camp-trail]');
const stage = root?.querySelector<HTMLElement>('[data-camp-stage]');
const data = root?.querySelector('script[data-trail-content]')?.textContent;
if (root && stage && data) {
  const content = JSON.parse(data) as TrailContent;
  const roomy = window.matchMedia(ROOMY_MEDIA);
  // A phone that turns sideways, or a window made larger, gets the trail when it fits.
  if (roomy.matches) start(root, stage, content, roomy);
  else roomy.addEventListener('change', () => start(root, stage, content, roomy), { once: true });
}
