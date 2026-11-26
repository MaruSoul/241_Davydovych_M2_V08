import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { selectIsSelected, toggleSelected } from './selectionSlice'

/** Кнопка добірки. aria-pressed передає стан без опори на колір. */
export function SelectionToggle({ resourceId, title }: { resourceId: string; title: string }) {
  const dispatch = useAppDispatch()
  const selected = useAppSelector((state) => selectIsSelected(state, resourceId))
  return (
    <button
      type="button"
      className="button"
      aria-pressed={selected}
      aria-label={`${selected ? 'Прибрати з добірки' : 'Додати до добірки'}: ${title}`}
      onClick={() => dispatch(toggleSelected(resourceId))}
    >
      {selected ? '★ У добірці' : '☆ До добірки'}
    </button>
  )
}
