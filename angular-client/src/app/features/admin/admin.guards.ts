import { inject } from '@angular/core';
import { CanDeactivateFn, CanMatchFn, RedirectCommand, Router } from '@angular/router';
import { UiSettingsService } from '../../core/ui-settings.service';

/**
 * canMatch: для ролі «Відвідувач» адмін-маршрут не збігається, і lazy chunk навіть не вантажиться.
 * Зрозумілий redirect на огляд із поясненням. Це лише UI-обмеження: права перевіряє сервер.
 */
export const editorRoleGuard: CanMatchFn = () => {
  if (inject(UiSettingsService).role() === 'editor') return true;
  const router = inject(Router);
  return new RedirectCommand(router.parseUrl('/'), {
    state: {
      notice:
        'Редактор майстер-класів доступний лише в демо-ролі «Редактор». Перемкніть роль у шапці.',
    },
  });
};

export interface HasUnsavedChanges {
  /** true – можна йти; Promise – чекаємо рішення користувача в діалозі сторінки. */
  canLeave(): boolean | Promise<boolean>;
}

/** canDeactivate: попередження перед втратою незбереженої форми. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  component.canLeave();
