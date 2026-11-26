import { Observable, catchError, map, of, startWith } from 'rxjs';
import { ApiProblem, toApiProblem } from './api-problem';

/** Явний стан завантаження для шаблону: loading / error / ok. */
export type LoadState<T> =
  { status: 'loading' } | { status: 'error'; problem: ApiProblem } | { status: 'ok'; data: T };

/** Оператор: Observable<T> → Observable<LoadState<T>> з початковим loading і перехопленою помилкою. */
export function toLoadState<T>() {
  return (source: Observable<T>): Observable<LoadState<T>> =>
    source.pipe(
      map((data): LoadState<T> => ({ status: 'ok', data })),
      startWith<LoadState<T>>({ status: 'loading' }),
      catchError((error: unknown) =>
        of<LoadState<T>>({ status: 'error', problem: toApiProblem(error) }),
      ),
    );
}
