import { clamp01 } from './scene/motion';

/**
 * Ties the page scroll to the position T on the trail.
 *
 * The camp does not scroll away bit by bit: the first gesture down plays the clouds and lands at
 * the start of the trail, and going back up plays them in reverse to the camp. So the screen is
 * never left half way between the two. While they play, the scroll is held still.
 */

/** Where the trail starts once the clouds have opened. */
const INTRO_END = 6.3;
/** Before this only the hero text fades, so the animation starts here to avoid a dead moment. */
const INTRO_FROM = 3.6;
const INTRO_SPEED = 2.2;
/** How quickly T catches up with the scroll: smooth, without feeling late. */
const FOLLOW = 7;

/** Share of the trail's scroll (0 where it starts, 1 at its end) that brings the reader to T. */
export const scrollShareAt = (T: number, length: number): number => clamp01((T - INTRO_END) / (length - INTRO_END));

type Mode = 'camp' | 'opening' | 'closing' | 'trail';

const DOWN_KEYS = ['ArrowDown', 'PageDown', ' ', 'End'];
const UP_KEYS = ['ArrowUp', 'PageUp', 'Home'];

export type TrailScroll = {
  /** Advances by `seconds` and returns the position on the trail. */
  readonly step: (seconds: number) => number;
};

export const followScroll = (root: HTMLElement, length: number, isActive: () => boolean): TrailScroll => {
  const introDistance = () => Math.round(window.innerHeight * 0.5);
  const scrolled = () => -root.getBoundingClientRect().top;
  const sectionTop = () => window.scrollY + root.getBoundingClientRect().top;
  const trailT = () => {
    const travel = root.offsetHeight - window.innerHeight - introDistance();
    return INTRO_END + clamp01((scrolled() - introDistance()) / Math.max(1, travel)) * (length - INTRO_END);
  };
  const jumpTo = (top: number) => window.scrollTo({ top, behavior: 'instant' });

  let mode: Mode = scrolled() >= introDistance() ? 'trail' : 'camp';
  if (mode === 'camp' && scrolled() > 0 && isActive()) jumpTo(sectionTop());
  let T = mode === 'trail' ? trailT() : 0;
  let heldAt = 0;

  const play = (next: 'opening' | 'closing') => {
    mode = next;
    heldAt = window.scrollY;
  };
  const playing = () => mode === 'opening' || mode === 'closing';

  const onDown = (event: Event) => {
    if (!isActive()) return;
    if (playing()) event.preventDefault();
    else if (mode === 'camp' && scrolled() < introDistance()) {
      event.preventDefault();
      play('opening');
    }
  };
  const onUp = (event: Event) => {
    if (isActive() && playing()) event.preventDefault();
  };

  window.addEventListener('wheel', (event) => (event.deltaY > 0 ? onDown(event) : onUp(event)), { passive: false });
  let touchY = 0;
  window.addEventListener('touchstart', (event) => (touchY = event.touches[0]?.clientY ?? 0), { passive: true });
  window.addEventListener(
    'touchmove',
    (event) => ((event.touches[0]?.clientY ?? touchY) < touchY ? onDown(event) : onUp(event)),
    { passive: false },
  );
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]'))
      return;
    if (DOWN_KEYS.includes(event.key)) onDown(event);
    else if (UP_KEYS.includes(event.key)) onUp(event);
  });
  window.addEventListener('scroll', () => {
    if (!isActive()) return;
    const offset = scrolled();
    if (playing()) jumpTo(heldAt);
    else if (mode === 'camp' && offset >= introDistance()) mode = 'trail';
    else if (mode === 'camp' && offset > 2) play('opening');
    else if (mode === 'trail' && offset < introDistance() - 2 && offset > -window.innerHeight) play('closing');
  });

  return {
    step: (seconds) => {
      if (mode === 'opening') {
        T = Math.min(INTRO_END, Math.max(T, INTRO_FROM) + seconds * INTRO_SPEED);
        if (T >= INTRO_END) {
          mode = 'trail';
          jumpTo(sectionTop() + introDistance());
        }
      } else if (mode === 'closing') {
        T = Math.max(INTRO_FROM, T - seconds * INTRO_SPEED);
        if (T <= INTRO_FROM) {
          T = 0;
          mode = 'camp';
          jumpTo(sectionTop());
        }
      } else if (mode === 'trail') {
        const goal = trailT();
        T += (goal - T) * (1 - Math.exp(-seconds * FOLLOW));
        if (Math.abs(goal - T) < 0.002) T = goal;
      } else {
        T = 0;
      }
      return T;
    },
  };
};
