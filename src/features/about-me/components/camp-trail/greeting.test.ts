import { describe, expect, it } from 'vitest';
import { greetingFor } from './greeting';

const greetings = { morning: 'morning', afternoon: 'afternoon', night: 'night' };

describe('the greeting', () => {
  it.each([
    [6, 'morning'],
    [12, 'morning'],
    [13, 'afternoon'],
    [20, 'afternoon'],
    [21, 'night'],
    [0, 'night'],
    [5, 'night'],
  ])('at %i h says %s', (hour, expected) => {
    expect(greetingFor(hour, greetings)).toBe(expected);
  });
});
