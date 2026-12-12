import { defineCopy } from '@/i18n/copy';
import { achievementCopy as siteAchievements } from '@/shared/achievements/catalogue';

const names = { es: siteAchievements('es').names, en: siteAchievements('en').names };

export type AchievementId = 'brave' | 'survivor' | 'identity' | 'double' | 'efficient';
export const achievementIds: readonly AchievementId[] = ['brave', 'survivor', 'identity', 'double', 'efficient'];

type AchievementText = Record<AchievementId, [title: string, description: string]>;

const es: AchievementText = {
  brave: [names.es['async-chaos/brave'], 'Lo ejecutaste sin protecciones. Ahora ya sabes lo que había en juego.'],
  survivor: [
    names.es['async-chaos/survivor'],
    'Recuperaste el pago después de una caída del worker gracias al almacenamiento independiente.',
  ],
  identity: [
    names.es['async-chaos/identity'],
    'Completaste los tres pagos sin repetir sus efectos locales, pese a la reentrega.',
  ],
  double: [
    names.es['async-chaos/double'],
    'El mismo ID produjo dos resultados. Reintentar no siempre es repetir sin consecuencias.',
  ],
  efficient: [
    names.es['async-chaos/efficient'],
    'Completaste los tres pagos saltando los pasos guardados, sin repetir trabajo ya resuelto.',
  ],
};

const en: AchievementText = {
  brave: [names.en['async-chaos/brave'], 'You ran it without protection. Now you know what was at stake.'],
  survivor: [
    names.en['async-chaos/survivor'],
    'You recovered a payment after the worker crashed, thanks to independent storage.',
  ],
  identity: [
    names.en['async-chaos/identity'],
    'You completed all three payments without repeating their local effects, despite redelivery.',
  ],
  double: [
    names.en['async-chaos/double'],
    'The same ID produced two results. Retrying is not always harmless repetition.',
  ],
  efficient: [
    names.en['async-chaos/efficient'],
    'You completed all three payments by skipping saved steps, without repeating successful work.',
  ],
};

export const achievementCopy = defineCopy({ es, en });
