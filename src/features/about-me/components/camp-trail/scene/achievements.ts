import { clamp01, fixed, window01 } from './motion';
import type { Bindings } from './trail-state';

/**
 * The camp's two easter eggs, as achievements: stoking the fire until it rains and waking the wolf.
 * They are kept in the browser, so they stay unlocked on the next visit.
 */
export const ACHIEVEMENTS = ['heat', 'watcher'] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number];

export const isAchievement = (value: unknown): value is AchievementId => ACHIEVEMENTS.some((id) => id === value);

/** How long the unlocked notice stays, in seconds. */
const TOAST_LENGTH = 3.4;

export type AchievementState = {
  readonly unlocked: readonly AchievementId[];
  readonly open: boolean;
  /** The achievement just unlocked and the seconds since; '' when there is none to announce. */
  readonly toast: AchievementId | '';
  readonly toastTime: number;
};

export const initialAchievements = (unlocked: readonly AchievementId[] = []): AchievementState => ({
  unlocked: ACHIEVEMENTS.filter((id) => unlocked.includes(id)),
  open: false,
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

export const toggle = (state: AchievementState): AchievementState => ({ ...state, open: !state.open });

export const tick = (state: AchievementState, seconds: number): AchievementState => {
  if (state.toast === '') return state;
  return state.toastTime > TOAST_LENGTH
    ? { ...state, toast: '', toastTime: 0 }
    : { ...state, toastTime: state.toastTime + seconds };
};

/** The tab lives at the camp: it leaves with the hero once the walk begins. */
export const achievementBindings = (state: AchievementState, T: number): Bindings => {
  const shown = 1 - window01(T, 3.6, 0.35);
  const slide =
    state.toast === '' ? 0 : clamp01(Math.min(state.toastTime / 0.3, (TOAST_LENGTH - state.toastTime) / 0.3));
  return {
    trophyS: `opacity:${fixed(shown, 3)};visibility:${shown > 0 ? 'visible' : 'hidden'}`,
    trophyCount: `${state.unlocked.length}/${ACHIEVEMENTS.length}`,
    trophyExpanded: String(state.open),
    trophiesOpen: state.open && shown > 0,
    trophy: Object.fromEntries(
      ACHIEVEMENTS.map((id) => [id, { done: state.unlocked.includes(id), locked: !state.unlocked.includes(id) }]),
    ),
    toast: Object.fromEntries(ACHIEVEMENTS.map((id) => [id, state.toast === id])),
    toastS: `opacity:${fixed(slide, 3)};transform:translate(-50%,${fixed((slide - 1) * 24, 1)}px)`,
  };
};
