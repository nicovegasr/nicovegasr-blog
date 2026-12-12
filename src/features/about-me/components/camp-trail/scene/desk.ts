import { ease, lerp, px, spriteCell, window01 } from './motion';
import type { Bindings } from './trail-state';
import { MOOR, githubStart } from './trail-timeline';

/**
 * My standing desk, at the GitHub stop. The mascot arrives, presses the keypad, the desk rises and
 * it gets to work, its back to the reader; the reader can lower it and raise it again from the keypad.
 */
export const DESK = {
  width: 260,
  /** Height of the tabletop's surface, lowered and raised. */
  low: 540,
  high: 516,
  /** From the top of the drawing to the tabletop's surface, its front edge and the keypad. */
  surface: 118,
  edge: 140,
  keys: 132,
  /** Where the legs' feet rest: a little behind the mascot's feet (MOOR.ground). */
  ground: 585,
} as const;

/** Cells of the desk sheet. */
const CELL = { typing: 0, pressing: 3 } as const;

/** Moor time at which the mascot reaches the desk. */
export const deskArrival = (): number => githubStart() + MOOR.githubWalk;

type DeskInput = {
  /** Moor time, driven by the scroll. */
  readonly time: number;
  readonly down: boolean;
  readonly camera: number;
};

export type DeskPose = { readonly cell: string; readonly face: 1 | -1 };

/** How high the desk is, from 0 (lowered) to 1 (raised). */
export const deskHeight = (time: number, down: boolean): number =>
  down ? 0 : ease(window01(time - deskArrival(), 0.35, 1));

export const deskPose = (time: number, down: boolean): DeskPose | undefined => {
  const since = time - deskArrival();
  if (since <= 0) return undefined;
  // Raising it from the keypad when he arrives; afterwards he types, at whatever height it is.
  if (since < 1.1 && !down) return { cell: spriteCell(CELL.pressing), face: -1 };
  // One still drawing: alternating two cells made the whole body sway.
  return { cell: spriteCell(CELL.typing), face: 1 };
};

export const deskBindings = ({ time, down, camera }: DeskInput): Bindings => {
  const top = lerp(DESK.low, DESK.high, deskHeight(time, down)) - DESK.surface;
  return {
    deskS: `left:${px(MOOR.githubX - DESK.width / 2 - camera)}`,
    deskTopS: `top:${px(top)}`,
    deskLegsS: `top:${px(top + DESK.edge)};height:${px(DESK.ground - top - DESK.edge)}`,
    deskKeysS: `top:${px(top + DESK.keys)}`,
  };
};

export const NO_DESK: Bindings = { deskS: 'display:none', deskTopS: '', deskLegsS: '', deskKeysS: '' };
