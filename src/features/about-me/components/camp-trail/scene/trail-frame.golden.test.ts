import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { LOCALES } from '@/i18n/locale';
import { NO_ACTIONS, testTrailContent } from '../trail-content.fixture';
import { trailFrame } from './trail-frame';
import {
  advance,
  initialTrailState,
  knockTent,
  stillRaining,
  stokeFire,
  throwStoneAt,
  toggleDesk,
  type TrailState,
} from './trail-state';
import { trailLength } from './trail-timeline';

/**
 * Every frame of the trail, fifty per unit of T, summed up in one hash per language, GitHub stop and
 * camp state. A refactor must leave them all the same; a change to the drawing changes them on purpose:
 * then run `UPDATE_GOLDEN=1 npx vitest run trail-frame.golden` and say why in the commit.
 */

const GOLDEN = fileURLToPath(new URL('./trail-frame.golden.txt', import.meta.url));

const camps: Record<string, TrailState> = {
  calm: initialTrailState(),
  rain: advance(Array.from({ length: 9 }).reduce<TrailState>(stokeFire, initialTrailState()), 3),
  fire: stokeFire(stokeFire(stokeFire(initialTrailState()))),
  wolf: advance(throwStoneAt(initialTrailState(), 1), 1.3),
  desk: toggleDesk(initialTrailState()),
  coffee: advance(Array.from({ length: 4 }).reduce<TrailState>(knockTent, stillRaining(initialTrailState())), 3),
};

const series = (): string[] =>
  LOCALES.flatMap((locale) =>
    [false, true].flatMap((hasGitHub) => {
      const content = testTrailContent(locale, hasGitHub);
      return Object.entries(camps).map(([name, camp]) => {
        const hash = createHash('sha256');
        for (let step = 0; step <= trailLength(hasGitHub) * 50; step++) {
          const frame = trailFrame(
            { ...camp, T: step / 50, clock: 5 + (step % 997) / 13 },
            content,
            'hola',
            NO_ACTIONS,
          );
          hash.update(JSON.stringify(frame));
        }
        return `${locale} ${hasGitHub ? 'github' : 'no-github'} ${name} ${hash.digest('hex')}`;
      });
    }),
  );

it('paints every frame of the trail as before', () => {
  const now = series();
  if (process.env.UPDATE_GOLDEN === '1') writeFileSync(GOLDEN, `${now.join('\n')}\n`);
  expect(now).toEqual(readFileSync(GOLDEN, 'utf8').trim().split('\n'));
  // Tens of thousands of frames: next to the rest of the suite they take longer than the default 5 s.
}, 20_000);
