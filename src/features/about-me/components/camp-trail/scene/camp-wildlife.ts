import { clamp01, fixed, lerp, polyline, placeAlong, px, spriteCell, window01 } from './motion';
import type { Point } from './motion';
import { SPRITES } from './scene-parts';
import type { Bindings, TrailState } from './trail-state';

/** What lives around the camp: a moose that comes to drink and a wolf hiding in the bushes. */

type Bush = { readonly eyes: Point; readonly size: number; readonly escape: readonly Point[] };

/** Only the first two bushes have eyes to throw a stone at; the others are just escape routes. */
const BUSHES: readonly Bush[] = [
  {
    eyes: [52, 688],
    size: 6,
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
    size: 6,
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

const WOLF_SPEED = 380;
const HIDDEN = 'display:none';

const sprite = (sheet: string, cell: number, face: number) =>
  `width:128px;height:128px;transform:scaleX(${face});background-image:url(${sheet});background-size:384px 256px;background-position:${spriteCell(cell)}`;

const eyes = (bush: Bush, blinkEvery: number, delay: number, state: TrailState, index: number) => {
  const target = state.wolf === index;
  const busy = state.wolf >= 0 && !target;
  const shown = target
    ? `animation:none;opacity:${state.wolfTime >= 0.5 ? 0 : 1}`
    : `opacity:0;animation:ct-peek ${blinkEvery}s ${delay}s linear infinite`;
  const [x, y] = bush.eyes;
  const size = bush.size;
  return {
    wrap: `position:absolute;left:${x - 14}px;top:${y - 14}px;padding:14px;border:0;background:transparent;cursor:pointer;${shown}${busy ? ';pointer-events:none' : ''};display:block`,
    pair: `display:flex;gap:${fixed(Math.max(1, size * 0.25), 1)}px;animation:ct-blink 3.2s ease-in-out infinite`,
    eye:
      `display:block;width:${size}px;height:${fixed(size * 1.15, 1)}px;border-radius:50%;` +
      `background:radial-gradient(circle at 50% 55%,#111 0 ${fixed(size * 0.22, 1)}px,#fff2a8 ${fixed(size * 0.3, 1)}px);` +
      `box-shadow:0 0 ${size}px rgba(255,236,140,.55)`,
  };
};

/** Every 38 seconds a moose walks to the lake, drinks, looks up and walks back. */
const moose = (clock: number): Bindings => {
  const time = (clock - 4) % 38;
  if (clock <= 4 || time >= 20) return { mooseS: HIDDEN, mooseSprite: '' };
  const stride = Math.floor(time / 0.24) % 3;
  let x = 800;
  let cell = 3;
  let opacity = 1;
  let face = 1;
  if (time < 1) opacity = time;
  else if (time < 6) [x, cell] = [lerp(800, 952, (time - 1) / 5), stride];
  else if (time < 11) [x, cell] = [952, 5];
  else if (time < 13) [x, cell] = [952, 4];
  else if (time < 18) [x, cell, face] = [lerp(952, 800, (time - 13) / 5), stride, -1];
  else [face, opacity] = [-1, 1 - window01(time, 18, 1.5)];
  return {
    mooseS: `position:absolute;left:${px(x - 64)};top:379px;width:128px;height:128px;pointer-events:none;transform-origin:50% 86%;transform:scale(.4);opacity:${fixed(opacity)}`,
    mooseSprite: sprite(SPRITES.moose, cell, face),
  };
};

/** A stone flies to the bush, leaves burst out, and the wolf jumps and runs off along its route. */
const wolf = (state: TrailState): Bindings => {
  const quiet = { stoneS: HIDDEN, leavesS: HIDDEN, leaves: [], wolfS: HIDDEN, wolfSprite: '', bangS: HIDDEN };
  const bush = BUSHES[state.wolf];
  if (bush === undefined) return quiet;
  const time = state.wolfTime;
  const [targetX, targetY] = bush.eyes;
  const flight = clamp01(time / 0.5);
  const stoneX = lerp(640, targetX, flight);
  const stoneY = lerp(760, targetY, flight) - Math.sin(flight * Math.PI) * 170;
  const paint: Record<string, Bindings[string]> = { ...quiet };
  if (time < 0.5) paint.stoneS = `position:absolute;left:${px(stoneX - 7)};top:${px(stoneY - 6)};pointer-events:none`;
  if (time >= 0.5 && time < 1.4) {
    paint.leavesS = `position:absolute;left:${targetX}px;top:${targetY}px;pointer-events:none`;
    paint.leaves = [
      [-26, -30],
      [18, -36],
      [30, -8],
      [-34, -6],
      [-8, -42],
      [12, 14],
    ].map(
      ([dx, dy], index) =>
        `position:absolute;left:0;top:0;width:7px;height:4px;border-radius:50% 0;background:${index % 2 ? '#5d8a3c' : '#7fae52'};` +
        `border:1px solid #1d1d1b;--dx:${dx}px;--dy:${dy}px;animation:ct-leaf .7s ease-out forwards`,
    );
  }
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
  const scale = 0.28 + 0.72 * clamp01((place.y - 484) / (720 - 484));
  const gone = window01(time, 0.85 + route.total / WOLF_SPEED, 0.3);
  const frame = time < 0.85 ? 4 : time < 1.15 ? 5 : Math.floor(time / 0.085) % 4;
  paint.wolfS =
    `position:absolute;left:${px(place.x - 64)};top:${px(place.y - 110 - jump)};width:128px;height:128px;pointer-events:none;` +
    `transform-origin:50% 86%;transform:scale(${fixed(scale, 3)});opacity:${fixed(window01(time, 0.55, 0.12) * (1 - gone))}`;
  paint.wolfSprite = sprite(SPRITES.wolf, frame, direction);
  if (time < 1.5) {
    paint.bangS =
      `position:absolute;left:${direction > 0 ? 86 : 24}px;top:38px;width:18px;height:22px;display:flex;align-items:center;` +
      'justify-content:center;border-radius:6px;background:#0a0a0a;color:#d8ff3e;font:700 15px var(--font-family-mono)';
  }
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
    gusts: (state.T < 5 && !state.raining ? [356, 404, 448, 590, 640, 694] : []).map(
      (top, index) =>
        `position:absolute;left:0;top:${top}px;width:${140 + (index % 3) * 60}px;height:2px;border-radius:2px;` +
        `background:rgba(10,10,10,.22);animation:ct-wind ${1.6 + (index % 3) * 0.4}s ${-index * 0.37}s linear infinite`,
    ),
  };
};
