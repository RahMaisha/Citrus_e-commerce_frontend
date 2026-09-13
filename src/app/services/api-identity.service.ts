import { Injectable, inject } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { CartSessionService } from './cart-session.service';

/**
 * The caller identity every cart / checkout / order request has to carry.
 *
 * The backend resolves a cart with `CartResolver`: a signed-in customer wins
 * (Sanctum bearer token), otherwise it falls back to the guest cart handle in
 * the `X-Cart-Token` header. Sending both is safe and means guest checkout and
 * signed-in checkout go through exactly the same code path here.
 *
 * The header form is used rather than `?session_token=` so that POST/PUT/DELETE
 * bodies stay clean and the token never lands in a URL or a server access log.
 */
@Injectable({ providedIn: 'root' })
export class ApiIdentityService {
  private auth = inject(AuthService);
  private session = inject(CartSessionService);

  headers(): HttpHeaders {
    let headers = new HttpHeaders({ 'X-Cart-Token': this.session.token() });
    const token = this.auth.token();
    if (token) headers = headers.set('Authorization', `Bearer ${token}`);
    return headers;
  }
}
