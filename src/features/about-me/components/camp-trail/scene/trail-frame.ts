import type { TrailContent } from '@/features/about-me/components/camp-trail/trail-content';
import { campScene } from './camp-scene';
import { campWildlife } from './camp-wildlife';
import { descentScene } from './descent-scene';
import { clamp01, fixed, px } from './motion';
import { moorScene } from './moor-scene';
import { EMPTY_PANEL, PALETTE, type MascotPose, type Panel, type ScenePaint } from './scene-parts';
import { staircaseScene } from './staircase-scene';
import type { Bindings, TrailState } from './trail-state';
import { achievementBindings } from './achievements';
import { mapStage, sceneAt, trailLength } from './trail-timeline';
import { weather } from './weather';

/** One frame of the trail: every value the page paints, for the reader's position and the camp's state. */

export type TrailActions = {
  readonly stokeFire: () => void;
  readonly throwStoneAt: (bush: number) => void;
  readonly toggleDesk: () => void;
};

const sprite = (sheet: string, cell: string, face: number, opacity: number) =>
  `position:absolute;left:0;top:0;width:128px;height:128px;transform-origin:50% 88%;transform:scaleX(${face});` +
  `background-image:url(${sheet});background-size:384px 256px;background-position:${cell};opacity:${fixed(opacity, 3)}`;

const mascotBindings = (pose: MascotPose): Bindings => ({
  mascot:
    `position:absolute;left:${px(pose.x)};top:${px(pose.y)};width:128px;height:128px;transform-origin:50% 88%;` +
    `transform:scale(${pose.scale});filter:brightness(${fixed(pose.dim)});opacity:${fixed(pose.visible)}`,
  sprite: sprite(pose.sheet, pose.cell, pose.face, pose.next === undefined ? 1 : 1 - pose.next.mix),
  sprite2:
    pose.next === undefined ? 'display:none' : sprite(pose.next.sheet, pose.next.cell, pose.next.face, pose.next.mix),
  emote: pose.emote,
  emoteS: `transform:translateX(-50%) scale(${fixed(pose.emoteScale < 1 ? pose.emoteScale * 1.12 : 1)})`,
});

const panelBindings = (panel: Panel, scene: ReturnType<typeof sceneAt>): Bindings => {
  const enter = panel.enter;
  const fade = fixed(clamp01(enter * 1.3 - 0.3));
  const mark = panel.title === '' ? 0 : Math.round(clamp01((enter - 0.3) / 0.7) * 100);
  const contact = panel.contact ?? 0;
  return {
    panel: `opacity:${scene === 'camp' ? 0 : 1}`,
    section: panel.section,
    counter: panel.counter,
    title: panel.title,
    detail: panel.detail,
    year: panel.year ?? '',
    showYear: panel.year !== undefined,
    showDoc: panel.document !== undefined,
    docUrl: panel.document?.url ?? '',
    docLabel: panel.document === undefined ? '' : `${panel.document.label} →`,
    docS: `opacity:${fade}`,
    showOrg: panel.organization !== undefined,
    orgWeb: panel.organization?.url ?? '',
    orgLogo: panel.organization?.logo ?? '',
    orgName: panel.organization?.name ?? '',
    orgS: `opacity:${fade}`,
    showTags: panel.tags !== undefined,
    tags: (panel.tags ?? []).map((tag, index) => ({
      n: tag.name,
      s: `${tag.aside ? `background:${PALETTE.accent};color:${PALETTE.onAccent};border-color:${PALETTE.accent}` : `background:${PALETTE.paper}`};opacity:${fixed(clamp01(enter * 3 - index * 0.25))}`,
    })),
    showHire: panel.contact !== undefined,
    hireS: `opacity:${fixed(contact)};transform:translateY(${px(16 * (1 - contact))})`,
    titleS:
      `font-size:${scene === 'staircase' || scene === 'moor' ? 40 : 52}px;` +
      `opacity:${fixed(enter)};transform:translateY(${px((1 - enter) * 18)})`,
    markS: `background-size:${mark}% 100%`,
    detailS: `opacity:${fade}`,
  };
};

const mapBindings = (T: number, stages: readonly string[], length: number): Bindings => {
  const reached = mapStage(T);
  return {
    mapS: `opacity:${reached < 0 ? 0 : 1}`,
    mapFill: `width:${px(600 * clamp01(T / length))}`,
    stages: stages.map((name, index) => ({
      name,
      dot: `left:${index * 140 + 20}px;background:${index <= reached ? PALETTE.accent : PALETTE.paper}`,
      label: `left:${index * 140 + 26}px;color:${index === reached ? PALETTE.ink : PALETTE.muted}`,
    })),
  };
};

export const trailFrame = (
  state: TrailState,
  content: TrailContent,
  greeting: string,
  actions: TrailActions,
): Bindings => {
  const T = state.T;
  const scene = sceneAt(T);
  const camp = campScene(state, greeting);
  const parts: Record<Exclude<ReturnType<typeof sceneAt>, 'camp'>, ScenePaint> = {
    descent: descentScene(T, content.contributions, content.titles.contributions),
    staircase: staircaseScene(T, content.milestones, content.titles.timeline),
    moor: moorScene(T, content.skills, content.titles, content.explainers, content.hasGitHub, { down: state.deskDown }),
  };
  const current = scene === 'camp' ? { mascot: camp.mascot, panel: EMPTY_PANEL } : parts[scene];

  return {
    ...camp.bindings,
    ...campWildlife(state),
    ...parts.descent.bindings,
    ...parts.staircase.bindings,
    ...parts.moor.bindings,
    ...weather(T, state.raining),
    ...mascotBindings(current.mascot),
    ...panelBindings(current.panel, scene),
    ...mapBindings(T, content.stages, trailLength(content.hasGitHub)),
    ...achievementBindings(state.achievements),
    poke: () => actions.stokeFire(),
    hit0: () => actions.throwStoneAt(0),
    hit1: () => actions.throwStoneAt(1),
    desk: () => actions.toggleDesk(),
  };
};
