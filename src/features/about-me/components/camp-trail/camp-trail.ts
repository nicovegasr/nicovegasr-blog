import { applyBindings, bindEvents, collectBindings } from './binder';
import { greetingFor } from './greeting';
import { trailFrame, type TrailActions } from './scene/trail-frame';
import { isAchievement, type AchievementId } from './scene/achievements';
import {
  advance,
  initialTrailState,
  stokeFire,
  throwStoneAt,
  toggleAchievements,
  type Bindings,
  type TrailState,
} from './scene/trail-state';
import { trailLength } from './scene/trail-timeline';
import type { TrailContent } from './trail-content';
import { followScroll } from './trail-scroll';

/**
 * Runs the trail: the scroll moves a 1280 × 720 scene scaled to fit under the header.
 * Only where there is room for it and motion is welcome; elsewhere the page shows the same
 * content as a plain, stacked page (see CampTrail.astro).
 */

/** Keep in sync with the media query in CampTrail.astro. */
const ROOMY =
  '(min-width: 56rem) and (min-height: 32rem) and (orientation: landscape) and (prefers-reduced-motion: no-preference)';

/** Unlocked achievements stay in this browser. Storage can be off (private mode): then they last the visit. */
const ACHIEVEMENTS_KEY = 'nicovegasr:camp-achievements';

const savedAchievements = (): AchievementId[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isAchievement) : [];
  } catch {
    return [];
  }
};

const saveAchievements = (unlocked: readonly AchievementId[]) => {
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(unlocked));
  } catch {
    // Nothing to do: they still count for this visit.
  }
};

const start = (root: HTMLElement, stage: HTMLElement, content: TrailContent) => {
  const roomy = window.matchMedia(ROOMY);
  let state = initialTrailState(savedAchievements());
  const act = (change: (current: TrailState) => TrailState) => {
    const before = state.achievements.unlocked;
    state = change(state);
    if (state.achievements.unlocked !== before) saveAchievements(state.achievements.unlocked);
  };
  const actions: TrailActions = {
    stokeFire: () => act(stokeFire),
    throwStoneAt: (bush) => act((current) => throwStoneAt(current, bush)),
    toggleAchievements: () => act(toggleAchievements),
  };
  const greeting = greetingFor(new Date().getHours(), content.greetings);
  const group = collectBindings(stage, null);
  let values: Bindings = trailFrame(state, content, greeting, actions);
  bindEvents(stage, () => values);

  // The header is fixed: the scene takes the space left under it.
  const header = document.querySelector('.site-header');
  const fit = () => {
    const top = header?.getBoundingClientRect().height ?? 0;
    const scale = Math.min(window.innerWidth / 1280, (window.innerHeight - top) / 720);
    root.style.setProperty('--camp-top', `${top}px`);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  fit();
  window.addEventListener('resize', fit);

  const scroll = followScroll(root, trailLength(content.hasGitHub), () => roomy.matches);
  let previous = performance.now();
  const frame = (now: number) => {
    const seconds = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    if (roomy.matches) {
      state = advance({ ...state, T: scroll.step(seconds) }, seconds);
      values = trailFrame(state, content, greeting, actions);
      applyBindings(group, values);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  root.classList.add('is-ready');
};

const root = document.querySelector<HTMLElement>('[data-camp-trail]');
const stage = root?.querySelector<HTMLElement>('[data-camp-stage]');
const data = root?.querySelector('script[data-trail-content]')?.textContent;
if (root && stage && data) {
  const content = JSON.parse(data) as TrailContent;
  const roomy = window.matchMedia(ROOMY);
  // A phone that turns sideways, or a window made larger, gets the trail when it fits.
  if (roomy.matches) start(root, stage, content);
  else roomy.addEventListener('change', () => start(root, stage, content), { once: true });
}
