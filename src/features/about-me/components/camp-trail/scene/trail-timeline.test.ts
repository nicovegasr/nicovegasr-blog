import { describe, expect, it } from 'vitest';
import { MOOR, TRAIL, contactAt, githubStart, mapStage, moorStationsEnd, sceneAt, trailLength } from './trail-timeline';

describe('the trail timeline', () => {
  it('walks the scenes in order', () => {
    expect(sceneAt(0)).toBe('camp');
    expect(sceneAt(5.2)).toBe('descent');
    expect(sceneAt(TRAIL.staircaseStart)).toBe('staircase');
    expect(sceneAt(TRAIL.moorStart)).toBe('moor');
  });

  it('marks each stage on the map as it is reached', () => {
    expect(mapStage(1)).toBe(-1);
    expect(mapStage(10)).toBe(0);
    expect(mapStage(TRAIL.staircaseStart + 0.5)).toBe(1);
    expect(mapStage(TRAIL.staircaseStart + 5)).toBe(2);
    expect(mapStage(TRAIL.moorWalkStart + 1)).toBe(3);
    expect(mapStage(TRAIL.moorWalkStart + moorStationsEnd() + 0.1)).toBe(4);
  });

  it('stops at six stations before the contact card and GitHub', () => {
    expect(moorStationsEnd()).toBeCloseTo(31.8);
    expect(githubStart()).toBeGreaterThan(moorStationsEnd());
  });

  it('leaves room for the contact card before the end', () => {
    expect(contactAt() + MOOR.contactFade).toBeLessThan(trailLength(false));
  });

  it('is long enough to reach GitHub when there are figures', () => {
    expect(trailLength(false)).toBe(72);
    expect(trailLength(true)).toBeGreaterThan(TRAIL.moorWalkStart + githubStart() + 3);
  });
});
