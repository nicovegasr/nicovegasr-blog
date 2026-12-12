import { describe, expect, it } from 'vitest';
import {
  contributionLevel,
  languageShares,
  longestStreak,
  summarizeActivity,
  type GitHubActivityResponse,
} from './github-activity';

const day = (date: string, count: number) => ({ date, count });

describe('longestStreak', () => {
  it('counts the longest run of days with contributions', () => {
    const days = [day('1', 1), day('2', 3), day('3', 0), day('4', 2), day('5', 1), day('6', 5), day('7', 0)];
    expect(longestStreak(days)).toBe(3);
  });

  it('is zero without contributions', () => {
    expect(longestStreak([day('1', 0), day('2', 0)])).toBe(0);
  });
});

describe('contributionLevel', () => {
  it('maps a day to four intensity levels relative to the busiest day', () => {
    expect(contributionLevel(0, 20)).toBe(0);
    expect(contributionLevel(1, 20)).toBe(1);
    expect(contributionLevel(10, 20)).toBe(2);
    expect(contributionLevel(20, 20)).toBe(4);
  });

  it('stays empty when nobody contributed', () => {
    expect(contributionLevel(3, 0)).toBe(0);
  });
});

describe('languageShares', () => {
  const repository = (...languages: [string, number][]) => ({
    languages: { edges: languages.map(([name, size]) => ({ size, node: { name, color: '#000000' } })) },
  });

  it('adds every repository and keeps the biggest languages', () => {
    const shares = languageShares([repository(['Java', 600], ['TypeScript', 200]), repository(['TypeScript', 200])], 2);
    expect(shares.map(({ name, share }) => [name, share])).toEqual([
      ['Java', 0.6],
      ['TypeScript', 0.4],
    ]);
  });

  it('is empty when there is no code', () => {
    expect(languageShares([])).toEqual([]);
  });
});

describe('summarizeActivity', () => {
  const response: GitHubActivityResponse = {
    viewer: {
      contributionsCollection: {
        totalCommitContributions: 120,
        totalPullRequestContributions: 14,
        totalPullRequestReviewContributions: 9,
        contributionCalendar: {
          totalContributions: 150,
          weeks: [
            {
              contributionDays: [
                { date: '2026-01-04', contributionCount: 2 },
                { date: '2026-01-05', contributionCount: 1 },
              ],
            },
          ],
        },
      },
      repositories: { nodes: [] },
    },
  };

  it('keeps only totals and aggregates', () => {
    expect(summarizeActivity(response)).toEqual({
      totalContributions: 150,
      commits: 120,
      pullRequests: 14,
      reviews: 9,
      longestStreak: 2,
      weeks: [[day('2026-01-04', 2), day('2026-01-05', 1)]],
      languages: [],
    });
  });
});
