import { Injectable, computed, signal } from '@angular/core';

export const MAX_SELECTION = 20;

/**
 * Клієнтський стан «Моя добірка» на Signals: лише ID майстер-класів.
 * Серверні дані (ціна, залишок) не копіюються сюди – їх читає API-сервіс.
 * Сигнал оновлюється лише через методи сервісу, ззовні він доступний тільки для читання.
 */
@Injectable({ providedIn: 'root' })
export class SelectionStore {
  private readonly idsState = signal<readonly string[]>([]);

  readonly ids = this.idsState.asReadonly();
  readonly count = computed(() => this.idsState().length);
  readonly sortedIds = computed(() => [...this.idsState()].sort());

  isSelected(id: string): boolean {
    return this.idsState().includes(id);
  }

  toggle(id: string): void {
    this.idsState.update((ids) => {
      if (ids.includes(id)) return ids.filter((x) => x !== id);
      return ids.length >= MAX_SELECTION ? ids : [...ids, id];
    });
  }

  clear(): void {
    this.idsState.set([]);
  }
}
