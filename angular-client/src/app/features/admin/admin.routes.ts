import { Routes } from '@angular/router';
import { resourceResolver } from '../catalog/resource.resolver';
import { unsavedChangesGuard } from './admin.guards';
import { ResourceEditor } from './resource-editor';

/** Lazy-маршрути адмін-області (loadChildren у app.routes.ts). */
export const ADMIN_ROUTES: Routes = [
  {
    path: 'resources/new',
    component: ResourceEditor,
    canDeactivate: [unsavedChangesGuard],
    title: 'Новий майстер-клас · Конференц-центр · Angular',
  },
  {
    path: 'resources/:resourceId/edit',
    component: ResourceEditor,
    resolve: { load: resourceResolver },
    canDeactivate: [unsavedChangesGuard],
    title: 'Редагування майстер-класу · Конференц-центр · Angular',
  },
];
