import { ease, fixed, lerp, px, spriteCell, window01 } from './motion';
import { SPRITES } from './scene-parts';
import type { Bindings } from './trail-state';
import { MOOR, githubStart } from './trail-timeline';

/**
 * My standing desk, at the GitHub stop. The mascot arrives, presses the keypad, the desk rises and
 * it gets to work, its back to the reader; the reader can lower it and raise it again from the keypad.
 * In the rain the same keypad first unrolls the awning over the desk, and only then raises it.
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

/** In the rain, seconds after arriving: the awning unrolls from the keypad, then the desk rises. */
const AWNING = { from: 0.3, length: 0.9, keypad: 1.3 } as const;

/** Moor time at which the mascot reaches the desk. */
export const deskArrival = (): number => githubStart() + MOOR.githubWalk;

type DeskInput = {
  /** Moor time, driven by the scroll. */
  readonly time: number;
  readonly down: boolean;
  readonly camera: number;
  readonly rain?: boolean;
};

export type DeskPose = { readonly sheet: string; readonly cell: string; readonly face: 1 | -1 };

/** In the rain the keypad waits for the awning. */
const keypadAt = (rain: boolean): number => (rain ? AWNING.keypad : 0);

/** How far the awning is out, from 0 (rolled up) to 1 (over the desk); it is only out in the rain. */
export const awningOut = (time: number, rain: boolean): number =>
  rain ? ease(window01(time - deskArrival(), AWNING.from, AWNING.length)) : 0;

/** How high the desk is, from 0 (lowered) to 1 (raised). */
export const deskHeight = (time: number, down: boolean, rain = false): number =>
  down ? 0 : ease(window01(time - deskArrival(), keypadAt(rain) + 0.35, 1));

export const deskPose = (time: number, down: boolean, rain = false): DeskPose | undefined => {
  const since = time - deskArrival();
  if (since <= 0) return undefined;
  // Raising it from the keypad when he arrives; afterwards he types, at whatever height it is.
  if (since < keypadAt(rain) + 1.1 && !down) return { sheet: SPRITES.desk, cell: spriteCell(CELL.pressing), face: -1 };
  // One still drawing: alternating two cells made the whole body sway.
  return { sheet: SPRITES.desk, cell: spriteCell(CELL.typing), face: 1 };
};

/** The awning, drawn in scenery/CampDesk.astro: its roller above the desk and how far down its front edge hangs. */
const AWNING_DRAWING = { left: 0, width: 260, roller: 312, drop: 70 } as const;

export const deskBindings = ({ time, down, camera, rain = false }: DeskInput): Bindings => {
  const top = lerp(DESK.low, DESK.high, deskHeight(time, down, rain)) - DESK.surface;
  const awning = awningOut(time, rain);
  const left = MOOR.githubX - DESK.width / 2 - camera;
  const edge = AWNING_DRAWING.roller + AWNING_DRAWING.drop * awning;
  return {
    deskS: `left:${px(left)}`,
    deskTopS: `top:${px(top)}`,
    deskLegsS: `top:${px(top + DESK.edge)};height:${px(DESK.ground - top - DESK.edge)}`,
    deskKeysS: `top:${px(top + DESK.keys)}`,
    awningS: `display:${rain && time > deskArrival() - 3 ? 'block' : 'none'}`,
    canvasS: `height:${px(AWNING_DRAWING.drop * awning)}`,
    dripS: `top:${px(edge)};opacity:${fixed(window01(awning, 0.85, 0.15))}`,
    // The puddle under the edge grows while it keeps dripping.
    puddleS: `opacity:${fixed(window01(time - deskArrival(), 1.6, 1))};transform:scaleX(${fixed(0.4 + 0.6 * window01(time - deskArrival(), 1.6, 4))})`,
    // The rain stops under the awning: a hole in it, from the front edge down to the ground (CampStage.astro).
    rainHoleS:
      awning > 0
        ? `--hole-x:${px(left + AWNING_DRAWING.left + 40)};--hole-y:${px(edge + 40 + 10)};` +
          `--hole-w:${px(AWNING_DRAWING.width)};--hole-h:${px((DESK.ground - edge) * window01(awning, 0.6, 0.4))}`
        : '',
  };
};

export const NO_DESK: Bindings = {
  deskS: 'display:none',
  deskTopS: '',
  deskLegsS: '',
  deskKeysS: '',
  awningS: 'display:none',
  canvasS: '',
  dripS: '',
  puddleS: '',
  rainHoleS: '',
};
