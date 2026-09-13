import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiCustomer, ApiEnvelope } from './api-shapes';

const TOKEN_KEY = 'nti_auth_token';
const USER_KEY = 'nti_auth_user';

export interface RegisterPayload {
  name: string;
  phone: string;
  email?: string;
  password: string;
  password_confirmation: string;
}
export interface LoginPayload {
  login: string; // phone OR email
  password: string;
}
export interface ResetPasswordPayload {
  email: string;
  code: string;
  password: string;
  password_confirmation: string;
}

/**
 * Sanctum bearer-token customer auth. Keeps token + basic profile in
 * localStorage so a full page reload doesn't kick the customer out. Every
 * authed request should include `Authorization: Bearer <token()>`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  private tokenSignal = signal<string | null>(this.load(TOKEN_KEY));
  private userSignal = signal<ApiCustomer | null>(this.loadUser());

  token = this.tokenSignal.asReadonly();
  user = this.userSignal.asReadonly();
  isSignedIn = () => !!this.tokenSignal();

  register(payload: RegisterPayload): Observable<ApiCustomer> {
    return this.http.post<{ data: ApiCustomer; token: string }>(`${this.base}/register`, payload).pipe(
      tap(res => this.storeSession(res.token, res.data)),
      map(res => res.data),
    );
  }

  login(payload: LoginPayload): Observable<ApiCustomer> {
    return this.http.post<{ data: ApiCustomer; token: string }>(`${this.base}/login`, payload).pipe(
      tap(res => this.storeSession(res.token, res.data)),
      map(res => res.data),
    );
  }

  /** Step 1 of "Forgot password" — always resolves with a generic message, whether or not the email matches an account. */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/password/forgot`, { email });
  }

  /** Step 2 — spends the emailed code on a new password. Signs the customer out everywhere (server revokes all tokens), so they sign back in fresh. */
  resetPassword(payload: ResetPasswordPayload): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/password/reset`, payload);
  }

  logout(): Observable<void> {
    const req = this.http.post<void>(`${this.base}/logout`, {}, { headers: this.authHeaders() }).pipe(
      catchError(() => of(void 0)),
    );
    return req.pipe(tap(() => this.clearSession()));
  }

  fetchMe(): Observable<ApiCustomer | null> {
    if (!this.isSignedIn()) return of(null);
    return this.http.get<ApiEnvelope<ApiCustomer>>(`${this.base}/me`, { headers: this.authHeaders() }).pipe(
      map(res => res.data),
      tap(user => this.userSignal.set(user)),
      catchError(() => of(null)),
    );
  }

  authHeaders(): HttpHeaders {
    const t = this.tokenSignal();
    return t ? new HttpHeaders({ Authorization: `Bearer ${t}` }) : new HttpHeaders();
  }

  private storeSession(token: string, user: ApiCustomer): void {
    this.tokenSignal.set(token);
    this.userSignal.set(user);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* ignore */ }
  }

  private clearSession(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* ignore */ }
  }

  private load(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  private loadUser(): ApiCustomer | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
}
