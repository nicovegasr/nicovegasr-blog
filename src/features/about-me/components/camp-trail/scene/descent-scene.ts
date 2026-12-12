import type { Contribution } from '@/features/about-me/contributions';
import {
  clamp01,
  ease,
  fixed,
  pathThrough,
  pinePath,
  pointAt,
  polyline,
  px,
  rocksPath,
  spriteCell,
  walkCell,
  window01,
} from './motion';
import type { Point } from './motion';
import {
  EMPTY_PANEL,
  FEET,
  PALETTE,
  REACTION,
  SPRITES,
  STAGE,
  counter,
  mascotPose,
  type ScenePaint,
} from './scene-parts';
import { TRAIL } from './trail-timeline';

/** The descent: a zigzag down the hill with a cairn for each thing I bring. */

const PATH: readonly Point[] = [
  [760, 176],
  [1080, 330],
  [730, 520],
  [1080, 710],
  [730, 900],
  [1040, 1080],
  [820, 1262],
];
const LINE = polyline(PATH);

/** The hill's layout: its drawing is as tall as `height` (scenery/DescentLandscape.astro). */
const DESCENT = {
  height: 1560,
  /** The camera follows the mascot, keeping it this far from the top of the screen. */
  mascotOnScreen: 380,
  /** On the path the feet sit a little lower in the cell than on flat ground (FEET.y). */
  feetY: 116,
  /** A cairn stands beside its bend, on the outside: right of this x, it goes to the right. */
  rightSide: 900,
  /** From the bend to the cairn's centre, on each side, and from the bend up to the top of its box. */
  toTheRight: 66,
  toTheLeft: 76,
  cairnTop: 98,
} as const;

const LEG = 2.6;
const WALK = 1.2;
const LAST_STOP = 13;
/** The mascot's reaction at each cairn. */
const REACTIONS = [REACTION.thinking, REACTION.surprised, REACTION.pointing, REACTION.ready, REACTION.welcoming];

const PINES = [
  [560, 1278, 70],
  [600, 1284, 54],
  [1150, 1276, 80],
  [1196, 1282, 60],
  [1240, 1280, 72],
  [660, 1500, 40],
  [700, 1498, 52],
] as const;
const ROCKS: readonly Point[] = [
  [560, 300],
  [1180, 420],
  [700, 640],
  [1200, 860],
  [560, 760],
  [880, 980],
  [1180, 1120],
  [600, 1160],
  [980, 420],
  [760, 820],
];
const FERNS = [
  [600, 240, 1],
  [1220, 300, -1],
  [860, 560, 1],
  [1200, 620, -1],
  [560, 640, 1],
  [940, 760, -1],
  [1220, 960, 1],
  [700, 1040, -1],
  [1160, 1220, 1],
  [560, 1240, 1],
] as const;

/** The parts that never move, computed once. */
const SCENERY = {
  pinesB: PINES.map(([x, base, height]) => pinePath(x, base, height)).join(' '),
  trailB: pathThrough(PATH),
  lenB: Math.round(LINE.total),
  rocksB: rocksPath(ROCKS),
  fernsB: FERNS.map(
    ([x, y, side]) =>
      `M${x} ${y} q${6 * side} -14 ${2 * side} -26 M${x} ${y} q${-8 * side} -8 ${-14 * side} -14 M${x} ${y} q${12 * side} -6 ${18 * side} -10`,
  ).join(' '),
};

type Walk = { leg: number; progress: number; walking: boolean; dwell: number; dwellTime: number };

/** Walk a leg, stop at its cairn, walk the next; after the fifth cairn, one last leg to the lake. */
const walkAt = (time: number): Walk => {
  if (time < LAST_STOP) {
    const leg = Math.floor(time / LEG);
    const onLeg = time - leg * LEG;
    return onLeg < WALK
      ? { leg, progress: ease(onLeg / WALK), walking: true, dwell: -1, dwellTime: 0 }
      : { leg, progress: 1, walking: false, dwell: leg, dwellTime: (onLeg - WALK) / 1.4 };
  }
  if (time < LAST_STOP + 1) return { leg: 5, progress: ease(time - LAST_STOP), walking: true, dwell: -1, dwellTime: 0 };
  return { leg: 5, progress: 1, walking: false, dwell: -1, dwellTime: 0 };
};

