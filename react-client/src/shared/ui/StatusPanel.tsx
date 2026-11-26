import type { ReactNode } from 'react'

type Kind = 'loading' | 'error' | 'empty' | 'info' | 'success' | 'warning'

interface StatusPanelProps {
  kind: Kind
  title: string
  children?: ReactNode
  onRetry?: () => void
  retryLabel?: string
}

const ICONS: Record<Kind, string> = {
  loading: '⏳',
  error: '⚠️',
  empty: '∅',
  info: 'ℹ️',
  success: '✓',
  warning: '!',
}

/**
 * Єдиний спосіб показати стан запиту. Тип стану передається текстом і роллю
 * (status/alert), а не лише кольором. Помилка має явну дію «Повторити».
 */
export function StatusPanel({ kind, title, children, onRetry, retryLabel = 'Повторити' }: StatusPanelProps) {
  const isAlert = kind === 'error' || kind === 'warning'
  return (
    <div className={`status-panel status-panel--${kind}`} role={isAlert ? 'alert' : 'status'} aria-live={isAlert ? 'assertive' : 'polite'}>
      <p className="status-panel__title">
        <span aria-hidden="true">{ICONS[kind]} </span>
        {title}
      </p>
      {children && <div className="status-panel__body">{children}</div>}
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  )
}
