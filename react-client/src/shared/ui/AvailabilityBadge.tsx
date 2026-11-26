/** Залишок місць учасників. Стан передається текстом і значком, а не лише кольором. */
export function AvailabilityBadge({ available, isActive }: { available: number; isActive: boolean }) {
  if (!isActive) return <span className="badge badge--muted">⛔ Архів</span>
  if (available === 0) return <span className="badge badge--danger">✕ Місць немає</span>
  if (available <= 3) return <span className="badge badge--warning">! Мало місць: {available}</span>
  return <span className="badge badge--success">✓ Вільно місць: {available}</span>
}
