import { Component, computed, inject, input } from '@angular/core';
import { SelectionStore } from './selection.store';

/** Кнопка добірки; aria-pressed передає стан без опори на колір. */
@Component({
  selector: 'app-selection-toggle',
  template: `
    <button
      type="button"
      class="button"
      [attr.aria-pressed]="selected()"
      [attr.aria-label]="(selected() ? 'Прибрати з добірки: ' : 'Додати до добірки: ') + title()"
      (click)="store.toggle(resourceId())"
    >
      {{ selected() ? '★ У добірці' : '☆ До добірки' }}
    </button>
  `,
})
export class SelectionToggle {
  protected readonly store = inject(SelectionStore);
  readonly resourceId = input.required<string>();
  readonly title = input.required<string>();
  protected readonly selected = computed(() => this.store.ids().includes(this.resourceId()));
}
