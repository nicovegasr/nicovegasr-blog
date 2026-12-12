import type { Milestone } from '@/features/about-me/components/camp-trail/trail-content';
import {
  clamp01,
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
  STAGE,
  STANDING,
  counter,
  mascotPose,
  yearCostume,
  type ScenePaint,
} from './scene-parts';
import { TRAIL } from './trail-timeline';

/** The staircase: switchbacks up the mountain, one signpost for each year of my journey. */

const PATH: readonly Point[] = [
  [150, 1302],
  [900, 1302],
  [1110, 1180],
  [810, 1070],
  [1110, 950],
  [810, 830],
  [1110, 710],
  [810, 590],
  [1110, 470],
  [960, 340],
];
const LINE = polyline(PATH);

/** The mountain's layout: its drawing is as tall as `height` (scenery/StaircaseLandscape.astro). */
const STAIRCASE = {
  height: 1500,
  /** The camera follows the mascot, keeping it this far from the top of the screen. */
  mascotOnScreen: 430,
  /** On the path the feet sit a little lower in the cell than on flat ground (FEET.y). */
  feetY: 116,
  /** A signpost stands on the outside of its bend: right of this x, it goes to the right. */
  rightSide: 1000,
  /** From the bend to the left of the signpost's box, on each side, and up to the top of the box. */
  toTheRight: 34,
  toTheLeft: 114,
  postTop: 92,
} as const;

/** The path points where the signposts stand, in order. */
const SIGNPOSTS = [2, 4, 6, 8];
const SPEED = 520;
const DWELL = 1.4;
/** After the last signpost, the text clears for the walk to the summit. */
const SUMMIT = 13.2;

type Stretch =
  | { readonly kind: 'walk'; readonly leg: number; readonly from: number; readonly to: number }
  | {
      readonly kind: 'stop';
      readonly post: number;
      readonly point: number;
      readonly from: number;
      readonly to: number;
    };

/** Constant speed along each leg, with a stop at each signpost. */
const SCHEDULE: readonly Stretch[] = (() => {
  const stretches: Stretch[] = [];
  let clock = 0;
  LINE.lengths.forEach((length, leg) => {
    const duration = length / SPEED;
    stretches.push({ kind: 'walk', leg, from: clock, to: clock + duration });
    clock += duration;
    const post = SIGNPOSTS.indexOf(leg + 1);
    if (post >= 0) {
      stretches.push({ kind: 'stop', post, point: leg + 1, from: clock, to: clock + DWELL });
      clock += DWELL;
    }
  });
  return stretches;
})();

const SCENERY = {
  pinesC: (
    [
      [120, 1296, 64],
      [170, 1300, 48],
      [400, 1296, 70],
      [450, 1300, 52],
      [660, 1290, 56],
      [1240, 1290, 66],
      [900, 1010, 46],
      [940, 1020, 36],
    ] as const
  )
    .map(([x, base, height]) => pinePath(x, base, height))
    .join(' '),
  trailC: pathThrough(PATH),
  lenC: Math.round(LINE.total),
  rocksC: rocksPath([
    [720, 1220],
    [1210, 1090],
    [1220, 850],
    [920, 770],
    [1210, 630],
    [930, 520],
    [1190, 410],
    [600, 1260],
  ]),
  /** A rung every 30 px across the climb (not along the flat start). */
  stepsC: LINE.lengths
    .slice(1)
    .flatMap((length, index) => {
      const [x0, y0] = pointAt(PATH, index + 1);
      const [x1, y1] = pointAt(PATH, index + 2);
      const along = [(x1 - x0) / length, (y1 - y0) / length] as const;
      return Array.from({ length: Math.max(0, Math.floor(length / 30) - 1) }, (_, rung) => {
        const x = x0 + along[0] * (rung + 1) * 30;
        const y = y0 + along[1] * (rung + 1) * 30;
        return `M${Math.round(x - along[1] * 13)} ${Math.round(y + along[0] * 13)} L${Math.round(x + along[1] * 13)} ${Math.round(y - along[0] * 13)}`;
      });
    })
    .join(' '),
};

type Climb = {
  x: number;
  y: number;
  travelled: number;
  walking: boolean;
  face: 1 | -1;
  stop: number;
  stopTime: number;
  reached: number;
};

