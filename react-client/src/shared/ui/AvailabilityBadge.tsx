/** Залишок місць. Стан передається текстом і значком, а не лише кольором. */
export function AvailabilityBadge({ available, isActive, unit = 'місць' }: { available: number; isActive: boolean; unit?: string }) {
  if (!isActive) return <span className="badge badge--muted">⛔ Архів</span>
  if (available === 0) return <span className="badge badge--danger">✕ Місць немає</span>
  if (available <= 3) return <span className="badge badge--warning">! Мало: {available} {unit}</span>
  return <span className="badge badge--success">✓ Вільно: {available} {unit}</span>
}
