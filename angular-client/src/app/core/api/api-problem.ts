import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from './models';

/**
 * Нормалізована помилка API. Interceptor перетворює HttpErrorResponse на ApiProblem,
 * тому компоненти не розбирають сирі HTTP-відповіді.
 */
export class ApiProblem extends Error {
  constructor(
    readonly status: number | 'NETWORK' | 'PARSE',
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiProblem';
  }

  get isNotFound(): boolean {
    return this.status === 404 || this.code === 'INVALID_ID';
  }

  /** 4xx – визначена відмова; 0/5xx – невідомо, чи зміна відбулася. */
  get isUncertain(): boolean {
    return this.status === 'NETWORK' || (typeof this.status === 'number' && this.status >= 500);
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiErrorBody).error?.code === 'string'
  );
}

export function toApiProblem(error: unknown): ApiProblem {
  if (error instanceof ApiProblem) return error;
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return new ApiProblem(
        'NETWORK',
        'NETWORK',
        'API недоступний. Перевірте, що сервер запущено.',
      );
    }
    if (isApiErrorBody(error.error)) {
      const body = error.error.error;
      return new ApiProblem(error.status, body.code, body.message, body.fields ?? {});
    }
    return new ApiProblem(error.status, `HTTP_${error.status}`, `Помилка HTTP ${error.status}.`);
  }
  return new ApiProblem('NETWORK', 'UNKNOWN', 'Невідома помилка.');
}
