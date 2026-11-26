import { Component, input } from '@angular/core';

/** Залишок місць учасників: текст і значок, не лише колір. */
@Component({
  selector: 'app-availability-badge',
  template: `
    @if (!isActive()) {
      <span class="badge badge--muted">⛔ Архів</span>
    } @else if (available() === 0) {
      <span class="badge badge--danger">✕ Місць немає</span>
    } @else if (available() <= 3) {
      <span class="badge badge--warning">! Мало місць: {{ available() }}</span>
    } @else {
      <span class="badge badge--success">✓ Вільно місць: {{ available() }}</span>
    }
  `,
})
export class AvailabilityBadge {
  readonly available = input.required<number>();
  readonly isActive = input.required<boolean>();
}
