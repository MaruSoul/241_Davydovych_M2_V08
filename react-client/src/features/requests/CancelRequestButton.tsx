import { useEffect, useRef, useState } from 'react'
import { useCancelRequestMutation } from '../../shared/api/apiSlice'
import { toApiProblem } from '../../shared/api/errors'
import type { RegistrationRequest } from '../../shared/api/types'

/**
 * Контрольоване скасування з підтвердженням.
 * useState – чи відкрите підтвердження; useRef – фокус на кнопці підтвердження.
 */
export function CancelRequestButton({ request, onCancelled }: { request: RegistrationRequest; onCancelled?: (r: RegistrationRequest) => void }) {
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const [cancelRequest, { isLoading }] = useCancelRequestMutation()

  useEffect(() => {
    if (confirming) confirmRef.current?.focus()
  }, [confirming])

  if (request.status === 'Cancelled') return null

  async function confirm() {
    setMessage(null)
    try {
      const result = await cancelRequest({ id: request.id, resourceId: request.resourceId }).unwrap()
      setConfirming(false)
      onCancelled?.(result)
    } catch (error) {
      setMessage(toApiProblem(error as Parameters<typeof toApiProblem>[0])?.message ?? 'Не вдалося скасувати.')
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="button button--danger" onClick={() => setConfirming(true)}>
        Скасувати реєстрацію
      </button>
    )
  }

  return (
    <div
      className="confirm"
      role="alertdialog"
      aria-labelledby={`confirm-${request.id}`}
      onKeyDown={(event) => event.key === 'Escape' && !isLoading && setConfirming(false)}
    >
      <p id={`confirm-${request.id}`}>
        Скасувати реєстрацію {request.id} на {request.quantity} місць? Місця повернуться до залишку один раз.
      </p>
      <div className="detail__actions">
        <button ref={confirmRef} type="button" className="button button--danger" onClick={() => void confirm()} disabled={isLoading}>
          {isLoading ? 'Скасування…' : 'Так, скасувати'}
        </button>
        <button type="button" className="button" onClick={() => setConfirming(false)} disabled={isLoading}>
          Ні, залишити
        </button>
      </div>
      {message && <p role="alert" className="field-error">Помилка: {message}</p>}
    </div>
  )
}
