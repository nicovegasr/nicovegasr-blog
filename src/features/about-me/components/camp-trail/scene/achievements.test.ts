import { describe, expect, it } from 'vitest';
import { achievementBindings, initialAchievements, isAchievement, tick, toggle, unlock } from './achievements';
import { FIRE_UNTIL_RAIN, initialTrailState, stokeFire, throwStoneAt } from './trail-state';

describe('the camp achievements', () => {
  it('unlocks "so hot" when the fire brings the rain', () => {
    let state = initialTrailState();
    for (let time = 1; time < FIRE_UNTIL_RAIN; time++) state = stokeFire(state);
    expect(state.achievements.unlocked).toEqual([]);
    state = stokeFire(state);
    expect(state.achievements).toMatchObject({ unlocked: ['heat'], toast: 'heat' });
  });

  it('unlocks "observant" when a stone wakes the wolf', () => {
    expect(throwStoneAt(initialTrailState(), 0).achievements.unlocked).toEqual(['watcher']);
  });

  it('keeps the same order and announces each one only once', () => {
    const both = unlock(unlock(initialAchievements(), 'watcher'), 'heat');
    expect(both.unlocked).toEqual(['heat', 'watcher']);
    expect(unlock(both, 'heat')).toBe(both);
  });

  it('remembers what was unlocked on an earlier visit, ignoring anything else', () => {
    expect(initialTrailState(['watcher']).achievements.unlocked).toEqual(['watcher']);
    expect(['heat', 'gold', 3].filter(isAchievement)).toEqual(['heat']);
  });

  it('hides the notice after a few seconds', () => {
    const announced = unlock(initialAchievements(), 'heat');
    expect(tick(announced, 1).toast).toBe('heat');
    expect(tick({ ...announced, toastTime: 4 }, 0.1).toast).toBe('');
  });

  it('opens the card from the tab, only while the camp is in view', () => {
    const open = toggle(initialAchievements(['heat']));
    expect(achievementBindings(open, 0)).toMatchObject({
      trophyCount: '1/2',
      trophyExpanded: 'true',
      trophiesOpen: true,
      trophy: { heat: { done: true, locked: false }, watcher: { done: false, locked: true } },
    });
    expect(achievementBindings(open, 6).trophiesOpen).toBe(false);
  });
});
