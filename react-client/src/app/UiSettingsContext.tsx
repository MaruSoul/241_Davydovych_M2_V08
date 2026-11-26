import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/**
 * Наскрізні налаштування інтерфейсу: тема та демонстраційна роль.
 * Це НЕ серверні дані й не другий кеш каталогу: зміна теми чи ролі не перезапитує
 * майстер-класи, бо жоден query не залежить від цього контексту.
 * Роль – навчальна імітація: заголовок X-Demo-Role легко підробити,
 * справжня перевірка прав належить серверу.
 */
export type Theme = 'light' | 'dark'
export type DemoRole = 'viewer' | 'editor'

interface UiSettings {
  theme: Theme
  role: DemoRole
  setTheme: (theme: Theme) => void
  setRole: (role: DemoRole) => void
}

const UiSettingsContext = createContext<UiSettings | null>(null)

const STORAGE_KEY = 'conference-react-ui'

function readStored(): { theme: Theme; role: DemoRole } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (parsed && typeof parsed === 'object') {
      const value = parsed as Record<string, unknown>
      return {
        theme: value['theme'] === 'dark' ? 'dark' : 'light',
        role: value['role'] === 'editor' ? 'editor' : 'viewer',
      }
    }
  } catch {
    // localStorage недоступний (приватний режим) – працюємо з типовими значеннями
  }
  return { theme: 'light', role: 'viewer' }
}

export function UiSettingsProvider({ children, initialRole }: { children: ReactNode; initialRole?: DemoRole }) {
  const [theme, setTheme] = useState<Theme>(() => readStored().theme)
  const [role, setRole] = useState<DemoRole>(() => initialRole ?? readStored().role)

  // Зовнішня синхронізація: атрибут теми на <html> і збереження в localStorage.
  useEffect(() => {
    document.documentElement.dataset['theme'] = theme
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, role }))
    } catch {
      // ігноруємо: налаштування просто не збережеться між сесіями
    }
  }, [theme, role])

  const value = useMemo(() => ({ theme, role, setTheme, setRole }), [theme, role])
  return <UiSettingsContext.Provider value={value}>{children}</UiSettingsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUiSettings(): UiSettings {
  const context = useContext(UiSettingsContext)
  if (!context) throw new Error('useUiSettings потребує UiSettingsProvider')
  return context
}
