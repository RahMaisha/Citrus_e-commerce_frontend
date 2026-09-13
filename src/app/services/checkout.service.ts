import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiCheckoutQuote, ApiEnvelope } from './api-shapes';
import { ApiIdentityService } from './api-identity.service';

/**
 * POST /api/checkout/quote — the price breakdown, computed by the backend from
 * the caller's persisted cart plus their `city` (shipping, VAT, tax and gateway
 * fee all come from backend settings). The frontend renders this response
 * verbatim and does no arithmetic of its own on it; the order is then placed
 * from the same cart, so the total quoted is the total charged.
 *
 * Returns 422 "Cart is empty." if the server-side cart has nothing in it —
 * call `CartService.syncToServer()` before quoting.
 */
@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private http = inject(HttpClient);
  private identity = inject(ApiIdentityService);

  /**
   * `giftCardCodes` are validated and priced but never spent — quoting is a
   * preview, so a customer sitting on the checkout page can't tie up or burn
   * their own card. Redemption happens when the order is actually placed.
   *
   * Rejected codes come back in `gift_card_errors` (keyed by code) rather
   * than as an HTTP error, so the rest of the basket still prices normally
   * and the customer is told exactly which code is the problem.
   */
  quote(city: string | null, giftCardCodes: string[] = []): Observable<ApiCheckoutQuote> {
    return this.http
      .post<ApiEnvelope<ApiCheckoutQuote>>(
        `${environment.apiUrl}/checkout/quote`,
        { city, gift_card_codes: giftCardCodes },
        { headers: this.identity.headers() },
      )
      .pipe(map(res => res.data));
  }
}
