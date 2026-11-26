import { Link, useParams } from 'react-router'
import { useGetCategoriesQuery, useGetResourceQuery } from '../../shared/api/apiSlice'
import { isNotFound, toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { formatKyivTime, formatUtc } from '../../shared/lib/datetime'
import { formatMinor } from '../../shared/lib/money'
import { AvailabilityBadge } from '../../shared/ui/AvailabilityBadge'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { TagList } from '../../shared/ui/TagList'
import { useUiSettings } from '../../app/UiSettingsContext'
import { canRegister, speakerLabel } from './resourceView'
import { SelectionToggle } from './SelectionToggle'

/**
 * Сторінка майстер-класу. Працює при прямому відкритті URL: дані беруться з RTK Query
 * за resourceId з маршруту. Розрізняє «не знайдено» (404/некоректний ID) і збій HTTP.
 */
export function ResourceDetailPage() {
  const { resourceId = '' } = useParams()
  const { role } = useUiSettings()
  const resourceQuery = useGetResourceQuery(resourceId)
  const categoriesQuery = useGetCategoriesQuery()
  const resource = resourceQuery.data
  useDocumentTitle(resource?.title ?? 'Майстер-клас')

  const problem = toApiProblem(resourceQuery.error)

  if (resourceQuery.isLoading) return <StatusPanel kind="loading" title="Завантаження майстер-класу…" />

  if (isNotFound(problem)) {
    return (
      <section aria-labelledby="not-found-title">
        <h1 id="not-found-title">Майстер-клас не знайдено</h1>
        <StatusPanel kind="empty" title={`Майстер-класу з ID «${resourceId}» немає в каталозі.`}>
          <p>
            Можливо, адресу скопійовано з помилкою. <Link to="/catalog">Повернутися до каталогу</Link>
          </p>
        </StatusPanel>
      </section>
    )
  }

  if (resourceQuery.isError || !resource) {
    return (
      <StatusPanel kind="error" title="Не вдалося завантажити майстер-клас" onRetry={() => void resourceQuery.refetch()}>
        <p>{problem?.message}</p>
      </StatusPanel>
    )
  }

  const categoryName = categoriesQuery.data?.find((category) => category.id === resource.categoryId)?.name
  const registrationAllowed = canRegister(resource)

  return (
    <article className="detail" aria-labelledby="detail-title">
      <p>
        <Link to="/catalog">← До каталогу</Link>
      </p>
      <h1 id="detail-title">{resource.title}</h1>
      {resourceQuery.isFetching && <p role="status" className="muted">Оновлення даних…</p>}

      <dl className="detail__grid">
        <dt>Конференція</dt>
        <dd>{categoryName ?? resource.categoryId}</dd>

        <dt>Доповідач</dt>
        <dd className="speaker">{speakerLabel(resource.details)}</dd>

        <dt>Початок</dt>
        <dd>
          <time dateTime={resource.details.startsAt}>{formatUtc(resource.details.startsAt)}</time>
          <br />
          <span className="muted">{formatKyivTime(resource.details.startsAt)}</span>
        </dd>

        <dt>Ціна за місце</dt>
        <dd>{formatMinor(resource.priceMinor)}</dd>

        <dt>Вільні місця</dt>
        <dd>
          <AvailabilityBadge available={resource.available} isActive={resource.isActive} />
        </dd>

        <dt>Теги</dt>
        <dd>
          <TagList tags={resource.tags} />
        </dd>

        <dt>Опис</dt>
        <dd className="detail__description">{resource.description || <span className="muted">Без опису</span>}</dd>

        <dt>Службове</dt>
        <dd className="muted">
          ID <code>{resource.id}</code>, version <code>{resource.version}</code>
        </dd>
      </dl>

      <div className="detail__actions">
        {registrationAllowed ? (
          <Link className="button button--primary" to={`/catalog/${resource.id}/register`}>
            Зареєструвати учасників
          </Link>
        ) : (
          <p className="notice">
            {resource.isActive
              ? 'Реєстрація недоступна: вільних місць немає.'
              : 'Майстер-клас в архіві, нові реєстрації не приймаються.'}
          </p>
        )}
        <SelectionToggle resourceId={resource.id} title={resource.title} />
        {role === 'editor' && (
          <Link className="button" to={`/admin/resources/${resource.id}/edit`}>
            Редагувати
          </Link>
        )}
      </div>
    </article>
  )
}
