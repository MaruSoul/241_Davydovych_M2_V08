import { Link } from 'react-router'
import { useGetResourceQuery } from '../../shared/api/apiSlice'

/** Назва майстер-класу за ID. Дані беруться з того самого кешу RTK Query, що й detail. */
export function ResourceTitle({ resourceId }: { resourceId: string }) {
  const { data, isError } = useGetResourceQuery(resourceId)
  return (
    <Link to={`/catalog/${resourceId}`}>
      {data ? data.title : isError ? `Майстер-клас ${resourceId}` : resourceId}
      {data && !data.isActive && ' (архів)'}
    </Link>
  )
}
