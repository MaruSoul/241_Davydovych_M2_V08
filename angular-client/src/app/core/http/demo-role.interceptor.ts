import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { UiSettingsService } from '../ui-settings.service';

/**
 * Додає X-Demo-Role: editor до змінних запитів над /resources, якщо в UI обрано роль «Редактор».
 * Без заголовка API відповідає 403: перевірка лишається на сервері.
 */
export const demoRoleInterceptor: HttpInterceptorFn = (request, next) => {
  const settings = inject(UiSettingsService);
  const mutatesResources = request.method !== 'GET' && /\/resources(\/|$)/.test(request.url);
  if (mutatesResources && settings.role() === 'editor') {
    return next(request.clone({ setHeaders: { 'X-Demo-Role': 'editor' } }));
  }
  return next(request);
};
