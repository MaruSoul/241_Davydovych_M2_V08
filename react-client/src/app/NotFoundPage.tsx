import { Link } from 'react-router'
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle'

/** Невідомий URL: зрозуміле повідомлення і шлях повернення. */
export function NotFoundPage() {
  useDocumentTitle('Сторінку не знайдено')
  return (
    <section aria-labelledby="nf-title" className="not-found">
      <h1 id="nf-title">404 · Сторінку не знайдено</h1>
      <p>Такої адреси в застосунку немає.</p>
      <p>
        <Link to="/">На огляд</Link> · <Link to="/catalog">До каталогу</Link>
      </p>
    </section>
  )
}
