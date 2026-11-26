import { Component, computed, input, output } from '@angular/core';

type Kind = 'loading' | 'error' | 'empty' | 'info' | 'success' | 'warning';
const ICONS: Record<Kind, string> = {
  loading: '⏳',
  error: '⚠️',
  empty: '∅',
  info: 'ℹ️',
  success: '✓',
  warning: '!',
};

/** Єдиний спосіб показати стан запиту: текст + роль (status/alert), не лише колір. */
@Component({
  selector: 'app-status-panel',
  template: `
    <div
      class="status-panel status-panel--{{ kind() }}"
      [attr.role]="isAlert() ? 'alert' : 'status'"
      [attr.aria-live]="isAlert() ? 'assertive' : 'polite'"
    >
      <p class="status-panel__title">
        <span aria-hidden="true">{{ icon() }} </span>{{ title() }}
      </p>
      <div class="status-panel__body"><ng-content /></div>
      @if (retryable()) {
        <button type="button" class="button" (click)="retry.emit()">Повторити</button>
      }
    </div>
  `,
})
export class StatusPanel {
  readonly kind = input.required<Kind>();
  readonly title = input.required<string>();
  readonly retryable = input(false);
  readonly retry = output<void>();
  protected readonly isAlert = computed(() => this.kind() === 'error' || this.kind() === 'warning');
  protected readonly icon = computed(() => ICONS[this.kind()]);
}
