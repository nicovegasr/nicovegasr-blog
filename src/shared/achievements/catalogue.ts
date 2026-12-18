import { defineCopy } from '@/i18n/copy';
import type { Locale } from '@/i18n/locale';
import { buildLabPath, buildPagePath } from '@/i18n/routes';

/**
 * Every achievement on the site, grouped by the place that awards it. The id is `<section>/<local id>`,
 * so each feature keeps its own short ids and the header can count them all together.
 */
export const SECTIONS = ['home', 'async-chaos'] as const;
export type AchievementSection = (typeof SECTIONS)[number];

export const ACHIEVEMENTS = [
  'home/heat',
  'home/coffee',
  'home/watcher',
  'home/desk',
  'async-chaos/brave',
  'async-chaos/survivor',
  'async-chaos/identity',
  'async-chaos/double',
  'async-chaos/efficient',
  'async-chaos/pods-only',
  'async-chaos/on-time',
  'async-chaos/minimum-team',
] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number];

export const isAchievementId = (value: unknown): value is AchievementId => ACHIEVEMENTS.some((id) => id === value);

export const sectionOf = (id: AchievementId): AchievementSection => id.split('/')[0] as AchievementSection;

/** Where the achievement is won: clicking it in the header takes you there. */
type Place = 'home' | 'queue' | 'worker-steps' | 'scaling';
const PLACE: Record<AchievementId, Place> = {
  'home/heat': 'home',
  'home/coffee': 'home',
  'home/watcher': 'home',
  'home/desk': 'home',
  'async-chaos/brave': 'queue',
  'async-chaos/survivor': 'queue',
  'async-chaos/identity': 'queue',
  'async-chaos/double': 'queue',
  'async-chaos/efficient': 'worker-steps',
  'async-chaos/pods-only': 'scaling',
  'async-chaos/on-time': 'scaling',
  'async-chaos/minimum-team': 'scaling',
};

export const achievementPath = (id: AchievementId, locale: Locale): string => {
  const place = PLACE[id];
  if (place === 'home') return buildPagePath('home', locale);
  return buildLabPath(locale, place === 'queue' ? 'async-chaos-lab' : place);
};

type CatalogueCopy = {
  title: string;
  count: (unlocked: number, total: number) => string;
  locked: string;
  done: string;
  sections: Record<AchievementSection, string>;
  places: Record<Place, string>;
  /** Short names: each fits one line of the header panel. */
  names: Record<AchievementId, string>;
};

export const achievementCopy = defineCopy<CatalogueCopy>({
  es: {
    title: 'Logros',
    count: (unlocked, total) => `${unlocked} de ${total}`,
    locked: 'Sin desbloquear',
    done: 'Conseguido',
    sections: { home: 'Portada', 'async-chaos': 'Async Chaos Lab' },
    places: { home: 'Portada', queue: 'Colas', 'worker-steps': 'Pasos', scaling: 'Escalado' },
    names: {
      'home/heat': 'Qué calor',
      'home/coffee': 'Cinco minutos más',
      'home/watcher': 'Observador',
      'home/desk': 'De pie',
      'async-chaos/brave': 'De perdidos al río',
      'async-chaos/survivor': 'Superviviente',
      'async-chaos/identity': 'Te conozco',
      'async-chaos/double': 'Déjà vu',
      'async-chaos/efficient': 'Sin repetir',
      'async-chaos/pods-only': 'Más pods',
      'async-chaos/on-time': 'Justo a tiempo',
      'async-chaos/minimum-team': 'Con lo justo',
    },
  },
  en: {
    title: 'Achievements',
    count: (unlocked, total) => `${unlocked} of ${total}`,
    locked: 'Locked',
    done: 'Unlocked',
    sections: { home: 'Home', 'async-chaos': 'Async Chaos Lab' },
    places: { home: 'Home', queue: 'Queues', 'worker-steps': 'Steps', scaling: 'Scaling' },
    names: {
      'home/heat': 'So hot',
      'home/coffee': 'Five more minutes',
      'home/watcher': 'Observant',
      'home/desk': 'Stand up',
      'async-chaos/brave': 'No guts, no glory',
      'async-chaos/survivor': 'Survivor',
      'async-chaos/identity': 'I know you',
      'async-chaos/double': 'Déjà vu',
      'async-chaos/efficient': 'No rework',
      'async-chaos/pods-only': 'More pods',
      'async-chaos/on-time': 'Right on time',
      'async-chaos/minimum-team': 'Just enough',
    },
  },
});

export const achievementPlace = (id: AchievementId, locale: Locale): string =>
  achievementCopy(locale).places[PLACE[id]];
