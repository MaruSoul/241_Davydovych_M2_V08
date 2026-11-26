import { useEffect, useRef } from 'react'
import type { Blocker } from 'react-router'

/** Діалог «Є незбережені зміни». Фокус переходить на безпечну дію «Залишитися». */
export function UnsavedChangesDialog({ blocker }: { blocker: Blocker }) {
  const stayRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (blocker.state === 'blocked') stayRef.current?.focus()
  }, [blocker.state])

  if (blocker.state !== 'blocked') return null
  return (
    <div className="confirm" role="alertdialog" aria-labelledby="unsaved-title" aria-describedby="unsaved-text">
      <p id="unsaved-title">
        <strong>Є незбережені зміни</strong>
      </p>
      <p id="unsaved-text">Якщо піти зі сторінки, введені дані буде втрачено.</p>
      <div className="detail__actions">
        <button ref={stayRef} type="button" className="button button--primary" onClick={() => blocker.reset()}>
          Залишитися
        </button>
        <button type="button" className="button button--danger" onClick={() => blocker.proceed()}>
          Піти без збереження
        </button>
      </div>
    </div>
  )
}
