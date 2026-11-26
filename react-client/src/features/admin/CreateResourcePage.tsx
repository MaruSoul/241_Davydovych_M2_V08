import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useUiSettings } from '../../app/UiSettingsContext'
import { useCreateResourceMutation, useGetCategoriesQuery } from '../../shared/api/apiSlice'
import { toApiProblem } from '../../shared/api/errors'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { ResourceForm } from './ResourceForm'
import { draftToBody, emptyDraft, mapServerFields, sameDraft, validateResourceDraft, type DraftErrors } from './resourceFormModel'
import { UnsavedChangesDialog } from './UnsavedChangesDialog'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

export function CreateResourcePage() {
  useDocumentTitle('Новий майстер-клас')
  const navigate = useNavigate()
  const { role } = useUiSettings()
  const categories = useGetCategoriesQuery()
  const [createResource, { isLoading }] = useCreateResourceMutation()
  const [draft, setDraft] = useState(emptyDraft)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const { blocker, markSaved } = useUnsavedChangesGuard(!sameDraft(draft, emptyDraft))

  async function submit() {
    const nextErrors = validateResourceDraft(draft)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return
    try {
      const created = await createResource({ body: draftToBody(draft), role }).unwrap()
      markSaved()
      navigate(`/catalog/${created.id}`, { replace: true })
    } catch (error) {
      // Невдалий save не очищує форму: draft лишається, показуємо помилки.
      const problem = toApiProblem(error as Parameters<typeof toApiProblem>[0])
      setErrors(mapServerFields(problem?.fields ?? {}))
      setFormError(problem?.message ?? 'Не вдалося зберегти.')
    }
  }

  return (
    <section aria-labelledby="create-title">
      <h1 id="create-title">Новий майстер-клас</h1>
      <UnsavedChangesDialog blocker={blocker} />
      {formError && (
        <StatusPanel kind="error" title="Майстер-клас не збережено">
          <p>{formError}</p>
        </StatusPanel>
      )}
      <ResourceForm
        draft={draft}
        errors={errors}
        categories={categories.data ?? []}
        submitting={isLoading}
        submitLabel="Створити майстер-клас"
        onChange={setDraft}
        onSubmit={() => void submit()}
      />
    </section>
  )
}
