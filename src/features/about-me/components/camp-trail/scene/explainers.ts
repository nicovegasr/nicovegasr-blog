import type { AboutMeCopy } from '@/features/about-me/copy';
import type { SkillAreaId } from '@/features/about-me/skills';
import { clamp01, px } from './motion';
import { PALETTE } from './scene-parts';

/**
 * The little diagram each skill area shows while the mascot stands at its station:
 * a result and a drawing that plays as `progress` goes from 0 to 1.
 */

/** A box of the drawing: its place and look (`s`), its text (`t`) and its kind of box (`k`, styled in TrailExplainer.astro). */
type Box = { readonly s: string; readonly t: string; readonly k: Kind };
/** `label`: centred small text; `card`: a label with a frame; `start`/`end` push the text to one side. */
type Kind = '' | 'label' | 'label start' | 'label end' | 'card';
export type Explainer = { readonly result: string; readonly caption: string; readonly items: readonly Box[] };
type Labels = AboutMeCopy['explainers'];

const box = (x: number, y: number, width: number, height: number, style = '', text = '', kind: Kind = ''): Box => ({
  s: `left:${px(x)};top:${px(y)};width:${px(width)};height:${px(height)};${style}`,
  t: text,
  k: kind,
});

/** Shorthands for the boxes that hold text. */
const label = (x: number, y: number, width: number, height: number, text: string, style = '') =>
  box(x, y, width, height, style, text, 'label');
const leftLabel = (x: number, y: number, width: number, height: number, text: string) =>
  box(x, y, width, height, '', text, 'label start');
const rightLabel = (x: number, y: number, width: number, height: number, text: string, style = '') =>
  box(x, y, width, height, style, text, 'label end');
const card = (x: number, y: number, width: number, height: number, text: string, style: string) =>
  box(x, y, width, height, style, text, 'card');

/** A background, with text that stays readable on the accent in both themes. */
const fill = (colour: string): string =>
  `background:${colour};color:${colour === PALETTE.accent ? PALETTE.onAccent : 'inherit'}`;

/** Batches of a million records fill up one after another. */
const backend = (progress: number, labels: Labels['backend']): Explainer => {
  const heights = [
    [5, 7, 6, 4],
    [6, 5, 7, 5],
    [4, 6, 5, 7],
    [7, 5, 6, 4],
    [5, 6, 4, 6],
    [6, 7, 5, 5],
  ];
  const current = Math.min(5, Math.floor(progress * 6.4));
  const items = heights.flatMap((column, batch) =>
    column.map((height, row) => {
      const colour = batch < current ? PALETTE.ink : batch === current ? PALETTE.accent : PALETTE.stone;
      return box(
        batch * 80 + row * 14,
        120 - height * 12,
        10,
        height * 12,
        `background:repeating-linear-gradient(to top,${colour} 0 10px,transparent 10px 12px)`,
      );
    }),
  );
  items.push(leftLabel(current * 80 - 8, 14, 110, 20, labels.batches));
  return { result: labels.result, caption: labels.caption, items };
};

/** A rolling update: each new pod starts before an old one leaves. */
const infrastructure = (progress: number, labels: Labels['infrastructure']): Explainer => {
  type Pod = 'hidden' | 'starting' | 'running' | 'leaving';
  const newPod = (startsAt: number): Pod =>
    progress < startsAt ? 'hidden' : progress < startsAt + 0.18 ? 'starting' : 'running';
  const oldPod = (leavesAt: number): Pod =>
    progress < leavesAt ? 'running' : progress < leavesAt + 0.1 ? 'leaving' : 'hidden';
  const items = [
    card(0, 44, 104, 34, 'Deployment', `background:${PALETTE.paper}`),
    box(104, 60, 20, 2, `background:${PALETTE.ink}`),
    box(122, 20, 2, 82, `background:${PALETTE.ink}`),
    box(124, 20, 20, 2, `background:${PALETTE.ink}`),
    box(124, 100, 20, 2, `background:${PALETTE.ink}`),
    card(144, 4, 120, 34, 'ReplicaSet v1', `background:${PALETTE.paper};opacity:${progress >= 0.9 ? 0.35 : 1}`),
    card(144, 84, 120, 34, 'ReplicaSet v2', `background:${PALETTE.paper}`),
  ];
  const pod = (x: number, y: number, state: Pod, fresh: boolean) => {
    if (state === 'hidden') return;
    const look =
      state === 'starting'
        ? `border:2px dashed ${PALETTE.ink};background:${PALETTE.paper}`
        : state === 'leaving'
          ? `border:2px solid ${PALETTE.ink};background:${PALETTE.stone};opacity:.5`
          : `border:2px solid ${PALETTE.ink};${fill(fresh ? PALETTE.accent : PALETTE.paper)}`;
    const text = state === 'starting' ? labels.starting : state === 'leaving' ? labels.leaving : 'pod';
    items.push(label(x, y, 90, 34, text, `border-radius:8px;${look}`));
  };
  pod(286, 4, oldPod(0.36), false);
  pod(386, 4, oldPod(0.74), false);
  pod(286, 84, newPod(0.1), true);
  pod(386, 84, newPod(0.48), true);
  return { result: labels.result, caption: labels.caption, items };
};

