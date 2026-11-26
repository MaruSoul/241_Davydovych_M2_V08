import { isCalendarDate } from '../../core/util/datetime';
import { ResourceListParams } from '../../core/api/conference-api.service';

/** Мінімальний інтерфейс читання параметрів: підходить і ParamMap Angular, і URLSearchParams. */
export interface ParamReader {
  get(name: string): string | null;
}

/**
 * Стан каталогу живе в URL (queryParams). Цей модуль – єдине місце нормалізації:
 * URL → CatalogFilters (з відкиданням некоректних значень) → query args для API.
 */

export const SORT_OPTIONS = ['title', 'priceAsc', 'priceDesc', 'dateAsc'] as const;
export type SortKey = (typeof SORT_OPTIONS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  title: 'За назвою',
  priceAsc: 'Ціна: від меншої',
  priceDesc: 'Ціна: від більшої',
  dateAsc: 'Дата початку: раніші',
};

export const CATALOG_PAGE_SIZE = 8;
const MAX_PRICE_UAH = 1_000_000; // 100000000 копійок за контрактом
const MAX_CAPACITY = 10_000;

export interface CatalogFilters {
  q: string;
  categoryId: string | null;
  /** UTC-день YYYY-MM-DD, від якого включно шукаємо майстер-класи. */
  dateFrom: string | null;
  /** N учасників: потрібно щонайменше N вільних місць. */
  minAvailable: number | null;
  /** Межі ціни в цілих гривнях (у URL так зручніше читати); API отримує копійки. */
  minPrice: number | null;
  maxPrice: number | null;
  speaker: string;
  sort: SortKey;
  page: number;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  q: '',
  categoryId: null,
  dateFrom: null,
  minAvailable: null,
  minPrice: null,
  maxPrice: null,
  speaker: '',
  sort: 'title',
  page: 1,
};

export interface ParsedCatalogSearch {
  filters: CatalogFilters;
  /** Що було відкинуто з URL і чому: показуємо користувачу, а не мовчимо. */
  issues: string[];
}

function parseIntInRange(raw: string | null, min: number, max: number): number | null | 'invalid' {
  if (raw === null || raw === '') return null;
  if (!/^\d+$/.test(raw)) return 'invalid';
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= min && value <= max ? value : 'invalid';
}

export function parseCatalogSearch(search: ParamReader): ParsedCatalogSearch {
  const issues: string[] = [];
  const filters: CatalogFilters = { ...DEFAULT_FILTERS };

  filters.q = (search.get('q') ?? '').trim().slice(0, 120);
  filters.speaker = (search.get('speaker') ?? '').trim().slice(0, 120);

  const categoryId = search.get('categoryId');
  if (categoryId) {
    if (/^cat-\d{2}$/.test(categoryId)) filters.categoryId = categoryId;
    else issues.push('Некоректну конференцію в адресі пропущено.');
  }

  const dateFrom = search.get('dateFrom');
  if (dateFrom) {
    if (isCalendarDate(dateFrom)) filters.dateFrom = dateFrom;
    else issues.push('Дату «від» має бути у форматі РРРР-ММ-ДД; її пропущено.');
  }

  const minAvailable = parseIntInRange(search.get('minAvailable'), 1, MAX_CAPACITY);
  if (minAvailable === 'invalid')
    issues.push('Кількість учасників має бути цілим числом від 1 до 10000.');
  else filters.minAvailable = minAvailable;

  const minPrice = parseIntInRange(search.get('minPrice'), 0, MAX_PRICE_UAH);
  const maxPrice = parseIntInRange(search.get('maxPrice'), 0, MAX_PRICE_UAH);
  if (minPrice === 'invalid' || maxPrice === 'invalid') {
    issues.push('Межі ціни мають бути цілими гривнями від 0 до 1 000 000.');
  }
  const min = minPrice === 'invalid' ? null : minPrice;
  const max = maxPrice === 'invalid' ? null : maxPrice;
  if (min !== null && max !== null && min > max) {
    issues.push('Мінімальна ціна більша за максимальну; межі ціни пропущено.');
  } else {
    filters.minPrice = min;
    filters.maxPrice = max;
  }

  const sort = search.get('sort');
  if (sort) {
    if ((SORT_OPTIONS as readonly string[]).includes(sort)) filters.sort = sort as SortKey;
    else issues.push('Невідоме сортування; застосовано «За назвою».');
  }

  const page = parseIntInRange(search.get('page'), 1, 1_000_000);
  if (page === 'invalid') issues.push('Номер сторінки некоректний; відкрито першу сторінку.');
  else if (page !== null) filters.page = page;

  return { filters, issues };
}

/** CatalogFilters → queryParams для Router. Типові значення не пишемо, щоб URL був коротким. */
export function serializeCatalogFilters(filters: CatalogFilters): Record<string, string> {
  const params = new Map<string, string>();
  if (filters.q) params.set('q', filters.q);
  if (filters.categoryId) params.set('categoryId', filters.categoryId);
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
  if (filters.minAvailable !== null) params.set('minAvailable', String(filters.minAvailable));
  if (filters.minPrice !== null) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== null) params.set('maxPrice', String(filters.maxPrice));
  if (filters.speaker) params.set('speaker', filters.speaker);
  if (filters.sort !== 'title') params.set('sort', filters.sort);
  if (filters.page !== 1) params.set('page', String(filters.page));
  return Object.fromEntries(params);
}

/**
 * Зміна фільтра скидає сторінку на першу; зміна лише page – ні.
 */
export function applyFilterPatch(
  current: CatalogFilters,
  patch: Partial<CatalogFilters>,
): CatalogFilters {
  const onlyPage = Object.keys(patch).every((key) => key === 'page');
  return { ...current, ...patch, page: onlyPage ? (patch.page ?? current.page) : 1 };
}

/** Параметри запиту /resources: імена й одиниці контракту API (ціни в копійках). */
export type ResourceListArgs = ResourceListParams;

export function toResourceListArgs(
  filters: CatalogFilters,
  pageSize = CATALOG_PAGE_SIZE,
): ResourceListArgs {
  const args: ResourceListArgs = { sort: filters.sort, page: filters.page, pageSize };
  if (filters.q) args.q = filters.q;
  if (filters.categoryId) args.categoryId = filters.categoryId;
  if (filters.dateFrom) args.dateFrom = filters.dateFrom;
  if (filters.minAvailable !== null) args.minAvailable = filters.minAvailable;
  if (filters.minPrice !== null) args.minPriceMinor = filters.minPrice * 100;
  if (filters.maxPrice !== null) args.maxPriceMinor = filters.maxPrice * 100;
  if (filters.speaker) {
    args.field = 'speakerName';
    args.value = filters.speaker;
  }
  return args;
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q ||
    filters.categoryId ||
    filters.dateFrom ||
    filters.minAvailable !== null ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.speaker,
  );
}
