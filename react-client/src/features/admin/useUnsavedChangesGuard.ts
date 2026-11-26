import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * Власний hook: попереджає про втрату незбереженої форми.
 * - внутрішня навігація React Router → useBlocker (діалог у UI);
 * - закриття/перезавантаження вкладки → beforeunload з cleanup.
 * markSaved() вимикає блокування перед програмним переходом після успішного save.
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const savedRef = useRef(false)

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !savedRef.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!isDirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  return {
    blocker,
    markSaved: () => {
      savedRef.current = true
    },
  }
}
