import { Component, input } from '@angular/core';

/** Помилка біля поля; поле посилається на неї через aria-describedby. */
@Component({
  selector: 'app-field-error',
  template: `
    @if (message()) {
      <p [id]="errorId()" class="field-error">Помилка: {{ message() }}</p>
    }
  `,
})
export class FieldError {
  readonly errorId = input.required<string>();
  readonly message = input<string | null | undefined>(null);
}
