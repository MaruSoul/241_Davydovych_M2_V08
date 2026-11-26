import type { RequestStatus } from '../../shared/api/types'

/** Статус реєстрації: текст + значок, не лише колір. */
export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return status === 'Active' ? (
    <span className="badge badge--success">● Активна</span>
  ) : (
    <span className="badge badge--muted">⊘ Скасована</span>
  )
}
