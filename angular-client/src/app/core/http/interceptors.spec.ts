import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiProblem } from '../api/api-problem';
import { ConferenceApiService } from '../api/conference-api.service';
import { UiSettingsService } from '../ui-settings.service';
import { apiErrorInterceptor } from './api-error.interceptor';
import { demoRoleInterceptor } from './demo-role.interceptor';

const API = 'http://127.0.0.1:4000/api';

describe('A-T03 HTTP-сервіс і ланцюжок interceptors', () => {
  let http: HttpTestingController;
  let api: ConferenceApiService;
  let settings: UiSettingsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([demoRoleInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(ConferenceApiService);
    settings = TestBed.inject(UiSettingsService);
  });

  afterEach(() => http.verify());

  it('POST /requests несе Idempotency-Key наміру; X-Demo-Role для реєстрації не додається', () => {
    settings.role.set('editor');
    api
      .createRequest(
        { resourceId: 'res-18', quantity: 4, customerCode: 'DEMO-201' },
        'intent-key-0001',
      )
      .subscribe();
    const req = http.expectOne(`${API}/requests`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Idempotency-Key')).toBe('intent-key-0001');
    expect(req.request.headers.has('X-Demo-Role')).toBe(false);
    expect(req.request.body).toEqual({
      resourceId: 'res-18',
      quantity: 4,
      customerCode: 'DEMO-201',
    });
    req.flush({});
  });

  it('PATCH /resources: X-Demo-Role додається лише для ролі «Редактор», expectedVersion у тілі', () => {
    settings.role.set('viewer');
    api.updateResource('res-03', 2, { title: 'Нова назва' }).subscribe({ error: () => undefined });
    const asViewer = http.expectOne(`${API}/resources/res-03`);
    expect(asViewer.request.headers.has('X-Demo-Role')).toBe(false);
    asViewer.flush(
      { error: { code: 'FORBIDDEN', message: 'Потрібна роль editor.' } },
      { status: 403, statusText: 'Forbidden' },
    );

    settings.role.set('editor');
    api.updateResource('res-03', 2, { title: 'Нова назва' }).subscribe();
    const asEditor = http.expectOne(`${API}/resources/res-03`);
    expect(asEditor.request.headers.get('X-Demo-Role')).toBe('editor');
    expect(asEditor.request.body).toEqual({ title: 'Нова назва', expectedVersion: 2 });
    asEditor.flush({});
  });

  it('помилка 409 перетворюється на ApiProblem з кодом і помилками полів', () => {
    let caught: unknown;
    api
      .createRequest({ resourceId: 'res-06', quantity: 5, customerCode: 'DEMO-1' }, 'key-2')
      .subscribe({
        error: (error: unknown) => (caught = error),
      });
    http.expectOne(`${API}/requests`).flush(
      {
        error: {
          code: 'INSUFFICIENT_AVAILABILITY',
          message: 'Недостатньо вільних одиниць.',
          fields: { quantity: 'Зараз доступно: 3.' },
        },
      },
      { status: 409, statusText: 'Conflict' },
    );
    expect(caught).toBeInstanceOf(ApiProblem);
    const problem = caught as ApiProblem;
    expect(problem.status).toBe(409);
    expect(problem.code).toBe('INSUFFICIENT_AVAILABILITY');
    expect(problem.fields['quantity']).toBe('Зараз доступно: 3.');
    expect(problem.isUncertain).toBe(false);
  });
});

describe('A-T03 (продовження) runtime-перевірка DTO замість довіри до generic', () => {
  it('get<Resource>() з неправильним speakerName і без id дає ApiProblem INVALID_RESPONSE', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    let caught: unknown;
    TestBed.inject(ConferenceApiService)
      .getResource('res-05')
      .subscribe({ error: (error: unknown) => (caught = error) });
    http.expectOne(`${API}/resources/res-05`).flush({
      title: 'Без id',
      priceMinor: 100,
      available: 1,
      version: 1,
      tags: [],
      isActive: true,
      details: { startsAt: '2026-12-05T13:00:00.000Z', speakerName: 42 },
    });
    expect(caught).toBeInstanceOf(ApiProblem);
    expect((caught as ApiProblem).code).toBe('INVALID_RESPONSE');
    expect(Object.keys((caught as ApiProblem).fields)).toEqual(['id', 'details.speakerName']);
    http.verify();
  });
});
