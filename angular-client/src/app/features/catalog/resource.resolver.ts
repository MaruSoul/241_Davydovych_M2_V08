import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiProblem, toApiProblem } from '../../core/api/api-problem';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { Resource } from '../../core/api/models';

export type ResourceLoad =
  | { status: 'ok'; resource: Resource }
  | { status: 'not-found'; id: string }
  | { status: 'error'; id: string; problem: ApiProblem };

/**
 * Resolver майстер-класу: дані готові до показу сторінки, тож пряме відкриття URL
 * і F5 працюють. Помилку не кидаємо – повертаємо стан, щоб сторінка показала
 * «не знайдено» або «помилку з повтором», а не порожній екран.
 */
export const resourceResolver: ResolveFn<ResourceLoad> = (route) => {
  const id = route.paramMap.get('resourceId') ?? '';
  return inject(ConferenceApiService)
    .getResource(id)
    .pipe(
      map((resource): ResourceLoad => ({ status: 'ok', resource })),
      catchError((error: unknown) => {
        const problem = toApiProblem(error);
        return of<ResourceLoad>(
          problem.isNotFound ? { status: 'not-found', id } : { status: 'error', id, problem },
        );
      }),
    );
};
