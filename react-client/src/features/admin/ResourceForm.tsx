import { useRef, type FormEvent } from 'react'
import type { Category } from '../../shared/api/types'
import { formatKyivTime } from '../../shared/lib/datetime'
import { FieldError } from '../../shared/ui/FieldError'
import { FIELD_LABELS, LIMITS, utcInputToIso, type DraftErrors, type ResourceDraft } from './resourceFormModel'

interface ResourceFormProps {
  draft: ResourceDraft
  errors: DraftErrors
  categories: Category[]
  submitting: boolean
  submitLabel: string
  onChange: (draft: ResourceDraft) => void
  onSubmit: () => void
}

/**
 * Форма майстер-класу. Лише введення й відображення помилок біля полів;
 * валідація, DTO і запити – у батьківській сторінці. Батьківський draft не мутується:
 * кожна зміна віддає новий об'єкт через onChange.
 */
export function ResourceForm({ draft, errors, categories, submitting, submitLabel, onChange, onSubmit }: ResourceFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const set = <K extends keyof ResourceDraft>(key: K, value: ResourceDraft[K]) => onChange({ ...draft, [key]: value })
  const field = (key: keyof ResourceDraft) => (event: { target: { value: string } }) => set(key, event.target.value as never)
  const describe = (key: string, hint?: string) => [hint, errors[key as keyof DraftErrors] ? `${key}-error` : null].filter(Boolean).join(' ') || undefined
  const startsIso = utcInputToIso(draft.startsAtUtc)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
    // Після перевірки фокус переходить до першого поля з помилкою.
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }

  return (
    <form ref={formRef} className="form form--wide" onSubmit={handleSubmit} noValidate aria-label="Редактор майстер-класу">
      <div className="field">
        <label htmlFor="title">{FIELD_LABELS.title}</label>
        <input id="title" value={draft.title} onChange={field('title')} maxLength={LIMITS.titleMax + 10} aria-invalid={Boolean(errors.title)} aria-describedby={describe('title')} />
        <FieldError id="title-error" message={errors.title} />
      </div>

      <div className="field">
        <label htmlFor="categoryId">{FIELD_LABELS.categoryId}</label>
        <select id="categoryId" value={draft.categoryId} onChange={field('categoryId')} aria-invalid={Boolean(errors.categoryId)} aria-describedby={describe('categoryId')}>
          <option value="">Оберіть конференцію</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <FieldError id="categoryId-error" message={errors.categoryId} />
      </div>

      <div className="form__row">
        <div className="field">
          <label htmlFor="startsAtUtc">{FIELD_LABELS.startsAtUtc}</label>
          <input id="startsAtUtc" type="datetime-local" value={draft.startsAtUtc} onChange={field('startsAtUtc')} aria-invalid={Boolean(errors.startsAtUtc)} aria-describedby={describe('startsAtUtc', 'startsAtUtc-hint')} />
          <p id="startsAtUtc-hint" className="hint">
            Час вводиться в UTC{startsIso ? `; це ${formatKyivTime(startsIso)}` : ''}.
          </p>
          <FieldError id="startsAtUtc-error" message={errors.startsAtUtc} />
        </div>
        <div className="field">
          <label htmlFor="speakerName">{FIELD_LABELS.speakerName}</label>
          <input id="speakerName" value={draft.speakerName} onChange={field('speakerName')} aria-invalid={Boolean(errors.speakerName)} aria-describedby={describe('speakerName', 'speakerName-hint')} />
          <p id="speakerName-hint" className="hint">
            Вигадане ім'я, 2–80 символів ({draft.speakerName.trim().length}/80).
          </p>
          <FieldError id="speakerName-error" message={errors.speakerName} />
        </div>
      </div>

      <div className="form__row">
        <div className="field">
          <label htmlFor="price">{FIELD_LABELS.price}</label>
          <input id="price" inputMode="decimal" value={draft.price} onChange={field('price')} aria-invalid={Boolean(errors.price)} aria-describedby={describe('price', 'price-hint')} />
          <p id="price-hint" className="hint">0 – безкоштовно; до 2 знаків після коми. В API передається копійками.</p>
          <FieldError id="price-error" message={errors.price} />
        </div>
        <div className="field">
          <label htmlFor="available">{FIELD_LABELS.available}</label>
          <input id="available" inputMode="numeric" value={draft.available} onChange={field('available')} aria-invalid={Boolean(errors.available)} aria-describedby={describe('available')} />
          <FieldError id="available-error" message={errors.available} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">{FIELD_LABELS.description}</label>
        <textarea id="description" rows={3} value={draft.description} onChange={field('description')} aria-invalid={Boolean(errors.description)} aria-describedby={describe('description')} />
        <FieldError id="description-error" message={errors.description} />
      </div>

      <fieldset className="tags-editor" aria-describedby={describe('tags', 'tags-hint')}>
        <legend>{FIELD_LABELS.tags}</legend>
        <p id="tags-hint" className="hint">
          0–5 тегів, кожен 1–24 символи; «React» і «react» вважаються однаковими.
        </p>
        {draft.tags.map((tag, index) => (
          <div className="tags-editor__row" key={index}>
            <label htmlFor={`tag-${index}`} className="visually-hidden">
              Тег {index + 1}
            </label>
            <input
              id={`tag-${index}`}
              value={tag}
              onChange={(event) => set('tags', draft.tags.map((t, i) => (i === index ? event.target.value : t)))}
              aria-invalid={Boolean(errors[`tags.${index}`])}
              aria-describedby={errors[`tags.${index}`] ? `tags.${index}-error` : undefined}
            />
            <button type="button" className="button" onClick={() => set('tags', draft.tags.filter((_, i) => i !== index))} aria-label={`Видалити тег ${index + 1}`}>
              ✕
            </button>
            <FieldError id={`tags.${index}-error`} message={errors[`tags.${index}`]} />
          </div>
        ))}
        <button type="button" className="button" disabled={draft.tags.length >= LIMITS.tagsMax} onClick={() => set('tags', [...draft.tags, ''])}>
          + Додати тег
        </button>
        {draft.tags.length >= LIMITS.tagsMax && <p className="hint">Досягнуто максимум: 5 тегів.</p>}
        <FieldError id="tags-error" message={errors.tags} />
      </fieldset>

      <div>
        <button type="submit" className="button button--primary" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Збереження…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
