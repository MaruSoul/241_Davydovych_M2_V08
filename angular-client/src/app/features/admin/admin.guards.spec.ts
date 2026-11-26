import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UiSettingsService } from '../../core/ui-settings.service';
import { HasUnsavedChanges, editorRoleGuard, unsavedChangesGuard } from './admin.guards';

@Component({ selector: 'app-home-stub', template: '<h1>Огляд</h1>' })
class HomeStub {}

@Component({ selector: 'app-admin-stub', template: '<h1>Адмін</h1>' })
class AdminStub {}

/** Форма-заглушка: «брудна», рішення користувача задає тест. */
@Component({ selector: 'app-dirty-editor-stub', template: '<h1>Редактор</h1>' })
class DirtyEditorStub implements HasUnsavedChanges {
  static decision = false;
  canLeave(): Promise<boolean> {
    return Promise.resolve(DirtyEditorStub.decision);
  }
}

describe('A-T04 guards: демо-роль (canMatch) і незбережена форма (canDeactivate)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: HomeStub },
          { path: 'admin', canMatch: [editorRoleGuard], component: AdminStub },
          { path: 'edit', canDeactivate: [unsavedChangesGuard], component: DirtyEditorStub },
          { path: 'catalog', component: HomeStub },
        ]),
      ],
    });
  });

  it('відвідувач отримує redirect на огляд з поясненням; редактор відкриває адмін-маршрут', async () => {
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    TestBed.inject(UiSettingsService).role.set('viewer');

    await harness.navigateByUrl('/admin');
    expect(router.url).toBe('/');
    expect(router.lastSuccessfulNavigation()?.extras.state?.['notice']).toContain(
      'лише в демо-ролі «Редактор»',
    );

    TestBed.inject(UiSettingsService).role.set('editor');
    await harness.navigateByUrl('/admin');
    expect(router.url).toBe('/admin');
    expect(harness.routeNativeElement?.textContent).toContain('Адмін');
  });

  it('незбережена форма: «Залишитися» блокує перехід, «Піти» – дозволяє', async () => {
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    await harness.navigateByUrl('/edit');

    DirtyEditorStub.decision = false;
    await harness.navigateByUrl('/catalog');
    expect(router.url).toBe('/edit');

    DirtyEditorStub.decision = true;
    await harness.navigateByUrl('/catalog');
    expect(router.url).toBe('/catalog');
  });
});