const climbAt = (time: number): Climb => {
  const [lastX, lastY] = pointAt(PATH, PATH.length - 1);
  const stretch = SCHEDULE.find((candidate) => time < candidate.to);
  if (stretch === undefined) {
    return {
      x: lastX,
      y: lastY,
      travelled: LINE.total,
      walking: false,
      face: 1,
      stop: -1,
      stopTime: 0,
      reached: SIGNPOSTS.length - 1,
    };
  }
  const progress = (time - stretch.from) / (stretch.to - stretch.from);
  if (stretch.kind === 'stop') {
    const [x, y] = pointAt(PATH, stretch.point);
    return {
      x,
      y,
      travelled: LINE.offsets[stretch.point] ?? 0,
      walking: false,
      face: 1,
      stop: stretch.post,
      stopTime: progress,
      reached: stretch.post,
    };
  }
  const [fromX, fromY] = pointAt(PATH, stretch.leg);
  const [toX, toY] = pointAt(PATH, stretch.leg + 1);
  const passed = SIGNPOSTS.filter((point) => stretch.leg + 1 > point).length - 1;
  return {
    x: fromX + (toX - fromX) * progress,
    y: fromY + (toY - fromY) * progress,
    travelled: (LINE.offsets[stretch.leg] ?? 0) + (LINE.lengths[stretch.leg] ?? 0) * progress,
    walking: true,
    face: toX < fromX ? -1 : 1,
    stop: -1,
    stopTime: 0,
    reached: time < 0.0001 ? -1 : passed,
  };
};

const coins = (climb: Climb, camera: number): readonly string[] => {
  if (climb.stop < 0 || climb.stopTime >= 0.6) return [];
  const burst = climb.stopTime / 0.6;
  return Array.from({ length: 8 }, (_, index) => {
    const angle = Math.PI * (0.15 + (0.7 * index) / 7);
    const x = climb.x - 6 + Math.cos(angle) * 70 * burst;
    const y = climb.y - camera - 120 - Math.sin(angle) * 90 * burst + 160 * burst * burst;
    return `left:${px(x)};top:${px(y)};opacity:${fixed(1 - burst * burst)}`;
  });
};

export const staircaseScene = (T: number, milestones: readonly Milestone[], title: string): ScenePaint => {
  const time = Math.max(0, T - TRAIL.staircaseStart);
  const climb = climbAt(time);
  const camera = Math.max(0, Math.min(STAIRCASE.height - STAGE.height, climb.y - STAIRCASE.mascotOnScreen));
  const reached = milestones[climb.reached];
  const stopped = milestones[climb.stop];
  const atSummit = time > SUMMIT;

  return {
    mascot: mascotPose({
      x: climb.x - FEET.x,
      y: climb.y - camera - STAIRCASE.feetY,
      face: climb.walking ? climb.face : 1,
      ...(reached === undefined ? {} : { sheet: yearCostume(reached.year) }),
      cell: climb.walking ? walkCell(T / 0.13) : spriteCell(STANDING),
      ...(stopped === undefined ? {} : { emote: stopped.year, emoteScale: window01(climb.stopTime, 0.1, 0.15) }),
      visible: window01(time, 0.2, 0.4),
    }),
    panel: atSummit
      ? {
          ...EMPTY_PANEL,
          section: title,
          counter: counter(milestones.length, milestones.length),
          enter: window01(time, SUMMIT, 0.4),
        }
      : reached === undefined
        ? { ...EMPTY_PANEL, section: title, counter: counter(0, milestones.length), enter: window01(time, 0.3, 0.5) }
        : {
            section: title,
            counter: counter(climb.reached + 1, milestones.length),
            year: reached.year,
            title: reached.title,
            detail: reached.detail,
            enter: climb.stop === climb.reached ? clamp01(climb.stopTime / 0.25) : 1,
            ...(reached.organization === undefined ? {} : { organization: reached.organization }),
            ...(reached.document === undefined ? {} : { document: reached.document }),
          },
    bindings: {
      ...SCENERY,
      sceneC: `visibility:${T >= TRAIL.staircaseStart && T < TRAIL.moorStart ? 'visible' : 'hidden'}`,
      worldC: `transform:translateY(${px(-camera)})`,
      offC: Math.round(LINE.total - climb.travelled),
      coins: coins(climb, camera),
      posts: milestones.map((milestone, index) => {
        const [x, y] = pointAt(PATH, SIGNPOSTS[index] ?? 0);
        const lit = climb.reached >= index;
        return {
          y: milestone.year,
          logo: milestone.organization?.logo ?? '',
          box: `left:${x > STAIRCASE.rightSide ? x + STAIRCASE.toTheRight : x - STAIRCASE.toTheLeft}px;top:${y - STAIRCASE.postTop}px`,
          glow: `opacity:${lit ? 1 : 0}`,
          sign: `color:${lit ? PALETTE.onAccent : PALETTE.ink};background:${lit ? PALETTE.accent : 'var(--camp-sign)'}`,
        };
      }),
    },
  };
};
