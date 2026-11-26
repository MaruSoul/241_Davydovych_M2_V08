import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toApiProblem } from '../../core/api/api-problem';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { RegistrationRequest } from '../../core/api/models';

/** Контрольоване скасування з підтвердженням; повтор API повертає 200 Cancelled без повернення місць. */
@Component({
  selector: 'app-cancel-request-button',
  template: `
    @if (request().status === 'Active') {
      @if (!confirming()) {
        <button type="button" class="button button--danger" (click)="open()">
          Скасувати реєстрацію
        </button>
      } @else {
        <div
          class="confirm"
          role="alertdialog"
          [attr.aria-labelledby]="'confirm-' + request().id"
          (keydown.escape)="close()"
        >
          <p [id]="'confirm-' + request().id">
            Скасувати реєстрацію {{ request().id }} на {{ request().quantity }} місць? Місця
            повернуться до залишку один раз.
          </p>
          <div class="detail__actions">
            <button
              #confirmButton
              type="button"
              class="button button--danger"
              [disabled]="pending()"
              (click)="confirm()"
            >
              {{ pending() ? 'Скасування…' : 'Так, скасувати' }}
            </button>
            <button type="button" class="button" [disabled]="pending()" (click)="close()">
              Ні, залишити
            </button>
          </div>
          @if (error()) {
            <p role="alert" class="field-error">Помилка: {{ error() }}</p>
          }
        </div>
      }
    }
  `,
})
export class CancelRequestButton {
  private readonly api = inject(ConferenceApiService);
  private readonly injector = inject(Injector);
  readonly request = input.required<RegistrationRequest>();
  readonly cancelled = output<RegistrationRequest>();

  protected readonly confirming = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly confirmButton = viewChild<ElementRef<HTMLButtonElement>>('confirmButton');

  protected open(): void {
    this.confirming.set(true);
    afterNextRender(() => this.confirmButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected close(): void {
    if (!this.pending()) this.confirming.set(false);
  }

  protected confirm(): void {
    this.pending.set(true);
    this.error.set(null);
    this.api.cancelRequest(this.request().id).subscribe({
      next: (result) => {
        this.pending.set(false);
        this.confirming.set(false);
        this.cancelled.emit(result);
      },
      error: (error: unknown) => {
        this.pending.set(false);
        this.error.set(toApiProblem(error).message);
      },
    });
  }
}
