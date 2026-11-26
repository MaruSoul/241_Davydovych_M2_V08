import { ApiProblem } from './api-problem';
import { Resource } from './models';

/**
 * HttpClient.get<Resource>() лише «обіцяє» TypeScript тип: generic стирається під час
 * компіляції, і JSON з сервера ніхто не перевіряє. Тут – мінімальна runtime-перевірка
 * полів, від яких залежить UI (id, ціна, залишок, details.speakerName, details.startsAt).
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function assertResource(value: unknown): Resource {
  const problems: string[] = [];
  if (!isObject(value)) throw invalid(['відповідь не є об’єктом']);
  if (typeof value['id'] !== 'string' || value['id'] === '') problems.push('id');
  if (typeof value['title'] !== 'string') problems.push('title');
  if (!Number.isSafeInteger(value['priceMinor'])) problems.push('priceMinor');
  if (!Number.isSafeInteger(value['available'])) problems.push('available');
  if (!Number.isSafeInteger(value['version'])) problems.push('version');
  if (!Array.isArray(value['tags'])) problems.push('tags');
  const details = value['details'];
  if (!isObject(details)) problems.push('details');
  else {
    if (typeof details['speakerName'] !== 'string') problems.push('details.speakerName');
    if (typeof details['startsAt'] !== 'string' || Number.isNaN(Date.parse(details['startsAt']))) {
      problems.push('details.startsAt');
    }
  }
  if (problems.length > 0) throw invalid(problems);
  return value as unknown as Resource;
}

function invalid(fields: string[]): ApiProblem {
  return new ApiProblem(
    'PARSE',
    'INVALID_RESPONSE',
    `API повернув некоректні дані майстер-класу (${fields.join(', ')}).`,
    Object.fromEntries(fields.map((f) => [f, 'Неочікуваний тип або відсутнє значення.'])),
  );
}
