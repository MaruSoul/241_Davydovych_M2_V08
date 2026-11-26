import { ResourceWriteBody } from '../../core/api/conference-api.service';
import { Resource } from '../../core/api/models';
import { minorToUahInput, parseUahToMinor } from '../../core/util/money';
import { validateSpeakerName } from '../catalog/resource-view';

/**
 * Модель форми редактора майстер-класу. Поля форми – рядки (як у DOM),
 * DTO – числа й копійки. Перетворення між ними явне й лише тут.
 * Межі й правила ті самі, що в API та React-клієнті; Angular-validators
 * (resource-validators.ts) обгортають ці чисті функції.
 */
export const LIMITS = {
  titleMin: 2,
  titleMax: 120,
  descriptionMax: 2000,
  priceMaxMinor: 100_000_000,
  availableMax: 10_000,
  tagsMax: 5,
  tagMin: 1,
  tagMax: 24,
} as const;

export interface ResourceDraft {
  title: string;
  description: string;
  categoryId: string;
  /** Ціна в гривнях як рядок форми, напр. "113,50". */
  price: string;
  available: string;
  /** Значення input[type=datetime-local], інтерпретується як UTC: "2026-12-03T13:00". */
  startsAtUtc: string;
  speakerName: string;
  tags: string[];
}

export type DraftField = Exclude<keyof ResourceDraft, 'tags'> | 'tags' | `tags.${number}`;
export type DraftErrors = Partial<Record<DraftField, string>>;

export const emptyDraft: ResourceDraft = {
  title: '',
  description: '',
  categoryId: '',
  price: '0,00',
  available: '10',
  startsAtUtc: '',
  speakerName: '',
  tags: [],
};

export function draftFromResource(resource: Resource): ResourceDraft {
  return {
    title: resource.title,
    description: resource.description,
    categoryId: resource.categoryId,
    price: minorToUahInput(resource.priceMinor),
    available: String(resource.available),
    // API повертає "2026-12-03T13:00:00.000Z" → поле "2026-12-03T13:00" (UTC)
    startsAtUtc: resource.details.startsAt.slice(0, 16),
    speakerName: resource.details.speakerName,
    tags: [...resource.tags],
  };
}

/** "2026-12-03T13:00" (UTC) → "2026-12-03T13:00:00Z"; null для некоректного значення. */
export function utcInputToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const iso = `${value}:00Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 16) !== value ? null : iso;
}

export function validateTags(tags: string[]): DraftErrors {
  const errors: DraftErrors = {};
  if (tags.length > LIMITS.tagsMax)
    errors.tags = `Не більше ${LIMITS.tagsMax} тегів (зараз ${tags.length}).`;
  const seen = new Map<string, number>();
  tags.forEach((tag, index) => {
    const trimmed = tag.trim();
    if (trimmed.length < LIMITS.tagMin) errors[`tags.${index}`] = 'Тег не може бути порожнім.';
    else if (trimmed.length > LIMITS.tagMax)
      errors[`tags.${index}`] = `Тег: до ${LIMITS.tagMax} символів.`;
    else {
      const key = trimmed.toLowerCase();
      const first = seen.get(key);
      if (first !== undefined)
        errors[`tags.${index}`] = `Дубль тегу №${first + 1} (регістр не враховується).`;
      else seen.set(key, index);
    }
  });
  return errors;
}

export function validateResourceDraft(draft: ResourceDraft): DraftErrors {
  const errors: DraftErrors = {};
  const title = draft.title.trim();
  if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) {
    errors.title = `Назва: від ${LIMITS.titleMin} до ${LIMITS.titleMax} символів.`;
  }
  if (draft.description.trim().length > LIMITS.descriptionMax)
    errors.description = `Опис: до ${LIMITS.descriptionMax} символів.`;
  if (!draft.categoryId) errors.categoryId = 'Оберіть конференцію.';

  const priceMinor = parseUahToMinor(draft.price);
  if (draft.price.trim().startsWith('-')) errors.price = 'Ціна не може бути від’ємною.';
  else if (priceMinor === null)
    errors.price = 'Ціна в гривнях: число з не більше ніж 2 знаками після коми.';
  else if (priceMinor > LIMITS.priceMaxMinor) errors.price = 'Ціна не більша за 1 000 000 грн.';

  if (!/^\d+$/.test(draft.available.trim()) || Number(draft.available) > LIMITS.availableMax) {
    errors.available = `Вільні місця: ціле число від 0 до ${LIMITS.availableMax}.`;
  }
  if (!utcInputToIso(draft.startsAtUtc)) errors.startsAtUtc = 'Вкажіть дату й час початку (UTC).';
  const speakerError = validateSpeakerName(draft.speakerName);
  if (speakerError) errors.speakerName = speakerError;

  return { ...errors, ...validateTags(draft.tags) };
}

/** Збирає DTO лише з потрібних полів; службові id/version сюди не потрапляють. */
export function draftToBody(draft: ResourceDraft): ResourceWriteBody {
  return {
    categoryId: draft.categoryId,
    title: draft.title.trim(),
    description: draft.description.trim(),
    priceMinor: parseUahToMinor(draft.price) ?? 0,
    available: Number(draft.available.trim()),
    tags: draft.tags.map((tag) => tag.trim()),
    details: {
      startsAt: utcInputToIso(draft.startsAtUtc) ?? '',
      speakerName: draft.speakerName.trim(),
    },
  };
}

/** Ключі помилок API → поля форми ("details.speakerName" → speakerName, "priceMinor" → price). */
export function mapServerFields(fields: Record<string, string>): DraftErrors {
  const map: Record<string, DraftField> = {
    title: 'title',
    description: 'description',
    categoryId: 'categoryId',
    priceMinor: 'price',
    available: 'available',
    'details.startsAt': 'startsAtUtc',
    'details.speakerName': 'speakerName',
    tags: 'tags',
  };
  const result: DraftErrors = {};
  for (const [key, message] of Object.entries(fields)) {
    const tagMatch = /^tags\.(\d+)$/.exec(key);
    if (tagMatch) result[`tags.${Number(tagMatch[1])}`] = message;
    else if (map[key]) result[map[key]] = message;
  }
  return result;
}

export function sameDraft(a: ResourceDraft, b: ResourceDraft): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Поля, які відрізняються між чернеткою користувача й актуальною версією сервера. */
export function diffDrafts(
  mine: ResourceDraft,
  server: ResourceDraft,
): Array<{ field: keyof ResourceDraft; mine: string; server: string }> {
  return (Object.keys(mine) as Array<keyof ResourceDraft>)
    .filter((key) => JSON.stringify(mine[key]) !== JSON.stringify(server[key]))
    .map((field) => ({
      field,
      mine: Array.isArray(mine[field]) ? (mine[field] as string[]).join(', ') : String(mine[field]),
      server: Array.isArray(server[field])
        ? (server[field] as string[]).join(', ')
        : String(server[field]),
    }));
}

export const FIELD_LABELS: Record<keyof ResourceDraft, string> = {
  title: 'Назва',
  description: 'Опис',
  categoryId: 'Конференція',
  price: 'Ціна, грн',
  available: 'Вільні місця',
  startsAtUtc: 'Початок (UTC)',
  speakerName: 'Доповідач',
  tags: 'Теги',
};
