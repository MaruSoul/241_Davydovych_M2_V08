import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Resource } from '../../core/api/models';
import { formatKyivTime, formatUtc } from '../../core/util/datetime';
import { formatMinor } from '../../core/util/money';
import { AvailabilityBadge } from '../../shared/ui/availability-badge';
import { TagList } from '../../shared/ui/tag-list';
import { speakerLabel } from './resource-view';

/**
 * Презентаційна картка майстер-класу: лише input() і відображення, без HTTP.
 * Дії (добірка) передаються через content projection.
 */
@Component({
  selector: 'app-resource-card',
  imports: [RouterLink, AvailabilityBadge, TagList],
  template: `
    @let r = resource();
    <article
      class="card"
      [class.card--archived]="!r.isActive"
      [attr.aria-labelledby]="'card-' + r.id"
    >
      <h3 [id]="'card-' + r.id" class="card__title">
        <a [routerLink]="['/catalog', r.id]">{{ r.title }}</a>
      </h3>
      @if (categoryName()) {
        <p class="card__meta">Конференція: {{ categoryName() }}</p>
      }
      <p class="card__meta">
        Доповідач: <span class="speaker">{{ speaker() }}</span>
      </p>
      <p class="card__meta">
        Початок: <time [attr.datetime]="r.details.startsAt">{{ startsUtc() }}</time>
        <span class="muted">({{ startsKyiv() }})</span>
      </p>
      <p class="card__price">{{ price() }} за місце</p>
      <app-availability-badge [available]="r.available" [isActive]="r.isActive" />
      <app-tag-list [tags]="r.tags" />
      <div class="card__actions"><ng-content /></div>
    </article>
  `,
})
export class ResourceCard {
  readonly resource = input.required<Resource>();
  readonly categoryName = input<string | undefined>();

  protected readonly speaker = computed(() => speakerLabel(this.resource().details));
  protected readonly startsUtc = computed(() => formatUtc(this.resource().details.startsAt));
  protected readonly startsKyiv = computed(() => formatKyivTime(this.resource().details.startsAt));
  protected readonly price = computed(() =>
    this.resource().priceMinor === 0
      ? 'Безкоштовно (0,00 грн)'
      : formatMinor(this.resource().priceMinor),
  );
}
