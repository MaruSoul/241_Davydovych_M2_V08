import { useEffect, useState } from 'react'
import { useDebouncedValue } from '../../shared/hooks/useDebouncedValue'

interface SearchBoxProps {
  /** Поточне значення q з URL – джерело істини. */
  value: string
  onCommit: (value: string) => void
  delayMs?: number
}

/**
 * Текстовий пошук за назвою та описом. Локальний state тримає те, що користувач
 * друкує зараз; у URL значення потрапляє після debounce.
 * Якщо q змінився ззовні (Back/Forward), локальний текст підлаштовується під URL
 * під час render, без додаткового effect.
 */
export function SearchBox({ value, onCommit, delayMs = 350 }: SearchBoxProps) {
  const [text, setText] = useState(value)
  const [lastUrlValue, setLastUrlValue] = useState(value)
  if (value !== lastUrlValue) {
    setLastUrlValue(value)
    // Якщо URL лише «наздогнав» надрукований текст (без кінцевих пробілів), текст не чіпаємо.
    if (text.trim() !== value) setText(value)
  }

  const debounced = useDebouncedValue(text, delayMs)

  // Зовнішня синхронізація з URL: лише коли надрукований текст стабілізувався
  // і справді відрізняється від того, що вже записано в адресі.
  useEffect(() => {
    const normalized = debounced.trim()
    if (normalized !== value) onCommit(normalized)
    // onCommit змінюється разом із searchParams; значення value вже враховано
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  return (
    <div className="field">
      <label htmlFor="catalog-q">Пошук за назвою або описом</label>
      <input
        id="catalog-q"
        type="search"
        value={text}
        maxLength={120}
        placeholder="Наприклад: Data Forum"
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  )
}
