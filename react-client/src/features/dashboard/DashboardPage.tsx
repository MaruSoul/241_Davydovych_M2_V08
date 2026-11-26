import { Link, useLocation } from 'react-router'
import { useGetSummaryQuery } from '../../shared/api/apiSlice'
import { toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { formatMinor } from '../../shared/lib/money'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { RecentRequests } from './RecentRequests'
import { SelectionPanel } from './SelectionPanel'

/** Огляд: підсумки всього набору даних, добірка, останні реєстрації, перехід до предметного запиту. */
export function DashboardPage() {
  useDocumentTitle('Огляд')
  const summary = useGetSummaryQuery()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const problem = toApiProblem(summary.error)

  return (
    <section aria-labelledby="dashboard-title">
      <h1 id="dashboard-title">Огляд конференц-центру</h1>
      {notice && <StatusPanel kind="warning" title={notice} />}

      {summary.isLoading && <StatusPanel kind="loading" title="Завантаження підсумків…" />}
      {summary.isError && (
        <StatusPanel kind="error" title="Підсумки недоступні" onRetry={() => void summary.refetch()}>
          <p>{problem?.message}</p>
        </StatusPanel>
      )}
      {summary.data && (
        <dl className="stats" aria-busy={summary.isFetching}>
          <div className="stat">
            <dt>Активні майстер-класи</dt>
            <dd>
              {summary.data.activeResourceCount} з {summary.data.resourceCount}
            </dd>
          </div>
          <div className="stat">
            <dt>Вільних місць</dt>
            <dd>{summary.data.availableUnits}</dd>
          </div>
          <div className="stat">
            <dt>Активні реєстрації</dt>
            <dd>{summary.data.activeRequestCount}</dd>
          </div>
          <div className="stat">
            <dt>Скасовані реєстрації</dt>
            <dd>{summary.data.cancelledRequestCount}</dd>
          </div>
          <div className="stat">
            <dt>Зарезервовано місць</dt>
            <dd>{summary.data.reservedUnits}</dd>
          </div>
          <div className="stat">
            <dt>Сума активних реєстрацій</dt>
            <dd>{formatMinor(summary.data.activeAmountMinor)}</dd>
          </div>
        </dl>
      )}

      <h2>Швидкий старт</h2>
      <ul className="quick-links">
        <li>
          <Link to="/catalog">Усі майстер-класи</Link>
        </li>
        <li>
          <Link to="/catalog?categoryId=cat-01&dateFrom=2026-12-03&minAvailable=2&sort=priceAsc">
            Приклад предметного запиту: Web Forum від 03.12.2026 (UTC), для 2 учасників, за ціною
          </Link>
        </li>
      </ul>

      <SelectionPanel />
      <RecentRequests />
    </section>
  )
}
