import { useRef, useState, type FormEvent } from 'react'
import type { Category } from '../../shared/api/types'
import { isCalendarDate } from '../../shared/lib/datetime'
import { FieldError } from '../../shared/ui/FieldError'
import type { CatalogFilters } from './catalogParams'

interface CatalogFiltersFormProps {
  filters: CatalogFilters
  categories: Category[]
  onApply: (patch: Partial<CatalogFilters>) => void
  onReset: () => void
}

type Draft = {
  categoryId: string
  dateFrom: string
  minAvailable: string
  minPrice: string
  maxPrice: string
  speaker: string
}

type DraftErrors = Partial<Record<keyof Draft, string>>

function toDraft(filters: CatalogFilters): Draft {
  return {
    categoryId: filters.categoryId ?? '',
    dateFrom: filters.dateFrom ?? '',
    minAvailable: filters.minAvailable?.toString() ?? '',
    minPrice: filters.minPrice?.toString() ?? '',
    maxPrice: filters.maxPrice?.toString() ?? '',
    speaker: filters.speaker,
  }
}

/** Чиста перевірка чернетки фільтрів, включно з міжпольовим правилом min ≤ max. */
export function validateFilterDraft(draft: Draft): DraftErrors {
  const errors: DraftErrors = {}
  if (draft.dateFrom && !isCalendarDate(draft.dateFrom)) errors.dateFrom = 'Оберіть коректну дату.'
  if (draft.minAvailable && !/^[1-9]\d{0,4}$/.test(draft.minAvailable)) {
    errors.minAvailable = 'Кількість учасників – ціле число від 1.'
  } else if (draft.minAvailable && Number(draft.minAvailable) > 10000) {
    errors.minAvailable = 'Не більше 10000 учасників.'
  }
  for (const key of ['minPrice', 'maxPrice'] as const) {
    if (draft[key] && !/^\d{1,7}$/.test(draft[key])) errors[key] = 'Ціле число гривень від 0.'
    else if (draft[key] && Number(draft[key]) > 1_000_000) errors[key] = 'Не більше 1 000 000 грн.'
  }
  if (!errors.minPrice && !errors.maxPrice && draft.minPrice && draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice)) {
    errors.maxPrice = 'Максимальна ціна не може бути меншою за мінімальну.'
  }
  if (draft.speaker.trim().length > 120) errors.speaker = 'Не більше 120 символів.'
  return errors
}

/**
 * Фільтри предметного запиту варіанта 8: конференція, UTC-день початку, N учасників,
 * ціна, доповідач. Чернетка живе локально; у URL потрапляє лише після «Застосувати».
 * Батьківський компонент задає key за поточними фільтрами, тож Back/Forward
 * перевідкриває форму з даними з адреси.
 */
export function CatalogFiltersForm({ filters, categories, onApply, onReset }: CatalogFiltersFormProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(filters))
  const [errors, setErrors] = useState<DraftErrors>({})
  const formRef = useRef<HTMLFormElement>(null)

  const update = (key: keyof Draft) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validateFilterDraft(draft)
    setErrors(nextErrors)
    const firstInvalid = Object.keys(nextErrors)[0]
    if (firstInvalid) {
      // Фокус на перше невалідне поле: користувач одразу бачить, що виправити.
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    onApply({
      categoryId: draft.categoryId || null,
      dateFrom: draft.dateFrom || null,
      minAvailable: draft.minAvailable ? Number(draft.minAvailable) : null,
      minPrice: draft.minPrice ? Number(draft.minPrice) : null,
      maxPrice: draft.maxPrice ? Number(draft.maxPrice) : null,
      speaker: draft.speaker.trim(),
    })
  }

  const describedBy = (key: keyof Draft, hint?: string) =>
    [hint, errors[key] ? `filter-${key}-error` : null].filter(Boolean).join(' ') || undefined

  return (
    <form ref={formRef} className="filters" onSubmit={handleSubmit} noValidate aria-label="Фільтри каталогу">
      <div className="field">
        <label htmlFor="filter-categoryId">Конференція</label>
        <select id="filter-categoryId" name="categoryId" value={draft.categoryId} onChange={update('categoryId')}>
          <option value="">Усі конференції</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-dateFrom">Початок від дня (UTC)</label>
        <input
          id="filter-dateFrom"
          name="dateFrom"
          type="date"
          value={draft.dateFrom}
          onChange={update('dateFrom')}
          aria-invalid={Boolean(errors.dateFrom)}
          aria-describedby={describedBy('dateFrom', 'filter-dateFrom-hint')}
        />
        <p id="filter-dateFrom-hint" className="hint">
          Включно, за календарним днем UTC; час сеансу показано в картці окремо.
        </p>
        <FieldError id="filter-dateFrom-error" message={errors.dateFrom} />
      </div>

      <div className="field">
        <label htmlFor="filter-minAvailable">Учасників (N)</label>
        <input
          id="filter-minAvailable"
          name="minAvailable"
          inputMode="numeric"
          value={draft.minAvailable}
          onChange={update('minAvailable')}
          aria-invalid={Boolean(errors.minAvailable)}
          aria-describedby={describedBy('minAvailable', 'filter-minAvailable-hint')}
        />
        <p id="filter-minAvailable-hint" className="hint">
          Показати лише майстер-класи, де вільно щонайменше N місць.
        </p>
        <FieldError id="filter-minAvailable-error" message={errors.minAvailable} />
      </div>

      <div className="field">
        <label htmlFor="filter-minPrice">Ціна від, грн</label>
        <input
          id="filter-minPrice"
          name="minPrice"
          inputMode="numeric"
          value={draft.minPrice}
          onChange={update('minPrice')}
          aria-invalid={Boolean(errors.minPrice)}
          aria-describedby={describedBy('minPrice')}
        />
        <FieldError id="filter-minPrice-error" message={errors.minPrice} />
      </div>

      <div className="field">
        <label htmlFor="filter-maxPrice">Ціна до, грн</label>
        <input
          id="filter-maxPrice"
          name="maxPrice"
          inputMode="numeric"
          value={draft.maxPrice}
          onChange={update('maxPrice')}
          aria-invalid={Boolean(errors.maxPrice)}
          aria-describedby={describedBy('maxPrice')}
        />
        <FieldError id="filter-maxPrice-error" message={errors.maxPrice} />
      </div>

      <div className="field">
        <label htmlFor="filter-speaker">Доповідач</label>
        <input
          id="filter-speaker"
          name="speaker"
          value={draft.speaker}
          onChange={update('speaker')}
          maxLength={120}
          aria-invalid={Boolean(errors.speaker)}
          aria-describedby={describedBy('speaker')}
        />
        <FieldError id="filter-speaker-error" message={errors.speaker} />
      </div>

      <div className="filters__actions">
        <button type="submit" className="button button--primary">
          Застосувати фільтри
        </button>
        <button type="button" className="button" onClick={onReset}>
          Скинути все
        </button>
      </div>
    </form>
  )
}
