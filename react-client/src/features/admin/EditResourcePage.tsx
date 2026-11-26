import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useUiSettings } from '../../app/UiSettingsContext'
import {
  useArchiveResourceMutation,
  useGetCategoriesQuery,
  useGetResourceQuery,
  useUpdateResourceMutation,
} from '../../shared/api/apiSlice'
import { isNotFound, toApiProblem, type ApiProblem } from '../../shared/api/errors'
import type { Resource } from '../../shared/api/types'
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { ResourceForm } from './ResourceForm'
import {
  FIELD_LABELS,
  diffDrafts,
  draftFromResource,
  draftToBody,
  mapServerFields,
  sameDraft,
  validateResourceDraft,
  type DraftErrors,
  type ResourceDraft,
} from './resourceFormModel'
import { UnsavedChangesDialog } from './UnsavedChangesDialog'
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard'

/** Обгортка: показує форму лише коли ресурс завантажено; key скидає форму при зміні ID. */
export function EditResourcePage() {
  const { resourceId = '' } = useParams()
  const query = useGetResourceQuery(resourceId)
  useDocumentTitle(query.data ? `Редагування: ${query.data.title}` : 'Редагування')
  const problem = toApiProblem(query.error)

  if (query.isLoading) return <StatusPanel kind="loading" title="Завантаження майстер-класу…" />
  if (isNotFound(problem)) {
    return (
      <StatusPanel kind="empty" title={`Майстер-клас «${resourceId}» не знайдено`}>
        <Link to="/catalog">До каталогу</Link>
      </StatusPanel>
    )
  }
  if (!query.data) return <StatusPanel kind="error" title="Не вдалося завантажити" onRetry={() => void query.refetch()} />
  return <EditResourceForm key={resourceId} resource={query.data} refetch={query.refetch} />
}

interface Conflict {
  problem: ApiProblem
  server: Resource | null
}

