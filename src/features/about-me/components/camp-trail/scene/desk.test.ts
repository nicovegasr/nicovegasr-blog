import { describe, expect, it } from 'vitest';
import { DESK, deskArrival, deskBindings, deskHeight, deskPose } from './desk';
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
    expect(deskPose(arrival + 0.5, false)).toEqual({ cell: spriteCell(3), face: -1 });
    expect(deskPose(arrival + 3, false)).toEqual({ cell: spriteCell(0), face: 1 });
    expect(deskPose(arrival + 3, true)).toEqual({ cell: spriteCell(0), face: 1 });
  });

  it('keeps the legs between the tabletop and the ground', () => {
    const raised = deskBindings({ time: arrival + 2, down: false, camera: 0 });
    expect(raised.deskTopS).toBe(`top:${DESK.high - DESK.surface}px`);
    expect(raised.deskLegsS).toBe(
      `top:${DESK.high - DESK.surface + DESK.edge}px;height:${DESK.ground - (DESK.high - DESK.surface + DESK.edge)}px`,
    );
  });
});
