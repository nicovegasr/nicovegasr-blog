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
  /** The rain stays, over the whole trail, until the mascot is knocked out of the tent. */
  raining: boolean;
  rainTime: number;
  /** Knocks on the tent while the mascot sleeps, and the seconds since the last one. */
  knocks: number;
  knockTime: number;
  /** Seconds since the mascot gave up and left the tent for a coffee, or -1. */
  wakeTime: number;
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
  knocks: 0,
  knockTime: 0,
  wakeTime: -1,
  wolf: -1,
  wolfTime: 0,
  deskDown: false,
  achievements: initialAchievements(unlocked),
});

/** Stoking the fire nine times brings the rain, which sends the mascot to the tent. */
export const FIRE_UNTIL_RAIN = 9;
/** Knocks on the tent it takes to get the mascot out; past `KNOCK_PATIENCE` seconds without one it falls asleep again. */
export const KNOCKS_UNTIL_UP = 4;
const KNOCK_PATIENCE = 3;
/** Seconds of rain before the mascot can be asleep; the tent only takes knocks once its door is closed (camp-scene.ts). */
export const ASLEEP_AFTER = 5.2;
/** Seconds from leaving the tent to being back at the fire (camp-scene.ts). */
export const WAKE_LENGTH = 9.6;
const RAIN_LENGTH = 12;
const WOLF_LENGTH = 5.6;
/** Past the camp, a stoked fire calms down so the camp is quiet again on the way back; the rain stays. */
const CAMP_LEFT_AT = 6.2;

/** Back on the page while it was raining: it still rains, and the mascot already sleeps in the tent. */
export const stillRaining = (state: TrailState): TrailState => ({
  ...state,
  fire: FIRE_UNTIL_RAIN,
  raining: true,
  rainTime: RAIN_LENGTH,
});

export const advance = (state: TrailState, seconds: number): TrailState => {
  const next = { ...state, clock: state.clock + seconds, achievements: tick(state.achievements, seconds) };
  if (state.T > CAMP_LEFT_AT && !state.raining && state.wakeTime < 0 && state.fire > 0) next.fire = 0;
  if (state.raining && state.rainTime < RAIN_LENGTH) next.rainTime = state.rainTime + seconds;
  if (state.knocks > 0) {
    Object.assign(
      next,
      state.knockTime > KNOCK_PATIENCE ? { knocks: 0, knockTime: 0 } : { knockTime: state.knockTime + seconds },
    );
  }
  if (state.wakeTime >= 0) next.wakeTime = state.wakeTime + seconds > WAKE_LENGTH ? -1 : state.wakeTime + seconds;
  if (state.wolf >= 0) {
    Object.assign(
      next,
      state.wolfTime > WOLF_LENGTH ? { wolf: -1, wolfTime: 0 } : { wolfTime: state.wolfTime + seconds },
    );
  }
  return next;
};

export const stokeFire = (state: TrailState): TrailState => {
  if (state.raining || state.wakeTime >= 0) return state;
  const fire = state.fire + 1;
  return fire >= FIRE_UNTIL_RAIN
    ? { ...state, fire, raining: true, rainTime: 0, achievements: unlock(state.achievements, 'heat') }
    : { ...state, fire };
};

/** Only a sleeping mascot can be knocked on; enough knocks and it gets up, the rain stops and it goes for a coffee. */
export const knockTent = (state: TrailState): TrailState => {
  if (!state.raining || state.rainTime < ASLEEP_AFTER) return state;
  const knocks = state.knocks + 1;
  return knocks >= KNOCKS_UNTIL_UP
    ? {
        ...state,
        raining: false,
        rainTime: 0,
        fire: 0,
        knocks: 0,
        knockTime: 0,
        wakeTime: 0,
        achievements: unlock(state.achievements, 'coffee'),
      }
    : { ...state, knocks, knockTime: 0 };
};

export const throwStoneAt = (state: TrailState, bush: number): TrailState =>
  state.wolf < 0 ? { ...state, wolf: bush, wolfTime: 0, achievements: unlock(state.achievements, 'watcher') } : state;

/** The desk's keypad: up to type standing, down again. Working it is an achievement. */
export const toggleDesk = (state: TrailState): TrailState => ({
  ...state,
  deskDown: !state.deskDown,
  achievements: unlock(state.achievements, 'desk'),
});
