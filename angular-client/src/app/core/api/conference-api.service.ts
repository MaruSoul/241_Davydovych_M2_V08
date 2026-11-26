import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../config/api-config';
import { assertResource } from './dto-guards';
import {
  Category,
  MasterClassDetails,
  Meta,
  Page,
  RegistrationRequest,
  RequestStatus,
  Resource,
  Summary,
} from './models';

export interface ResourceListParams {
  q?: string;
  categoryId?: string;
  dateFrom?: string;
  minAvailable?: number;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  field?: 'speakerName';
  value?: string;
  sort: string;
  page: number;
  pageSize: number;
  /** Лише для локальної перевірки в dev-режимі (C05/C06). */
  fail?: 500;
  delayMs?: number;
}

export interface RequestListParams {
  status?: RequestStatus;
  sort?: 'createdDesc' | 'createdAsc';
  page?: number;
  pageSize?: number;
}

export interface CreateRequestBody {
  resourceId: string;
  quantity: number;
  customerCode: string;
}

export interface ResourceWriteBody {
  categoryId: string;
  title: string;
  description: string;
  priceMinor: number;
  available: number;
  tags: string[];
  details: MasterClassDetails;
}

function toParams(source: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && value !== null && value !== '')
      params = params.set(key, String(value));
  }
  return params;
}

/**
 * Типізований API-сервіс. Лише він знає URL, query parameters, заголовки й форму DTO;
 * компоненти викликають предметні методи. X-Demo-Role додає interceptor.
 */
@Injectable({ providedIn: 'root' })
export class ConferenceApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getMeta(): Observable<Meta> {
    return this.http.get<Meta>(`${this.baseUrl}/meta`);
  }

  getCategories(): Observable<Category[]> {
    return this.http
      .get<{ items: Category[] }>(`${this.baseUrl}/categories`)
      .pipe(map((body) => body.items));
  }

  getResources(params: ResourceListParams): Observable<Page<Resource>> {
    return this.http
      .get<Page<Resource>>(`${this.baseUrl}/resources`, { params: toParams(params) })
      .pipe(map((page) => ({ ...page, items: page.items.map(assertResource) })));
  }

  getResource(id: string): Observable<Resource> {
    // generic <Resource> не перевіряє JSON під час виконання – це робить assertResource.
    return this.http
      .get<unknown>(`${this.baseUrl}/resources/${encodeURIComponent(id)}`)
      .pipe(map(assertResource));
  }

  getSummary(): Observable<Summary> {
    return this.http.get<Summary>(`${this.baseUrl}/summary`);
  }

  getRequests(params: RequestListParams): Observable<Page<RegistrationRequest>> {
    return this.http.get<Page<RegistrationRequest>>(`${this.baseUrl}/requests`, {
      params: toParams(params),
    });
  }

  getRequest(id: string): Observable<RegistrationRequest> {
    return this.http.get<RegistrationRequest>(`${this.baseUrl}/requests/${encodeURIComponent(id)}`);
  }

  /** Один намір реєстрації = один Idempotency-Key; ключ створює виклик, а не сервіс. */
  createRequest(body: CreateRequestBody, idempotencyKey: string): Observable<RegistrationRequest> {
    return this.http.post<RegistrationRequest>(`${this.baseUrl}/requests`, body, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  cancelRequest(id: string): Observable<RegistrationRequest> {
    return this.http.post<RegistrationRequest>(
      `${this.baseUrl}/requests/${encodeURIComponent(id)}/cancel`,
      {},
    );
  }

  createResource(body: ResourceWriteBody): Observable<Resource> {
    return this.http.post<Resource>(`${this.baseUrl}/resources`, body);
  }

  updateResource(
    id: string,
    expectedVersion: number,
    body: Partial<ResourceWriteBody>,
  ): Observable<Resource> {
    return this.http.patch<Resource>(`${this.baseUrl}/resources/${encodeURIComponent(id)}`, {
      ...body,
      expectedVersion,
    });
  }

  archiveResource(id: string): Observable<Resource> {
    return this.http.delete<Resource>(`${this.baseUrl}/resources/${encodeURIComponent(id)}`);
  }
}
