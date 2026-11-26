import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, combineLatest, map, startWith, switchMap } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { Page, RegistrationRequest, RequestStatus } from '../../core/api/models';
import { formatMinor } from '../../core/util/money';
import { Pagination } from '../../shared/ui/pagination';
import { StatusPanel } from '../../shared/ui/status-panel';
import { CancelRequestButton } from './cancel-request-button';
import { RequestStatusBadge } from './request-status-badge';
import { ResourceTitle } from './resource-title';

const PAGE_SIZE = 10;
type StatusFilter = 'all' | RequestStatus;

/** Перелік реєстрацій: фільтр статусу й сторінка в queryParams, скасування з оновленням списку. */
@Component({
  selector: 'app-requests-page',
  imports: [
    RouterLink,
    StatusPanel,
    Pagination,
    CancelRequestButton,
    RequestStatusBadge,
    ResourceTitle,
  ],
  template: `
    <section aria-labelledby="requests-title">
      <h1 id="requests-title">Реєстрації учасників</h1>
      <div class="segmented" role="group" aria-label="Статус реєстрації">
        @for (option of options; track option.value) {
          <button
            type="button"
            class="button"
            [attr.aria-pressed]="status() === option.value"
            (click)="setStatus(option.value)"
          >
            {{ option.label }}
          </button>
        }
      </div>
      @let state = list();
      @switch (state.status) {
        @case ('loading') {
          <app-status-panel kind="loading" title="Завантаження реєстрацій…" />
        }
        @case ('error') {
          <app-status-panel
            kind="error"
            title="Не вдалося завантажити реєстрації"
            [retryable]="true"
            (retry)="reload$.next()"
          />
        }
        @case ('ok') {
          @if (state.status === 'ok') {
            @if (state.data.items.length === 0) {
              <app-status-panel kind="empty" title="Реєстрацій із таким статусом немає" />
            } @else {
              <div
                class="table-wrap"
                tabindex="0"
                aria-label="Таблиця реєстрацій, прокручується горизонтально"
              >
                <table class="table">
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Майстер-клас</th>
                      <th scope="col">Місць</th>
                      <th scope="col">Сума</th>
                      <th scope="col">Статус</th>
                      <th scope="col">Створено (UTC)</th>
                      <th scope="col">Дія</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (request of state.data.items; track request.id) {
                      <tr>
                        <td>
                          <a [routerLink]="['/requests', request.id]">{{ request.id }}</a>
                        </td>
                        <td><app-resource-title [resourceId]="request.resourceId" /></td>
                        <td>{{ request.quantity }}</td>
                        <td>{{ money(request.totalMinor) }}</td>
                        <td><app-request-status-badge [status]="request.status" /></td>
                        <td>
                          <time [attr.datetime]="request.createdAt">{{
                            request.createdAt.replace('T', ' ').slice(0, 16)
                          }}</time>
                        </td>
                        <td>
                          <app-cancel-request-button
                            [request]="request"
                            (cancelled)="reload$.next()"
                          />
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <app-pagination
                [page]="page()"
                [pageSize]="pageSize"
                [total]="state.data.total"
                (pageChange)="setPage($event)"
              />
            }
          }
        }
      }
    </section>
  `,
})
export class RequestsPage {
  private readonly api = inject(ConferenceApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly options: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Усі' },
    { value: 'Active', label: 'Активні' },
    { value: 'Cancelled', label: 'Скасовані' },
  ];
  protected readonly reload$ = new Subject<void>();
  protected readonly money = formatMinor;

  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly status = computed<StatusFilter>(() => {
    const value = this.query().get('status');
    return value === 'Active' || value === 'Cancelled' ? value : 'all';
  });
  protected readonly page = computed(() => {
    const raw = Number(this.query().get('page') ?? '1');
    return Number.isInteger(raw) && raw >= 1 ? raw : 1;
  });

  protected readonly list = toSignal(
    combineLatest([this.route.queryParamMap, this.reload$.pipe(startWith(undefined))]).pipe(
      map(() => ({ status: this.status(), page: this.page() })),
      switchMap(({ status, page }) =>
        this.api
          .getRequests({ ...(status !== 'all' ? { status } : {}), page, pageSize: PAGE_SIZE })
          .pipe(toLoadState()),
      ),
    ),
    { initialValue: { status: 'loading' } as LoadState<Page<RegistrationRequest>> },
  );

  protected setStatus(value: StatusFilter): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: value === 'all' ? {} : { status: value },
    });
  }

  protected setPage(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
  }
}
