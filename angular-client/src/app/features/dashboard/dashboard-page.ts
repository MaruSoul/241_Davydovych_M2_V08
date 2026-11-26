import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, startWith, switchMap } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { Summary } from '../../core/api/models';
import { formatMinor } from '../../core/util/money';
import { StatusPanel } from '../../shared/ui/status-panel';
import { RecentRequests } from './recent-requests';
import { SelectionPanel } from './selection-panel';

/** Огляд: підсумки всього набору даних і швидкий перехід до предметного запиту. */
@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, StatusPanel, SelectionPanel, RecentRequests],
  template: `
    <section aria-labelledby="dashboard-title">
      <h1 id="dashboard-title">Огляд конференц-центру</h1>
      @if (notice) {
        <app-status-panel kind="warning" [title]="notice" />
      }
      @let s = summary();
      @switch (s.status) {
        @case ('loading') {
          <app-status-panel kind="loading" title="Завантаження підсумків…" />
        }
        @case ('error') {
          <app-status-panel
            kind="error"
            title="Підсумки недоступні"
            [retryable]="true"
            (retry)="reload$.next()"
          />
        }
        @case ('ok') {
          @if (s.status === 'ok') {
            <dl class="stats">
              <div class="stat">
                <dt>Активні майстер-класи</dt>
                <dd>{{ s.data.activeResourceCount }} з {{ s.data.resourceCount }}</dd>
              </div>
              <div class="stat">
                <dt>Вільних місць</dt>
                <dd>{{ s.data.availableUnits }}</dd>
              </div>
              <div class="stat">
                <dt>Активні реєстрації</dt>
                <dd>{{ s.data.activeRequestCount }}</dd>
              </div>
              <div class="stat">
                <dt>Скасовані реєстрації</dt>
                <dd>{{ s.data.cancelledRequestCount }}</dd>
              </div>
              <div class="stat">
                <dt>Зарезервовано місць</dt>
                <dd>{{ s.data.reservedUnits }}</dd>
              </div>
              <div class="stat">
                <dt>Сума активних реєстрацій</dt>
                <dd>{{ money(s.data.activeAmountMinor) }}</dd>
              </div>
            </dl>
          }
        }
      }
      <h2>Швидкий старт</h2>
      <ul class="quick-links">
        <li><a routerLink="/catalog">Усі майстер-класи</a></li>
        <li>
          <a
            routerLink="/catalog"
            [queryParams]="{
              categoryId: 'cat-01',
              dateFrom: '2026-12-03',
              minAvailable: 2,
              sort: 'priceAsc',
            }"
          >
            Приклад предметного запиту: Web Forum від 03.12.2026 (UTC), для 2 учасників, за ціною
          </a>
        </li>
      </ul>
      <app-selection-panel />
      <app-recent-requests />
    </section>
  `,
})
export class DashboardPage {
  private readonly api = inject(ConferenceApiService);
  protected readonly notice: string | null =
    (inject(Router).currentNavigation()?.extras.state?.['notice'] as string | undefined) ?? null;
  protected readonly reload$ = new Subject<void>();
  protected readonly summary = toSignal(
    this.reload$.pipe(
      startWith(undefined),
      switchMap(() => this.api.getSummary().pipe(toLoadState())),
    ),
    { initialValue: { status: 'loading' } as LoadState<Summary> },
  );
  protected readonly money = formatMinor;
}
