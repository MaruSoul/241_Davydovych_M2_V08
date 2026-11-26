import { useReducer, useRef, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useCreateRequestMutation, useGetResourceQuery } from '../../shared/api/apiSlice'
import { isNotFound, toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { formatKyivTime, formatUtc } from '../../shared/lib/datetime'
import { formatMinor, previewTotalMinor } from '../../shared/lib/money'
import { FieldError } from '../../shared/ui/FieldError'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { canRegister, speakerLabel } from '../catalog/resourceView'
import { initialWizardState, wizardReducer, type WizardDraft } from './registrationWizard'

const CONFLICT_TEXT: Record<string, string> = {
  INSUFFICIENT_AVAILABILITY: 'Вільних місць не вистачає. Залишок оновлено нижче – зменште кількість учасників.',
  RESOURCE_ARCHIVED: 'Майстер-клас уже в архіві, реєстрація неможлива.',
  IDEMPOTENCY_CONFLICT: 'Цей ключ уже використано з іншими даними. Почніть нову реєстрацію.',
}

/**
 * Майстер реєстрації учасників на один майстер-клас.
 * Стан майстра – useReducer; серверний ресурс – RTK Query; попередня сума – обчислення в render.
 */
export function NewRequestPage() {
  const { resourceId = '' } = useParams()
  const navigate = useNavigate()
  const resourceQuery = useGetResourceQuery(resourceId)
  const [createRequest] = useCreateRequestMutation()
  const [state, dispatch] = useReducer(wizardReducer, undefined, () => initialWizardState('DEMO-'))
  const quantityRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  useDocumentTitle(resourceQuery.data ? `Реєстрація: ${resourceQuery.data.title}` : 'Реєстрація учасників')

  const resource = resourceQuery.data
  const problem = toApiProblem(resourceQuery.error)

  if (resourceQuery.isLoading) return <StatusPanel kind="loading" title="Завантаження майстер-класу…" />
  if (isNotFound(problem)) {
    return (
      <StatusPanel kind="empty" title="Майстер-клас не знайдено">
        <Link to="/catalog">До каталогу</Link>
      </StatusPanel>
    )
  }
  if (!resource) {
    return <StatusPanel kind="error" title="Не вдалося завантажити майстер-клас" onRetry={() => void resourceQuery.refetch()} />
  }

  // Похідні значення – без useEffect і без копії в state.
  const quantityNumber = Number(state.draft.quantity)
  const preview = previewTotalMinor(resource.priceMinor, quantityNumber)
  const exceedsKnown = Number.isInteger(quantityNumber) && quantityNumber > resource.available

  const edit = (field: keyof WizardDraft) => (event: { target: { value: string } }) =>
    dispatch({ type: 'edit', field, value: event.target.value })

  function handleReview(event: FormEvent) {
    event.preventDefault()
    dispatch({ type: 'review', resourceId: resource!.id, newKey: () => crypto.randomUUID() })
    // Фокус на перше невалідне поле після перевірки (DOM уже оновлено в наступному кадрі).
    requestAnimationFrame(() => {
      const invalid = [quantityRef.current, codeRef.current].find((el) => el?.getAttribute('aria-invalid') === 'true')
      invalid?.focus()
    })
  }

  async function handleConfirm() {
    if (!state.intent) return
    dispatch({ type: 'confirm' })
    try {
      const request = await createRequest({
        body: state.intent.payload,
        idempotencyKey: state.intent.idempotencyKey,
      }).unwrap()
      dispatch({ type: 'succeeded', request })
      navigate(`/requests/${request.id}`, { state: { justCreated: true } })
    } catch (error) {
      const apiProblem = toApiProblem(error as Parameters<typeof toApiProblem>[0])
      if (apiProblem) dispatch({ type: 'failed', problem: apiProblem })
    }
  }

  const registrationClosed = !canRegister(resource)

  return (
    <section aria-labelledby="wizard-title" className="wizard">
      <p>
        <Link to={`/catalog/${resource.id}`}>← До майстер-класу</Link>
      </p>
      <h1 id="wizard-title">Реєстрація учасників</h1>
      <ol className="wizard__steps" aria-label="Кроки">
        <li aria-current={state.step === 'input' ? 'step' : undefined}>1. Введення</li>
        <li aria-current={state.step === 'review' || state.step === 'submitting' ? 'step' : undefined}>2. Підтвердження</li>
        <li aria-current={state.step === 'success' ? 'step' : undefined}>3. Результат</li>
      </ol>

      <dl className="detail__grid wizard__summary">
        <dt>Майстер-клас</dt>
        <dd>{resource.title}</dd>
        <dt>Доповідач</dt>
        <dd className="speaker">{speakerLabel(resource.details)}</dd>
        <dt>Початок</dt>
        <dd>
          {formatUtc(resource.details.startsAt)} <span className="muted">({formatKyivTime(resource.details.startsAt)})</span>
        </dd>
        <dt>Ціна за місце</dt>
        <dd>{formatMinor(resource.priceMinor)}</dd>
        <dt>Вільно зараз</dt>
        <dd>
          {resource.available} (одиниця: місце учасника){resourceQuery.isFetching && <span className="muted"> · оновлення…</span>}
        </dd>
      </dl>

      {registrationClosed && state.step === 'input' && (
        <StatusPanel kind="warning" title={resource.isActive ? 'Вільних місць немає' : 'Майстер-клас в архіві'}>
          <p>API відхилить нову реєстрацію. <Link to="/catalog">Обрати інший майстер-клас</Link></p>
        </StatusPanel>
      )}

      {state.step === 'input' && (
        <form onSubmit={handleReview} noValidate className="form">
          <div className="field">
            <label htmlFor="wizard-quantity">Кількість учасників</label>
            <input
              ref={quantityRef}
              id="wizard-quantity"
              inputMode="numeric"
              value={state.draft.quantity}
              onChange={edit('quantity')}
              aria-invalid={Boolean(state.errors.quantity)}
              aria-describedby={['wizard-quantity-hint', state.errors.quantity ? 'wizard-quantity-error' : ''].join(' ').trim()}
            />
            <p id="wizard-quantity-hint" className="hint">
              Одна реєстрація – один майстер-клас. Залишок остаточно перевіряє API.
            </p>
            {exceedsKnown && !state.errors.quantity && (
              <p className="notice" role="status">
                ! Більше, ніж вільно за останніми даними ({resource.available}). API, найімовірніше, відмовить.
              </p>
            )}
            <FieldError id="wizard-quantity-error" message={state.errors.quantity} />
          </div>
          <div className="field">
            <label htmlFor="wizard-code">Код учасника (вигаданий)</label>
            <input
              ref={codeRef}
              id="wizard-code"
              value={state.draft.customerCode}
              onChange={edit('customerCode')}
              autoComplete="off"
              aria-invalid={Boolean(state.errors.customerCode)}
              aria-describedby={state.errors.customerCode ? 'wizard-code-error' : undefined}
            />
            <FieldError id="wizard-code-error" message={state.errors.customerCode} />
          </div>
          <p className="preview" aria-live="polite">
            Попередня сума: <strong>{preview === null ? '–' : formatMinor(preview)}</strong>{' '}
            <span className="muted">(остаточну суму зафіксує API)</span>
          </p>
          {state.failure && (
            <StatusPanel kind="error" title="API відхилив дані">
              <p>{state.failure.problem.message}</p>
            </StatusPanel>
          )}
          <button type="submit" className="button button--primary">
            Далі: перевірити
          </button>
        </form>
      )}

      {(state.step === 'review' || state.step === 'submitting') && state.intent && (
        <div className="review">
          <h2>Підтвердження</h2>
          <dl className="detail__grid">
            <dt>Учасників</dt>
            <dd>{state.intent.payload.quantity} × місце учасника</dd>
            <dt>Код учасника</dt>
            <dd>{state.intent.payload.customerCode}</dd>
            <dt>Попередня сума</dt>
            <dd>{formatMinor(previewTotalMinor(resource.priceMinor, state.intent.payload.quantity) ?? 0)}</dd>
          </dl>

          {state.failure?.kind === 'rejected' && (
            <StatusPanel kind="warning" title="Реєстрацію не створено">
              <p>{CONFLICT_TEXT[state.failure.problem.code] ?? state.failure.problem.message}</p>
              {state.failure.problem.fields['quantity'] && <p>{state.failure.problem.fields['quantity']}</p>}
            </StatusPanel>
          )}
          {state.failure?.kind === 'uncertain' && (
            <StatusPanel kind="error" title="Невідомо, чи створено реєстрацію">
              <p>
                {state.failure.problem.message} Повтор надішле <strong>той самий</strong> Idempotency-Key і ті самі дані,
                тому другої реєстрації не буде.
              </p>
            </StatusPanel>
          )}

          <div className="detail__actions">
            <button type="button" className="button" onClick={() => dispatch({ type: 'back' })} disabled={state.step === 'submitting'}>
              ← Змінити дані
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleConfirm()}
              disabled={state.step === 'submitting'}
              aria-busy={state.step === 'submitting'}
            >
              {state.step === 'submitting'
                ? 'Надсилання…'
                : state.failure?.kind === 'uncertain'
                  ? 'Повторити з тим самим ключем'
                  : 'Підтвердити реєстрацію'}
            </button>
          </div>
          <p className="hint">
            Idempotency-Key цього наміру: <code>{state.intent.idempotencyKey}</code>
          </p>
        </div>
      )}
    </section>
  )
}
