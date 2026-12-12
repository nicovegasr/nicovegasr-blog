import type { AboutMeCopy } from '@/features/about-me/copy';
import type { SkillArea } from '@/features/about-me/skills';
import { ease, fixed, lerp, px, spriteCell, walkCell, window01 } from './motion';
import { NO_DESK, deskBindings, deskPose } from './desk';
import { explainerFor } from './explainers';
import {
  EMPTY_PANEL,
  REACTION,
  PALETTE,
  SPRITES,
  STANDING,
  counter,
  mascotPose,
  skillCostume,
  type Panel,
  type ScenePaint,
} from './scene-parts';
import { MOOR, TRAIL, githubStart, moorStationsEnd } from './trail-timeline';

/** The moor: a walk past one signpost per skill area, the contact card and, at the end, GitHub. */

type Titles = {
  readonly skills: string;
  readonly arrival: string;
  readonly githubSection: string;
  readonly githubTitle: string;
};

type Stroll = { x: number; walking: boolean; station: number; stop: number; stopTime: number };

const strollAt = (time: number, hasGitHub: boolean): Stroll & { towardsGitHub: number } => {
  const stations = MOOR.stations;
  const last = stations.length - 1;
  const at = (index: number) => stations[Math.min(Math.max(index, 0), last)] ?? 0;
  const end = moorStationsEnd();
  let stroll: Stroll;
  if (time < MOOR.walk) {
    stroll = { x: lerp(-60, at(0), time / MOOR.walk), walking: true, station: -1, stop: -1, stopTime: 0 };
  } else {
    const since = time - MOOR.walk;
    const station = Math.min(last, Math.floor(since / (MOOR.dwell + MOOR.walk)));
    const onStation = since - station * (MOOR.dwell + MOOR.walk);
    stroll =
      onStation < MOOR.dwell || station === last
        ? { x: at(station), walking: false, station, stop: station, stopTime: onStation }
        : {
            x: lerp(at(station), at(station + 1), ease((onStation - MOOR.dwell) / MOOR.walk)),
            walking: true,
            station,
            stop: -1,
            stopTime: 0,
          };
  }
  if (time > end) {
    stroll = {
      ...stroll,
      x: at(last) + Math.min(1, (time - end) / MOOR.contactWalk) * MOOR.toContact,
      walking: time < end + MOOR.contactWalk,
      stop: -1,
    };
  }
  const towardsGitHub = hasGitHub && time > githubStart() ? ease(window01(time, githubStart(), MOOR.githubWalk)) : 0;
  if (towardsGitHub > 0) {
    stroll = {
      ...stroll,
      x: lerp(at(last) + MOOR.toContact, MOOR.githubX, towardsGitHub),
      walking: time < githubStart() + MOOR.githubWalk,
    };
  }
  return { ...stroll, towardsGitHub };
};

const panelAt = (
  time: number,
  stroll: Stroll,
  skills: readonly SkillArea[],
  titles: Titles,
  hasGitHub: boolean,
): Panel => {
  const end = moorStationsEnd();
  if (hasGitHub && time > githubStart() + 1.6) {
    return {
      ...EMPTY_PANEL,
      section: titles.githubSection,
      title: titles.githubTitle,
      enter: window01(time, githubStart() + 1.6, 0.4),
    };
  }
  if (time > end + MOOR.contactWalk) {
    const contact = window01(time, end + 1.6, 0.5) * (hasGitHub ? 1 - window01(time, githubStart(), 0.4) : 1);
    return {
      ...EMPTY_PANEL,
      section: titles.skills,
      title: titles.arrival,
      enter: window01(time, end + MOOR.contactWalk, 0.4),
      ...(time > end + 1.6 && !(hasGitHub && time > githubStart() + 0.5) ? { contact } : {}),
    };
  }
  const area = skills[stroll.station];
  if (area === undefined)
    return {
      ...EMPTY_PANEL,
      section: titles.skills,
      counter: counter(0, skills.length),
      enter: window01(time, 0, 0.4),
    };
  const enter = window01(time - MOOR.walk - stroll.station * (MOOR.dwell + MOOR.walk), 0, 0.3);
  return {
    section: titles.skills,
    counter: counter(stroll.station + 1, skills.length),
    title: area.title,
    detail: area.summary,
    enter,
    tags: [
      ...area.technologies.map((name) => ({ name, aside: false })),
      ...(area.asideTag === undefined ? [] : [{ name: area.asideTag, aside: true }]),
    ],
  };
};

