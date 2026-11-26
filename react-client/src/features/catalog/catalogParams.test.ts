import { describe, expect, it } from 'vitest'
import {
  applyFilterPatch,
  parseCatalogSearch,
  serializeCatalogFilters,
  toResourceListArgs,
} from './catalogParams'

describe('R-T05 query parameters каталогу: URL → фільтри → API', () => {
  it('предметний запит варіанта 8 відновлюється з URL і перетворюється на аргументи API', () => {
    const { filters, issues } = parseCatalogSearch(
      new URLSearchParams('categoryId=cat-01&dateFrom=2026-12-03&minAvailable=2&sort=priceAsc&minPrice=100'),
    )
    expect(issues).toEqual([])
    expect(toResourceListArgs(filters)).toEqual({
      categoryId: 'cat-01',
      dateFrom: '2026-12-03',
      minAvailable: 2,
      minPriceMinor: 10000, // гривні з URL → копійки для API
      sort: 'priceAsc',
      page: 1,
      pageSize: 8,
    })
    // Round-trip: серіалізація дає той самий набір параметрів (порядок не важливий).
    const again = parseCatalogSearch(serializeCatalogFilters(filters)).filters
    expect(again).toEqual(filters)
  })

  it('некоректні значення відкидаються з поясненням, а не потрапляють у запит', () => {
    const { filters, issues } = parseCatalogSearch(
      new URLSearchParams('minAvailable=0&dateFrom=2026-02-30&sort=cheap&page=abc&minPrice=500&maxPrice=100'),
    )
    expect(filters.minAvailable).toBeNull() // N має бути додатним
    expect(filters.dateFrom).toBeNull() // 30 лютого не існує
    expect(filters.sort).toBe('title')
    expect(filters.page).toBe(1)
    expect(filters.minPrice).toBeNull()
    expect(filters.maxPrice).toBeNull()
    expect(issues).toHaveLength(5)
  })

  it('новий фільтр скидає сторінку на першу, а перехід сторінки – ні', () => {
    const { filters } = parseCatalogSearch(new URLSearchParams('page=3&sort=priceAsc'))
    expect(applyFilterPatch(filters, { minAvailable: 4 }).page).toBe(1)
    expect(applyFilterPatch(filters, { page: 4 }).page).toBe(4)
  })
})
