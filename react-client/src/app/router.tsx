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
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
