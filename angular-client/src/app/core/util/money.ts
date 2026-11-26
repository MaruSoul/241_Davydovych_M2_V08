/**
 * Гроші зберігаються цілими копійками (priceMinor). Тут лише чисті функції
 * перетворення для відображення й форм; округлення float не використовується.
 */

/** 11300 → "113,00 грн"; 0 → "0,00 грн" (безкоштовно, але це все одно ціна). */
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '−' : '';
  const abs = Math.abs(minor);
  const hryvnias = Math.trunc(abs / 100);
  const kopiyky = abs % 100;
  const grouped = hryvnias.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${grouped},${kopiyky.toString().padStart(2, '0')} грн`;
}

/**
 * Попередня сума заявки до відповіді API: quantity × priceMinor.
 * Повертає null, якщо дані ще не придатні для розрахунку (порожнє/дробове поле).
 * Остаточну суму totalMinor завжди повертає API.
 */
export function previewTotalMinor(priceMinor: number, quantity: number): number | null {
  if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) return null;
  if (!Number.isSafeInteger(quantity) || quantity < 1) return null;
  const total = priceMinor * quantity;
  return Number.isSafeInteger(total) ? total : null;
}

/**
 * Рядок з поля «Ціна, грн» → ціле число копійок.
 * Приймає "113", "113,5", "113.50"; не більше 2 знаків після коми; без від'ємних.
 * Повертає null для невалідного введення: форма покаже помилку, а не NaN.
 */
export function parseUahToMinor(input: string): number | null {
  const value = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole = '0', fraction = ''] = value.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Копійки → рядок для поля форми: 11350 → "113,50". */
export function minorToUahInput(minor: number): string {
  return `${Math.trunc(minor / 100)},${(minor % 100).toString().padStart(2, '0')}`;
}
