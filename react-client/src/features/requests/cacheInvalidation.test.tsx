import { describe, expect, it, vi, afterEach } from 'vitest'
import { makeStore } from '../../app/store'
import { api } from '../../shared/api/apiSlice'
import { jsonResponse } from '../../test/renderWithProviders'

afterEach(() => vi.unstubAllGlobals())

describe('R-T03 інвалідація кешу після успішної mutation', () => {
  it('після createRequest detail ресурсу й summary перечитуються з API, а не лишаються застарілими', async () => {
    let available = 5
    let reserved = 0
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const request = input instanceof Request ? input : new Request(String(input))
      const url = new URL(request.url)
      if (url.pathname.endsWith('/resources/res-18')) {
        return jsonResponse({
          id: 'res-18', categoryId: 'cat-03', title: 'Data Forum 18', description: '', priceMinor: 63800,
          available, isActive: true, version: 1 + reserved, tags: [],
          details: { startsAt: '2026-12-04T13:00:00.000Z', speakerName: 'Ірина Навчальна' },
        })
      }
      if (url.pathname.endsWith('/summary')) {
        return jsonResponse({ resourceCount: 24, activeResourceCount: 24, availableUnits: 217 - reserved, activeRequestCount: 6, cancelledRequestCount: 2, reservedUnits: 9 + reserved, activeAmountMinor: 0 })
      }
      if (url.pathname.endsWith('/requests') && request.method === 'POST') {
        expect(request.headers.get('Idempotency-Key')).toBe('intent-key-0001')
        const body = (await request.json()) as { quantity: number }
        available -= body.quantity
        reserved += body.quantity
        return jsonResponse({ id: 'req-000009', resourceId: 'res-18', quantity: body.quantity, status: 'Active', unitPriceMinor: 63800, totalMinor: 63800 * body.quantity, customerCode: 'DEMO-201', createdAt: '2026-11-26T12:30:00.000Z' }, 201)
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'нема' } }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    const store = makeStore()
    // Два «екрани» підписані на дані: detail ресурсу та огляд (summary).
    const detail = store.dispatch(api.endpoints.getResource.initiate('res-18'))
    const summary = store.dispatch(api.endpoints.getSummary.initiate())
    await detail
    await summary
    expect(api.endpoints.getResource.select('res-18')(store.getState()).data?.available).toBe(5)

    await store
      .dispatch(api.endpoints.createRequest.initiate({ body: { resourceId: 'res-18', quantity: 4, customerCode: 'DEMO-201' }, idempotencyKey: 'intent-key-0001' }))
      .unwrap()

    await vi.waitFor(() => {
      expect(api.endpoints.getResource.select('res-18')(store.getState()).data?.available).toBe(1)
      expect(api.endpoints.getSummary.select()(store.getState()).data?.reservedUnits).toBe(13)
    })
    detail.unsubscribe()
    summary.unsubscribe()
  })
})
