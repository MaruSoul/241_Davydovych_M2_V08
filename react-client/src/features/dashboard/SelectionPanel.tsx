import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { useGetResourceQuery } from '../../shared/api/apiSlice'
import { StatusPanel } from '../../shared/ui/StatusPanel'
import { ResourceCard } from '../catalog/ResourceCard'
import { SelectionToggle } from '../catalog/SelectionToggle'
import { clearSelection, selectSelectionCount, selectSortedSelectedIds } from '../catalog/selectionSlice'

function SelectedItem({ id }: { id: string }) {
  const { data, isError } = useGetResourceQuery(id)
  if (isError) return <StatusPanel kind="warning" title={`Майстер-клас ${id} недоступний`} />
  if (!data) return <StatusPanel kind="loading" title={`Завантаження ${id}…`} />
  return <ResourceCard resource={data} actions={<SelectionToggle resourceId={data.id} title={data.title} />} />
}

/** Друге місце, де відображається Redux-добірка (перше – каталог). */
export function SelectionPanel() {
  const dispatch = useAppDispatch()
  const ids = useAppSelector(selectSortedSelectedIds)
  const count = useAppSelector(selectSelectionCount)

  return (
    <section aria-labelledby="selection-title">
      <h2 id="selection-title">Моя добірка ({count})</h2>
      {count === 0 ? (
        <p className="muted">Додайте майстер-класи кнопкою «☆ До добірки» в каталозі.</p>
      ) : (
        <>
          <div className="card-grid">
            {ids.map((id) => (
              <SelectedItem key={id} id={id} />
            ))}
          </div>
          <p>
            <button type="button" className="button" onClick={() => dispatch(clearSelection())}>
              Очистити добірку
            </button>
          </p>
        </>
      )}
    </section>
  )
}
