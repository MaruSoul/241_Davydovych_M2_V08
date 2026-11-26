import { Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { ConferenceApiService } from '../../core/api/conference-api.service';

/** Назва майстер-класу за ID; input → Observable → switchMap → сигнал. */
@Component({
  selector: 'app-resource-title',
  imports: [RouterLink],
  template: `<a [routerLink]="['/catalog', resourceId()]">{{ label() }}</a>`,
})
export class ResourceTitle {
  private readonly api = inject(ConferenceApiService);
  readonly resourceId = input.required<string>();
  protected readonly label = toSignal(
    toObservable(this.resourceId).pipe(
      switchMap((id) =>
        this.api.getResource(id).pipe(
          map((r) => (r.isActive ? r.title : `${r.title} (архів)`)),
          catchError(() => of(`Майстер-клас ${id}`)),
        ),
      ),
    ),
    { initialValue: '…' },
  );
}
