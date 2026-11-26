import { createBrowserRouter, type RouteObject } from 'react-router'
import { CatalogPage } from '../features/catalog/CatalogPage'
import { ResourceDetailPage } from '../features/catalog/ResourceDetailPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { NewRequestPage } from '../features/requests/NewRequestPage'
import { RequestDetailPage } from '../features/requests/RequestDetailPage'
import { RequestsPage } from '../features/requests/RequestsPage'
import { AppLayout } from './layout/AppLayout'
import { NotFoundPage } from './NotFoundPage'
import { RouteErrorPage } from './RouteErrorPage'

/**
 * React Router у Data Mode. Вкладений layout + маршрути з параметрами ID.
 * Невідомий шлях обробляє маршрут "*", помилки рендеру – errorElement.
 */
const loadAdmin = () => import('../features/admin/adminEntry')

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'catalog/:resourceId', element: <ResourceDetailPage /> },
      { path: 'catalog/:resourceId/register', element: <NewRequestPage /> },
      { path: 'requests', element: <RequestsPage /> },
      { path: 'requests/:requestId', element: <RequestDetailPage /> },
      {
        // Lazy: код адмін-області потрапляє в окремий chunk і вантажиться лише при переході.
        path: 'admin',
        lazy: () => loadAdmin().then((m) => ({ Component: m.AdminLayout })),
        children: [
          { path: 'resources/new', lazy: () => loadAdmin().then((m) => ({ Component: m.CreateResourcePage })) },
          { path: 'resources/:resourceId/edit', lazy: () => loadAdmin().then((m) => ({ Component: m.EditResourcePage })) },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
