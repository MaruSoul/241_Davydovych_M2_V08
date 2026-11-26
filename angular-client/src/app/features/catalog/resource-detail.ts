import { Component, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { Category } from '../../core/api/models';
import { UiSettingsService } from '../../core/ui-settings.service';
import { formatKyivTime, formatUtc } from '../../core/util/datetime';
import { formatMinor } from '../../core/util/money';
import { AvailabilityBadge } from '../../shared/ui/availability-badge';
import { StatusPanel } from '../../shared/ui/status-panel';
import { TagList } from '../../shared/ui/tag-list';
import { ResourceLoad } from './resource.resolver';
import { canRegister, speakerLabel } from './resource-view';
import { SelectionToggle } from './selection-toggle';

/** Сторінка майстер-класу. Дані приходять із resolver через input (withComponentInputBinding). */
@Component({
  selector: 'app-resource-detail',
  imports: [RouterLink, AvailabilityBadge, TagList, StatusPanel, SelectionToggle],
  templateUrl: './resource-detail.html',
})
export class ResourceDetail {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  protected readonly settings = inject(UiSettingsService);
  private readonly api = inject(ConferenceApiService);

  /** Ім'я збігається з ключем resolve у маршруті. */
  readonly load = input.required<ResourceLoad>();

  protected readonly categories = toSignal(
    // Помилка довідника не повинна «вбити» сторінку: без назв конференцій каталог усе одно працює.
    this.api.getCategories().pipe(catchError(() => of<Category[]>([]))),
    { initialValue: [] },
  );
  protected readonly resource = computed(() => {
    const load = this.load();
    return load.status === 'ok' ? load.resource : null;
  });
  protected readonly categoryName = computed(() => {
    const r = this.resource();
    return r ? (this.categories().find((c) => c.id === r.categoryId)?.name ?? r.categoryId) : '';
  });
  protected readonly speaker = computed(() => speakerLabel(this.resource()?.details));
  protected readonly startsUtc = computed(() =>
    this.resource() ? formatUtc(this.resource()!.details.startsAt) : '',
  );
  protected readonly startsKyiv = computed(() =>
    this.resource() ? formatKyivTime(this.resource()!.details.startsAt) : '',
  );
  protected readonly price = computed(() => formatMinor(this.resource()?.priceMinor ?? 0));
  protected readonly registrationAllowed = computed(() => {
    const r = this.resource();
    return r ? canRegister(r) : false;
  });

  constructor() {
    effect(() => {
      const r = this.resource();
      this.title.setTitle(`${r ? r.title : 'Майстер-клас'} · Конференц-центр · Angular`);
    });
  }

  /** Повтор: навігація з onSameUrlNavigation='reload' повторно запускає resolver. */
  protected retry(): void {
    void this.router.navigateByUrl(this.router.url, { onSameUrlNavigation: 'reload' });
  }
}