export const descentScene = (T: number, contributions: readonly Contribution[], title: string): ScenePaint => {
  const time = Math.max(0, Math.min(16, T - TRAIL.descentStart));
  const walk = walkAt(time);
  const [fromX, fromY] = pointAt(PATH, walk.leg);
  const [toX, toY] = pointAt(PATH, walk.leg + 1);
  const x = fromX + (toX - fromX) * walk.progress;
  const y = fromY + (toY - fromY) * walk.progress;
  const camera = Math.max(0, Math.min(DESCENT.height - STAGE.height, y - DESCENT.mascotOnScreen));
  const travelled = (LINE.offsets[walk.leg] ?? 0) + (LINE.lengths[walk.leg] ?? 0) * walk.progress;
  const reached = time < LAST_STOP ? (walk.walking ? walk.leg - 1 : walk.leg) : contributions.length - 1;
  const contribution = contributions[reached];
  const dwelling = contributions[walk.dwell];

  return {
    mascot: mascotPose({
      x: x - FEET.x,
      y: y - camera - DESCENT.feetY,
      face: walk.walking && toX < fromX ? -1 : 1,
      ...(walk.walking ? { cell: walkCell(T / 0.13) } : {}),
      ...(dwelling === undefined
        ? {}
        : {
            sheet: SPRITES.reactions,
            cell: spriteCell(REACTIONS[walk.dwell] ?? REACTION.welcoming),
            emote: dwelling.exclamation,
            emoteScale: clamp01((walk.dwellTime * 1.6 - 0.2) / 0.18),
          }),
      visible: 1 - window01(time, 14.6, 0.4),
    }),
    panel:
      contribution === undefined
        ? { ...EMPTY_PANEL, section: title, counter: counter(0, contributions.length), enter: window01(T, 5.8, 0.5) }
        : {
            section: title,
            counter: counter(reached + 1, contributions.length),
            title: contribution.claim,
            detail: contribution.detail,
            enter: walk.dwell === reached ? clamp01(walk.dwellTime / 0.3) : 1,
          },
    bindings: {
      ...SCENERY,
      sceneB: `visibility:${T < TRAIL.campEnd || T >= TRAIL.staircaseStart ? 'hidden' : 'visible'}`,
      worldB: `transform:translateY(${px(-camera)})`,
      offB: Math.round(LINE.total - travelled),
      cairns: contributions.map((_, index) => {
        const [cairnX, cairnY] = pointAt(PATH, index + 1);
        const right = cairnX > DESCENT.rightSide;
        const centre = right ? cairnX + DESCENT.toTheRight : cairnX - DESCENT.toTheLeft;
        const arrival = LEG * index + WALK;
        const lit = time >= arrival;
        const rise = lit ? (time >= LAST_STOP ? 1 : clamp01(time - arrival)) : 0;
        return {
          n: String(index + 1).padStart(2, '0'),
          box: `left:${centre - 40}px;top:${cairnY - DESCENT.cairnTop}px`,
          glow: `opacity:${fixed(rise)}`,
          plate: lit && rise > 0.6 ? '#ffffff' : '#ece4d6',
          off: Math.round(120 * (1 - rise)),
          tag:
            `left:${right ? 70 : -22}px;` +
            `color:${lit ? PALETTE.onAccent : PALETTE.soft};background:${lit ? PALETTE.accent : 'transparent'}`,
        };
      }),
    },
  };
};

/** The mist that hides the change from the descent to the staircase; -1 when there is none. */
export const mistAt = (T: number): number =>
  T - TRAIL.descentStart >= LAST_STOP ? window01(T, TRAIL.mistStart, 2.2) : -1;
