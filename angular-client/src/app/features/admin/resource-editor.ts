import {
  Component,
  HostListener,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ApiProblem, toApiProblem } from '../../core/api/api-problem';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { Category, Resource } from '../../core/api/models';
import { formatKyivTime } from '../../core/util/datetime';
import { FieldError } from '../../shared/ui/field-error';
import { StatusPanel } from '../../shared/ui/status-panel';
import { ResourceLoad } from '../catalog/resource.resolver';
import { HasUnsavedChanges } from './admin.guards';
import {
  DraftErrors,
  FIELD_LABELS,
  LIMITS,
  ResourceDraft,
  diffDrafts,
  draftFromResource,
  draftToBody,
  emptyDraft,
  mapServerFields,
  utcInputToIso,
} from './resource-form-model';
import {
  priceUahValidator,
  speakerNameValidator,
  tagsArrayValidator,
  utcDateTimeValidator,
} from './resource-validators';

type ScalarField = Exclude<keyof ResourceDraft, 'tags'>;

/**
 * Редактор майстер-класу (створення і редагування) на Reactive Forms.
 * Теги – FormArray з груповим validator; PATCH іде з expectedVersion; 409 не перезаписує мовчки.
 */
@Component({
  selector: 'app-resource-editor',
  imports: [ReactiveFormsModule, RouterLink, StatusPanel, FieldError],
  templateUrl: './resource-editor.html',
})
export class ResourceEditor implements HasUnsavedChanges {
  private readonly api = inject(ConferenceApiService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  /** Для редагування приходить із resolver; для створення відсутній. */
  readonly load = input<ResourceLoad | undefined>(undefined);

  protected readonly labels = FIELD_LABELS;
  protected readonly maxTags = LIMITS.tagsMax;
  protected readonly categories = toSignal(
    this.api.getCategories().pipe(catchError(() => of<Category[]>([]))),
    {
      initialValue: [],
    },
  );

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(LIMITS.titleMin),
        Validators.maxLength(LIMITS.titleMax),
      ],
    }),
    categoryId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    startsAtUtc: new FormControl('', { nonNullable: true, validators: [utcDateTimeValidator] }),
    speakerName: new FormControl('', { nonNullable: true, validators: [speakerNameValidator] }),
    price: new FormControl('0,00', { nonNullable: true, validators: [priceUahValidator] }),
    available: new FormControl('10', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^\d+$/),
        Validators.max(LIMITS.availableMax),
      ],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(LIMITS.descriptionMax)],
    }),
    tags: new FormArray<FormControl<string>>([], { validators: [tagsArrayValidator] }),
    /**
     * Службове поле: disabled, тому НЕ потрапляє у form.value, але є в getRawValue().
     * Саме звідси береться expectedVersion для PATCH; у тіло DTO як «поле форми» воно не йде.
     */
    version: new FormControl({ value: 0, disabled: true }, { nonNullable: true }),
  });

  protected readonly existing = signal<Resource | null>(null);
  protected readonly baseVersion = signal<number | null>(null);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly serverErrors = signal<DraftErrors>({});
  protected readonly conflict = signal<{ problem: ApiProblem; server: Resource | null } | null>(
    null,
  );
  protected readonly archiveMessage = signal<string | null>(null);
  protected readonly leavePrompt = signal<((leave: boolean) => void) | null>(null);
  private saved = false;

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly kyivHint = computed(() => {
    const iso = utcInputToIso(this.formValue().startsAtUtc ?? '');
    return iso ? `; це ${formatKyivTime(iso)}` : '';
  });
  protected readonly speakerLength = computed(
    () => (this.formValue().speakerName ?? '').trim().length,
  );
  protected readonly diff = computed(() => {
    const c = this.conflict();
    return c?.server ? diffDrafts(this.currentDraft(), draftFromResource(c.server)) : [];
  });

  constructor() {
    // Коли resolver передав ресурс – заповнюємо форму один раз і вважаємо її «чистою».
    queueMicrotask(() => {
      const load = this.load();
      if (load?.status === 'ok') this.reset(load.resource);
    });
  }

  get tags(): FormArray<FormControl<string>> {
    return this.form.controls.tags;
  }

  protected isEdit(): boolean {
    return this.load() !== undefined;
  }

  protected addTag(value = ''): void {
    if (this.tags.length >= LIMITS.tagsMax) return;
    this.tags.push(new FormControl(value, { nonNullable: true }));
    this.form.markAsDirty();
  }

  protected removeTag(index: number): void {
    this.tags.removeAt(index);
    this.form.markAsDirty();
  }

  protected fieldError(name: ScalarField): string | null {
    const control = this.form.controls[name];
    const server = this.serverErrors()[name];
    if (server) return server;
    if (!control.invalid || !(control.touched || this.submitted())) return null;
    const errors = control.errors ?? {};
    for (const key of ['speakerName', 'price', 'startsAt'])
      if (errors[key]) return errors[key] as string;
    if (name === 'title') return `Назва: від ${LIMITS.titleMin} до ${LIMITS.titleMax} символів.`;
    if (name === 'categoryId') return 'Оберіть конференцію.';
    if (name === 'available') return `Вільні місця: ціле число від 0 до ${LIMITS.availableMax}.`;
    if (name === 'description') return `Опис: до ${LIMITS.descriptionMax} символів.`;
    return 'Некоректне значення.';
  }

  protected tagError(index: number): string | null {
    if (!(this.submitted() || this.tags.at(index)?.touched)) return null;
    const errors = (this.tags.errors?.['tags'] ?? {}) as DraftErrors;
    return this.serverErrors()[`tags.${index}`] ?? errors[`tags.${index}`] ?? null;
  }

  protected tagsCountError(): string | null {
    const errors = (this.tags.errors?.['tags'] ?? {}) as DraftErrors;
    return this.submitted() ? (errors.tags ?? this.serverErrors().tags ?? null) : null;
  }

  protected save(): void {
    this.submitted.set(true);
    this.serverErrors.set({});
    this.formError.set(null);
    this.form.markAllAsTouched();
    this.tags.controls.forEach((c) => c.markAsTouched());
    if (this.form.invalid) {
      afterNextRender(
        () => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus(),
        {
          injector: this.injector,
        },
      );
      return;
    }
    const body = draftToBody(this.currentDraft());
    const existing = this.existing();
    this.saving.set(true);
    // expectedVersion – з disabled-контролу через getRawValue(); form.value його не містить.
    const expectedVersion = this.form.getRawValue().version;
    const request$ = existing
      ? this.api.updateResource(existing.id, expectedVersion, body)
      : this.api.createResource(body);
    request$.subscribe({
      next: (resource) => {
        this.saving.set(false);
        this.saved = true;
        void this.router.navigate(['/catalog', resource.id]);
      },
      error: (error: unknown) => this.handleSaveError(toApiProblem(error)),
    });
  }

  private handleSaveError(problem: ApiProblem): void {
    this.saving.set(false);
    if (problem.code === 'VERSION_CONFLICT' && this.existing()) {
      // Перечитуємо актуальну версію; введення лишається у формі.
      this.api.getResource(this.existing()!.id).subscribe({
        next: (server) => this.conflict.set({ problem, server }),
        error: () => this.conflict.set({ problem, server: null }),
      });
      return;
    }
    this.serverErrors.set(mapServerFields(problem.fields));
    this.formError.set(problem.message);
  }

  protected keepMine(): void {
    const server = this.conflict()?.server;
    if (!server) return;
    this.existing.set(server);
    this.baseVersion.set(server.version); // свідомо: мої значення поверх нової версії
    this.form.controls.version.setValue(server.version);
    this.conflict.set(null);
  }

  protected takeServer(): void {
    const server = this.conflict()?.server;
    if (!server) return;
    this.reset(server);
    this.conflict.set(null);
  }

  protected archive(): void {
    const existing = this.existing();
    if (!existing) return;
    this.archiveMessage.set(null);
    this.api.archiveResource(existing.id).subscribe({
      next: () => {
        this.saved = true;
        void this.router.navigate(['/catalog', existing.id]);
      },
      error: (error: unknown) => {
        const problem = toApiProblem(error);
        this.archiveMessage.set(
          problem.code === 'ACTIVE_REQUESTS'
            ? 'Архівування заборонено: у майстер-класу є активні реєстрації. Спочатку скасуйте їх у розділі «Реєстрації».'
            : problem.message,
        );
      },
    });
  }

  canLeave(): boolean | Promise<boolean> {
    if (this.saved || !this.form.dirty) return true;
    return new Promise<boolean>((resolve) => {
      this.leavePrompt.set((leave) => {
        this.leavePrompt.set(null);
        resolve(leave);
      });
      afterNextRender(() => document.querySelector<HTMLElement>('#stay-button')?.focus(), {
        injector: this.injector,
      });
    });
  }

  @HostListener('window:beforeunload', ['$event'])
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.saved && this.form.dirty) event.preventDefault();
  }

  /** Поля форми, з яких будується DTO; службова version відкидається явно. */
  private currentDraft(): ResourceDraft {
    const { version: _version, ...raw } = this.form.getRawValue();
    return { ...raw, tags: [...raw.tags] };
  }

  private reset(resource: Resource): void {
    const draft = draftFromResource(resource);
    this.existing.set(resource);
    this.baseVersion.set(resource.version);
    this.tags.clear();
    draft.tags.forEach((tag) => this.tags.push(new FormControl(tag, { nonNullable: true })));
    this.form.patchValue({ ...draft, version: resource.version });
    this.form.markAsPristine();
  }

  protected readonly emptyDraft = emptyDraft;
}