function EditResourceForm({ resource, refetch }: { resource: Resource; refetch: () => { unwrap: () => Promise<Resource> } }) {
  const navigate = useNavigate()
  const { role } = useUiSettings()
  const categories = useGetCategoriesQuery()
  const [updateResource, update] = useUpdateResourceMutation()
  const [archiveResource, archive] = useArchiveResourceMutation()

  // Базова версія, яку бачив користувач, і її знімок для перевірки dirty.
  const [base, setBase] = useState<{ version: number; draft: ResourceDraft }>(() => ({
    version: resource.version,
    draft: draftFromResource(resource),
  }))
  const [draft, setDraft] = useState<ResourceDraft>(base.draft)
  const [errors, setErrors] = useState<DraftErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<Conflict | null>(null)
  const [archiveMessage, setArchiveMessage] = useState<string | null>(null)
  const isDirty = !sameDraft(draft, base.draft)
  const { blocker, markSaved } = useUnsavedChangesGuard(isDirty)

  async function submit() {
    const nextErrors = validateResourceDraft(draft)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return
    try {
      await updateResource({ id: resource.id, expectedVersion: base.version, body: draftToBody(draft), role }).unwrap()
      markSaved()
      navigate(`/catalog/${resource.id}`)
    } catch (error) {
      const problem = toApiProblem(error as Parameters<typeof toApiProblem>[0])
      if (!problem) return
      if (problem.code === 'VERSION_CONFLICT') {
        // Не перезаписуємо мовчки: перечитуємо актуальну версію й показуємо різницю.
        let server: Resource | null = null
        try {
          server = await refetch().unwrap()
        } catch {
          server = null
        }
        setConflict({ problem, server })
        return
      }
      setErrors(mapServerFields(problem.fields))
      setFormError(problem.message)
    }
  }

  function keepMine() {
    if (!conflict?.server) return
    // Свідоме рішення: мої значення поверх НОВОЇ версії. Наступний save піде з актуальною version.
    setBase({ version: conflict.server.version, draft: draftFromResource(conflict.server) })
    setConflict(null)
  }

  function takeServer() {
    if (!conflict?.server) return
    const serverDraft = draftFromResource(conflict.server)
    setBase({ version: conflict.server.version, draft: serverDraft })
    setDraft(serverDraft)
    setConflict(null)
  }

  async function doArchive() {
    setArchiveMessage(null)
    try {
      await archiveResource({ id: resource.id, role }).unwrap()
      markSaved()
      navigate(`/catalog/${resource.id}`)
    } catch (error) {
      const problem = toApiProblem(error as Parameters<typeof toApiProblem>[0])
      setArchiveMessage(
        problem?.code === 'ACTIVE_REQUESTS'
          ? 'Архівування заборонено: у майстер-класу є активні реєстрації. Спочатку скасуйте їх у розділі «Реєстрації».'
          : (problem?.message ?? 'Не вдалося архівувати.'),
      )
    }
  }

  const diff = conflict?.server ? diffDrafts(draft, draftFromResource(conflict.server)) : []

  return (
    <section aria-labelledby="edit-title">
      <p>
        <Link to={`/catalog/${resource.id}`}>← До майстер-класу</Link>
      </p>
      <h1 id="edit-title">Редагування: {resource.title}</h1>
      <p className="muted">
        ID <code>{resource.id}</code> · базова version <code>{base.version}</code>
        {isDirty && ' · є незбережені зміни'}
      </p>
      <UnsavedChangesDialog blocker={blocker} />

      {conflict && (
        <StatusPanel kind="warning" title="Конфлікт версій (409): майстер-клас уже змінив інший редактор">
          <p>
            {conflict.problem.message} {conflict.problem.fields['expectedVersion']}
          </p>
          {conflict.server ? (
            <>
              <p>Ваші введені дані збережено у формі. Порівняйте з актуальною версією {conflict.server.version}:</p>
              <div className="table-wrap" tabIndex={0}>
                <table className="table table--compact">
                  <thead>
                    <tr>
                      <th scope="col">Поле</th>
                      <th scope="col">Ваше значення</th>
                      <th scope="col">На сервері зараз</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diff.map((row) => (
                      <tr key={row.field}>
                        <th scope="row">{FIELD_LABELS[row.field]}</th>
                        <td>{row.mine}</td>
                        <td>{row.server}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="detail__actions">
                <button type="button" className="button button--primary" onClick={keepMine}>
                  Залишити мої значення (зберегти ще раз)
                </button>
                <button type="button" className="button" onClick={takeServer}>
                  Взяти версію з сервера
                </button>
              </div>
            </>
          ) : (
            <p>Не вдалося перечитати актуальну версію. Спробуйте зберегти пізніше.</p>
          )}
        </StatusPanel>
      )}

      {formError && (
        <StatusPanel kind="error" title="Зміни не збережено">
          <p>{formError}</p>
        </StatusPanel>
      )}

      <ResourceForm
        draft={draft}
        errors={errors}
        categories={categories.data ?? []}
        submitting={update.isLoading}
        submitLabel="Зберегти зміни"
        onChange={setDraft}
        onSubmit={() => void submit()}
      />

      <section className="danger-zone" aria-labelledby="archive-title">
        <h2 id="archive-title">Архівування</h2>
        {resource.isActive ? (
          <>
            <p>Архівний майстер-клас зникає з каталогу, історія реєстрацій зберігається, нові реєстрації неможливі.</p>
            <button type="button" className="button button--danger" onClick={() => void doArchive()} disabled={archive.isLoading}>
              {archive.isLoading ? 'Архівування…' : 'Архівувати майстер-клас'}
            </button>
          </>
        ) : (
          <p className="notice">Майстер-клас уже в архіві.</p>
        )}
        {archiveMessage && (
          <p role="alert" className="field-error">
            Помилка: {archiveMessage}
          </p>
        )}
      </section>
    </section>
  )
}
