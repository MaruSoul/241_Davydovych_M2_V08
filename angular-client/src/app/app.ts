import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DemoRole, UiSettingsService } from './core/ui-settings.service';
import { SelectionStore } from './features/catalog/selection.store';

/** Оболонка застосунку: навігація, налаштування UI, місце для маршруту. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly settings = inject(UiSettingsService);
  protected readonly selection = inject(SelectionStore);

  protected setRole(value: string): void {
    this.settings.role.set(value as DemoRole);
  }
}
