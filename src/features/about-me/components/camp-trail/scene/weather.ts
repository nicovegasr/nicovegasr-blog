import { clamp01, ease, fixed, px } from './motion';
import { mistAt } from './descent-scene';
import type { Bindings } from './trail-state';
import { TRAIL } from './trail-timeline';

/** Clouds sweep over the camp and away again; a mist hides the turn from the descent to the staircase. */

const CLOUDS = [
  [-220, -140, 760],
  [380, -180, 760],
  [880, -140, 760],
  [-280, 150, 780],
  [300, 130, 820],
  [840, 150, 780],
  [-220, 410, 780],
  [340, 430, 820],
  [880, 410, 780],
  [160, 260, 720],
  [600, 250, 720],
] as const;

const MIST = [
  [0, 5, 70, 0],
  [30, 30, 80, 0.08],
  [5, 50, 75, 0.16],
  [45, 0, 65, 0.12],
  [20, 65, 70, 0.2],
  [55, 55, 60, 0.04],
  [70, 25, 55, 0.1],
] as const;

/** How closed the clouds are, from 0 (clear) to 1 (covering everything). */
export const cloudCover = (T: number): number => {
  if (T < TRAIL.cloudsClose) return 0;
  if (T < TRAIL.campEnd) return ease((T - TRAIL.cloudsClose) / (TRAIL.campEnd - TRAIL.cloudsClose));
  if (T < TRAIL.cloudsOpen) return 1;
  return 1 - ease(clamp01((T - TRAIL.cloudsOpen) / 0.85));
};

const mist = (T: number): readonly string[] => {
  const progress = mistAt(T);
  if (progress < 0 || progress >= 1) return [];
  return MIST.map(([x, y, size, delay]) => {
    const local = clamp01((progress - delay) / 0.8);
    const opacity = local < 0.38 ? local / 0.38 : local < 0.58 ? 1 : 1 - (local - 0.58) / 0.42;
    const scale = local < 0.5 ? 0.7 + local * 1.6 : 1.5 - (local - 0.5) * 1.4;
    const width = Math.round((1920 * size) / 100);
    return (
      `position:absolute;left:${px((1920 * x) / 100)};top:${px((1080 * y) / 100)};width:${width}px;height:${px(width * 0.62)};` +
      'border-radius:50%;background:radial-gradient(closest-side,var(--camp-mist) 0,var(--camp-mist-edge) 50%,transparent 100%);filter:blur(5px);' +
      `opacity:${fixed(opacity)};transform:translateX(${Math.round(-140 + 280 * ease(local))}%) scale(${fixed(scale)})`
    );
  });
};

export const weather = (T: number, stormy: boolean): Bindings => {
  const cover = cloudCover(T);
  // In from the right while closing, out to the left while opening; each cloud at its own pace.
  const side = T < 5.3 ? 1 : -1;
  const misty = mist(T);
  return {
    cloudOn: cover > 0.001,
    cloudBg: `position:absolute;inset:0;background:${stormy ? '#59626d' : 'var(--camp-cloud-bg)'};opacity:${fixed(clamp01((cover - 0.75) / 0.25))}`,
    flashS: `position:absolute;inset:0;background:#ffffff;opacity:${stormy && T > 5.12 && T < 5.4 ? fixed(0.85 * (1 - Math.abs(T - 5.2) / 0.2)) : 0}`,
    clouds: CLOUDS.map(([x, y, width], index) => {
      const edge = stormy ? '#262a30' : 'var(--camp-cloud-edge)';
      const away = (1 - cover) * (1500 + (index % 4) * 140 + (y > 300 ? 80 : 0));
      return {
        s: `position:absolute;left:${px(x + side * away)};top:${px(y + (1 - cover) * (index % 2 ? 18 : -18))};width:${width}px;height:${px(width * 0.6)};overflow:visible`,
        // Painted through style, not attributes: SVG attributes do not take CSS variables.
        body: `fill:${stormy ? (index % 2 ? '#7f8893' : '#8e97a1') : 'var(--camp-cloud)'};stroke:${edge}`,
        edge: `stroke:${edge}`,
        shade: stormy ? 'M90 180 C140 196 230 198 300 182' : 'M110 186 C160 198 240 198 290 186',
      };
    }),
    misting: misty.length > 0,
    mist: misty,
  };
};
