interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize && page === 1) return null
  return (
    <nav className="pagination" aria-label="Сторінки каталогу">
      <button type="button" className="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        ← Попередня
      </button>
      <span aria-current="page">
        Сторінка {page} з {pageCount}
      </span>
      <button type="button" className="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        Наступна →
      </button>
    </nav>
  )
}
