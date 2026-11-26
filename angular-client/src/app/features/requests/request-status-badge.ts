import { Component, input } from '@angular/core';
import { RequestStatus } from '../../core/api/models';

/** Статус реєстрації: текст + значок, не лише колір. */
@Component({
  selector: 'app-request-status-badge',
  template: `
    @if (status() === 'Active') {
      <span class="badge badge--success">● Активна</span>
    } @else {
      <span class="badge badge--muted">⊘ Скасована</span>
    }
  `,
})
export class RequestStatusBadge {
  readonly status = input.required<RequestStatus>();
}
