import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';
import { parseUahToMinor } from '../../core/util/money';
import { validateSpeakerName } from '../catalog/resource-view';
import { LIMITS, utcInputToIso, validateTags } from './resource-form-model';

/** speakerName: 2–80 символів після trim. Помилка містить готовий текст. */
export const speakerNameValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const message = validateSpeakerName(String(control.value ?? ''));
  return message ? { speakerName: message } : null;
};

/** Ціна в гривнях → копійки: не від'ємна, до 2 знаків після коми, не більше межі API. */
export const priceUahValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const raw = String(control.value ?? '').trim();
  if (raw.startsWith('-')) return { price: 'Ціна не може бути від’ємною.' };
  const minor = parseUahToMinor(raw);
  if (minor === null)
    return { price: 'Ціна в гривнях: число з не більше ніж 2 знаками після коми.' };
  if (minor > LIMITS.priceMaxMinor) return { price: 'Ціна не більша за 1 000 000 грн.' };
  return null;
};

/** datetime-local, що трактується як UTC. */
export const utcDateTimeValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null =>
  utcInputToIso(String(control.value ?? ''))
    ? null
    : { startsAt: 'Вкажіть дату й час початку (UTC).' };

/**
 * Validator FormArray тегів: кількість 0–5, кожен 1–24 символи після trim,
 * дублікати без урахування регістру. Повертає помилки за індексами: { tags: { '1': '…' } }.
 */
export const tagsArrayValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const values = (control as FormArray).controls.map((c) => String(c.value ?? ''));
  const errors = validateTags(values);
  return Object.keys(errors).length > 0 ? { tags: errors } : null;
};
