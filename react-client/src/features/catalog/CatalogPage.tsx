import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useGetCategoriesQuery, useGetResourcesQuery } from '../../shared/api/apiSlice'
import { toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { Pagination } from '../../shared/ui/Pagination'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import {
  CATALOG_PAGE_SIZE,
  DEFAULT_FILTERS,
  SORT_LABELS,
  SORT_OPTIONS,
  applyFilterPatch,
  hasActiveFilters,
  parseCatalogSearch,
  serializeCatalogFilters,
  toResourceListArgs,
  type CatalogFilters,
  type SortKey,
} from './catalogParams'
import { CatalogFiltersForm } from './CatalogFiltersForm'
import { ResourceCard } from './ResourceCard'
import { SearchBox } from './SearchBox'
import { SelectionToggle } from './SelectionToggle'

/**
 * Каталог майстер-класів. Джерело істини для фільтрів, сортування й сторінки – URL.
 * Похідні значення (filters, args, categoryNames) обчислюються під час render.
 */
export function CatalogPage() {
  useDocumentTitle('Каталог майстер-класів')
  const [searchParams, setSearchParams] = useSearchParams()

  const { filters, issues } = useMemo(() => parseCatalogSearch(searchParams), [searchParams])
  // Лише в режимі розробки: fail=500 і delayMs з адреси передаються в API для перевірки C05/C06.
  // У production build цієї гілки немає, а звичайні посилання каталогу ці параметри не містять.
  const demoFail = import.meta.env.DEV && searchParams.get('fail') === '500'
  const demoDelay = import.meta.env.DEV ? Number(searchParams.get('delayMs') ?? 0) || 0 : 0
  const args = useMemo(
    () => ({
      ...toResourceListArgs(filters),
      ...(demoFail ? { fail: 500 as const } : {}),
      ...(demoDelay > 0 ? { delayMs: Math.min(demoDelay, 3000) } : {}),
    }),
    [filters, demoFail, demoDelay],
  )

  const categoriesQuery = useGetCategoriesQuery()
  const resourcesQuery = useGetResourcesQuery(args)

  const categoryNames = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.id, category.name])),
    [categoriesQuery.data],
  )

  const navigateTo = useCallback(
    (next: CatalogFilters, replace = false) => setSearchParams(serializeCatalogFilters(next), { replace }),
    [setSearchParams],
  )

  const commitSearch = useCallback(
    // Друк у пошуку не засмічує історію: замінюємо поточний запис, а не додаємо новий.
    (q: string) => navigateTo(applyFilterPatch(filters, { q }), true),
    [filters, navigateTo],
  )

  const problem = toApiProblem(resourcesQuery.error)
  // currentData належить саме поточним аргументам; data може бути від попередніх.
  const current = resourcesQuery.currentData
  const shown = current ?? resourcesQuery.data
  const isRefreshing = resourcesQuery.isFetching && !resourcesQuery.isLoading
  const formKey = JSON.stringify([filters.categoryId, filters.dateFrom, filters.minAvailable, filters.minPrice, filters.maxPrice, filters.speaker])

  return (
    <section aria-labelledby="catalog-title">
      <h1 id="catalog-title">Каталог майстер-класів</h1>
      <p className="lead">
        Предметний запит варіанта: оберіть конференцію, день початку (UTC), кількість учасників N і сортування «Ціна: від
        меншої».
      </p>

      {issues.length > 0 && (
        <StatusPanel kind="warning" title="Частину параметрів адреси пропущено">
          <ul>
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </StatusPanel>
      )}

      <div className="catalog-toolbar">
        <SearchBox value={filters.q} onCommit={commitSearch} />
        <div className="field">
          <label htmlFor="catalog-sort">Сортування</label>
          <select
            id="catalog-sort"
            value={filters.sort}
            onChange={(event) => navigateTo(applyFilterPatch(filters, { sort: event.target.value as SortKey }))}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <CatalogFiltersForm
        key={formKey}
        filters={filters}
        categories={categoriesQuery.data ?? []}
        onApply={(patch) => navigateTo(applyFilterPatch(filters, patch))}
        onReset={() => navigateTo(DEFAULT_FILTERS)}
      />

      <div className="results" aria-busy={resourcesQuery.isFetching}>
        {resourcesQuery.isLoading && <StatusPanel kind="loading" title="Завантаження майстер-класів…" />}

        {resourcesQuery.isError && !current && (
          <StatusPanel
            kind="error"
            title="Не вдалося завантажити каталог"
            onRetry={() => void resourcesQuery.refetch()}
          >
            <p>
              {problem?.message} {problem && typeof problem.status === 'number' && <code>HTTP {problem.status}</code>}
            </p>
            <p>Це помилка запиту, а не порожній результат.</p>
          </StatusPanel>
        )}

        {isRefreshing && <StatusPanel kind="loading" title="Оновлення результатів…" />}

        {!resourcesQuery.isError && shown && (
          <>
            <p className="results__count" aria-live="polite">
              Знайдено: {current ? current.total : '…'}
            </p>
            {shown.items.length === 0 ? (
              <StatusPanel kind="empty" title="За цими умовами майстер-класів немає">
                {hasActiveFilters(filters) ? (
                  <p>
                    Спробуйте зменшити кількість учасників N, раніший день або іншу конференцію.{' '}
                    <Link to="/catalog">Скинути фільтри</Link>
                  </p>
                ) : (
                  <p>У каталозі ще немає активних майстер-класів.</p>
                )}
              </StatusPanel>
            ) : (
              <div className={`card-grid${current ? '' : ' card-grid--stale'}`}>
                {shown.items.map((resource) => (
                  <ResourceCard
                    key={resource.id}
                    resource={resource}
                    categoryName={categoryNames.get(resource.categoryId)}
                    actions={<SelectionToggle resourceId={resource.id} title={resource.title} />}
                  />
                ))}
              </div>
            )}
            {current && (
              <Pagination
                page={filters.page}
                pageSize={CATALOG_PAGE_SIZE}
                total={current.total}
                onPageChange={(page) => navigateTo(applyFilterPatch(filters, { page }))}
              />
            )}
          </>
        )}
      </div>
    </section>
  )
}
