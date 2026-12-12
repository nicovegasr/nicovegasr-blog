import { clamp01, ease, fixed, glide, lerp, polyline, placeAlong, px, spriteCell, walkCell, window01 } from './motion';
import type { Point } from './motion';
import { FEET, REACTION, SPRITES, STANDING, mascotPose, type MascotPose } from './scene-parts';
import type { Bindings, TrailState } from './trail-state';
import { TRAIL, sceneAt } from './trail-timeline';

/** The camp: the postcard the page opens on, with the fire, the rain and the tent. */

/** Where things stand in the camp picture. */
const CAMP = {
  /** The fire: the poke target grows around this point (scenery/CampLandscape.astro draws the flames on its x). */
  fire: { x: 712, y: 612 },
  /** The mascot's cell beside the fire; each stoke past the third moves it `stokeStep` further from the flames. */
  atTheFire: { x: 744, y: 540 },
  stokeStep: 14,
  /** Under the rain: down to the front of the fire (y 676), along it and up to the tent's door. */
  frontOfFire: 676,
  toTheTent: [
    [330, 676],
    [258, 648],
    [223, 628],
  ] as readonly Point[],
  /** The tent's flaps: their top, the bottom corners they close from and the doorstep they close along. */
  flapTop: [224, 549] as Point,
  flapLeft: [196, 621] as Point,
  flapRight: [251, 623] as Point,
  doorstep: 623,
} as const;

/** Fire poses of the mascot, by how many times the fire has been stoked. */
const FIRE_POSES: readonly (readonly [stoked: number, cell: number])[] = [
  [8, 3],
  [7, 2],
  [5, 1],
  [2, 0],
];

/** The hero text, the portrait and its links leave as the clouds come (the scroll cue fades on its own, a little earlier). */
const heroLeaving = (T: number) => window01(T, 3.7, 0.5);

/**
 * Under the rain the mascot turns, walks to the tent, crawls in and the door closes behind it.
 * Times are seconds of rain.
 */
const RAIN = {
  turn: 0.7,
  walkFrom: 1,
  speed: 175,
  crawl: 0.32,
  inside: 0.6,
  lieDown: 0.85,
  asleep: 2,
};

type TentScene = { readonly mascot: MascotPose; readonly mask: boolean; readonly door: number };

const toTheTent = (from: { x: number; y: number }, rainTime: number): TentScene => {
  const feet: Point = [from.x + FEET.x, from.y + FEET.y];
  const path = polyline([feet, [feet[0] - 110, CAMP.frontOfFire], ...CAMP.toTheTent]);
  const walkLength = path.total / RAIN.speed;
  const walked = path.total * glide(window01(rainTime, RAIN.walkFrom, walkLength));
  const place = placeAlong(path, walked);
  const arrived = rainTime - RAIN.walkFrom - walkLength;
  const base = { x: place.x - FEET.x, y: place.y - FEET.y, scale: lerp(1, 0.8, walked / path.total) };

  if (rainTime < RAIN.walkFrom) {
    return {
      mascot: mascotPose({
        ...base,
        sheet: SPRITES.fire,
        cell: spriteCell(4),
        next: {
          sheet: SPRITES.walk,
          cell: spriteCell(STANDING),
          face: -1,
          mix: ease(window01(rainTime, RAIN.turn, 0.3)),
        },
      }),
      mask: false,
      door: 0,
    };
  }
  if (arrived < 0) {
    return {
      mascot: mascotPose({ ...base, face: -1, cell: walkCell(walked / 20) }),
      mask: false,
      door: 0,
    };
  }

  const crawl = ease(window01(arrived, RAIN.inside, RAIN.asleep - RAIN.inside));
  const settled = {
    x: base.x - 24 * crawl,
    y: base.y - 6 * crawl,
    scale: 0.8 * (1 - 0.12 * crawl),
    dim: 1 - 0.55 * window01(crawl, 0.25, 0.75),
    visible: 1 - window01(arrived, RAIN.asleep + 0.15, 0.45),
  };
  const tent = (cell: number) => ({ sheet: SPRITES.tent, cell: spriteCell(cell), face: 1 as const });
  let pose: Partial<MascotPose>;
  if (arrived < RAIN.crawl) {
    pose = {
      face: -1,
      cell: spriteCell(STANDING),
      next: { ...tent(1), mix: ease(arrived / RAIN.crawl) },
    };
  } else if (arrived < RAIN.inside) {
    pose = tent(1);
  } else if (arrived < RAIN.lieDown) {
    pose = { ...tent(1), next: { ...tent(2), mix: ease(window01(arrived, RAIN.inside, RAIN.lieDown - RAIN.inside)) } };
  } else {
    pose = {
      ...tent(2),
      ...(arrived >= RAIN.asleep ? { next: { ...tent(3), mix: ease(window01(arrived, RAIN.asleep, 0.3)) } } : {}),
    };
  }
  return {
    mascot: mascotPose({ ...settled, ...pose }),
    mask: arrived >= 0.12,
    door: window01(arrived, RAIN.asleep + 0.35, 0.75),
  };
};

