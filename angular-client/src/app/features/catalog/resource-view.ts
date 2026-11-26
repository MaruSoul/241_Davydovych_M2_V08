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
