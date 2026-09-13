import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Order, OrderPage, PlaceOrderRequest } from '../models/order.model';
import { ApiEnvelope } from './api-shapes';
import { ApiIdentityService } from './api-identity.service';

/**
 * POST /api/orders and the customer's own order history.
 *
 * `placeOrder` sends delivery details only — the backend turns the caller's
 * *persisted* cart into the order (OrderPlacer), so the cart must already be in
 * sync server-side or the order comes back 422 "Cart is empty". Checkout calls
 * `CartService.syncToServer()` first for exactly that reason.
 *
 * Identity is the same header pair the cart uses, so a guest's order is placed
 * from their guest cart and a signed-in customer's order gets attached to their
 * account (`customer_id`) automatically.
 *
 * `mine`/`get` require a signed-in customer (auth:customer) and 401 otherwise.
 */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private identity = inject(ApiIdentityService);
  private apiUrl = `${environment.apiUrl}/orders`;

  placeOrder(payload: PlaceOrderRequest): Observable<Order> {
    return this.http
      .post<ApiEnvelope<Order>>(this.apiUrl, payload, { headers: this.identity.headers() })
      .pipe(map(res => res.data));
  }

  /** GET /api/orders — the signed-in customer's history, newest first. */
  mine(page = 1): Observable<OrderPage> {
    return this.http.get<OrderPage>(this.apiUrl, {
      headers: this.identity.headers(),
      params: { page },
    });
  }

  /** GET /api/orders/{orderNumber} — scoped to the caller; 404 if not theirs. */
  get(orderNumber: string): Observable<Order> {
    return this.http
      .get<ApiEnvelope<Order>>(`${this.apiUrl}/${orderNumber}`, { headers: this.identity.headers() })
      .pipe(map(res => res.data));
  }
}
