interface FieldErrorProps {
  id: string
  message: string | null | undefined
}

/**
 * Повідомлення біля поля. Поле посилається на нього через aria-describedby,
 * а текст починається зі слова «Помилка», тож стан не передається лише кольором.
 */
export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null
  return (
    <p id={id} className="field-error">
      Помилка: {message}
    </p>
  )
}
