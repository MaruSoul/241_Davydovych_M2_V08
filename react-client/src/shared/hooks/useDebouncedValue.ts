import { useEffect, useState } from 'react'

/**
 * Повертає value із затримкою delayMs. Кожна нова зміна скасовує попередній таймер
 * у cleanup, тому після серії натискань спрацьовує лише останнє значення,
 * а після unmount таймер не викликає setState.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
