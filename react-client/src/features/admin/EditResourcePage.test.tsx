import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoutes } from '../../test/renderWithProviders'
import { EditResourcePage } from './EditResourcePage'
import type { Resource } from '../../shared/api/types'

afterEach(() => vi.unstubAllGlobals())

function resource(version: number, speakerName: string): Resource {
  return {
    id: 'res-03', categoryId: 'cat-03', title: 'Data Forum 03', description: '', priceMinor: 11300, available: 7,
    isActive: true, version, tags: ['навчальний'], details: { startsAt: '2026-12-03T13:00:00.000Z', speakerName },
  }
}

describe('R-T04 помилка форми та збереження введення', () => {
  it('локальна помилка: speakerName довший за 80 і від’ємна ціна не надсилаються, введене лишається', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : String(input))
      if (url.pathname.endsWith('/categories')) return jsonResponse({ items: [{ id: 'cat-03', name: 'Data Forum' }] })
      return jsonResponse(resource(2, 'Ірина Навчальна'))
    })
    vi.stubGlobal('fetch', fetchMock)
    renderRoutes([{ path: '/admin/resources/:resourceId/edit', element: <EditResourcePage /> }], ['/admin/resources/res-03/edit'], { role: 'editor' })
    const user = userEvent.setup()
    const speaker = await screen.findByLabelText('Доповідач')

    await user.clear(speaker)
    await user.type(speaker, 'Я'.repeat(81))
    await user.clear(screen.getByLabelText('Ціна, грн'))
    await user.type(screen.getByLabelText('Ціна, грн'), '-5')
    await user.click(screen.getByRole('button', { name: 'Зберегти зміни' }))

    expect(await screen.findByText(/не більше 80 символів \(зараз 81\)/)).toBeInTheDocument()
    expect(screen.getByText(/Ціна не може бути від’ємною/)).toBeInTheDocument()
    expect(speaker).toHaveValue('Я'.repeat(81))
    expect(speaker).toHaveAttribute('aria-invalid', 'true')
    // Жодного PATCH: невалідні дані не йдуть на сервер.
    expect(fetchMock.mock.calls.some(([req]) => req instanceof Request && req.method === 'PATCH')).toBe(false)
  })

  it('409 VERSION_CONFLICT: введення не зникає, показано різницю з актуальною версією, сліпого повтору немає', async () => {
    let getCount = 0
    const patchBodies: unknown[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const request = input instanceof Request ? input : new Request(String(input))
      const url = new URL(request.url)
      if (url.pathname.endsWith('/categories')) return jsonResponse({ items: [{ id: 'cat-03', name: 'Data Forum' }] })
      if (request.method === 'PATCH') {
        patchBodies.push(await request.json())
        return jsonResponse({ error: { code: 'VERSION_CONFLICT', message: 'Ресурс уже змінено.', fields: { expectedVersion: 'Поточна версія: 3.' } } }, 409)
      }
      getCount += 1
      // Перше читання – version 2; після конфлікту API віддає version 3 з чужою зміною.
      return jsonResponse(getCount === 1 ? resource(2, 'Ірина Навчальна') : resource(3, 'Марко Приклад'))
    }))

    renderRoutes([{ path: '/admin/resources/:resourceId/edit', element: <EditResourcePage /> }], ['/admin/resources/res-03/edit'], { role: 'editor' })
    const user = userEvent.setup()
    const speaker = await screen.findByLabelText('Доповідач')
    await user.clear(speaker)
    await user.type(speaker, 'Олена Нова')
    await user.click(screen.getByRole('button', { name: 'Зберегти зміни' }))

    expect(await screen.findByText(/Конфлікт версій \(409\)/)).toBeInTheDocument()
    expect(patchBodies).toHaveLength(1)
    expect(patchBodies[0]).toMatchObject({ expectedVersion: 2, details: { speakerName: 'Олена Нова' } })
    expect(speaker).toHaveValue('Олена Нова')
    const row = await screen.findByRole('row', { name: /Доповідач/ })
    expect(row).toHaveTextContent('Олена Нова')
    expect(row).toHaveTextContent('Марко Приклад')

    // Свідоме рішення користувача → наступний PATCH іде вже з актуальною version 3.
    await user.click(screen.getByRole('button', { name: /Залишити мої значення/ }))
    await user.click(screen.getByRole('button', { name: 'Зберегти зміни' }))
    await waitFor(() => expect(patchBodies).toHaveLength(2))
    expect(patchBodies[1]).toMatchObject({ expectedVersion: 3, details: { speakerName: 'Олена Нова' } })
  })
})
