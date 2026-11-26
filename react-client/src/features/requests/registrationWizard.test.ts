import { describe, expect, it } from 'vitest'
import { initialWizardState, wizardReducer, type WizardState } from './registrationWizard'
import type { ApiProblem } from '../../shared/api/errors'

const keys = ['key-aaaa-0001', 'key-bbbb-0002', 'key-cccc-0003']
function keySource() {
  let i = 0
  return () => keys[i++] ?? 'key-overflow'
}

function fill(state: WizardState, quantity: string, code: string) {
  let next = wizardReducer(state, { type: 'edit', field: 'quantity', value: quantity })
  next = wizardReducer(next, { type: 'edit', field: 'customerCode', value: code })
  return next
}

const networkDown: ApiProblem = { status: 'NETWORK', code: 'FETCH_ERROR', message: 'API недоступний.', fields: {} }
const insufficient: ApiProblem = {
  status: 409,
  code: 'INSUFFICIENT_AVAILABILITY',
  message: 'Недостатньо вільних одиниць.',
  fields: { quantity: 'Зараз доступно: 3.' },
}

describe('R-T02 переходи useReducer майстра реєстрації', () => {
  it('введення → перевірка → підтвердження → результат', () => {
    const newKey = keySource()
    let state = fill(initialWizardState(), '4', 'DEMO-101')
    state = wizardReducer(state, { type: 'review', resourceId: 'res-18', newKey })
    expect(state.step).toBe('review')
    expect(state.intent).toEqual({ payload: { resourceId: 'res-18', quantity: 4, customerCode: 'DEMO-101' }, idempotencyKey: 'key-aaaa-0001' })

    state = wizardReducer(state, { type: 'confirm' })
    expect(state.step).toBe('submitting')
    // Повторне натискання під час pending нічого не змінює.
    expect(wizardReducer(state, { type: 'confirm' })).toBe(state)

    const request = { id: 'req-000009', resourceId: 'res-18', quantity: 4, status: 'Active' as const, unitPriceMinor: 63800, totalMinor: 255200, customerCode: 'DEMO-101', createdAt: '2026-11-26T12:30:00.000Z' }
    state = wizardReducer(state, { type: 'succeeded', request })
    expect(state.step).toBe('success')
    expect(state.result?.totalMinor).toBe(255200)
  })

  it('невалідне введення не переходить далі і не створює ключ', () => {
    const state = wizardReducer(fill(initialWizardState(), '0', 'x'), { type: 'review', resourceId: 'res-18', newKey: keySource() })
    expect(state.step).toBe('input')
    expect(Object.keys(state.errors).sort()).toEqual(['customerCode', 'quantity'])
    expect(state.intent).toBeNull()
  })

  it('після невизначеної відповіді повтор іде з тим самим ключем; зміна даних – новий ключ', () => {
    const newKey = keySource()
    let state = wizardReducer(fill(initialWizardState(), '2', 'DEMO-1'), { type: 'review', resourceId: 'res-06', newKey })
    state = wizardReducer(wizardReducer(state, { type: 'confirm' }), { type: 'failed', problem: networkDown })
    expect(state.failure?.kind).toBe('uncertain')
    expect(state.step).toBe('review')

    // «Повторити»: той самий намір, той самий ключ.
    state = wizardReducer(state, { type: 'confirm' })
    expect(state.intent?.idempotencyKey).toBe('key-aaaa-0001')

    // Повернулись і змінили кількість → це новий намір і новий ключ.
    state = wizardReducer(state, { type: 'failed', problem: insufficient })
    expect(state.failure?.kind).toBe('rejected') // 409 – очікувана відмова, не «успіх»
    state = wizardReducer(state, { type: 'back' })
    expect(state.draft.quantity).toBe('2') // введене не загубилося
    state = wizardReducer(fill(state, '1', 'DEMO-1'), { type: 'review', resourceId: 'res-06', newKey })
    expect(state.intent?.idempotencyKey).toBe('key-bbbb-0002')
  })
})
