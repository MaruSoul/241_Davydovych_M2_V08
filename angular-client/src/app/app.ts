import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith } from 'rxjs';
import { ConferenceApiService } from './core/api/conference-api.service';
import { API_BASE_URL } from './core/config/api-config';
import { Category, Meta } from './core/api/models';

type Loadable<T> =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'success'; data: T };

/**
 * Етап 1: перевірка контракту. Компонент показує meta саме варіанта 8
 * і категорії, отримані через типізований сервіс.
 */
@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly api = inject(ConferenceApiService);
  protected readonly apiBaseUrl = inject(API_BASE_URL);

  protected readonly meta = toSignal(
    this.api.getMeta().pipe(
      map((data): Loadable<Meta> => ({ state: 'success', data })),
      startWith<Loadable<Meta>>({ state: 'loading' }),
      catchError(() => of<Loadable<Meta>>({ state: 'error' })),
    ),
    { requireSync: true },
  );

  protected readonly categories = toSignal(
    this.api.getCategories().pipe(
      map((data): Loadable<Category[]> => ({ state: 'success', data })),
      startWith<Loadable<Category[]>>({ state: 'loading' }),
      catchError(() => of<Loadable<Category[]>>({ state: 'error' })),
    ),
    { requireSync: true },
  );
}
