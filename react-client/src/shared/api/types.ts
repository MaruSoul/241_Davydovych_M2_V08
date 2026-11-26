/**
 * DTO навчального API (Starter_API 1.0, CONTRACT.md) для варіанта 8 «Конференц-центр».
 * Category = конференція, Resource = майстер-клас, Request = реєстрація учасників.
 */

export interface Category {
  id: string
  name: string
}

/** Два предметні поля варіанта 8 у lowerCamelCase. */
export interface MasterClassDetails {
  /** ISO 8601 DateTime, API повертає нормалізоване UTC-значення з Z. */
  startsAt: string
  /** Вигадане ім'я доповідача, 2..80 символів після trim. */
  speakerName: string
}

export interface Resource {
  id: string
  categoryId: string
  title: string
  description: string
  /** Ціна місця в копійках, ціле 0..100000000. */
  priceMinor: number
  /** Вільні місця зараз, ціле 0..10000. */
  available: number
  isActive: boolean
  version: number
  tags: string[]
  details: MasterClassDetails
}

export type RequestStatus = 'Active' | 'Cancelled'

export interface RegistrationRequest {
  id: string
  resourceId: string
  quantity: number
  status: RequestStatus
  /** Ціна місця, зафіксована API в момент створення. */
  unitPriceMinor: number
  /** Остаточна сума від API: quantity × unitPriceMinor. */
  totalMinor: number
  customerCode: string
  createdAt: string
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface Summary {
  resourceCount: number
  activeResourceCount: number
  availableUnits: number
  activeRequestCount: number
  cancelledRequestCount: number
  reservedUnits: number
  activeAmountMinor: number
}

export interface MetaField {
  name: keyof MasterClassDetails
  type: 'datetime' | 'string' | 'date' | 'integer' | 'enum'
  description: string
  minLength?: number
  maxLength?: number
}

export interface Meta {
  apiVersion: string
  variant: number
  title: string
  labels: { category: string; resource: string; request: string }
  unit: string
  fields: MetaField[]
  dateField: string | null
  limits: {
    priceMinor: number
    capacity: number
    quantity: number
    resources: number
    requests: number
    bodyBytes: number
    pageSize: number
    delayMs: number
  }
  seedBaseDate: string
  timeZone: string
  demoRole: string
}

/** Тіло помилки API: {"error": {code, message, fields?}}. */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
    fields?: Record<string, string>
  }
}
