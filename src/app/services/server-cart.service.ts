import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiCart, ApiEnvelope } from './api-shapes';
import { ApiIdentityService } from './api-identity.service';
import { CartSessionService } from './cart-session.service';

/**
 * Talks to /api/cart. Runs alongside the local (signals-based) CartService:
 * the local cart drives the mini-drawer and header badge, this one is what the
 * backend actually reads at checkout time — both POST /api/checkout/quote and
 * POST /api/orders build from the *persisted* cart and ignore anything the
 * client sends as an item list. CartService mirrors every add/update/remove
 * here whenever a variant_id is available, and reconciles the two wholesale in
 * `CartService.syncToServer()` before checkout.
 *
 * Identity (Sanctum bearer token, or the guest `X-Cart-Token`) comes from
 * ApiIdentityService, so a guest cart survives across sessions and can later be
 * folded into a customer cart via `mergeGuestCart()`.
 */
@Injectable({ providedIn: 'root' })
export class ServerCartService {
  private http = inject(HttpClient);
  private identity = inject(ApiIdentityService);
  private session = inject(CartSessionService);
  private base = `${environment.apiUrl}/cart`;

  get(): Observable<ApiCart> {
    return this.http
      .get<ApiEnvelope<ApiCart>>(this.base, { headers: this.identity.headers() })
      .pipe(map(res => res.data));
  }

  addItem(variantId: number, quantity: number): Observable<ApiCart> {
    return this.http
      .post<ApiEnvelope<ApiCart>>(
        `${this.base}/items`,
        { variant_id: variantId, quantity },
        { headers: this.identity.headers() },
      )
      .pipe(map(res => res.data));
  }

  updateItem(itemId: number, quantity: number): Observable<ApiCart> {
    return this.http
      .put<ApiEnvelope<ApiCart>>(
        `${this.base}/items/${itemId}`,
        { quantity },
        { headers: this.identity.headers() },
      )
      .pipe(map(res => res.data));
  }

  removeItem(itemId: number): Observable<ApiCart> {
    return this.http
      .delete<ApiEnvelope<ApiCart>>(`${this.base}/items/${itemId}`, {
        headers: this.identity.headers(),
      })
      .pipe(map(res => res.data));
  }

  /** After login, hand the guest cart's token to the server so it can fold in. */
  mergeGuestCart(): Observable<ApiCart> {
    return this.http
      .post<ApiEnvelope<ApiCart>>(
        `${this.base}/merge`,
        { session_token: this.session.token() },
        { headers: this.identity.headers() },
      )
      .pipe(map(res => {
        this.session.reset();
        return res.data;
      }));
  }
}