/** Logs travel to Graylog; one gets lost, and the fields are checked one by one. */
const observability = (progress: number, labels: Labels['observability']): Explainer => {
  const items = [
    card(0, 0, 96, 32, 'pod · app', `background:${PALETTE.paper}`),
    box(104, 15, 256, 2, `background:repeating-linear-gradient(90deg,${PALETTE.ink} 0 6px,transparent 6px 10px)`),
    label(160, -14, 140, 14, 'UDP · GELF'),
    card(368, 0, 112, 32, 'Graylog', fill(progress > 0.92 ? PALETTE.accent : PALETTE.paper)),
  ];
  [0, 0.12, 0.24].forEach((delay, index) => {
    const travel = clamp01((progress - delay) / 0.3);
    if (travel <= 0 || travel >= 1) return;
    const lost = index === 1 && travel > 0.5;
    items.push(
      label(
        104 + 250 * (lost ? 0.5 : travel),
        lost ? 8 + 30 * (travel - 0.5) : 8,
        16,
        16,
        lost ? '×' : '',
        `border-radius:50%;border:2px solid ${PALETTE.ink};background:${lost ? PALETTE.danger : PALETTE.accent};opacity:${lost ? (1 - (travel - 0.5) * 2).toFixed(2) : 1}`,
      ),
    );
  });
  const fields = ['version', 'host', 'level', '_trace_id', '_service', '_payload'];
  const checking = progress < 0.36 ? -1 : Math.min(5, Math.floor(((progress - 0.36) / 0.5) * 6));
  fields.forEach((field, index) => {
    const culprit = index === 5 && checking >= 5;
    const cleared = index < checking && !culprit;
    items.push(
      label(
        index * 80,
        64,
        76,
        28,
        field,
        `white-space:nowrap;border-radius:6px;border:2px solid ${index === checking || culprit ? PALETTE.ink : PALETTE.line};` +
          `color:${cleared ? PALETTE.muted : PALETTE.ink};text-decoration:${cleared ? 'line-through' : 'none'};` +
          fill(culprit ? PALETTE.accent : cleared ? PALETTE.sand : PALETTE.paper),
      ),
    );
  });
  if (checking >= 5) items.push(rightLabel(330, 98, 150, 18, labels.conflict));
  return { result: labels.result, caption: labels.caption, items };
};

/** Without an index every page is read; with one, three levels and the right page. */
const databases = (progress: number, labels: Labels['databases']): Explainer => {
  const page = (x: number, y: number, edge: string, fill: string) =>
    box(x, y, 13, 26, `border:1.5px solid ${edge};border-radius:2px;background:${fill}`);
  const scanned = Math.floor(clamp01(progress / 0.5) * 22);
  const indexed = Math.floor(clamp01((progress - 0.55) / 0.2) * 3);
  return {
    result: labels.result,
    caption: labels.caption,
    items: [
      leftLabel(0, 10, 90, 20, labels.withoutIndex),
      leftLabel(0, 72, 90, 20, labels.withIndex),
      ...Array.from({ length: 22 }, (_, index) =>
        page(96 + index * 17, 6, PALETTE.ink, index < scanned ? PALETTE.ink : PALETTE.paper),
      ),
      rightLabel(96, 36, 380, 16, scanned >= 22 ? labels.andSoOn : '', `color:${PALETTE.soft}`),
      ...Array.from({ length: 3 }, (_, index) =>
        page(96 + index * 17, 68, PALETTE.ink, index < indexed ? PALETTE.accent : PALETTE.paper),
      ),
      ...Array.from({ length: 18 }, (_, index) =>
        page(
          160 + index * 17,
          68,
          index === 11 ? PALETTE.ink : PALETTE.line,
          index === 11 && progress > 0.8 ? PALETTE.accent : PALETTE.paper,
        ),
      ),
    ],
  };
};

/** Two agents work from my rules at the same time; their work ends in my review. */
const ai = (progress: number, labels: Labels['ai']): Explainer => {
  const work = (y: number, count: number, pace: number) =>
    Array.from({ length: count }, (_, index) =>
      box(
        98 + index * 15.5,
        y,
        13,
        18,
        `border-radius:2px;background:${index < progress * pace ? PALETTE.ink : PALETTE.stone}`,
      ),
    );
  return {
    result: labels.result,
    caption: labels.caption,
    items: [
      label(0, 18, 86, 86, labels.myRules, `border-radius:10px;background:${PALETTE.ink};color:${PALETTE.paper}`),
      leftLabel(98, 18, 200, 16, 'Claude Code'),
      leftLabel(98, 64, 200, 16, 'Codex'),
      ...work(38, 18, 21),
      ...work(84, 14, 17),
      label(
        392,
        18,
        88,
        86,
        labels.myReview,
        `border-radius:10px;border:2px solid ${PALETTE.ink};${fill(progress > 0.9 ? PALETTE.accent : PALETTE.paper)}`,
      ),
    ],
  };
};

/** The first visit waits for every request; later visits reuse the cached answers. */
const frontend = (progress: number, labels: Labels['frontend']): Explainer => {
  const loaded = progress * 30;
  const rows = [
    { requests: 20, after: 0, colour: PALETTE.ink },
    { requests: 4, after: 20, colour: PALETTE.accent },
    { requests: 4, after: 24, colour: PALETTE.accent },
  ];
  return {
    result: labels.result,
    caption: labels.caption,
    items: rows.flatMap((row, index) => [
      leftLabel(0, 8 + index * 40, 110, 20, labels.visits[index] ?? ''),
      ...Array.from({ length: row.requests }, (_, request) =>
        box(
          118 + request * 18,
          4 + index * 40,
          15,
          28,
          `border-radius:2px;border:1.5px solid ${PALETTE.ink};background:${request < loaded - row.after ? row.colour : PALETTE.paper}`,
        ),
      ),
    ]),
  };
};

const EXPLAINERS: { [Id in SkillAreaId]: (progress: number, labels: Labels[Id]) => Explainer } = {
  backend,
  infrastructure,
  observability,
  databases,
  ai,
  frontend,
};

export const explainerFor = <Id extends SkillAreaId>(area: Id, progress: number, labels: Labels): Explainer =>
  EXPLAINERS[area](progress, labels[area]);
