import type { ApiProblem } from '../../shared/api/errors'
import type { CreateRequestBody } from '../../shared/api/apiSlice'
import type { RegistrationRequest } from '../../shared/api/types'

/**
 * Майстер реєстрації учасників: введення → перевірка → підтвердження → результат.
 * Чистий reducer з явними подіями; генерація ключа передається ззовні (newKey),
 * тому переходи детерміновані й перевіряються тестами без мережі.
 */

export type WizardStep = 'input' | 'review' | 'submitting' | 'success'

export interface WizardDraft {
  quantity: string
  customerCode: string
}

export type DraftErrors = Partial<Record<keyof WizardDraft, string>>

/** Невизначена відповідь (мережа/500): можна повторити ТОЙ САМИЙ ключ і payload. */
export type FailureKind = 'rejected' | 'uncertain'

export interface WizardState {
  step: WizardStep
  draft: WizardDraft
  errors: DraftErrors
  /** Payload і ключ поточного наміру. Змінюються лише при зміні введених даних. */
  intent: { payload: CreateRequestBody; idempotencyKey: string } | null
  failure: { kind: FailureKind; problem: ApiProblem } | null
  result: RegistrationRequest | null
}

export type WizardEvent =
  | { type: 'edit'; field: keyof WizardDraft; value: string }
  | { type: 'review'; resourceId: string; newKey: () => string }
  | { type: 'back' }
  | { type: 'confirm' }
  | { type: 'succeeded'; request: RegistrationRequest }
  | { type: 'failed'; problem: ApiProblem }
  | { type: 'startOver'; resourceId?: string }

export const CUSTOMER_CODE_PATTERN = /^[A-Za-z0-9_-]{2,40}$/
export const MAX_QUANTITY = 10_000

export function initialWizardState(customerCode = ''): WizardState {
  return {
    step: 'input',
    draft: { quantity: '1', customerCode },
    errors: {},
    intent: null,
    failure: null,
    result: null,
  }
}

export function validateDraft(draft: WizardDraft): DraftErrors {
  const errors: DraftErrors = {}
  const quantity = draft.quantity.trim()
  if (!/^\d+$/.test(quantity) || Number(quantity) < 1) errors.quantity = 'Кількість учасників – ціле число від 1.'
  else if (Number(quantity) > MAX_QUANTITY) errors.quantity = `Не більше ${MAX_QUANTITY} учасників в одній реєстрації.`
  if (!CUSTOMER_CODE_PATTERN.test(draft.customerCode.trim())) {
    errors.customerCode = 'Код учасника: 2–40 латинських літер, цифр, «-» або «_» (вигаданий, напр. DEMO-101).'
  }
  return errors
}

function samePayload(a: CreateRequestBody, b: CreateRequestBody): boolean {
  return a.resourceId === b.resourceId && a.quantity === b.quantity && a.customerCode === b.customerCode
}

/** Помилки від API з полями повертаються в поля форми; 409 – очікувана відмова. */
function classify(problem: ApiProblem): FailureKind {
  if (typeof problem.status === 'number' && problem.status >= 400 && problem.status < 500) return 'rejected'
  return 'uncertain' // мережа, 5xx: невідомо, чи створено заявку
}

export function wizardReducer(state: WizardState, event: WizardEvent): WizardState {
  switch (event.type) {
    case 'edit': {
      if (state.step !== 'input') return state
      const draft = { ...state.draft, [event.field]: event.value }
      const errors = { ...state.errors }
      delete errors[event.field]
      return { ...state, draft, errors }
    }
    case 'review': {
      if (state.step !== 'input') return state
      const errors = validateDraft(state.draft)
      if (Object.keys(errors).length > 0) return { ...state, errors }
      const payload: CreateRequestBody = {
        resourceId: event.resourceId,
        quantity: Number(state.draft.quantity.trim()),
        customerCode: state.draft.customerCode.trim(),
      }
      // Той самий payload = той самий намір: ключ зберігаємо. Інші дані – новий ключ.
      const intent =
        state.intent && samePayload(state.intent.payload, payload)
          ? state.intent
          : { payload, idempotencyKey: event.newKey() }
      return { ...state, step: 'review', errors: {}, intent }
    }
    case 'back':
      if (state.step !== 'review') return state
      return { ...state, step: 'input', failure: null }
    case 'confirm':
      if (state.step !== 'review' || !state.intent) return state
      return { ...state, step: 'submitting', failure: null }
    case 'succeeded':
      if (state.step !== 'submitting') return state
      return { ...state, step: 'success', result: event.request, failure: null }
    case 'failed': {
      if (state.step !== 'submitting') return state
      const kind = classify(event.problem)
      const fieldErrors: DraftErrors = {}
      if (event.problem.fields['quantity']) fieldErrors.quantity = event.problem.fields['quantity']
      if (event.problem.fields['customerCode']) fieldErrors.customerCode = event.problem.fields['customerCode']
      // Відмова з помилками полів повертає на крок введення; введене не губиться.
      if (kind === 'rejected' && Object.keys(fieldErrors).length > 0 && event.problem.status === 400) {
        return { ...state, step: 'input', errors: fieldErrors, failure: { kind, problem: event.problem } }
      }
      return { ...state, step: 'review', failure: { kind, problem: event.problem } }
    }
    case 'startOver':
      // Нова реєстрація – новий намір: ключ буде створено заново на кроці перевірки.
      return initialWizardState(state.draft.customerCode)
    default:
      return state
  }
}
