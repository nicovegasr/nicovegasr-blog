import type { AboutMeCopy } from '@/features/about-me/copy';

/** The mascot greets the reader according to their own clock. */
export const greetingFor = (hour: number, greetings: AboutMeCopy['greetings']): string => {
  if (hour >= 6 && hour < 13) return greetings.morning;
  if (hour >= 13 && hour < 21) return greetings.afternoon;
  return greetings.night;
};
