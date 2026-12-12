import { initialAchievements, tick, unlock, type AchievementId, type AchievementState } from './achievements';

/**
 * The values the page paints, by name: the markup binds to them with data-s (inline style),
 * data-t (text), data-a (attributes), data-if (shown or not), template[data-for] (lists)
 * and data-on (events).
 */
export type BindingValue =
  | string
  | number
  | boolean
  | readonly BindingValue[]
  | { readonly [key: string]: BindingValue }
  | ((event: Event) => void);

export type Bindings = { readonly [key: string]: BindingValue };

/** What the reader can change: where they are on the trail and the camp easter eggs. */
export type TrailState = {
  /** Position on the trail, driven by the scroll. */
  T: number;
  /** Seconds since the page started; the camp keeps living while the reader is still. */
  clock: number;
  /** Times the fire has been stoked. */
  fire: number;
  raining: boolean;
  rainTime: number;
  /** Bush a stone was thrown at, or -1. */
  wolf: number;
  wolfTime: number;
  /** The reader lowered the standing desk at the end of the trail. */
  deskDown: boolean;
  achievements: AchievementState;
};

export const initialTrailState = (unlocked: readonly AchievementId[] = []): TrailState => ({
  T: 0,
  clock: 0,
  fire: 0,
  raining: false,
  rainTime: 0,
  wolf: -1,
  wolfTime: 0,
  deskDown: false,
  achievements: initialAchievements(unlocked),
});

/** Stoking the fire nine times brings the rain, which sends the mascot to the tent. */
export const FIRE_UNTIL_RAIN = 9;
const RAIN_LENGTH = 12;
const WOLF_LENGTH = 5.6;
/** Past the camp, the easter eggs reset so the camp is calm again on the way back. */
const CAMP_LEFT_AT = 6.2;

export const advance = (state: TrailState, seconds: number): TrailState => {
  const next = { ...state, clock: state.clock + seconds, achievements: tick(state.achievements, seconds) };
  if (state.T > CAMP_LEFT_AT && (state.raining || state.fire > 0)) {
    Object.assign(next, { raining: false, fire: 0, rainTime: 0 });
  } else if (state.raining && state.rainTime < RAIN_LENGTH) {
    next.rainTime = state.rainTime + seconds;
  }
  if (state.wolf >= 0) {
    Object.assign(
      next,
      state.wolfTime > WOLF_LENGTH ? { wolf: -1, wolfTime: 0 } : { wolfTime: state.wolfTime + seconds },
    );
  }
  return next;
};

export const stokeFire = (state: TrailState): TrailState => {
  if (state.raining) return state;
  const fire = state.fire + 1;
  return fire >= FIRE_UNTIL_RAIN
    ? { ...state, fire, raining: true, rainTime: 0, achievements: unlock(state.achievements, 'heat') }
    : { ...state, fire };
};

export const throwStoneAt = (state: TrailState, bush: number): TrailState =>
  state.wolf < 0 ? { ...state, wolf: bush, wolfTime: 0, achievements: unlock(state.achievements, 'watcher') } : state;

/** The desk's keypad: up to type standing, down again. Working it is an achievement. */
export const toggleDesk = (state: TrailState): TrailState => ({
  ...state,
  deskDown: !state.deskDown,
  achievements: unlock(state.achievements, 'desk'),
});
