import { describe, expect, it, vi } from 'vitest';
import { findGitHubActivity } from './github-activity-repository';

const emptyActivity = {
  viewer: {
    contributionsCollection: {
      totalCommitContributions: 1,
      totalPullRequestContributions: 0,
      totalPullRequestReviewContributions: 0,
      contributionCalendar: { totalContributions: 1, weeks: [] },
    },
    repositories: { nodes: [] },
  },
};

const answer = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('findGitHubActivity', () => {
  it('does not call GitHub without a token', async () => {
    const request = answer(200, { data: emptyActivity });
    expect(await findGitHubActivity(undefined, request)).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });

  it('summarizes the answer', async () => {
    const activity = await findGitHubActivity('token', answer(200, { data: emptyActivity }));
    expect(activity?.commits).toBe(1);
  });

  it('leaves the stop out when GitHub fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await findGitHubActivity('token', answer(401, {}))).toBeUndefined();
    expect(await findGitHubActivity('token', answer(200, { errors: [{}] }))).toBeUndefined();
  });
});
