import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  template: `
    @if (pageCount() > 1) {
      <nav class="pagination" aria-label="Сторінки">
        <button
          type="button"
          class="button"
          [disabled]="page() <= 1"
          (click)="pageChange.emit(page() - 1)"
        >
          ← Попередня
        </button>
        <span aria-current="page">Сторінка {{ page() }} з {{ pageCount() }}</span>
        <button
          type="button"
          class="button"
          [disabled]="page() >= pageCount()"
          (click)="pageChange.emit(page() + 1)"
        >
          Наступна →
        </button>
      </nav>
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
}
