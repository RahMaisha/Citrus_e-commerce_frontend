import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';

const STORAGE_KEY = 'nti_cart_session_token';

/**
 * Owns the guest cart's `session_token` UUID — persisted in localStorage so a
 * guest's cart survives page reloads and can later be merged into a customer's
 * cart after login (POST /api/cart/merge). If the browser doesn't expose
 * `crypto.randomUUID`, falls back to a Math.random-seeded UUID; either way the
 * value is only used as an opaque server-side handle.
 */
@Injectable({ providedIn: 'root' })
export class CartSessionService {
  private cached: string | null = null;

  /** Lazily creates and remembers a token for the browser. */
  token(): string {
    if (this.cached) return this.cached;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return (this.cached = stored);
      const fresh = this.newUuid();
      localStorage.setItem(STORAGE_KEY, fresh);
      return (this.cached = fresh);
    } catch {
      return (this.cached ??= this.newUuid());
    }
  }

  /** Clears the local guest token — call after merging into a customer cart. */
  reset(): void {
    this.cached = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }

  /** Convenience for tacking `?session_token=<uuid>` onto a request. */
  asQueryParams(): HttpParams {
    return new HttpParams().set('session_token', this.token());
  }

  private newUuid(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return (crypto as any).randomUUID();
    }
    // RFC4122-shaped fallback — good enough for a server-side handle.
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
