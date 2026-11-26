import { Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, combineLatest, startWith, switchMap } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { RegistrationRequest } from '../../core/api/models';
import { formatUtc } from '../../core/util/datetime';
import { formatMinor } from '../../core/util/money';
import { StatusPanel } from '../../shared/ui/status-panel';
import { CancelRequestButton } from './cancel-request-button';
import { RequestStatusBadge } from './request-status-badge';
import { ResourceTitle } from './resource-title';

/** Деталі реєстрації: зафіксована ціна місця й сума від API, статус, посилання на майстер-клас. */
@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, StatusPanel, CancelRequestButton, RequestStatusBadge, ResourceTitle],
  template: `
    @let state = load();
    @switch (state.status) {
      @case ('loading') {
        <app-status-panel kind="loading" title="Завантаження реєстрації…" />
      }
      @case ('error') {
        @if (state.status === 'error') {
          @if (state.problem.isNotFound) {
            <h1>Реєстрацію не знайдено</h1>
            <app-status-panel kind="empty" [title]="'Реєстрації «' + requestId() + '» немає.'">
              <a routerLink="/requests">До переліку реєстрацій</a>
            </app-status-panel>
          } @else {
            <app-status-panel
              kind="error"
              title="Не вдалося завантажити реєстрацію"
              [retryable]="true"
              (retry)="reload$.next()"
            >
              <p>{{ state.problem.message }}</p>
            </app-status-panel>
          }
        }
      }
      @case ('ok') {
        @if (state.status === 'ok') {
          @let r = state.data;
          <article class="detail" aria-labelledby="req-title">
            <p><a routerLink="/requests">← До реєстрацій</a></p>
            <h1 id="req-title">Реєстрація {{ r.id }}</h1>
            @if (justCreated && r.status === 'Active') {
              <app-status-panel kind="success" title="Реєстрацію створено">
                <p>API зафіксував ціну місця й суму. Залишок майстер-класу зменшено.</p>
              </app-status-panel>
            }
            <dl class="detail__grid">
              <dt>Статус</dt>
              <dd><app-request-status-badge [status]="r.status" /></dd>
              <dt>Майстер-клас</dt>
              <dd><app-resource-title [resourceId]="r.resourceId" /></dd>
              <dt>Учасників</dt>
              <dd>{{ r.quantity }} × місце учасника</dd>
              <dt>Ціна місця (зафіксована)</dt>
              <dd>{{ money(r.unitPriceMinor) }}</dd>
              <dt>Сума (від API)</dt>
              <dd>
                <strong>{{ money(r.totalMinor) }}</strong>
              </dd>
              <dt>Код учасника</dt>
              <dd>{{ r.customerCode }}</dd>
              <dt>Створено</dt>
              <dd>
                <time [attr.datetime]="r.createdAt">{{ utc(r.createdAt) }}</time>
              </dd>
            </dl>
            <div class="detail__actions">
              @if (r.status === 'Cancelled') {
                <p class="notice">
                  Реєстрацію скасовано. Повторне скасування не повертає місця вдруге; запис
                  лишається в історії.
                </p>
              } @else {
                <app-cancel-request-button [request]="r" (cancelled)="reload$.next()" />
              }
            </div>
          </article>
        }
      }
    }
  `,
})
export class RequestDetail {
  private readonly api = inject(ConferenceApiService);
  /** Параметр маршруту :requestId через withComponentInputBinding. */
  readonly requestId = input.required<string>();
  protected readonly justCreated = Boolean(
    inject(Router).currentNavigation()?.extras.state?.['justCreated'],
  );
  protected readonly reload$ = new Subject<void>();
  protected readonly money = formatMinor;
  protected readonly utc = formatUtc;

  protected readonly load = toSignal(
    combineLatest([toObservable(this.requestId), this.reload$.pipe(startWith(undefined))]).pipe(
      switchMap(([id]) => this.api.getRequest(id).pipe(toLoadState())),
    ),
    { initialValue: { status: 'loading' } as LoadState<RegistrationRequest> },
  );
}
