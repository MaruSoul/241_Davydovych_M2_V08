import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Невідомий URL: зрозуміле повідомлення і шлях повернення. */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section aria-labelledby="nf-title" class="not-found">
      <h1 id="nf-title">404 · Сторінку не знайдено</h1>
      <p>Такої адреси в застосунку немає.</p>
      <p><a routerLink="/">На огляд</a> · <a routerLink="/catalog">До каталогу</a></p>
    </section>
  `,
})
export class NotFoundPage {}
