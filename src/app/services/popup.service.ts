import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiEnvelope, ApiPopup } from './api-shapes';

/**
 * Seasonal marketing popup. Backend returns `{ data: {…} }` when one is live
 * and `{ data: null }` otherwise — landing page treats either shape as "no
 * popup" and falls back to the hard-coded promo copy that ships with it.
 */
@Injectable({ providedIn: 'root' })
export class PopupService {
  private http = inject(HttpClient);

  get(): Observable<ApiPopup | null> {
    return this.http.get<ApiEnvelope<ApiPopup | null>>(`${environment.apiUrl}/popup`).pipe(
      map(res => res.data ?? null),
      catchError(() => of(null)),
    );
  }
}
