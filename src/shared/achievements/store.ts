import { ACHIEVEMENTS, isAchievementId, type AchievementId } from './catalogue';

/**
 * Unlocked achievements stay in this browser. Storage can be off (private mode): then they last the visit.
 * Every change is announced with ACHIEVEMENTS_CHANGED so the header count follows along.
 */
const KEY = 'nicovegasr:achievements';
/** The camp kept its own list before the header gathered them all. */
const LEGACY_CAMP_KEY = 'nicovegasr:camp-achievements';
export const ACHIEVEMENTS_CHANGED = 'nicovegasr:achievements-changed';

/** What this visit unlocked while storage was blocked. */
let memory: AchievementId[] = [];

/** Keeps known ids only, in catalogue order and without repeats. */
export const knownAchievements = (raw: unknown): AchievementId[] =>
  Array.isArray(raw) ? ACHIEVEMENTS.filter((id) => raw.includes(id)) : [];

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
};

export const unlockedAchievements = (): AchievementId[] => {
  const legacy = read(LEGACY_CAMP_KEY);
  const camp = Array.isArray(legacy) ? legacy.map((id) => `home/${String(id)}`) : [];
  const saved = read(KEY);
  return knownAchievements([...memory, ...(Array.isArray(saved) ? saved : []), ...camp]);
};

/** Adds the ids; returns the ones that were new. */
export const unlockAchievements = (ids: readonly AchievementId[]): AchievementId[] => {
  const before = unlockedAchievements();
  const fresh = ids.filter((id) => isAchievementId(id) && !before.includes(id));
  if (fresh.length === 0) return [];
  const all = knownAchievements([...before, ...fresh]);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    memory = all;
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(ACHIEVEMENTS_CHANGED, { detail: fresh }));
  return fresh;
};
