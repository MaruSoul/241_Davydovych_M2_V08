import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { RouterProvider, createMemoryRouter, type RouteObject } from 'react-router'
import { makeStore } from '../app/store'
import { UiSettingsProvider, type DemoRole } from '../app/UiSettingsContext'

/** Рендер маршрутів із новим store на кожен тест: кеш RTK Query не протікає між тестами. */
export function renderRoutes(routes: RouteObject[], initialEntries: string[], options: { role?: DemoRole } = {}) {
  const store = makeStore()
  const router = createMemoryRouter(routes, { initialEntries })
  const utils = render(
    <Provider store={store}>
      <UiSettingsProvider initialRole={options.role}>
        <RouterProvider router={router} />
      </UiSettingsProvider>
    </Provider>,
  )
  return { store, router, ...utils }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** Керований Promise для тестів гонок: відповідь віддається тоді, коли тест вирішить. */
export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}
