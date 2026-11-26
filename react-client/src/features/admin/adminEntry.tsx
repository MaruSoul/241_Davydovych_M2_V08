/**
 * Точка входу адмін-області. Імпортується лише динамічно через route.lazy
 * у app/router.tsx, тому весь код редактора потрапляє в окремий chunk.
 */
export { AdminLayout } from './AdminLayout'
export { CreateResourcePage } from './CreateResourcePage'
export { EditResourcePage } from './EditResourcePage'
