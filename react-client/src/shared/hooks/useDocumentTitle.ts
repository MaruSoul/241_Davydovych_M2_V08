import { useEffect } from 'react'

const APP_TITLE = 'Конференц-центр · React'

/**
 * Синхронізація із зовнішньою системою (document.title).
 * Cleanup повертає попередній заголовок, тому після виходу зі сторінки
 * у вкладці не лишається застарілої назви майстер-класу.
 */
export function useDocumentTitle(title: string | null | undefined): void {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} · ${APP_TITLE}` : APP_TITLE
    return () => {
      document.title = previous
    }
  }, [title])
}
