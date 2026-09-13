import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Product } from '../models/product.model';
import { ApiEnvelope, ApiProduct } from './api-shapes';
import { mapApiProduct } from './product-mapper';
import { AuthService } from './auth.service';

const STORAGE_KEY = 'nti_wishlist';

/** Lightweight snapshot stored per saved product so the wishlist page can
 *  render without re-fetching each item. */
export interface WishlistItem {
  id: string;
  /** Backend `products.id` — needed to call `/api/wishlist/{id}`. Absent for
   *  items saved from the offline fallback catalogue, which have no real
   *  backend row and so can only ever live in localStorage. */
  productId?: number;
  name: string;
  category: string;
  category_slug?: string;
  price: number;
  originalPrice: number;
  image: string;
}

/**
 * Favourites / wishlist. Signed-in customers are backed by the real
 * `/api/wishlist` API (POST/DELETE per product, GET for the full list) so it
 * follows them across devices; a guest (not signed in) falls back to
 * localStorage only, since the API is `auth:customer`-gated. `syncOnLogin()`
 * folds whatever was saved as a guest into the account the moment they sign
 * in, then the server becomes the source of truth. Shared by the header
 * badge, product page heart, and the wishlist page.
 */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private base = `${environment.apiUrl}/wishlist`;

  private itemsSignal = signal<WishlistItem[]>(this.loadFromStorage());

  items = this.itemsSignal.asReadonly();
  count = computed(() => this.itemsSignal().length);

  has(id: string): boolean {
    return this.itemsSignal().some(i => i.id === id);
  }

  /** Toggle a product in/out of the wishlist. Returns the new saved state. */
  toggle(product: Product): boolean {
    if (this.has(product.id)) {
      this.remove(product.id);
      return false;
    }
    this.add(product);
    return true;
  }

  add(product: Product): void {
    if (this.has(product.id)) return;
    const item = this.toItem(product);
    this.itemsSignal.update(items => [item, ...items]);
    this.persist();

    if (this.auth.isSignedIn() && item.productId != null) {
      this.http.post(`${this.base}/${item.productId}`, {}, { headers: this.auth.authHeaders() })
        .subscribe({ error: () => { /* left in local state; will re-sync next login/page load */ } });
    }
  }

  remove(id: string): void {
    const item = this.itemsSignal().find(i => i.id === id);
    this.itemsSignal.update(items => items.filter(i => i.id !== id));
    this.persist();

    if (this.auth.isSignedIn() && item?.productId != null) {
      this.http.delete(`${this.base}/${item.productId}`, { headers: this.auth.authHeaders() })
        .subscribe({ error: () => { /* item is gone locally; a stale server row is harmless and self-heals on next syncOnLogin() */ } });
    }
  }

  /** Local-only bulk clear — there's no bulk-delete endpoint server-side, so a signed-in customer's server wishlist is untouched by this. */
  clear(): void {
    this.itemsSignal.set([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }

  /**
   * Call right after a successful login/register. Pushes any guest-saved
   * items the server doesn't already have, then replaces the local list with
   * the server's (now-authoritative) one — merged, not overwritten, so
   * nothing saved on a previous device is lost.
   */
  syncOnLogin(): void {
    if (!this.auth.isSignedIn()) return;

    this.http.get<ApiEnvelope<ApiProduct[]>>(this.base, { headers: this.auth.authHeaders() }).subscribe({
      next: res => {
        const serverItems = (res.data ?? []).map(p => this.toItem(mapApiProduct(p)));
        const serverIds = new Set(serverItems.map(i => i.id));

        const guestOnly = this.itemsSignal().filter(i => !serverIds.has(i.id) && i.productId != null);
        guestOnly.forEach(i => {
          this.http.post(`${this.base}/${i.productId}`, {}, { headers: this.auth.authHeaders() })
            .subscribe({ error: () => { /* best-effort */ } });
        });

        this.itemsSignal.set([...serverItems, ...guestOnly]);
        this.persist();
      },
      error: () => { /* keep whatever's local — non-fatal, not worth surfacing */ },
    });
  }

  private toItem(product: Product): WishlistItem {
    return {
      id: product.id,
      productId: product.db_id,
      name: product.name,
      category: product.category,
      category_slug: product.category_slug,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.colors?.[0]?.images?.[0] ?? '',
    };
  }

  private loadFromStorage(): WishlistItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.itemsSignal()));
    } catch { /* ignore */ }
  }
}
