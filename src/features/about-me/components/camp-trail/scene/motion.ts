/** Small, pure helpers for timing and moving things along the trail. */

export type Point = readonly [x: number, y: number];

export const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

/** Slow start and slow finish (quadratic). */
export const ease = (progress: number): number =>
  progress < 0.5 ? 2 * progress * progress : 1 - (-2 * progress + 2) ** 2 / 2;

/**
 * Starts and stops softly, with the speed tied to the distance covered:
 * a walk cycle keyed to it keeps the feet from sliding.
 */
export const glide = (progress: number): number => progress - Math.sin(2 * Math.PI * progress) / (2 * Math.PI);

export const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress;

/** Progress of `value` through the window that starts at `start` and lasts `length`. */
export const window01 = (value: number, start: number, length: number): number => clamp01((value - start) / length);

export const px = (value: number): string => `${Math.round(value)}px`;

export const fixed = (value: number, digits = 2): string => value.toFixed(digits);

/** Sprite sheets are 3 × 2 cells of 128 px; cells count left to right, top to bottom. */
export const SPRITE_CELL = 128;

export const spriteCell = (index: number): string =>
  `${-(index % 3) * SPRITE_CELL}px ${-Math.floor(index / 3) * SPRITE_CELL}px`;

/** Walk cycle of the first row: left foot, standing, right foot, standing. */
export const walkCell = (step: number): string => spriteCell([0, 1, 2, 1][Math.floor(step) % 4] ?? 1);

export type Polyline = {
  readonly points: readonly Point[];
  readonly lengths: readonly number[];
  /** Distance from the start to each point. */
  readonly offsets: readonly number[];
  readonly total: number;
};

export const polyline = (points: readonly Point[]): Polyline => {
  const lengths: number[] = [];
  const offsets = [0];
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const [fromX, fromY] = pointAt(points, index - 1);
    const [toX, toY] = pointAt(points, index);
    const length = Math.hypot(toX - fromX, toY - fromY);
    lengths.push(length);
    total += length;
    offsets.push(total);
  }
  return { points, lengths, offsets, total };
};

/** Reads a point that the caller knows exists; strict index checks would otherwise widen it to undefined. */
export const pointAt = (points: readonly Point[], index: number): Point => {
  const point = points[index];
  if (point === undefined) throw new RangeError(`No point ${index} in a line of ${points.length}`);
  return point;
};

export type Placement = {
  readonly x: number;
  readonly y: number;
  /** Index of the segment the distance falls on. */
  readonly segment: number;
};

/** Where you are after walking `distance` along the line; past the end, you stay at the last point. */
export const placeAlong = (line: Polyline, distance: number): Placement => {
  let left = Math.max(0, distance);
  for (let segment = 0; segment < line.lengths.length; segment++) {
    const length = line.lengths[segment] ?? 0;
    if (left <= length) {
      const [fromX, fromY] = pointAt(line.points, segment);
      const [toX, toY] = pointAt(line.points, segment + 1);
      const progress = length === 0 ? 0 : left / length;
      return { x: lerp(fromX, toX, progress), y: lerp(fromY, toY, progress), segment };
    }
    left -= length;
  }
  const [x, y] = pointAt(line.points, line.points.length - 1);
  return { x, y, segment: line.lengths.length - 1 };
};

/** An SVG path through every point. */
export const pathThrough = (points: readonly Point[]): string => `M${points.map(([x, y]) => `${x} ${y}`).join(' L')}`;

/** A pine as an SVG path: three tiers and a trunk, with its base at (x, base). */
export const pinePath = (x: number, base: number, height: number): string => {
  const width = height * 0.55;
  const at = (dx: number, dy: number) => `${Math.round(x + width * dx)} ${Math.round(base - height * dy)}`;
  return (
    `M${x} ${base - height} L${at(0.45, 0.5)} L${at(0.22, 0.5)} L${at(0.55, 0.12)} ` +
    `L${at(-0.55, 0.12)} L${at(-0.22, 0.5)} L${at(-0.45, 0.5)} Z M${x} ${Math.round(base - height * 0.12)} V${base}`
  );
};

/** A small rock (or many) as an SVG path. */
export const rocksPath = (positions: readonly Point[]): string =>
  positions.map(([x, y]) => `M${x} ${y} q6 -14 22 -12 q12 4 10 16 z`).join(' ');
