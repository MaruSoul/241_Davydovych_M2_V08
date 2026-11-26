import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../config/api-config';
import { Category, Meta } from './models';

/**
 * Типізований API-сервіс. Лише він знає URL, query parameters і форму DTO;
 * компоненти викликають предметні методи.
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
}
