import { Link, useLocation, useParams } from 'react-router'
import { useGetRequestQuery } from '../../shared/api/apiSlice'
import { isNotFound, toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { formatUtc } from '../../shared/lib/datetime'
import { formatMinor } from '../../shared/lib/money'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { CancelRequestButton } from './CancelRequestButton'
import { RequestStatusBadge } from './RequestStatusBadge'
import { ResourceTitle } from './ResourceTitle'

/** Деталі реєстрації: збережена ціна місця й сума від API, статус, зв'язок з майстер-класом. */
export function RequestDetailPage() {
  const { requestId = '' } = useParams()
  const location = useLocation()
  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated)
  const query = useGetRequestQuery(requestId)
  useDocumentTitle(`Реєстрація ${requestId}`)
  const problem = toApiProblem(query.error)

  if (query.isLoading) return <StatusPanel kind="loading" title="Завантаження реєстрації…" />
  if (isNotFound(problem)) {
    return (
      <section aria-labelledby="req-nf">
        <h1 id="req-nf">Реєстрацію не знайдено</h1>
        <StatusPanel kind="empty" title={`Реєстрації «${requestId}» немає.`}>
          <Link to="/requests">До переліку реєстрацій</Link>
        </StatusPanel>
      </section>
    )
  }
  if (!query.data) {
    return <StatusPanel kind="error" title="Не вдалося завантажити реєстрацію" onRetry={() => void query.refetch()} />
  }

  const request = query.data
  return (
    <article aria-labelledby="req-title" className="detail">
      <p>
        <Link to="/requests">← До реєстрацій</Link>
      </p>
      <h1 id="req-title">Реєстрація {request.id}</h1>
      {justCreated && request.status === 'Active' && (
        <StatusPanel kind="success" title="Реєстрацію створено">
          <p>API зафіксував ціну місця й суму. Залишок майстер-класу зменшено.</p>
        </StatusPanel>
      )}
      <dl className="detail__grid">
        <dt>Статус</dt>
        <dd>
          <RequestStatusBadge status={request.status} />
        </dd>
        <dt>Майстер-клас</dt>
        <dd>
          <ResourceTitle resourceId={request.resourceId} />
        </dd>
        <dt>Учасників</dt>
        <dd>{request.quantity} × місце учасника</dd>
        <dt>Ціна місця (зафіксована)</dt>
        <dd>{formatMinor(request.unitPriceMinor)}</dd>
        <dt>Сума (від API)</dt>
        <dd>
          <strong>{formatMinor(request.totalMinor)}</strong>
        </dd>
        <dt>Код учасника</dt>
        <dd>{request.customerCode}</dd>
        <dt>Створено</dt>
        <dd>
          <time dateTime={request.createdAt}>{formatUtc(request.createdAt)}</time>
        </dd>
      </dl>
      <div className="detail__actions">
        {request.status === 'Cancelled' ? (
          <p className="notice">Реєстрацію скасовано. Повторне скасування не повертає місця вдруге; запис лишається в історії.</p>
        ) : (
          <CancelRequestButton request={request} />
        )}
      </div>
    </article>
  )
}
