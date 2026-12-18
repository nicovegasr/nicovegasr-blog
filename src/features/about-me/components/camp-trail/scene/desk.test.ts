import { describe, expect, it } from 'vitest';
import { awningOut, deskArrival, deskBindings, deskHeight, deskPose } from './desk';
import { spriteCell } from './motion';

describe('the standing desk', () => {
  const arrival = deskArrival();

  it('waits lowered until the mascot arrives, then rises', () => {
    expect(deskHeight(arrival - 1, false)).toBe(0);
    expect(deskHeight(arrival + 0.5, false)).toBeGreaterThan(0);
    expect(deskHeight(arrival + 2, false)).toBe(1);
    expect(deskHeight(arrival + 2, true)).toBe(0);
  });

  it('presses the keypad, then keeps typing with its back to the reader', () => {
    expect(deskPose(arrival - 0.1, false)).toBeUndefined();
    expect(deskPose(arrival + 0.5, false)).toMatchObject({ cell: spriteCell(3), face: -1 });
    expect(deskPose(arrival + 3, false)).toMatchObject({ cell: spriteCell(0), face: 1 });
    expect(deskPose(arrival + 3, true)).toMatchObject({ cell: spriteCell(0), face: 1 });
  });

  it('in the rain pulls out the awning before raising the desk', () => {
    expect(awningOut(arrival + 3, false)).toBe(0);
    expect(awningOut(arrival + 0.2, true)).toBe(0);
    expect(awningOut(arrival + 1.5, true)).toBe(1);
    expect(deskPose(arrival + 1, false, true)).toMatchObject({ cell: spriteCell(3), face: -1 });
    expect(deskHeight(arrival + 1.2, false, true)).toBe(0);
    expect(deskHeight(arrival + 3.5, false, true)).toBe(1);
    expect(deskBindings({ time: arrival + 3, down: false, camera: 0, rain: true }).awningS).toBe('display:block');
  });
});
