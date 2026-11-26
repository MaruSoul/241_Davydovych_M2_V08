import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Resource } from '../../shared/api/types'
import { formatKyivTime, formatUtc } from '../../shared/lib/datetime'
import { formatMinor } from '../../shared/lib/money'
import { AvailabilityBadge } from '../../shared/ui/AvailabilityBadge'
import { TagList } from '../../shared/ui/TagList'
import { speakerLabel } from './resourceView'

interface ResourceCardProps {
  resource: Resource
  categoryName?: string
  /** Додаткові дії (наприклад, «До добірки»); картка сама їх не виконує. */
  actions?: ReactNode
  headingLevel?: 'h2' | 'h3'
}

/**
 * Картка майстер-класу. Лише відображення: без запитів до API і без бізнес-правил,
 * дані приходять через props. Використовується в каталозі та на огляді.
 */
export function ResourceCard({ resource, categoryName, actions, headingLevel = 'h3' }: ResourceCardProps) {
  const Heading = headingLevel
  return (
    <article className={`card${resource.isActive ? '' : ' card--archived'}`} aria-labelledby={`card-${resource.id}`}>
      <Heading id={`card-${resource.id}`} className="card__title">
        <Link to={`/catalog/${resource.id}`}>{resource.title}</Link>
      </Heading>
      {categoryName && <p className="card__meta">Конференція: {categoryName}</p>}
      <p className="card__meta">
        Доповідач: <span className="speaker">{speakerLabel(resource.details)}</span>
      </p>
      <p className="card__meta">
        Початок: <time dateTime={resource.details.startsAt}>{formatUtc(resource.details.startsAt)}</time>{' '}
        <span className="muted">({formatKyivTime(resource.details.startsAt)})</span>
      </p>
      <p className="card__price">{resource.priceMinor === 0 ? 'Безкоштовно (0,00 грн)' : formatMinor(resource.priceMinor)} за місце</p>
      <AvailabilityBadge available={resource.available} isActive={resource.isActive} />
      <TagList tags={resource.tags} />
      {actions && <div className="card__actions">{actions}</div>}
    </article>
  )
}
