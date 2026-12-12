import { clamp01, ease, fixed, glide, lerp, polyline, placeAlong, px, spriteCell, walkCell, window01 } from './motion';
import type { Point } from './motion';
import { REACTION, SPRITES, STANDING, mascotPose, type MascotPose } from './scene-parts';
import type { Bindings, TrailState } from './trail-state';

/** The camp: the postcard the page opens on, with the fire, the rain and the tent. */

const CAMPFIRE = { x: 712, y: 612 };
const TENT_DOOR: Point = [223, 628];
const AT_THE_FIRE = { x: 744, y: 540 };
/** Fire poses of the mascot, by how many times the fire has been stoked. */
const FIRE_POSES: readonly (readonly [stoked: number, cell: number])[] = [
  [8, 3],
  [7, 2],
  [5, 1],
  [2, 0],
];

/** Hero text, photo and scroll cue leave as the clouds come. */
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
  const feet: Point = [from.x + 64, from.y + 113];
  const path = polyline([feet, [feet[0] - 110, 676], [330, 676], [258, 648], TENT_DOOR]);
  const walkLength = path.total / RAIN.speed;
  const walked = path.total * glide(window01(rainTime, RAIN.walkFrom, walkLength));
  const place = placeAlong(path, walked);
  const arrived = rainTime - RAIN.walkFrom - walkLength;
  const base = { x: place.x - 64, y: place.y - 113, scale: lerp(1, 0.8, walked / path.total) };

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
  const at = { x: AT_THE_FIRE.x + Math.max(0, fire - 3) * 14, y: AT_THE_FIRE.y };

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

export const campScene = (state: TrailState, greeting: string): { bindings: Bindings; mascot: MascotPose } => {
  const { T, fire, raining, rainTime } = state;
  const atCamp = T < 5;
  const gone = T >= 5.15;
  const douse = raining ? clamp01(rainTime / 1.4) : 0;
  const fireScale = (1 + 0.22 * fire) * (1 - douse);
  const pokeScale = Math.max(1, fireScale);
  const leaving = heroLeaving(T);
  const { mascot, mask, door } = campMascot(state, greeting);
  const doorClosing = ease(door);

  return {
    mascot,
    bindings: {
      sceneA: `position:absolute;inset:0;opacity:${gone ? 0 : 1};visibility:${gone ? 'hidden' : 'visible'}`,
      heroText: `position:absolute;left:72px;top:92px;width:760px;opacity:${fixed(1 - leaving, 3)};transform:translateY(${px(-60 * leaving)})`,
      photo:
        'position:absolute;left:1000px;top:84px;width:196px;height:196px;border-radius:50%;object-fit:cover;' +
        `border:3px solid #0a0a0a;opacity:${fixed(1 - leaving, 3)};transform:translateY(${px(-60 * leaving)})`,
      projectsS: `position:absolute;left:958px;top:288px;width:280px;opacity:${fixed(1 - leaving, 3)};transform:translateY(${px(-60 * leaving)})`,
      smokeW: `position:absolute;inset:0;pointer-events:none;transition:opacity 2.5s;opacity:${raining && rainTime > 1.4 ? 0 : 1}`,
      fireS:
        'position:absolute;left:672px;top:556px;width:80px;height:72px;pointer-events:none;transform-origin:50% 92%;' +
        `transform:scale(${fixed(fireScale, 3)});opacity:${fixed(1 - douse * 0.9)}`,
      pokeS:
        `position:absolute;left:${px(CAMPFIRE.x - 40 * pokeScale)};top:${px(CAMPFIRE.y - 70 * pokeScale)};` +
        `width:${px(80 * pokeScale)};height:${px(76 * pokeScale)};border:0;background:transparent;` +
        `cursor:${raining ? 'default' : 'pointer'};border-radius:40%`,
      tentMaskS: `display:${mask && atCamp ? 'block' : 'none'}`,
      flapS: `opacity:${door > 0 && atCamp ? 1 : 0}`,
      flapL: `M224 549 L196 621 L${fixed(196 + 28 * doorClosing, 1)} 623 Z`,
      flapR: `M224 549 L251 623 L${fixed(251 - 27 * doorClosing, 1)} 623 Z`,
      zzzS: `opacity:${door >= 1 && atCamp ? 1 : 0}`,
      cueS: `opacity:${fixed(atCamp ? 1 - window01(T, 3.6, 0.35) : 0)}`,
      rainVisible: raining && T < 5.15,
      birds: [0, 1, 2, 3].map((index) => ({
        wrap: `position:absolute;left:0;top:${342 + index * 12 + (index % 2) * 8}px;animation:ct-fly ${10 + index * 2}s ${-index * 4.3}s linear infinite`,
        wing: `display:block;transform-origin:50% 50%;animation:ct-flap ${0.5 + index * 0.07}s ease-in-out infinite`,
      })),
      smoke: [0, 1, 2, 3, 4, 5, 6].map(
        (index) =>
          `position:absolute;left:${696 + (index % 3) * 8}px;top:${528 - (index % 2) * 6}px;` +
          `width:${26 + (index % 3) * 8}px;height:${22 + (index % 3) * 6}px;border-radius:50%;background:var(--camp-smoke);` +
          `border:2px solid var(--camp-smoke-edge);animation:ct-smoke 4.6s ${fixed(-index * 0.66)}s ease-out infinite`,
      ),
      sparks: [0, 1, 2, 3, 4].map(
        (index) =>
          `position:absolute;left:${30 + index * 5}px;top:${20 + (index % 2) * 8}px;width:4px;height:4px;` +
          `border-radius:50%;background:#ffd24a;animation:ct-spark ${fixed(1.1 + index * 0.17)}s ${fixed(-index * 0.3)}s ease-out infinite`,
      ),
    },
  };
};