export const moorScene = (
  T: number,
  skills: readonly SkillArea[],
  titles: Titles,
  explainers: AboutMeCopy['explainers'],
  hasGitHub: boolean,
  desk: { readonly down: boolean } = { down: false },
): ScenePaint => {
  const time = Math.max(0, T - TRAIL.moorWalkStart);
  const stroll = strollAt(time, hasGitHub);
  const worldWidth = hasGitHub ? MOOR.widthWithGitHub : MOOR.width;
  const camera = Math.max(0, Math.min(worldWidth - 1280, stroll.x - lerp(820, 420, stroll.towardsGitHub)));
  const area = skills[stroll.station];
  const stop = skills[stroll.stop];
  const arrived = time > moorStationsEnd() + MOOR.contactWalk && !stroll.walking;
  const explainer =
    stop === undefined ? undefined : explainerFor(stop.id, window01(stroll.stopTime, 0.35, 3.2), explainers);
  const card =
    stop === undefined ? 0 : window01(stroll.stopTime, 0, 0.3) * (1 - window01(stroll.stopTime, MOOR.dwell - 0.3, 0.3));
  const board = window01(time, githubStart() + 1.4, 0.5);
  const atDesk = hasGitHub ? deskPose(time, desk.down) : undefined;

  return {
    mascot: mascotPose({
      x: stroll.x - camera - 64,
      y: 590 - 113,
      scale: 1.2,
      face: atDesk?.face ?? 1,
      sheet:
        atDesk !== undefined
          ? SPRITES.desk
          : arrived
            ? SPRITES.reactions
            : area === undefined
              ? SPRITES.walk
              : skillCostume(area.id),
      cell:
        atDesk !== undefined
          ? atDesk.cell
          : arrived
            ? spriteCell(REACTION.welcoming)
            : stroll.walking
              ? walkCell(T / 0.13)
              : spriteCell(stroll.stop >= 0 && stroll.stopTime < 1.2 ? REACTION.welcoming : STANDING),
      visible: window01(time, 0, 0.3),
    }),
    panel: panelAt(time, stroll, skills, titles, hasGitHub),
    bindings: {
      ...(hasGitHub ? deskBindings({ time, down: desk.down, camera }) : NO_DESK),
      sceneD: `position:absolute;inset:0;background:${PALETTE.sky};opacity:${fixed(window01(T, TRAIL.moorStart, 0.4), 3)};visibility:${T >= TRAIL.moorStart ? 'visible' : 'hidden'}`,
      worldD: `position:absolute;left:0;top:0;width:${worldWidth}px;height:720px;transform:translateX(${px(-camera)})`,
      postsD: skills.map((skill, index) => ({
        n: skill.title,
        box: `position:absolute;left:${(MOOR.stations[index] ?? 0) + 70}px;top:468px;width:150px;height:130px`,
        sign:
          'position:absolute;left:0;top:0;padding:6px 12px;border:2px solid var(--camp-edge);border-radius:5px;' +
          `font:700 15px var(--font-family-display);white-space:nowrap;color:${index === stroll.station ? PALETTE.onAccent : PALETTE.ink};background:${index === stroll.station ? PALETTE.accent : PALETTE.paper}`,
      })),
      explOn: explainer !== undefined,
      cardStrong: explainer?.result ?? '',
      cardCap: explainer?.caption ?? '',
      cardItems: explainer?.items ?? [],
      cardS: `opacity:${fixed(card)};transform:translateY(${px(10 * (1 - card))})`,
      ghBoardS:
        hasGitHub && T >= TRAIL.moorStart && time > githubStart() + 1.4
          ? `display:block;left:${px(MOOR.githubX + MOOR.boardOffset - camera)};opacity:${fixed(board)};` +
            `transform:translateY(${px(12 * (1 - board))});--reveal:${fixed(window01(time, githubStart() + 2, 2.6), 3)}`
          : 'display:none',
    },
  };
};
