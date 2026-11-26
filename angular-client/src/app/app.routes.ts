import { Routes } from '@angular/router';
import { CatalogPage } from './features/catalog/catalog-page';
import { ResourceDetail } from './features/catalog/resource-detail';
import { resourceResolver } from './features/catalog/resource.resolver';
import { DashboardPage } from './features/dashboard/dashboard-page';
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
    path: '**',
    component: NotFoundPage,
    title: 'Сторінку не знайдено · Конференц-центр · Angular',
  },
];
