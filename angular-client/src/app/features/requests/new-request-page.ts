import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, exhaustMap, map, of } from 'rxjs';
import { ApiProblem, toApiProblem } from '../../core/api/api-problem';
import { ConferenceApiService, CreateRequestBody } from '../../core/api/conference-api.service';
import { RegistrationRequest, Resource } from '../../core/api/models';
import { formatKyivTime, formatUtc } from '../../core/util/datetime';
import { formatMinor, previewTotalMinor } from '../../core/util/money';
import { FieldError } from '../../shared/ui/field-error';
import { StatusPanel } from '../../shared/ui/status-panel';
import { ResourceLoad } from '../catalog/resource.resolver';
import { canRegister, speakerLabel } from '../catalog/resource-view';

type Step = 'input' | 'review' | 'submitting';
type Outcome = { ok: true; request: RegistrationRequest } | { ok: false; problem: ApiProblem };

const CONFLICT_TEXT: Record<string, string> = {
  INSUFFICIENT_AVAILABILITY: 'Вільних місць не вистачає. Зменште кількість учасників.',
  RESOURCE_ARCHIVED: 'Майстер-клас уже в архіві, реєстрація неможлива.',
  IDEMPOTENCY_CONFLICT: 'Цей ключ уже використано з іншими даними. Почніть нову реєстрацію.',
};

/**
 * Майстер реєстрації учасників на Reactive Forms. Підтвердження проходить через
 * exhaustMap: поки запит виконується, повторні натискання ігноруються.
 */
@Component({
  selector: 'app-new-request-page',
  imports: [ReactiveFormsModule, RouterLink, StatusPanel, FieldError],
  templateUrl: './new-request-page.html',
})
export class NewRequestPage {
  private readonly api = inject(ConferenceApiService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  readonly load = input.required<ResourceLoad>();
  /** Свіжа версія ресурсу після 409: показуємо актуальний залишок замість застарілого. */
  private readonly refreshed = signal<Resource | null>(null);
  protected readonly resource = computed(() => {
    const l = this.load();
    return this.refreshed() ?? (l.status === 'ok' ? l.resource : null);
  });

  readonly form = new FormGroup({
    quantity: new FormControl('1', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[1-9]\d*$/), Validators.max(10000)],
    }),
    customerCode: new FormControl('DEMO-', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{2,40}$/)],
    }),
  });

  protected readonly step = signal<Step>('input');
  protected readonly intent = signal<{ payload: CreateRequestBody; idempotencyKey: string } | null>(
    null,
  );
  protected readonly failure = signal<{ uncertain: boolean; problem: ApiProblem } | null>(null);
  private readonly submitted = signal(false);

  /** Значення форми як сигнал: попередня сума перераховується без ручного state. */
  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly preview = computed(() => {
    const r = this.resource();
    return r ? previewTotalMinor(r.priceMinor, Number(this.value().quantity)) : null;
  });
  protected readonly exceedsKnown = computed(() => {
    const q = Number(this.value().quantity);
    const r = this.resource();
    return r !== null && Number.isInteger(q) && q > r.available;
  });
  protected readonly closed = computed(() => {
    const r = this.resource();
    return r ? !canRegister(r) : true;
  });

  protected readonly money = formatMinor;
  protected readonly speaker = computed(() => speakerLabel(this.resource()?.details));
  protected readonly startsUtc = computed(() =>
    this.resource() ? formatUtc(this.resource()!.details.startsAt) : '',
  );
  protected readonly startsKyiv = computed(() =>
    this.resource() ? formatKyivTime(this.resource()!.details.startsAt) : '',
  );

  private readonly confirm$ = new Subject<void>();

  constructor() {
    this.confirm$
      .pipe(
        exhaustMap(() => {
          const intent = this.intent()!;
          this.step.set('submitting');
          this.failure.set(null);
          return this.api.createRequest(intent.payload, intent.idempotencyKey).pipe(
            map((request): Outcome => ({ ok: true, request })),
            catchError((error: unknown) =>
              of<Outcome>({ ok: false, problem: toApiProblem(error) }),
            ),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => this.handleOutcome(outcome));
  }

  protected showError(name: 'quantity' | 'customerCode'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected errorText(name: 'quantity' | 'customerCode'): string | null {
    const control = this.form.controls[name];
    if (!this.showError(name)) return null;
    if (control.hasError('server')) return control.getError('server') as string;
    return name === 'quantity'
      ? 'Кількість учасників – ціле число від 1 до 10000.'
      : 'Код учасника: 2–40 латинських літер, цифр, «-» або «_» (вигаданий, напр. DEMO-101).';
  }

  protected review(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      afterNextRender(
        () => document.querySelector<HTMLElement>('.form [aria-invalid="true"]')?.focus(),
        {
          injector: this.injector,
        },
      );
      return;
    }
    const raw = this.form.getRawValue();
    const payload: CreateRequestBody = {
      resourceId: this.resource()!.id,
      quantity: Number(raw.quantity),
      customerCode: raw.customerCode.trim(),
    };
    const current = this.intent();
    const same =
      current !== null &&
      current.payload.quantity === payload.quantity &&
      current.payload.customerCode === payload.customerCode &&
      current.payload.resourceId === payload.resourceId;
    // Той самий payload – той самий намір і ключ; змінені дані – новий ключ.
    if (!same) this.intent.set({ payload, idempotencyKey: crypto.randomUUID() });
    this.failure.set(null);
    this.step.set('review');
  }

  protected back(): void {
    this.step.set('input');
  }

  protected confirm(): void {
    this.confirm$.next();
  }

  private handleOutcome(outcome: Outcome): void {
    if (outcome.ok) {
      void this.router.navigate(['/requests', outcome.request.id], {
        state: { justCreated: true },
      });
      return;
    }
    const problem = outcome.problem;
    this.failure.set({ uncertain: problem.isUncertain, problem });
    if (problem.status === 409) {
      // Відмова через залишок або архів означає, що наші дані застаріли – перечитуємо ресурс.
      this.api
        .getResource(this.resource()!.id)
        .subscribe({ next: (r) => this.refreshed.set(r), error: () => undefined });
    }
    if (problem.status === 400 && (problem.fields['quantity'] || problem.fields['customerCode'])) {
      // Помилки полів від API – біля відповідних полів; введене не губиться.
      for (const name of ['quantity', 'customerCode'] as const) {
        if (problem.fields[name])
          this.form.controls[name].setErrors({ server: problem.fields[name] });
      }
      this.step.set('input');
      return;
    }
    this.step.set('review');
  }

  protected conflictText(problem: ApiProblem): string {
    return CONFLICT_TEXT[problem.code] ?? problem.message;
  }
}
