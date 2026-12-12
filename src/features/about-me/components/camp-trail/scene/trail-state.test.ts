import { describe, expect, it } from 'vitest';
import { FIRE_UNTIL_RAIN, advance, initialTrailState, stokeFire, throwStoneAt, toggleDesk } from './trail-state';

describe('the camp easter eggs', () => {
  it('brings the rain after stoking the fire enough times, and then the fire takes no more', () => {
    let state = initialTrailState();
    for (let time = 1; time < FIRE_UNTIL_RAIN; time++) state = stokeFire(state);
    expect(state.raining).toBe(false);

    state = stokeFire(state);
    expect(state).toMatchObject({ fire: FIRE_UNTIL_RAIN, raining: true, rainTime: 0 });
    expect(stokeFire(state)).toBe(state);
  });

  it('lets the rain run its course while the reader stays at the camp', () => {
    const raining = { ...initialTrailState(), fire: FIRE_UNTIL_RAIN, raining: true };
    expect(advance(raining, 0.5).rainTime).toBe(0.5);
  });

  it('calms the camp once the reader has left it', () => {
    const left = { ...initialTrailState(), T: 8, fire: FIRE_UNTIL_RAIN, raining: true, rainTime: 3 };
    expect(advance(left, 0.1)).toMatchObject({ fire: 0, raining: false, rainTime: 0 });
  });

  it('wakes one wolf at a time, which runs off and is gone after a while', () => {
    const woken = throwStoneAt(initialTrailState(), 1);
    expect(woken).toMatchObject({ wolf: 1, wolfTime: 0 });
    expect(throwStoneAt(woken, 0)).toBe(woken);
    expect(advance({ ...woken, wolfTime: 6 }, 0.1)).toMatchObject({ wolf: -1, wolfTime: 0 });
  });

  it('the keypad lowers and raises the desk, and working it is an achievement', () => {
    const lowered = toggleDesk(initialTrailState());
    expect(lowered.deskDown).toBe(true);
    expect(lowered.achievements.unlocked).toContain('desk');
    expect(toggleDesk(lowered).deskDown).toBe(false);
  });

  it('keeps the clock running for the camp life', () => {
    expect(advance(initialTrailState(), 0.25).clock).toBe(0.25);
  });
});
