import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/http/api-error.interceptor';
import { Resource } from '../../core/api/models';
import { CatalogPage } from './catalog-page';

const API = 'http://127.0.0.1:4000/api';

function resource(id: string, title: string): Resource {
  return {
    id,
    categoryId: 'cat-01',
    title,
    description: '',
    priceMinor: 10000,
    available: 5,
    isActive: true,
    version: 1,
    tags: [],
    details: { startsAt: '2026-12-03T13:00:00.000Z', speakerName: 'Олена Демо' },
  };
}

describe('A-T06 switchMap у каталозі: старий запит скасовується', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'catalog', component: CatalogPage }]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('нові параметри URL скасовують попередній HTTP-запит, у DOM лише актуальний результат', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/catalog?q=Web');
    http.expectOne(`${API}/categories`).flush({ items: [] });
    const slow = http.expectOne(
      (req) => req.url === `${API}/resources` && req.params.get('q') === 'Web',
    );

    await harness.navigateByUrl('/catalog?q=Data');
    const fresh = http.expectOne(
      (req) => req.url === `${API}/resources` && req.params.get('q') === 'Data',
    );

    // switchMap відписався від першого запиту – HttpClient його скасував.
    expect(slow.cancelled).toBe(true);

    fresh.flush({ items: [resource('res-03', 'Data Forum 03')], total: 1, page: 1, pageSize: 8 });
    await harness.fixture.whenStable();
    const text = harness.routeNativeElement!.textContent ?? '';
    expect(text).toContain('Data Forum 03');
    expect(text).toContain('Знайдено: 1');
    expect(text).not.toContain('Web Forum');
  });
});
