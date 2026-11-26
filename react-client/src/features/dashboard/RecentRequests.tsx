import { Link } from 'react-router'
import { useGetRequestsQuery } from '../../shared/api/apiSlice'
import { formatMinor } from '../../shared/lib/money'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { RequestStatusBadge } from '../requests/RequestStatusBadge'

export function RecentRequests() {
  const query = useGetRequestsQuery({ sort: 'createdDesc', page: 1, pageSize: 5 })
  return (
    <section aria-labelledby="recent-title">
      <h2 id="recent-title">Останні реєстрації</h2>
      {query.isLoading && <StatusPanel kind="loading" title="Завантаження…" />}
      {query.isError && <StatusPanel kind="error" title="Не вдалося завантажити" onRetry={() => void query.refetch()} />}
      {query.data && (
        <ul className="recent">
          {query.data.items.map((request) => (
            <li key={request.id}>
              <Link to={`/requests/${request.id}`}>{request.id}</Link> · {request.quantity} місць ·{' '}
              {formatMinor(request.totalMinor)} · <RequestStatusBadge status={request.status} />
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link to="/requests">Усі реєстрації →</Link>
      </p>
    </section>
  )
}
