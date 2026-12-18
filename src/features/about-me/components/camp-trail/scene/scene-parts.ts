import type { Bindings } from './trail-state';

const CAMP_IMAGES = '/images/camp';

/** The scene is drawn at this size and scaled to fit the screen (camp-trail.ts). */
export const STAGE = { width: 1280, height: 720 } as const;

/** From the top left of the mascot's 128 px cell to the point between its feet. */
export const FEET = { x: 64, y: 113 } as const;

export const SPRITES = {
  walk: `${CAMP_IMAGES}/nico-walk.webp`,
  reactions: `${CAMP_IMAGES}/nico-reactions.webp`,
  fire: `${CAMP_IMAGES}/nico-fuego.webp`,
  tent: `${CAMP_IMAGES}/nico-tienda.webp`,
  moose: `${CAMP_IMAGES}/alce.webp`,
  wolf: `${CAMP_IMAGES}/lobo.webp`,
  desk: `${CAMP_IMAGES}/nico-escritorio.webp`,
  /** Walking in the rain under a yellow umbrella; same cells as the walk sheet, the last one with it closed. */
  umbrella: `${CAMP_IMAGES}/nico-paraguas.webp`,
  /** Knocked out of the tent: grumpy, crawling, stretching, pouring, drinking and awake. */
  coffee: `${CAMP_IMAGES}/nico-cafe.webp`,
} as const;

const SKILL_COSTUMES = {
  backend: 'backend',
  infrastructure: 'infra',
  observability: 'observa',
  databases: 'datos',
  ai: 'ia',
  frontend: 'frontend',
} as const;

export const skillCostume = (area: keyof typeof SKILL_COSTUMES): string =>
  `${CAMP_IMAGES}/nico-${SKILL_COSTUMES[area]}.webp`;

/** Each year of the journey has its own look. */
export const yearCostume = (year: string): string => `${CAMP_IMAGES}/nico-${year}.webp`;

/** Cells of the reactions sheet. */
export const REACTION = {
  ready: 0,
  surprised: 1,
  thinking: 3,
  pointing: 4,
  /** Arms open: hello and goodbye. */
  welcoming: 5,
} as const;

/** The standing cell of the walk sheet, facing the reader. */
export const STANDING = 3;

/** The scene colours: CSS variables, so the dark theme turns the trail into night (see CampTrail.astro). */
export const PALETTE = {
  ink: 'var(--camp-ink)',
  paper: 'var(--camp-card)',
  accent: 'var(--camp-accent)',
  onAccent: 'var(--camp-on-accent)',
  soft: 'var(--camp-soft)',
  muted: 'var(--camp-muted)',
  stone: 'var(--camp-stone)',
  sand: 'var(--camp-sand)',
  line: 'var(--camp-line)',
  danger: '#ff7a59',
} as const;

/** The mascot, wherever it is: one sprite and, while it changes pose, a second one fading in on top. */
export type MascotPose = {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly sheet: string;
  readonly cell: string;
  readonly face: 1 | -1;
  readonly emote: string;
  readonly emoteScale: number;
  readonly visible: number;
  readonly dim: number;
  readonly next?: { readonly sheet: string; readonly cell: string; readonly face: 1 | -1; readonly mix: number };
};

export const mascotPose = (pose: Partial<MascotPose> & Pick<MascotPose, 'x' | 'y'>): MascotPose => ({
  scale: 1,
  sheet: SPRITES.walk,
  cell: '0 -128px',
  face: 1,
  emote: '',
  emoteScale: 0,
  visible: 1,
  dim: 1,
  ...pose,
});

/** The text panel on the left: which part of the trail, where in it, and what it says. */
export type Panel = {
  readonly section: string;
  readonly counter: string;
  readonly title: string;
  readonly detail: string;
  /** How far the current text has come in, from 0 to 1. */
  readonly enter: number;
  readonly year?: string;
  readonly organization?: { readonly name: string; readonly url: string; readonly logo: string };
  readonly document?: { readonly label: string; readonly url: string };
  readonly tags?: readonly { readonly name: string; readonly aside: boolean }[];
  readonly contact?: number;
};

export const EMPTY_PANEL: Panel = { section: '', counter: '', title: '', detail: '', enter: 1 };

/** «03 / 05» */
export const counter = (reached: number, total: number): string =>
  `${String(reached).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

/** What one part of the trail paints this frame. */
export type ScenePaint = {
  readonly bindings: Bindings;
  readonly mascot: MascotPose;
  readonly panel: Panel;
};
