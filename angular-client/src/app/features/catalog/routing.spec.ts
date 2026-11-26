import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/http/api-error.interceptor';
import { parseCatalogSearch, toResourceListArgs } from './catalog-params';
import { ResourceDetail } from './resource-detail';
import { resourceResolver } from './resource.resolver';

const API = 'http://127.0.0.1:4000/api';
/** Дає Router час почати навігацію й викликати resolver. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('A-T05 маршрут з параметром, resolver і query parameters', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: 'catalog/:resourceId',
              component: ResourceDetail,
              resolve: { load: resourceResolver },
            },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('resolver бере :resourceId з URL; 404 від API показується як «не знайдено», а не як збій', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/catalog/res-999');
    await tick();
    http
      .expectOne(`${API}/resources/res-999`)
      .flush(
        { error: { code: 'NOT_FOUND', message: 'Ресурс не знайдено.' } },
        { status: 404, statusText: 'Not Found' },
      );
    await navigation;
    http.match(`${API}/categories`).forEach((req) => req.flush({ items: [] }));
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.textContent).toContain('Майстер-клас не знайдено');
    expect(harness.routeNativeElement!.textContent).toContain('res-999');
  });

  it('resolver передає дані через input; startsAt показано в UTC, speakerName – як текст', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/catalog/res-05');
    await tick();
    http.expectOne(`${API}/resources/res-05`).flush({
      id: 'res-05',
      categoryId: 'cat-02',
      title: 'Design Forum 05',
      description: '',
      priceMinor: 18300,
      available: 4,
      isActive: true,
      version: 1,
      tags: [],
      details: { startsAt: '2026-12-05T13:00:00.000Z', speakerName: '<b>Марко</b> Приклад' },
    });
    await navigation;
    http
      .match(`${API}/categories`)
      .forEach((req) => req.flush({ items: [{ id: 'cat-02', name: 'Design Forum' }] }));
    await harness.fixture.whenStable();
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('05.12.2026, 13:00 UTC');
    expect(el.querySelector('.speaker')!.textContent).toContain('<b>Марко</b> Приклад');
    expect(el.querySelector('.speaker b')).toBeNull(); // розмітка не інтерпретується
  });

  it('query parameters предметного запиту нормалізуються в параметри API (гривні → копійки)', () => {
    const { filters, issues } = parseCatalogSearch(
      convertToParamMap({
        categoryId: 'cat-01',
        dateFrom: '2026-12-03',
        minAvailable: '2',
        sort: 'priceAsc',
        maxPrice: '300',
        page: 'x',
      }),
    );
    expect(issues).toHaveLength(1);
    expect(toResourceListArgs(filters)).toEqual({
      categoryId: 'cat-01',
      dateFrom: '2026-12-03',
      minAvailable: 2,
      maxPriceMinor: 30000,
      sort: 'priceAsc',
      page: 1,
      pageSize: 8,
    });
  });
});
