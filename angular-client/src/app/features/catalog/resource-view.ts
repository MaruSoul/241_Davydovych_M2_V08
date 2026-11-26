import { Resource } from '../../core/api/models';

export const SPEAKER_MIN = 2;
export const SPEAKER_MAX = 80;

/**
 * Підпис доповідача для UI окремо від рядка DTO: нормалізовані пробіли й безпечне
 * значення за замовчуванням. Angular інтерполяція {{ }} екранує текст, тому
 * "<b>" показується символами, а не розміткою.
 */
export function speakerLabel(details: Resource['details'] | undefined): string {
  const raw = details?.speakerName;
  if (typeof raw !== 'string') return 'Доповідача не вказано';
  const normalized = raw.replace(/\s+/g, ' ').trim();
  return normalized.length > 0 ? normalized : 'Доповідача не вказано';
}

export function canRegister(resource: Pick<Resource, 'isActive' | 'available'>): boolean {
  return resource.isActive && resource.available > 0;
}

/** Та сама межа, що в API (meta.fields: 2..80 після trim). Повертає текст помилки або null. */
export function validateSpeakerName(value: string): string | null {
  const length = value.trim().length;
  if (length < SPEAKER_MIN) return `Ім'я доповідача: щонайменше ${SPEAKER_MIN} символи.`;
  if (length > SPEAKER_MAX)
    return `Ім'я доповідача: не більше ${SPEAKER_MAX} символів (зараз ${length}).`;
  return null;
}
