import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { toApiProblem } from '../api/api-problem';

/**
 * Останній у ланцюжку: будь-яку HTTP-помилку перетворює на ApiProblem
 * (status, code, message, fields), щоб компоненти мали один формат помилок.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(catchError((error: unknown) => throwError(() => toApiProblem(error))));
