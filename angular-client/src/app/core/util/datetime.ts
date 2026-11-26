/**
 * details.startsAt приходить від API як UTC-момент ("2026-12-03T13:00:00.000Z").
 * Відображаємо його явно з позначкою UTC і окремо – київський час,
 * щоб користувач бачив часову зону, а фільтр dateFrom працював за UTC-днем.
 */

const utcFormatter = new Intl.DateTimeFormat('uk-UA', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const kyivTimeFormatter = new Intl.DateTimeFormat('uk-UA', {
  timeZone: 'Europe/Kyiv',
  hour: '2-digit',
  minute: '2-digit',
});

/** "03.12.2026, 13:00 UTC" */
export function formatUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'невідома дата';
  return `${utcFormatter.format(date)} UTC`;
}

/** "15:00 за Києвом" */
export function formatKyivTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${kyivTimeFormatter.format(date)} за Києвом`;
}

/** Перевірка календарної дати YYYY-MM-DD без зсуву часової зони (2026-02-30 → false). */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
