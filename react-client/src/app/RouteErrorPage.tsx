import { Link, isRouteErrorResponse, useRouteError } from 'react-router'

/** Межа помилок маршрутизатора: неочікуваний збій рендеру чи lazy-завантаження. */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Невідома помилка'
  return (
    <main className="page">
      <h1>Щось пішло не так</h1>
      <p role="alert">Помилка: {message}</p>
      <p>
        <Link to="/">Повернутися на огляд</Link>
      </p>
    </main>
  )
}
