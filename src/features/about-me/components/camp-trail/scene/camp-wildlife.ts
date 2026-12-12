import { SPRITE_CELL, clamp01, fixed, lerp, polyline, placeAlong, px, spriteCell, window01 } from './motion';
import type { Point } from './motion';
import { STAGE } from './scene-parts';
import type { Bindings, TrailState } from './trail-state';
import { sceneAt } from './trail-timeline';

/** What lives around the camp: a moose that comes to drink and a wolf hiding in the bushes. */

type Bush = { readonly eyes: Point; readonly escape: readonly Point[] };

/** Only the first two bushes have eyes to throw a stone at; the others are just escape routes. */
const BUSHES: readonly Bush[] = [
  {
    eyes: [52, 688],
    escape: [
      [70, 706],
      [480, 712],
      [572, 690],
      [575, 653],
      [617, 587],
      [608, 553],
      [633, 520],
      [642, 495],
      [625, 484],
    ],
  },
  {
    eyes: [1196, 672],
    escape: [
      [1180, 694],
      [700, 700],
      [590, 690],
      [575, 653],
      [617, 587],
      [608, 553],
      [633, 520],
      [642, 495],
      [625, 484],
    ],
  },
];

/** Where the animals go in the camp picture. */
const WILD = {
  /** The moose walks from the meadow to the lake shore and back (its top is in CampLandscape.astro). */
  meadow: 800,
  lake: 952,
  /** The stone flies from below the bottom edge, in an arc this high. */
  throwFrom: [640, 760] as Point,
  arc: 170,
  /** The foot of the hill: there the wolf is smallest, and it grows as it comes down to the bottom edge. */
  horizon: 484,
  /** From the top of the wolf's cell to its paws. */
  paws: 110,
} as const;

const WOLF_SPEED = 380;
const HIDDEN = 'display:none';

/** The animal's cell of its sheet and the way it faces, for the `.animal` drawing inside it. */
const facing = (cell: number, face: number) => `--cell:${spriteCell(cell)};--face:${face}`;

/** The bush's button sits on its eyes, padded to a comfortable target. */
const eyes = (bush: Bush, blinkEvery: number, delay: number, state: TrailState, index: number) => {
  const target = state.wolf === index;
  const busy = state.wolf >= 0 && !target;
  const shown = target
    ? `animation:none;opacity:${state.wolfTime >= 0.5 ? 0 : 1}`
    : `opacity:0;animation:ct-peek ${blinkEvery}s ${delay}s linear infinite`;
  const [x, y] = bush.eyes;
  return `left:${x - 14}px;top:${y - 14}px;${shown}${busy ? ';pointer-events:none' : ''}`;
};

/** Every 38 seconds a moose walks to the lake, drinks, looks up and walks back. */
const moose = (clock: number): Bindings => {
  const time = (clock - 4) % 38;
  if (clock <= 4 || time >= 20) return { mooseS: HIDDEN };
  const stride = Math.floor(time / 0.24) % 3;
  let x: number = WILD.meadow;
  let cell = 3;
  let opacity = 1;
  let face = 1;
  if (time < 1) opacity = time;
  else if (time < 6) [x, cell] = [lerp(WILD.meadow, WILD.lake, (time - 1) / 5), stride];
  else if (time < 11) [x, cell] = [WILD.lake, 5];
  else if (time < 13) [x, cell] = [WILD.lake, 4];
  else if (time < 18) [x, cell, face] = [lerp(WILD.lake, WILD.meadow, (time - 13) / 5), stride, -1];
  else [face, opacity] = [-1, 1 - window01(time, 18, 1.5)];
  return { mooseS: `left:${px(x - SPRITE_CELL / 2)};opacity:${fixed(opacity)};${facing(cell, face)}` };
};

/** A stone flies to the bush, leaves burst out, and the wolf jumps and runs off along its route. */
const wolf = (state: TrailState): Bindings => {
  const quiet = { stoneS: HIDDEN, leavesS: HIDDEN, wolfS: HIDDEN, bangS: HIDDEN };
  const bush = BUSHES[state.wolf];
  if (bush === undefined) return quiet;
  const time = state.wolfTime;
  const [targetX, targetY] = bush.eyes;
  const flight = clamp01(time / 0.5);
  const [fromX, fromY] = WILD.throwFrom;
  const stoneX = lerp(fromX, targetX, flight);
  const stoneY = lerp(fromY, targetY, flight) - Math.sin(flight * Math.PI) * WILD.arc;
  const paint: Record<string, Bindings[string]> = { ...quiet };
  if (time < 0.5) paint.stoneS = `left:${px(stoneX - 7)};top:${px(stoneY - 6)}`;
  // Showing the leaves starts their flight (CampLandscape.astro).
  if (time >= 0.5 && time < 1.4) paint.leavesS = `left:${targetX}px;top:${targetY}px`;
  if (time < 0.55) return paint;

  const route = polyline(bush.escape);
  const run = Math.max(0, time - 0.85) * WOLF_SPEED;
  const place = placeAlong(route, run);
  const heading = (from: Point | undefined, to: Point | undefined) =>
    from === undefined || to === undefined ? 1 : to[0] < from[0] ? -1 : 1;
  const from = route.points[place.segment];
  const to = route.points[place.segment + 1];
  // It faces where it runs; on near-vertical stretches, and once it is gone, it keeps its first heading.
  const turns = run <= route.total && from !== undefined && to !== undefined && Math.abs(to[0] - from[0]) > 8;
  const direction = turns ? heading(from, to) : heading(route.points[0], route.points[1]);
  const jump = time < 0.85 ? Math.sin(window01(time, 0.55, 0.3) * Math.PI) * 26 : 0;
  const scale = 0.28 + 0.72 * clamp01((place.y - WILD.horizon) / (STAGE.height - WILD.horizon));
  const gone = window01(time, 0.85 + route.total / WOLF_SPEED, 0.3);
  const frame = time < 0.85 ? 4 : time < 1.15 ? 5 : Math.floor(time / 0.085) % 4;
  paint.wolfS =
    `left:${px(place.x - SPRITE_CELL / 2)};top:${px(place.y - WILD.paws - jump)};transform:scale(${fixed(scale, 3)});` +
    `opacity:${fixed(window01(time, 0.55, 0.12) * (1 - gone))};${facing(frame, direction)}`;
  if (time < 1.5) paint.bangS = `left:${direction > 0 ? 86 : 24}px`;
  return paint;
};

export const campWildlife = (state: TrailState): Bindings => {
  const [first, second] = BUSHES;
  return {
    ...moose(state.clock),
    ...wolf(state),
    wolfOn: state.wolf >= 0,
    ...(first === undefined ? {} : { bush0: eyes(first, 19, 4, state, 0) }),
    ...(second === undefined ? {} : { bush1: eyes(second, 23, 12, state, 1) }),
    gusting: sceneAt(state.T) === 'camp' && !state.raining,
  };
};
