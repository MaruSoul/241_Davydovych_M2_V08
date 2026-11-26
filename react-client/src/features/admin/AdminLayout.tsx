import { Navigate, Outlet } from 'react-router'
import { useUiSettings } from '../../app/UiSettingsContext'

/**
 * Демо-guard адмін-області. Для ролі «Відвідувач» – зрозумілий redirect на огляд.
 * Це лише керування доступністю UI: справжню перевірку прав робить сервер
 * (без X-Demo-Role: editor API відповідає 403).
 */
export function AdminLayout() {
  const { role } = useUiSettings()
  if (role !== 'editor') {
    return (
      <Navigate
        to="/"
        replace
        state={{ notice: 'Редактор майстер-класів доступний лише в демо-ролі «Редактор». Перемкніть роль у шапці.' }}
      />
    )
  }
  return (
    <div className="admin">
      <p className="admin__badge">Адмін-область (демо-роль «Редактор»)</p>
      <Outlet />
    </div>
  )
}
