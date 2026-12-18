import { aboutMeCopy } from '@/features/about-me/copy';
import { findContributions } from '@/features/about-me/contributions';
import { findSkillAreas } from '@/features/about-me/skills';
import type { TimelineEntry } from '@/features/about-me/timeline-entry';
import type { Locale } from '@/i18n/locale';
import { buildTrailContent, type TrailContent } from './trail-content';

/** The trail's content for tests: the real copy, contributions and skills, and a made-up four-year timeline. */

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

export const testTrailContent = (locale: Locale, hasGitHub = true): TrailContent =>
  buildTrailContent({
    copy: aboutMeCopy(locale),
    contributions: findContributions(locale),
    timeline: [entry(2019, 'One'), entry(2023, 'Two'), entry(2024, 'Three'), entry(2026, 'Four')],
    skills: findSkillAreas(locale),
    hasGitHub,
  });

export const NO_ACTIONS = {
  stokeFire: () => undefined,
  knockTent: () => undefined,
  throwStoneAt: () => undefined,
  toggleDesk: () => undefined,
};