const campMascot = (state: TrailState, greeting: string): TentScene => {
  const { T, fire, raining, rainTime } = state;
  const greetingScale = window01(state.clock, 0.8, 0.25) * (1 - window01(T, 3.6, 0.3));
  const firePose = raining && rainTime < RAIN.turn ? 4 : FIRE_POSES.find(([stoked]) => fire >= stoked)?.[1];
  const at = { x: CAMP.atTheFire.x + Math.max(0, fire - 3) * CAMP.stokeStep, y: CAMP.atTheFire.y };

  if (raining && rainTime >= RAIN.turn) return toTheTent(at, rainTime);
  return {
    mascot: mascotPose({
      ...at,
      ...(firePose === undefined
        ? { sheet: SPRITES.reactions, cell: spriteCell(REACTION.welcoming), emote: greeting, emoteScale: greetingScale }
        : { sheet: SPRITES.fire, cell: spriteCell(firePose) }),
    }),
    mask: false,
    door: 0,
  };
};

/** A flap of the tent's door, from its top to its corner, closing `closed` px towards the middle. */
const flap = ([cornerX, cornerY]: Point, closed: number): string => {
  const [topX, topY] = CAMP.flapTop;
  return `M${topX} ${topY} L${cornerX} ${cornerY} L${fixed(cornerX + closed, 1)} ${CAMP.doorstep} Z`;
};

export const campScene = (state: TrailState, greeting: string): { bindings: Bindings; mascot: MascotPose } => {
  const { T, fire, raining, rainTime } = state;
  const atCamp = sceneAt(T) === 'camp';
  const gone = T >= TRAIL.campEnd;
  const douse = raining ? clamp01(rainTime / 1.4) : 0;
  const fireScale = (1 + 0.22 * fire) * (1 - douse);
  const pokeScale = Math.max(1, fireScale);
  const leaving = heroLeaving(T);
  const { mascot, mask, door } = campMascot(state, greeting);
  const doorClosing = ease(door);

  return {
    mascot,
    bindings: {
      sceneA: `opacity:${gone ? 0 : 1};visibility:${gone ? 'hidden' : 'visible'}`,
      // The hero text, the portrait and its links leave together.
      heroS: `opacity:${fixed(1 - leaving, 3)};transform:translateY(${px(-60 * leaving)})`,
      smokeW: `opacity:${raining && rainTime > 1.4 ? 0 : 1}`,
      fireS: `transform:scale(${fixed(fireScale, 3)});opacity:${fixed(1 - douse * 0.9)}`,
      pokeS:
        `left:${px(CAMP.fire.x - 40 * pokeScale)};top:${px(CAMP.fire.y - 70 * pokeScale)};` +
        `width:${px(80 * pokeScale)};height:${px(76 * pokeScale)};cursor:${raining ? 'default' : 'pointer'}`,
      tentMaskS: `display:${mask && atCamp ? 'block' : 'none'}`,
      flapS: `opacity:${door > 0 && atCamp ? 1 : 0}`,
      flapL: flap(CAMP.flapLeft, 28 * doorClosing),
      flapR: flap(CAMP.flapRight, -27 * doorClosing),
      zzzS: `opacity:${door >= 1 && atCamp ? 1 : 0}`,
      cueS: `opacity:${fixed(atCamp ? 1 - window01(T, 3.6, 0.35) : 0)}`,
      rainVisible: raining && !gone,
    },
  };
};
