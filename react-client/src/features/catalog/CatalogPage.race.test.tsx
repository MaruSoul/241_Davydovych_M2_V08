import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deferred, jsonResponse, renderRoutes } from '../../test/renderWithProviders'
import { CatalogPage } from './CatalogPage'
import type { Resource } from '../../shared/api/types'

function resource(id: string, title: string): Resource {
  return {
    id,
    categoryId: 'cat-01',
    title,
    description: '',
    priceMinor: 10000,
    available: 5,
    isActive: true,
    version: 1,
    tags: [],
    details: { startsAt: '2026-12-03T13:00:00.000Z', speakerName: 'Олена Демо' },
  }
}

function page(items: Resource[]) {
  return { items, total: items.length, page: 1, pageSize: 8 }
}

afterEach(() => vi.unstubAllGlobals())

describe('R-T06 швидкий пошук і старий повільний результат', () => {
  it('повільна відповідь для попереднього q не підміняє результат останнього введення', async () => {
    const slowFirst = deferred<Response>()
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      if (url.pathname.endsWith('/categories')) return Promise.resolve(jsonResponse({ items: [] }))
      const q = url.searchParams.get('q')
      if (q === 'Web') return slowFirst.promise // перший пошук «зависає»
      if (q === 'Data') return Promise.resolve(jsonResponse(page([resource('res-03', 'Data Forum 03')])))
      return Promise.resolve(jsonResponse(page([resource('res-01', 'Початковий список')])))
    })
    vi.stubGlobal('fetch', fetchMock)

    renderRoutes([{ path: '/catalog', element: <CatalogPage /> }], ['/catalog'])
    expect(await screen.findByText('Початковий список')).toBeInTheDocument()

    const user = userEvent.setup()
    const input = screen.getByLabelText('Пошук за назвою або описом')
    await user.type(input, 'Web')
    // чекаємо, поки debounce відправить запит q=Web
    await waitFor(() => expect(fetchMock.mock.calls.some(([req]) => String(req instanceof Request ? req.url : req).includes('q=Web'))).toBe(true))

    await user.clear(input)
    await user.type(input, 'Data')
    expect(await screen.findByText('Data Forum 03')).toBeInTheDocument()

    // Тепер «запізніла» відповідь для q=Web нарешті приходить.
    await act(async () => {
      slowFirst.resolve(jsonResponse(page([resource('res-02', 'Застарілий Web Forum')])))
      await slowFirst.promise
    })

    expect(screen.getByText('Data Forum 03')).toBeInTheDocument()
    expect(screen.queryByText('Застарілий Web Forum')).not.toBeInTheDocument()
    expect(screen.getByText('Знайдено: 1')).toBeInTheDocument()
  })
})
