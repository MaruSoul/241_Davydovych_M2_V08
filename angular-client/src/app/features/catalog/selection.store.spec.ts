import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { previewTotalMinor } from '../../core/util/money';
import { MAX_SELECTION, SelectionStore } from './selection.store';

describe('A-T01 Signals: SelectionStore, computed і чисте обчислення суми', () => {
  it('toggle додає й прибирає ID; computed count і sortedIds оновлюються; ліміт не перевищується', () => {
    const store = TestBed.inject(SelectionStore);
    store.toggle('res-07');
    store.toggle('res-02');
    expect(store.count()).toBe(2);
    expect(store.sortedIds()).toEqual(['res-02', 'res-07']);

    store.toggle('res-07'); // повторний toggle – прибрати
    expect(store.ids()).toEqual(['res-02']);

    for (let i = 0; i < MAX_SELECTION + 3; i++) store.toggle(`res-x${i}`);
    expect(store.count()).toBe(MAX_SELECTION);

    store.clear();
    expect(store.count()).toBe(0);
  });

  it('попередня сума реєстрації: копійки × кількість, нульова ціна, невалідна кількість', () => {
    expect(previewTotalMinor(63800, 4)).toBe(255200);
    expect(previewTotalMinor(0, 2)).toBe(0);
    expect(previewTotalMinor(63800, 0)).toBeNull();
    expect(previewTotalMinor(63800, 2.5)).toBeNull();
  });
});
