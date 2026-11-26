/**
 * Єдине місце, де React-клієнт дізнається адресу API.
 * Значення береться з VITE_API_BASE_URL (.env.local), інакше типовий порт Starter_API.
 */
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:4000/api'
