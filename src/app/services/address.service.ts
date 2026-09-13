import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Address } from '../models/address.model';
import { ApiAddress, ApiEnvelope } from './api-shapes';
import { AuthService } from './auth.service';

/**
 * Customer address book (auth required). Maps between the frontend Address
 * shape (with full_name/phone/address_line/apartment/postal_code) and the
 * backend shape (address/area/city/postcode) — the backend doesn't store
 * name/phone per-address, so those aren't round-tripped.
 */
@Injectable({ providedIn: 'root' })
export class AddressService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private base = `${environment.apiUrl}/addresses`;

  list(): Observable<Address[]> {
    return this.http
      .get<ApiEnvelope<ApiAddress[]>>(this.base, { headers: this.auth.authHeaders() })
      .pipe(map(res => (res.data ?? []).map(a => this.toFront(a))));
  }

  create(a: Address): Observable<Address> {
    return this.http
      .post<ApiEnvelope<ApiAddress>>(this.base, this.toApi(a), { headers: this.auth.authHeaders() })
      .pipe(map(res => this.toFront(res.data)));
  }

  update(id: number, a: Address): Observable<Address> {
    return this.http
      .put<ApiEnvelope<ApiAddress>>(`${this.base}/${id}`, this.toApi(a), { headers: this.auth.authHeaders() })
      .pipe(map(res => this.toFront(res.data)));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`, { headers: this.auth.authHeaders() });
  }

  private toApi(a: Address): Partial<ApiAddress> {
    return {
      label: a.label,
      address: [a.address_line, a.apartment].filter(Boolean).join(', '),
      city: a.city,
      postcode: a.postal_code,
      is_default: a.is_default,
    };
  }
  private toFront(a: ApiAddress): Address {
    return {
      id: a.id,
      label: a.label ?? undefined,
      full_name: '',
      phone: '',
      address_line: a.address,
      apartment: a.area ?? undefined,
      city: a.city,
      postal_code: a.postcode ?? '',
      is_default: a.is_default,
    };
  }
}
