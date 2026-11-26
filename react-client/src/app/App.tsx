import { useGetCategoriesQuery, useGetMetaQuery } from '../shared/api/apiSlice'
import { API_BASE_URL } from '../shared/config/env'

/**
 * Етап 1: перевірка контракту. Екран показує, що клієнт читає meta саме варіанта 8
 * з адреси, заданої в одному місці конфігурації.
 */
export function App() {
  const meta = useGetMetaQuery()
  const categories = useGetCategoriesQuery()

  return (
    <main className="page">
      <h1>Конференц-центр · React</h1>
      <p>
        API: <code>{API_BASE_URL}</code>
      </p>

      {meta.isLoading && <p role="status">Завантаження метаданих…</p>}
      {meta.isError && (
        <p role="alert">
          API недоступний. Запустіть <code>node server.mjs --variant 8 --port 4000</code> у папці api.
        </p>
      )}
      {meta.data && (
        <section aria-labelledby="meta-title">
          <h2 id="meta-title">
            Варіант {meta.data.variant}: {meta.data.title}
          </h2>
          <dl>
            <dt>Category</dt>
            <dd>{meta.data.labels.category}</dd>
            <dt>Resource</dt>
            <dd>{meta.data.labels.resource}</dd>
            <dt>Request</dt>
            <dd>{meta.data.labels.request}</dd>
            <dt>Одиниця quantity</dt>
            <dd>{meta.data.unit}</dd>
            <dt>Поле дати</dt>
            <dd>{meta.data.dateField ?? 'немає'}</dd>
          </dl>
          <h3>Предметні поля details</h3>
          <ul>
            {meta.data.fields.map((field) => (
              <li key={field.name}>
                <code>{field.name}</code> ({field.type}): {field.description}
              </li>
            ))}
          </ul>
        </section>
      )}

      {categories.data && (
        <section aria-labelledby="cat-title">
          <h2 id="cat-title">Конференції</h2>
          <ul>
            {categories.data.map((category) => (
              <li key={category.id}>
                {category.name} <code>{category.id}</code>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
