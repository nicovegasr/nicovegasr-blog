import { describe, expect, it } from 'vitest';
import {
  ASLEEP_AFTER,
  FIRE_UNTIL_RAIN,
  KNOCKS_UNTIL_UP,
  WAKE_LENGTH,
  advance,
  initialTrailState,
  knockTent,
  stillRaining,
  stokeFire,
  throwStoneAt,
  toggleDesk,
} from './trail-state';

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

  it('calms a stoked fire once the reader has left the camp', () => {
    expect(advance({ ...initialTrailState(), T: 8, fire: 4 }, 0.1).fire).toBe(0);
  });

  it('keeps the rain over the whole trail', () => {
    const left = { ...initialTrailState(), T: 40, fire: FIRE_UNTIL_RAIN, raining: true, rainTime: 3 };
    expect(advance(left, 0.1)).toMatchObject({ raining: true, fire: FIRE_UNTIL_RAIN });
  });

  it('knocking on the tent only bothers a mascot already asleep', () => {
    const raining = { ...initialTrailState(), raining: true, rainTime: 1 };
    expect(knockTent(raining)).toBe(raining);
    expect(knockTent(initialTrailState()).knocks).toBe(0);
    expect(knockTent({ ...raining, rainTime: ASLEEP_AFTER }).knocks).toBe(1);
  });

  it('enough knocks get the mascot up: the rain stops and it goes for a coffee, an achievement', () => {
    let state = { ...initialTrailState(), raining: true, rainTime: ASLEEP_AFTER };
    for (let knock = 1; knock < KNOCKS_UNTIL_UP; knock++) state = knockTent(state);
    expect(state.raining).toBe(true);

    state = knockTent(state);
    expect(state).toMatchObject({ raining: false, knocks: 0, wakeTime: 0 });
    expect(state.achievements.unlocked).toContain('coffee');
    expect(stokeFire(state)).toBe(state);
    expect(advance({ ...state, wakeTime: WAKE_LENGTH }, 0.1).wakeTime).toBe(-1);
  });

  it('a reload keeps the rain, with the mascot asleep and ready to be knocked on', () => {
    const back = stillRaining(initialTrailState());
    expect(back.raining).toBe(true);
    expect(knockTent(back).knocks).toBe(1);
  });

  it('falls asleep again if the knocks stop for a while', () => {
    const knocked = knockTent({ ...initialTrailState(), raining: true, rainTime: ASLEEP_AFTER });
    expect(advance({ ...knocked, knockTime: 3.1 }, 0.1).knocks).toBe(0);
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
