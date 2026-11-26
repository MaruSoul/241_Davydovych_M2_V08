export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return <span className="muted">Без тегів</span>
  return (
    <ul className="tag-list" aria-label="Теги">
      {tags.map((tag) => (
        <li key={tag.toLowerCase()} className="tag">
          {tag}
        </li>
      ))}
    </ul>
  )
}
