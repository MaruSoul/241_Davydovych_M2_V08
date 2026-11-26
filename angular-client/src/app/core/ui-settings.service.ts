import { Injectable, effect, signal } from '@angular/core';

export type Theme = 'light' | 'dark';
export type DemoRole = 'viewer' | 'editor';

const STORAGE_KEY = 'conference-angular-ui';

function readStored(): { theme: Theme; role: DemoRole } {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (parsed && typeof parsed === 'object') {
      const value = parsed as Record<string, unknown>;
      return {
        theme: value['theme'] === 'dark' ? 'dark' : 'light',
        role: value['role'] === 'editor' ? 'editor' : 'viewer',
      };
    }
  } catch {
    // localStorage недоступний – типові значення
  }
  return { theme: 'light', role: 'viewer' };
}

/**
 * Наскрізні налаштування UI на Signals: тема й демонстраційна роль.
 * Роль – навчальна імітація заголовка X-Demo-Role, не справжня авторизація.
 */
@Injectable({ providedIn: 'root' })
export class UiSettingsService {
  private readonly stored = readStored();
  readonly theme = signal<Theme>(this.stored.theme);
  readonly role = signal<DemoRole>(this.stored.role);

  constructor() {
    // effect синхронізує сигнали із зовнішнім світом: атрибут <html> і localStorage.
    effect(() => {
      const theme = this.theme();
      const role = this.role();
      document.documentElement.dataset['theme'] = theme;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, role }));
      } catch {
        // ігноруємо
      }
    });
  }

  toggleTheme(): void {
    this.theme.update((theme) => (theme === 'light' ? 'dark' : 'light'));
  }
}
