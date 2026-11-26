import { Link, useSearchParams } from 'react-router'
import { useGetRequestsQuery } from '../../shared/api/apiSlice'
import { toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { formatMinor } from '../../shared/lib/money'
import { Pagination } from '../../shared/ui/Pagination'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { CancelRequestButton } from './CancelRequestButton'
import { RequestStatusBadge } from './RequestStatusBadge'
import { ResourceTitle } from './ResourceTitle'

const PAGE_SIZE = 10
type StatusFilter = 'all' | 'Active' | 'Cancelled'

function parseStatus(value: string | null): StatusFilter {
  return value === 'Active' || value === 'Cancelled' ? value : 'all'
}

/** Перелік реєстрацій: Active і Cancelled, фільтр статусу й сторінка в URL. */
export function RequestsPage() {
  useDocumentTitle('Реєстрації учасників')
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const pageRaw = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1

  const query = useGetRequestsQuery({
    ...(status !== 'all' ? { status } : {}),
    page,
    pageSize: PAGE_SIZE,
  })
  const problem = toApiProblem(query.error)

  function setFilter(next: StatusFilter) {
    const params = new URLSearchParams()
    if (next !== 'all') params.set('status', next)
    setSearchParams(params)
  }

  return (
    <section aria-labelledby="requests-title">
      <h1 id="requests-title">Реєстрації учасників</h1>
      <div className="segmented" role="group" aria-label="Статус реєстрації">
        {(['all', 'Active', 'Cancelled'] as const).map((value) => (
          <button key={value} type="button" className="button" aria-pressed={status === value} onClick={() => setFilter(value)}>
            {value === 'all' ? 'Усі' : value === 'Active' ? 'Активні' : 'Скасовані'}
          </button>
        ))}
      </div>

      {query.isLoading && <StatusPanel kind="loading" title="Завантаження реєстрацій…" />}
      {query.isError && (
        <StatusPanel kind="error" title="Не вдалося завантажити реєстрації" onRetry={() => void query.refetch()}>
          <p>{problem?.message}</p>
        </StatusPanel>
      )}
      {query.currentData && query.currentData.items.length === 0 && (
        <StatusPanel kind="empty" title="Реєстрацій із таким статусом немає" />
      )}
      {query.currentData && query.currentData.items.length > 0 && (
        <div className="table-wrap" tabIndex={0} aria-label="Таблиця реєстрацій, прокручується горизонтально">
          <table className="table" aria-busy={query.isFetching}>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Майстер-клас</th>
                <th scope="col">Місць</th>
                <th scope="col">Сума</th>
                <th scope="col">Статус</th>
                <th scope="col">Створено (UTC)</th>
                <th scope="col">Дія</th>
              </tr>
            </thead>
            <tbody>
              {query.currentData.items.map((request) => (
                <tr key={request.id}>
                  <td>
                    <Link to={`/requests/${request.id}`}>{request.id}</Link>
                  </td>
                  <td>
                    <ResourceTitle resourceId={request.resourceId} />
                  </td>
                  <td>{request.quantity}</td>
                  <td>{formatMinor(request.totalMinor)}</td>
                  <td>
                    <RequestStatusBadge status={request.status} />
                  </td>
                  <td>
                    <time dateTime={request.createdAt}>{request.createdAt.replace('T', ' ').slice(0, 16)}</time>
                  </td>
                  <td>
                    <CancelRequestButton request={request} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.currentData && (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={query.currentData.total}
          onPageChange={(next) => {
            const params = new URLSearchParams(searchParams)
            params.set('page', String(next))
            setSearchParams(params)
          }}
        />
      )}
    </section>
  )
}
