import { Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';
import { LoadState, toLoadState } from '../../core/api/load-state';
import { Resource } from '../../core/api/models';
import { StatusPanel } from '../../shared/ui/status-panel';
import { ResourceCard } from '../catalog/resource-card';
import { SelectionStore } from '../catalog/selection.store';
import { SelectionToggle } from '../catalog/selection-toggle';

@Component({
  selector: 'app-selected-item',
  imports: [ResourceCard, SelectionToggle, StatusPanel],
  template: `
    @let s = state();
    @if (s.status === 'ok') {
      <app-resource-card [resource]="s.data"
        ><app-selection-toggle [resourceId]="s.data.id" [title]="s.data.title"
      /></app-resource-card>
    } @else if (s.status === 'error') {
      <app-status-panel kind="warning" [title]="'Майстер-клас ' + id() + ' недоступний'" />
    } @else {
      <app-status-panel kind="loading" [title]="'Завантаження ' + id() + '…'" />
    }
  `,
})
export class SelectedItem {
  private readonly api = inject(ConferenceApiService);
  readonly id = input.required<string>();
  protected readonly state = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.api.getResource(id).pipe(toLoadState()))),
    {
      initialValue: { status: 'loading' } as LoadState<Resource>,
    },
  );
}

/** Друге місце відображення добірки (перше – каталог). Читає computed-сигнали SelectionStore. */
@Component({
  selector: 'app-selection-panel',
  imports: [SelectedItem],
  template: `
    <section aria-labelledby="selection-title">
      <h2 id="selection-title">Моя добірка ({{ store.count() }})</h2>
      @if (store.count() === 0) {
        <p class="muted">Додайте майстер-класи кнопкою «☆ До добірки» в каталозі.</p>
      } @else {
        <div class="card-grid">
          @for (id of store.sortedIds(); track id) {
            <app-selected-item [id]="id" />
          }
        </div>
        <p>
          <button type="button" class="button" (click)="store.clear()">Очистити добірку</button>
        </p>
      }
    </section>
  `,
})
export class SelectionPanel {
  protected readonly store = inject(SelectionStore);
}
