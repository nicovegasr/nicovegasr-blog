import { describe, expect, it } from 'vitest';
import { clamp01, ease, glide, pathThrough, placeAlong, polyline, spriteCell, walkCell, window01 } from './motion';

describe('timing', () => {
  it('keeps progress between 0 and 1', () => {
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(3)).toBe(1);
  });

  it('eases in and out symmetrically', () => {
    expect(ease(0)).toBe(0);
    expect(ease(0.5)).toBe(0.5);
    expect(ease(1)).toBe(1);
    expect(ease(0.25)).toBeCloseTo(1 - ease(0.75));
  });

  it('glides from standstill to standstill', () => {
    expect(glide(0)).toBe(0);
    expect(glide(1)).toBeCloseTo(1);
    expect(glide(0.05)).toBeLessThan(0.05);
  });

  it('measures progress through a window of time', () => {
    expect(window01(4, 5, 2)).toBe(0);
    expect(window01(6, 5, 2)).toBe(0.5);
    expect(window01(9, 5, 2)).toBe(1);
  });
});

describe('sprite cells', () => {
  it('counts cells left to right and top to bottom on a 3 × 2 sheet', () => {
    expect(spriteCell(0)).toBe('0px 0px');
    expect(spriteCell(2)).toBe('-256px 0px');
    expect(spriteCell(3)).toBe('0px -128px');
    expect(spriteCell(5)).toBe('-256px -128px');
  });

  it('walks foot, stand, foot, stand', () => {
    expect([0, 1, 2, 3, 4].map(walkCell)).toEqual(['0px 0px', '-128px 0px', '-256px 0px', '-128px 0px', '0px 0px']);
  });
});

describe('lines', () => {
  const line = polyline([
    [0, 0],
    [30, 40],
    [30, 100],
  ]);

  it('measures each segment and the whole', () => {
    expect(line.lengths).toEqual([50, 60]);
    expect(line.offsets).toEqual([0, 50, 110]);
    expect(line.total).toBe(110);
  });

  it('places a walker along it and stops at the end', () => {
    expect(placeAlong(line, 25)).toEqual({ x: 15, y: 20, segment: 0 });
    expect(placeAlong(line, 80)).toEqual({ x: 30, y: 70, segment: 1 });
    expect(placeAlong(line, 500)).toEqual({ x: 30, y: 100, segment: 1 });
    expect(placeAlong(line, -5)).toEqual({ x: 0, y: 0, segment: 0 });
  });

  it('draws a path through every point', () => {
    expect(pathThrough(line.points)).toBe('M0 0 L30 40 L30 100');
  });
});
