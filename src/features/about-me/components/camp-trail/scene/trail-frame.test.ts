import { describe, expect, it } from 'vitest';
import { aboutMeCopy } from '@/features/about-me/copy';
import { findContributions } from '@/features/about-me/contributions';
import { findSkillAreas } from '@/features/about-me/skills';
import type { TimelineEntry } from '@/features/about-me/timeline-entry';
import { LOCALES, type Locale } from '@/i18n/locale';
import { buildTrailContent } from '@/features/about-me/components/camp-trail/trail-content';
import { trailFrame } from './trail-frame';
import { initialTrailState } from './trail-state';
import { TRAIL, githubStart, moorStationsEnd, trailLength } from './trail-timeline';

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
  documentLabel: undefined,
  documentUrl: undefined,
});

const contentFor = (locale: Locale, hasGitHub = true) =>
  buildTrailContent({
    copy: aboutMeCopy(locale),
    contributions: findContributions(locale),
    timeline: [entry(2019, 'One'), entry(2023, 'Two'), entry(2024, 'Three'), entry(2026, 'Four')],
    skills: findSkillAreas(locale),
    hasGitHub,
  });

const noActions = { stokeFire: () => undefined, throwStoneAt: () => undefined, toggleAchievements: () => undefined };
const frameAt = (T: number, locale: Locale = 'es', hasGitHub = true) =>
  trailFrame({ ...initialTrailState(), T, clock: 2 }, contentFor(locale, hasGitHub), 'hola', noActions);

describe('the trail content', () => {
  it.each(LOCALES)('has the stops the scene is drawn for in %s', (locale) => {
    const content = contentFor(locale);
    expect(content.contributions).toHaveLength(5);
    expect(content.skills).toHaveLength(6);
    expect(content.stages).toHaveLength(5);
  });

  it('tells the same skills in both languages', () => {
    const ids = (locale: Locale) => findSkillAreas(locale).map((area) => area.id);
    expect(ids('en')).toEqual(ids('es'));
  });
});

describe('a frame of the trail', () => {
  it('paints every moment of the trail without failing', () => {
    for (let T = 0; T <= trailLength(true); T += 0.05) {
      const values = frameAt(T);
      expect(typeof values.mascot).toBe('string');
      expect(String(values.mascot)).not.toContain('NaN');
    }
  });

  it('greets the reader at the camp, with the panel out of the way', () => {
    const values = frameAt(0);
    expect(values.emote).toBe('hola');
    expect(values.panel).toBe('opacity:0');
  });

  it('stops at each cairn with its claim and its exclamation', () => {
    const values = frameAt(TRAIL.descentStart + 2.6 + 2, 'en');
    expect(values).toMatchObject({
      section: 'What I bring',
      counter: '02 / 05',
      title: 'Systems that hold up.',
      emote: 'boom!',
    });
  });

  it('shows the year, its organization and the costume on the staircase', () => {
    const values = frameAt(TRAIL.staircaseStart + 2.5);
    expect(values).toMatchObject({ year: '2019', title: 'Title 2019', orgName: 'One', showOrg: true, showYear: true });
    expect(values.sprite).toContain('nico-2019.webp');
  });

  it('explains each skill area while the mascot stands at its station', () => {
    const values = frameAt(TRAIL.moorWalkStart + 1.1 + 2, 'en');
    expect(values).toMatchObject({ title: 'Backend', explOn: true, cardStrong: '1,000,000', showTags: true });
    expect(values.sprite).toContain('nico-backend.webp');
  });

  it('offers the contact card on arrival', () => {
    const values = frameAt(TRAIL.moorWalkStart + moorStationsEnd() + 2.5);
    expect(values).toMatchObject({ title: 'Llegada.', showHire: true });
  });

  it('walks on to GitHub only when there are figures', () => {
    const at = TRAIL.moorWalkStart + githubStart() + 3;
    expect(frameAt(at)).toMatchObject({ section: 'En GitHub', showHire: false });
    expect(String(frameAt(at).ghBoardS)).toContain('display:block');
    expect(frameAt(TRAIL.moorWalkStart + moorStationsEnd() + 3, 'es', false).ghBoardS).toBe('display:none');
  });
});
