import type { Resource } from '../../shared/api/types'

export const SPEAKER_MIN = 2
export const SPEAKER_MAX = 80

/**
 * Підпис доповідача для UI відокремлено від рядка DTO:
 * пробіли нормалізуються, а порожнє чи пошкоджене значення не ламає картку.
 * Результат – звичайний текст; React екранує його, тому "<b>" показується як символи.
 */
export function speakerLabel(details: Resource['details'] | undefined): string {
  const raw = details?.speakerName
  if (typeof raw !== 'string') return 'Доповідача не вказано'
  const normalized = raw.replace(/\s+/g, ' ').trim()
  return normalized.length > 0 ? normalized : 'Доповідача не вказано'
}

/** Та сама межа, що в API (meta.fields: 2..80 після trim). Повертає текст помилки або null. */
export function validateSpeakerName(value: string): string | null {
  const length = value.trim().length
  if (length < SPEAKER_MIN) return `Ім'я доповідача: щонайменше ${SPEAKER_MIN} символи.`
  if (length > SPEAKER_MAX) return `Ім'я доповідача: не більше ${SPEAKER_MAX} символів (зараз ${length}).`
  return null
}

/** Ресурс можна зареєструвати лише якщо він активний і має вільні місця. */
export function canRegister(resource: Pick<Resource, 'isActive' | 'available'>): boolean {
  return resource.isActive && resource.available > 0
}
