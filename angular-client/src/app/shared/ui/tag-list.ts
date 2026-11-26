import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tag-list',
  template: `
    @if (tags().length === 0) {
      <span class="muted">Без тегів</span>
    } @else {
      <ul class="tag-list" aria-label="Теги">
        @for (tag of tags(); track tag.toLowerCase()) {
          <li class="tag">{{ tag }}</li>
        }
      </ul>
    }
  `,
})
export class TagList {
  readonly tags = input.required<string[]>();
}
