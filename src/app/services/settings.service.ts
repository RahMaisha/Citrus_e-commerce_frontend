import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiEnvelope, ApiPublicSettings } from './api-shapes';

/**
 * Public site settings — contact info, Meta Pixel ID. Loaded
 * once at bootstrap and cached in a signal so header/footer/contact page can
 * read the same source without re-fetching.
 */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private http = inject(HttpClient);
  private loaded = false;
  settings = signal<ApiPublicSettings | null>(null);

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.http.get<ApiEnvelope<ApiPublicSettings>>(`${environment.apiUrl}/settings/public`).pipe(
      tap(res => this.settings.set(res.data)),
      catchError(() => of(null)),
    ).subscribe();
  }
}
