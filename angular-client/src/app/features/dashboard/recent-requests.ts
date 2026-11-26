import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { Page, RegistrationRequest } from '../../core/api/models';
import { formatMinor } from '../../core/util/money';
import { StatusPanel } from '../../shared/ui/status-panel';
import { RequestStatusBadge } from '../requests/request-status-badge';

@Component({
  selector: 'app-recent-requests',
  imports: [RouterLink, StatusPanel, RequestStatusBadge],
  template: `
    <section aria-labelledby="recent-title">
      <h2 id="recent-title">Останні реєстрації</h2>
      @let s = state();
      @if (s.status === 'ok') {
        <ul class="recent">
          @for (r of s.data.items; track r.id) {
            <li>
              <a [routerLink]="['/requests', r.id]">{{ r.id }}</a> · {{ r.quantity }} місць ·
              {{ money(r.totalMinor) }} ·
              <app-request-status-badge [status]="r.status" />
            </li>
          }
        </ul>
      } @else if (s.status === 'error') {
        <app-status-panel kind="error" title="Не вдалося завантажити" />
      } @else {
        <app-status-panel kind="loading" title="Завантаження…" />
      }
      <p><a routerLink="/requests">Усі реєстрації →</a></p>
    </section>
  `,
})
export class RecentRequests {
  protected readonly money = formatMinor;
  protected readonly state = toSignal(
    inject(ConferenceApiService)
      .getRequests({ sort: 'createdDesc', page: 1, pageSize: 5 })
      .pipe(toLoadState()),
    { initialValue: { status: 'loading' } as LoadState<Page<RegistrationRequest>> },
  );
}
