import { NavLink, Outlet, useNavigation } from 'react-router'
import { useAppSelector } from '../hooks'
import { selectSelectionCount } from '../../features/catalog/selectionSlice'
import { useUiSettings, type DemoRole } from '../UiSettingsContext'

const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav__link nav__link--active' : 'nav__link')

/** Спільний layout: навігація, налаштування UI і місце для вкладеного маршруту. */
export function AppLayout() {
  const { theme, setTheme, role, setRole } = useUiSettings()
  const navigation = useNavigation()
  const selectionCount = useAppSelector(selectSelectionCount)

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти до змісту
      </a>
      <header className="header">
        <div className="header__inner">
          <p className="brand">Конференц-центр · React</p>
          <nav aria-label="Основна навігація">
            <ul className="nav">
              <li>
                <NavLink to="/" end className={navClass}>
                  Огляд{' '}
                  <span className="count" aria-label={`у добірці ${selectionCount}`}>
                    ★ {selectionCount}
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/catalog" className={navClass}>
                  Майстер-класи
                </NavLink>
              </li>
              <li>
                <NavLink to="/requests" className={navClass}>
                  Реєстрації
                </NavLink>
              </li>
              {role === 'editor' && (
                <li>
                  <NavLink to="/admin/resources/new" className={navClass}>
                    Новий майстер-клас
                  </NavLink>
                </li>
              )}
            </ul>
          </nav>
          <div className="header__settings">
            <label>
              Роль (демо){' '}
              <select value={role} onChange={(event) => setRole(event.target.value as DemoRole)}>
                <option value="viewer">Відвідувач</option>
                <option value="editor">Редактор</option>
              </select>
            </label>
            <button type="button" className="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              Тема: {theme === 'light' ? 'світла' : 'темна'}
            </button>
          </div>
        </div>
      </header>
      {navigation.state === 'loading' && (
        <p className="route-progress" role="status">
          Завантаження сторінки…
        </p>
      )}
      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        Час початку зберігається в UTC; фільтр дати працює за UTC-днем. Роль «Редактор» – лише навчальна
        імітація заголовка X-Demo-Role, не справжня авторизація.
      </footer>
    </>
  )
}
