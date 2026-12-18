import type { AboutMeCopy } from '@/features/about-me/copy';
import type { Contribution } from '@/features/about-me/contributions';
import type { SkillArea } from '@/features/about-me/skills';
import type { TimelineEntry } from '@/features/about-me/timeline-entry';

/** A stop on the staircase: one year of the journey. */
export type Milestone = {
  readonly year: string;
  readonly title: string;
  readonly detail: string;
  readonly organization?: { readonly name: string; readonly url: string; readonly logo: string };
  readonly document?: { readonly label: string; readonly url: string };
};

/**
 * Everything the scene says, already in the reader's language. It travels to the browser as JSON,
 * so it holds data only.
 */
export type TrailContent = {
  readonly greetings: AboutMeCopy['greetings'];
  /** What the mascot mutters from the tent at each knock. */
  readonly grumbles: AboutMeCopy['grumbles'];
  readonly stages: readonly string[];
  readonly titles: {
    readonly contributions: string;
    readonly timeline: string;
    readonly skills: string;
    readonly arrival: string;
    readonly githubSection: string;
    readonly githubTitle: string;
  };
  readonly contributions: readonly Contribution[];
  readonly milestones: readonly Milestone[];
  readonly skills: readonly SkillArea[];
  readonly explainers: AboutMeCopy['explainers'];
  /** With GitHub figures the trail gets one more stop after the contact card. */
  readonly hasGitHub: boolean;
};

const toMilestone = (entry: TimelineEntry): Milestone => ({
  year: String(entry.startDate.getUTCFullYear()),
  title: entry.title,
  detail: entry.summary ?? '',
  ...(entry.organization !== undefined && entry.organizationUrl !== undefined && entry.organizationLogo !== undefined
    ? { organization: { name: entry.organization, url: entry.organizationUrl, logo: entry.organizationLogo } }
    : {}),
  ...(entry.documentLabel !== undefined && entry.documentUrl !== undefined
    ? { document: { label: entry.documentLabel, url: entry.documentUrl } }
    : {}),
});

export const buildTrailContent = (input: {
  readonly copy: AboutMeCopy;
  readonly contributions: readonly Contribution[];
  readonly timeline: readonly TimelineEntry[];
  readonly skills: readonly SkillArea[];
  readonly hasGitHub: boolean;
}): TrailContent => ({
  greetings: input.copy.greetings,
  grumbles: input.copy.grumbles,
  stages: input.copy.stages,
  titles: {
    contributions: input.copy.contributionsTitle,
    timeline: input.copy.timelineTitle,
    skills: input.copy.skillsTitle,
    arrival: input.copy.arrival,
    githubSection: input.copy.github.section,
    githubTitle: input.copy.github.title,
  },
  contributions: input.contributions,
  milestones: input.timeline.map(toMilestone),
  skills: input.skills,
  explainers: input.copy.explainers,
  hasGitHub: input.hasGitHub,
});
