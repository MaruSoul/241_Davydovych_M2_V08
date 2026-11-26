import type { SerializedError } from '@reduxjs/toolkit'
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'
import type { ApiErrorBody } from './types'

/** Нормалізована помилка API для UI: HTTP-статус, код контракту, повідомлення, помилки полів. */
export interface ApiProblem {
  status: number | 'NETWORK' | 'PARSE' | 'UNKNOWN'
  code: string
  message: string
  fields: Record<string, string>
}

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return (
    typeof data === 'object' &&
    data !== null &&
    'error' in data &&
    typeof (data as ApiErrorBody).error?.code === 'string'
  )
}

export function toApiProblem(error: FetchBaseQueryError | SerializedError | undefined): ApiProblem | null {
  if (!error) return null
  if ('status' in error) {
    if (typeof error.status === 'number') {
      if (isApiErrorBody(error.data)) {
        return {
          status: error.status,
          code: error.data.error.code,
          message: error.data.error.message,
          fields: error.data.error.fields ?? {},
        }
      }
      return { status: error.status, code: 'HTTP_' + error.status, message: `Помилка HTTP ${error.status}.`, fields: {} }
    }
    if (error.status === 'FETCH_ERROR') {
      return { status: 'NETWORK', code: 'FETCH_ERROR', message: 'API недоступний. Перевірте, що сервер запущено.', fields: {} }
    }
    if (error.status === 'PARSING_ERROR') {
      return { status: 'PARSE', code: 'PARSING_ERROR', message: 'API повернув некоректну відповідь.', fields: {} }
    }
    return { status: 'UNKNOWN', code: String(error.status), message: 'Невідома помилка запиту.', fields: {} }
  }
  return { status: 'UNKNOWN', code: error.code ?? 'ERROR', message: error.message ?? 'Невідома помилка.', fields: {} }
}

/** 404 або некоректний формат ID: для UI це «запис не знайдено», а не збій мережі. */
export function isNotFound(problem: ApiProblem | null): boolean {
  return problem !== null && (problem.status === 404 || problem.code === 'INVALID_ID')
}
