import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { priceRangeValidator } from '../catalog/catalog-page';
import { priceUahValidator, speakerNameValidator, tagsArrayValidator } from './resource-validators';

function tags(values: string[]) {
  return new FormArray(
    values.map((v) => new FormControl(v, { nonNullable: true })),
    { validators: [tagsArrayValidator] },
  );
}

describe('A-T02 validators: FormArray тегів, speakerName, ціна, міжпольове правило', () => {
  it('FormArray тегів: дубль без урахування регістру, порожній, задовгий і шостий тег', () => {
    const array = tags(['React', 'react', '   ', 'a'.repeat(25), 'ok', 'six']);
    const errors = array.errors?.['tags'] as Record<string, string>;
    expect(errors['tags']).toContain('Не більше 5 тегів');
    expect(errors['tags.1']).toContain('Дубль тегу №1');
    expect(errors['tags.2']).toContain('порожнім');
    expect(errors['tags.3']).toContain('до 24');
    expect(errors['tags.4']).toBeUndefined();

    expect(tags([' React ', 'a11y']).valid).toBe(true); // trim не створює помилки
    expect(tags([]).valid).toBe(true); // 0 тегів дозволено
  });

  it('speakerName 2–80 після trim; ціна не від’ємна і не більше 2 знаків після коми', () => {
    expect(speakerNameValidator(new FormControl('Я'.repeat(81)))).toEqual({
      speakerName: expect.stringContaining('не більше 80'),
    });
    expect(speakerNameValidator(new FormControl('  А  '))).not.toBeNull();
    expect(speakerNameValidator(new FormControl('Ірина Навчальна'))).toBeNull();

    expect(priceUahValidator(new FormControl('-5'))).toEqual({
      price: 'Ціна не може бути від’ємною.',
    });
    expect(priceUahValidator(new FormControl('10,999'))).not.toBeNull();
    expect(priceUahValidator(new FormControl('0'))).toBeNull();
    expect(priceUahValidator(new FormControl('150,50'))).toBeNull();
  });

  it('міжпольовий validator групи фільтрів: мінімальна ціна не більша за максимальну', () => {
    const group = new FormGroup(
      { minPrice: new FormControl('500'), maxPrice: new FormControl('100') },
      { validators: priceRangeValidator },
    );
    expect(group.hasError('priceRange')).toBe(true);
    group.controls.maxPrice.setValue('500');
    expect(group.hasError('priceRange')).toBe(false);
  });
});
