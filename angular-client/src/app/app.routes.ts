import { Routes } from '@angular/router';
import { CatalogPage } from './features/catalog/catalog-page';
import { ResourceDetail } from './features/catalog/resource-detail';
import { resourceResolver } from './features/catalog/resource.resolver';
import { DashboardPage } from './features/dashboard/dashboard-page';
import { editorRoleGuard } from './features/admin/admin.guards';
import { NewRequestPage } from './features/requests/new-request-page';
import { RequestDetail } from './features/requests/request-detail';
import { RequestsPage } from './features/requests/requests-page';
import { NotFoundPage } from './not-found-page';

/**
 * Маршрути Angular Router. Параметр :resourceId, resolver для даних сторінки,
 * query parameters каталогу, title для кожної сторінки, '**' для 404.
 */
export const routes: Routes = [
  { path: '', component: DashboardPage, title: 'Огляд · Конференц-центр · Angular' },
  {
    path: 'catalog',
    component: CatalogPage,
    title: 'Каталог майстер-класів · Конференц-центр · Angular',
  },
  {
    path: 'catalog/:resourceId',
    component: ResourceDetail,
    resolve: { load: resourceResolver },
    runGuardsAndResolvers: 'always',
  },
  {
    path: 'catalog/:resourceId/register',
    component: NewRequestPage,
    resolve: { load: resourceResolver },
    title: 'Реєстрація учасників · Конференц-центр · Angular',
  },
  { path: 'requests', component: RequestsPage, title: 'Реєстрації · Конференц-центр · Angular' },
  {
    path: 'requests/:requestId',
    component: RequestDetail,
    title: 'Реєстрація · Конференц-центр · Angular',
  },
  {
    // Lazy: адмін-область – окремий chunk; canMatch не дає завантажити його відвідувачу.
    path: 'admin',
    canMatch: [editorRoleGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    component: NotFoundPage,
    title: 'Сторінку не знайдено · Конференц-центр · Angular',
  },
];
