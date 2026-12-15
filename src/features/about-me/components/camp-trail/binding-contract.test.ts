import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { aboutMeCopy } from '@/features/about-me/copy';
import { findContributions } from '@/features/about-me/contributions';
import { findSkillAreas } from '@/features/about-me/skills';
import type { TimelineEntry } from '@/features/about-me/timeline-entry';
import { LOCALES } from '@/i18n/locale';
import { buildTrailContent } from './trail-content';
import { trailFrame } from './scene/trail-frame';
import { advance, initialTrailState, stokeFire, throwStoneAt, toggleDesk, type Bindings } from './scene/trail-state';
import { trailLength } from './scene/trail-timeline';

/**
 * The markup and the frame meet only by name (see binder.ts): a misspelt or renamed key paints nothing
 * and fails nowhere. This reads every binding of the components and checks it against the frames.
 */

const here = fileURLToPath(new URL('.', import.meta.url));
/** The trail's components, and the GitHub board it shows on the stage. */
const sources = [
  ...['', 'scenery/'].flatMap((folder) =>
    readdirSync(here + folder)
      .filter((file) => file.endsWith('.astro'))
      .map((file) => folder + file),
  ),
  '../../github-activity/GitHubBoard.astro',
].map((file) => ({ file, text: readFileSync(here + file, 'utf8') }));

/** A bound name; `${…}` in the markup stands for any value. */
type Use = {
  readonly file: string;
  readonly path: string;
  readonly list?: string;
  readonly alias?: string;
  readonly event?: boolean;
};

/** `data-s="key"`, `data-s={`key${…}`}` or `data-s={condition ? 'key' : undefined}`. */
const ATTRIBUTE = /data-(s|t|if|a|on)=(?:"([^"]*)"|\{`([^`]*)`\}|\{[^}?]*\?\s*'([^']*)'[^}]*\})/g;
const TEMPLATE = /<template data-for="(\w+)" data-alias="(\w+)">([\s\S]*?)<\/template>/g;

const pathsIn = (markup: string): { path: string; event: boolean }[] =>
  [...markup.matchAll(ATTRIBUTE)].flatMap(([, kind, plain, literal, conditional]) => {
    const value = plain ?? literal ?? conditional ?? '';
    const event = kind === 'on';
    return kind === 'a' || event
      ? value.split(';').map((pair) => ({ path: pair.split(':')[1] ?? '', event }))
      : [{ path: value, event }];
  });

const uses: Use[] = sources.flatMap(({ file, text }) => [
  ...pathsIn(text.replace(TEMPLATE, '')).map(({ path, event }) => ({ file, path, event })),
  ...[...text.matchAll(TEMPLATE)].flatMap(([, list = '', alias = '', body = '']) => [
    { file, path: list },
    ...pathsIn(body).map(({ path, event }) => ({ file, path, list, alias, event })),
  ]),
]);

const matcher = (path: string) => new RegExp(`^${path.replace(/\./g, '\\.').replace(/\$\{[^}]*\}/g, '[^.]+')}$`);

const entry = (year: number, organization: string): TimelineEntry => ({
  slug: organization.toLowerCase(),
  locale: 'es',
  title: `Title ${year}`,
  place: 'Tenerife',
  organization,
  organizationUrl: `https://${organization.toLowerCase()}.example/`,
  organizationLogo: `/images/${organization.toLowerCase()}.webp`,
  role: undefined,
  sector: undefined,
  startDate: new Date(Date.UTC(year, 0, 1)),
  endDate: undefined,
  summary: `Summary ${year}`,
  documentLabel: 'Document',
  documentUrl: '/document.pdf',
});

const noActions = { stokeFire: () => undefined, throwStoneAt: () => undefined, toggleDesk: () => undefined };
const camps = {
  calm: initialTrailState(),
  rain: Array.from({ length: 9 }).reduce(stokeFire, initialTrailState()),
  wolf: advance(throwStoneAt(initialTrailState(), 1), 1),
  desk: toggleDesk(initialTrailState()),
};

/** Every frame of the trail, a few times a second, in both languages, with and without GitHub. */
const frames: Bindings[] = LOCALES.flatMap((locale) =>
  [false, true].flatMap((hasGitHub) => {
    const content = buildTrailContent({
      copy: aboutMeCopy(locale),
      contributions: findContributions(locale),
      timeline: [entry(2019, 'One'), entry(2023, 'Two'), entry(2024, 'Three'), entry(2026, 'Four')],
      skills: findSkillAreas(locale),
      hasGitHub,
    });
    return Object.values(camps).flatMap((camp) =>
      Array.from({ length: trailLength(hasGitHub) * 4 + 1 }, (_, step) =>
        trailFrame({ ...camp, T: step / 4, clock: 3 + step / 7 }, content, 'hola', noActions),
      ),
    );
  }),
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whether some frame has a value for the name, read the way the binder reads it. */
const resolves = ({ path, list, alias }: Use): boolean => {
  const pattern = matcher(path);
  const [head = '', ...rest] = path.split('.');
  const readIn = (value: unknown, parts: readonly string[]): boolean => {
    if (parts.length === 0) return value !== undefined;
    const [part = '', ...more] = parts;
    if (!isRecord(value)) return false;
    const keys = Object.keys(value).filter((key) => matcher(part).test(key));
    return keys.some((key) => readIn(value[key], more));
  };
  return frames.some((frame) => {
    if (list !== undefined && head === alias) {
      const items = frame[list];
      return Array.isArray(items) && items.some((item) => readIn(item, rest));
    }
    return Object.keys(frame).some((key) => pattern.test(key)) || readIn(frame, [head, ...rest]);
  });
};

describe('the bindings of the trail', () => {
  it('reads only names the frame paints', () => {
    const unknown = uses.filter((use) => !resolves(use)).map((use) => `${use.file}: ${use.path}`);
    expect(unknown).toEqual([]);
  });

  it('paints only names the markup reads', () => {
    const bound = uses.filter((use) => use.list === undefined || use.path === use.list).map((use) => use.path);
    const heads = bound.map((path) => matcher(path.split('.')[0] ?? ''));
    const keys = new Set(frames.flatMap((frame) => Object.keys(frame)));
    const unread = [...keys].filter((key) => !heads.some((head) => head.test(key)));
    expect(unread).toEqual([]);
  });

  it('listens only to events the browser sends', () => {
    const types = sources.flatMap(({ file, text }) =>
      [...text.matchAll(/data-on=(?:"([^"]*)"|\{`([^`]*)`\})/g)].flatMap(([, plain, literal]) =>
        (plain ?? literal ?? '').split(';').map((pair) => `${file}: ${pair.split(':')[0] ?? ''}`),
      ),
    );
    expect(types.length).toBeGreaterThan(0);
    expect(types.filter((type) => !/: (click|pointerdown|keydown)$/.test(type))).toEqual([]);
  });

  it('binds events to actions, not to values', () => {
    const events = uses.filter((use) => use.event);
    expect(events.length).toBeGreaterThan(0);
    const notActions = events.filter((use) =>
      frames.some((frame) =>
        Object.entries(frame).some(([key, value]) => matcher(use.path).test(key) && typeof value !== 'function'),
      ),
    );
    expect(notActions.map((use) => `${use.file}: ${use.path}`)).toEqual([]);
  });

  it('paints the same names on every frame, so nothing is left unpainted', () => {
    const [first = {}] = frames;
    const names = Object.keys(first).sort();
    const different = frames.filter((frame) => Object.keys(frame).sort().join() !== names.join());
    expect(different).toHaveLength(0);
  });
});
