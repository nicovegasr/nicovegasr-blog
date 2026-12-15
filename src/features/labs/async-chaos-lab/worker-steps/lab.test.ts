import { describe, expect, it } from 'vitest';
import { initialState, run } from '../payment-simulation/engine';
import { earnedAchievements } from './lab';
import { workerStepsConfig, workerStepsRules } from './rules';

describe('Worker steps achievements', () => {
  it('rewards running without protection and the duplicated effect', () => {
    expect(earnedAchievements(run(workerStepsConfig(), workerStepsRules))).toEqual(['brave', 'double']);
  });

  it('can be won without rework by remembering every step and deduplicating the email', () => {
    const config = workerStepsConfig();
    config.steps.forEach((step) => (step.remember = true));
    config.steps[3]!.providerDeduplication = true;

    expect(earnedAchievements(run(config, workerStepsRules))).toEqual(['efficient']);
  });

  it('rewards finishing only when enough steps were skipped and none repeated', () => {
    const won = { ...initialState(workerStepsConfig()), phase: 'won' as const };

    expect(earnedAchievements({ ...won, skipped: 5, wasted: 0 })).toEqual(['efficient']);
    expect(earnedAchievements({ ...won, skipped: 4, wasted: 0 })).toEqual([]);
    expect(earnedAchievements({ ...won, skipped: 5, wasted: 1 })).toEqual([]);
  });
});
