import { clamp01, fixed } from './motion';
import type { Bindings } from './trail-state';

/**
 * The home's easter eggs, as achievements: stoking the fire until it rains, knocking the mascot out
 * of the tent for a coffee, waking the wolf and working the standing desk at the end of the trail.
 * They are kept in the browser, so they stay unlocked on the next visit.
 */
export const ACHIEVEMENTS = ['heat', 'coffee', 'watcher', 'desk'] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number];

export const isAchievement = (value: unknown): value is AchievementId => ACHIEVEMENTS.some((id) => id === value);

/** How long the unlocked notice stays, in seconds. */
const TOAST_LENGTH = 3.4;

export type AchievementState = {
  readonly unlocked: readonly AchievementId[];
  /** The achievement just unlocked and the seconds since; '' when there is none to announce. */
  readonly toast: AchievementId | '';
  readonly toastTime: number;
};

export const initialAchievements = (unlocked: readonly AchievementId[] = []): AchievementState => ({
  unlocked: ACHIEVEMENTS.filter((id) => unlocked.includes(id)),
  toast: '',
  toastTime: 0,
});

export const unlock = (state: AchievementState, id: AchievementId): AchievementState =>
  state.unlocked.includes(id)
    ? state
    : {
        ...state,
        unlocked: ACHIEVEMENTS.filter((other) => other === id || state.unlocked.includes(other)),
        toast: id,
        toastTime: 0,
      };

export const tick = (state: AchievementState, seconds: number): AchievementState => {
  if (state.toast === '') return state;
  return state.toastTime > TOAST_LENGTH
    ? { ...state, toast: '', toastTime: 0 }
    : { ...state, toastTime: state.toastTime + seconds };
};

/** The notice that slides in when one is unlocked; the header keeps the count and the list. */
export const achievementBindings = (state: AchievementState): Bindings => {
  const slide =
    state.toast === '' ? 0 : clamp01(Math.min(state.toastTime / 0.3, (TOAST_LENGTH - state.toastTime) / 0.3));
  return {
    toast: Object.fromEntries(ACHIEVEMENTS.map((id) => [id, state.toast === id])),
    toastS: `opacity:${fixed(slide, 3)};transform:translate(-50%,${fixed((slide - 1) * 24, 1)}px)`,
  };
};
