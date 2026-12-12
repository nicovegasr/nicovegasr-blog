import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();

beforeEach(() => {
  storage.clear();
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
  vi.stubGlobal(
    'CustomEvent',
    class {
      constructor(
        readonly type: string,
        readonly init: unknown,
      ) {}
    },
  );
});

describe('achievements store', () => {
  it('keeps known ids in catalogue order, once', async () => {
    const { knownAchievements } = await import('./store');
    expect(knownAchievements(['async-chaos/brave', 'nope', 'home/heat', 'home/heat'])).toEqual([
      'home/heat',
      'async-chaos/brave',
    ]);
    expect(knownAchievements('broken')).toEqual([]);
  });

  it('saves new achievements and announces only the fresh ones', async () => {
    const { unlockAchievements, unlockedAchievements } = await import('./store');
    expect(unlockAchievements(['async-chaos/on-time'])).toEqual(['async-chaos/on-time']);
    expect(unlockAchievements(['async-chaos/on-time', 'home/watcher'])).toEqual(['home/watcher']);
    expect(unlockedAchievements()).toEqual(['home/watcher', 'async-chaos/on-time']);
    expect(JSON.parse(storage.get('nicovegasr:achievements') ?? '[]')).toEqual(['home/watcher', 'async-chaos/on-time']);
    expect(window.dispatchEvent).toHaveBeenCalledTimes(2);
  });

  it('brings in what the camp saved under its old key', async () => {
    storage.set('nicovegasr:camp-achievements', JSON.stringify(['heat']));
    const { unlockedAchievements } = await import('./store');
    expect(unlockedAchievements()).toEqual(['home/heat']);
  });

  it('still counts them for the visit when storage is blocked', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    const { unlockAchievements, unlockedAchievements } = await import('./store');
    unlockAchievements(['home/heat']);
    expect(unlockedAchievements()).toEqual(['home/heat']);
  });
});
