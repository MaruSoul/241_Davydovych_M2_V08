import { describe, expect, it } from 'vitest'
import { formatMinor, parseUahToMinor, previewTotalMinor } from './money'
import { MAX_SELECTION, selectSelectionCount, selectionSlice, toggleSelected } from '../../features/catalog/selectionSlice'
import type { RootState } from '../../app/store'

describe('R-T01 чисте обчислення суми та selector добірки на межах', () => {
  it('попередня сума: quantity × priceMinor у цілих копійках, нульова ціна й невалідна кількість', () => {
    expect(previewTotalMinor(21800, 4)).toBe(87200)
    expect(formatMinor(87200)).toBe('872,00 грн')
    expect(previewTotalMinor(0, 3)).toBe(0) // безкоштовний майстер-клас – сума 0, а не «немає»
    expect(previewTotalMinor(12500, 0)).toBeNull() // quantity має бути ≥ 1
    expect(previewTotalMinor(12500, 1.5)).toBeNull() // дробові місця неможливі
    expect(previewTotalMinor(100_000_000, 10_000)).toBe(1_000_000_000_000) // верхні межі контракту – ще safe integer
  })

  it('гривні з форми → копійки без float-похибки; більше 2 знаків і від’ємні відхиляються', () => {
    expect(parseUahToMinor('113,5')).toBe(11350)
    expect(parseUahToMinor('0.29')).toBe(29) // 0.29 * 100 у float = 28.999…
    expect(parseUahToMinor('1,999')).toBeNull()
    expect(parseUahToMinor('-5')).toBeNull()
  })

  it('selector кількості добірки: повторний toggle прибирає ID, ліміт не перевищується', () => {
    let state = selectionSlice.reducer(undefined, toggleSelected('res-01'))
    state = selectionSlice.reducer(state, toggleSelected('res-02'))
    state = selectionSlice.reducer(state, toggleSelected('res-01'))
    const root = (selection: typeof state) => ({ selection }) as unknown as RootState
    expect(selectSelectionCount(root(state))).toBe(1)

    for (let i = 0; i < MAX_SELECTION + 5; i++) state = selectionSlice.reducer(state, toggleSelected(`res-x${i}`))
    expect(selectSelectionCount(root(state))).toBe(MAX_SELECTION)
  })
})
