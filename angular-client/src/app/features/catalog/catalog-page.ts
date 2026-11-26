import {
  Component,
  isDevMode,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  scan,
  startWith,
  switchMap,
} from 'rxjs';
import { ConferenceApiService, ResourceListParams } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { Category, Page, Resource } from '../../core/api/models';
import { Pagination } from '../../shared/ui/pagination';
import { StatusPanel } from '../../shared/ui/status-panel';
import { FieldError } from '../../shared/ui/field-error';
import {
  CATALOG_PAGE_SIZE,
  CatalogFilters,
  DEFAULT_FILTERS,
  SORT_LABELS,
  SORT_OPTIONS,
  SortKey,
  applyFilterPatch,
  hasActiveFilters,
  parseCatalogSearch,
  serializeCatalogFilters,
  toResourceListArgs,
} from './catalog-params';
import { ResourceCard } from './resource-card';
import { SelectionToggle } from './selection-toggle';

/** Міжпольовий validator групи: мінімальна ціна не більша за максимальну. */
export const priceRangeValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const min = group.get('minPrice')?.value as string;
  const max = group.get('maxPrice')?.value as string;
  if (min === '' || max === '' || min == null || max == null) return null;
  return Number(min) > Number(max) ? { priceRange: true } : null;
};

const intPattern = (max: number) => [Validators.pattern(/^\d+$/), Validators.max(max)];

interface ResultsView {
  state: LoadState<Page<Resource>>;
  /** Останній успішний результат: показуємо приглушено, поки вантажиться новий. */
  previous: Page<Resource> | null;
}

/**
 * Каталог майстер-класів. Джерело істини – queryParams.
 * Пошук: valueChanges → debounceTime → distinctUntilChanged → URL;
 * URL → switchMap → HTTP: новий запит скасовує попередній, старі відповіді не потрапляють у UI.
 */
@Component({
  selector: 'app-catalog-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ResourceCard,
    StatusPanel,
    Pagination,
    FieldError,
    SelectionToggle,
  ],
  templateUrl: './catalog-page.html',
})
export class CatalogPage {
  private readonly api = inject(ConferenceApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly sortLabels = SORT_LABELS;
  protected readonly pageSize = CATALOG_PAGE_SIZE;

  private readonly parsed$ = this.route.queryParamMap.pipe(map(parseCatalogSearch));
  protected readonly parsed = toSignal(this.parsed$, { requireSync: true });
  protected readonly filters = computed(() => this.parsed().filters);
  protected readonly issues = computed(() => this.parsed().issues);
  protected readonly hasFilters = computed(() => hasActiveFilters(this.filters()));

  protected readonly categories = toSignal(
    // Помилка довідника не повинна «вбити» сторінку: без назв конференцій каталог усе одно працює.
    this.api.getCategories().pipe(catchError(() => of<Category[]>([]))),
    { initialValue: [] },
  );
  protected readonly categoryNames = computed(
    () => new Map(this.categories().map((category) => [category.id, category.name])),
  );

  private readonly reload$ = new Subject<void>();

  protected readonly results = toSignal(
    combineLatest([
      this.route.queryParamMap.pipe(
        map((params) => {
          const args: ResourceListParams = toResourceListArgs(parseCatalogSearch(params).filters);
          // Лише в режимі розробки: fail=500 і delayMs з адреси йдуть в API для перевірки C05/C06.
          if (isDevMode()) {
            if (params.get('fail') === '500') args.fail = 500;
            const delay = Number(params.get('delayMs') ?? 0) || 0;
            if (delay > 0) args.delayMs = Math.min(delay, 3000);
          }
          return args;
        }),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      ),
      this.reload$.pipe(startWith(undefined)),
    ]).pipe(
      switchMap(([args]) => this.api.getResources(args).pipe(toLoadState())),
      scan<LoadState<Page<Resource>>, ResultsView>(
        (view, state) => ({
          state,
          previous: state.status === 'ok' ? state.data : view.previous,
        }),
        { state: { status: 'loading' }, previous: null },
      ),
    ),
    { initialValue: { state: { status: 'loading' }, previous: null } as ResultsView },
  );

  readonly search = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(120)],
  });
  readonly sort = new FormControl<SortKey>('title', { nonNullable: true });

  readonly filtersForm = new FormGroup(
    {
      categoryId: new FormControl('', { nonNullable: true }),
      dateFrom: new FormControl('', { nonNullable: true }),
      minAvailable: new FormControl('', {
        nonNullable: true,
        validators: [Validators.pattern(/^[1-9]\d*$/), Validators.max(10000)],
      }),
      minPrice: new FormControl('', { nonNullable: true, validators: intPattern(1_000_000) }),
      maxPrice: new FormControl('', { nonNullable: true, validators: intPattern(1_000_000) }),
      speaker: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
    },
    { validators: priceRangeValidator },
  );
  protected readonly submitted = signal(false);

  constructor() {
    // URL → контроли (у тому числі після Back/Forward). emitEvent:false не запускає пошук знову.
    effect(() => {
      const f = this.filters();
      if (this.search.value.trim() !== f.q) this.search.setValue(f.q, { emitEvent: false });
      this.sort.setValue(f.sort, { emitEvent: false });
      this.filtersForm.setValue(
        {
          categoryId: f.categoryId ?? '',
          dateFrom: f.dateFrom ?? '',
          minAvailable: f.minAvailable?.toString() ?? '',
          minPrice: f.minPrice?.toString() ?? '',
          maxPrice: f.maxPrice?.toString() ?? '',
          speaker: f.speaker,
        },
        { emitEvent: false },
      );
    });

    this.search.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(350),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => {
        if (q !== this.filters().q) this.navigate(applyFilterPatch(this.filters(), { q }), true);
      });

    this.sort.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((sort) => this.navigate(applyFilterPatch(this.filters(), { sort })));
  }

  protected applyFilters(): void {
    this.submitted.set(true);
    this.filtersForm.markAllAsTouched();
    if (this.filtersForm.invalid) {
      // Після наступного рендеру (aria-invalid уже в DOM) фокус – на перше невалідне поле.
      afterNextRender(
        () => document.querySelector<HTMLElement>('.filters [aria-invalid="true"]')?.focus(),
        { injector: this.injector },
      );
      return;
    }
    const v = this.filtersForm.getRawValue();
    this.navigate(
      applyFilterPatch(this.filters(), {
        categoryId: v.categoryId || null,
        dateFrom: v.dateFrom || null,
        minAvailable: v.minAvailable ? Number(v.minAvailable) : null,
        minPrice: v.minPrice ? Number(v.minPrice) : null,
        maxPrice: v.maxPrice ? Number(v.maxPrice) : null,
        speaker: v.speaker.trim(),
      }),
    );
  }

  protected resetAll(): void {
    this.submitted.set(false);
    this.navigate(DEFAULT_FILTERS);
  }

  protected goToPage(page: number): void {
    this.navigate(applyFilterPatch(this.filters(), { page }));
  }

  protected retry(): void {
    this.reload$.next();
  }

  protected invalid(name: keyof typeof this.filtersForm.controls): boolean {
    const control = this.filtersForm.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  protected priceRangeError(): boolean {
    return this.filtersForm.hasError('priceRange') && this.submitted();
  }

  private navigate(filters: CatalogFilters, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: serializeCatalogFilters(filters),
      replaceUrl,
    });
  }
}
