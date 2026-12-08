import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Paginated, Product, ProductFilters } from '../models/product.model';
import { ApiFacets, ApiPaginated, ApiProduct, ApiProductSuggestion } from './api-shapes';
import { mapApiProduct } from './product-mapper';
import { FALLBACK_PRODUCTS } from './fallback-data';

/**
 * Talks to the Laravel /api/products endpoints, mapping the raw API payload
 * into the frontend `Product` shape via `mapApiProduct`. That mapping is what
 * carries `variants[].id` (the backend `product_variants.id`) through to the
 * cart — nothing can be added to the server cart or ordered without it.
 *
 * Envelope shapes differ per endpoint and are unwrapped accordingly:
 *   GET /products, /search        → { data: [...], current_page, ... }
 *   GET /products/{slug}          → a bare product object
 *   GET /products/{slug}/related  → a bare array
 *
 * FALLBACK_PRODUCTS is used only when the API is unreachable, purely to keep
 * the storefront demoable. Those rows have no variant ids, so a cart built from
 * them can be browsed but not ordered (checkout says so explicitly).
 */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/products`;

  getAllProducts(filters: ProductFilters = {}): Observable<Paginated<Product>> {
    return this.http.get<ApiPaginated<ApiProduct>>(this.apiUrl, { params: this.toParams(filters) }).pipe(
      map(res => this.mapPage(res)),
      catchError(() => this.onApiError(this.paginateFallback(filters), this.emptyPage(true))),
    );
  }

  getProduct(slug: string): Observable<Product | undefined> {
    return this.http.get<ApiProduct>(`${this.apiUrl}/${slug}`).pipe(
      map(p => mapApiProduct(p)),
      catchError(() => this.onApiError(FALLBACK_PRODUCTS.find(p => p.id === slug), undefined)),
    );
  }

  getRelatedProducts(slug: string): Observable<Product[]> {
    return this.http.get<ApiProduct[]>(`${this.apiUrl}/${slug}/related`).pipe(
      map(list => (list ?? []).map(mapApiProduct)),
      catchError(() => this.onApiError(FALLBACK_PRODUCTS.filter(p => p.id !== slug).slice(0, 4), [])),
    );
  }

  /** GET /api/search/suggest — the header search box's live typeahead. Empty/failed requests just resolve to no suggestions rather than falling back to mock data; this is a nice-to-have overlay, not a page the shopper is stuck looking at. */
  suggest(query: string): Observable<ApiProductSuggestion[]> {
    const q = query.trim();
    if (!q) return of([]);
    return this.http
      .get<{ data: ApiProductSuggestion[] }>(`${environment.apiUrl}/search/suggest`, { params: { q } })
      .pipe(
        map(res => res.data ?? []),
        catchError(() => of([])),
      );
  }

  /** `filters` carries the sidebar's colour/size/tags/price/sort selections — same shape `getAllProducts` uses, applied server-side alongside the text match. */
  search(query: string, filters: ProductFilters = {}): Observable<Paginated<Product>> {
    const params = this.toParams(filters)
      .set('q', query)
      .set('per_page', String(filters.per_page ?? 100));
    return this.http
      .get<ApiPaginated<ApiProduct>>(`${environment.apiUrl}/search`, { params })
      .pipe(
        map(res => this.mapPage(res)),
        catchError(() => this.onApiError(this.paginateFallback({ ...filters, search: query }), this.emptyPage(true))),
      );
  }

  /** GET /api/products/facets — which colour/size/tag options are still selectable given the current filter state (spec §6 progressive narrowing), so the sidebar reflects the whole scope, not just one fetched page. */
  getFacets(params: Record<string, string>): Observable<ApiFacets> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) httpParams = httpParams.set(key, value);
    });
    return this.http
      .get<{ data: ApiFacets }>(`${environment.apiUrl}/products/facets`, { params: httpParams })
      .pipe(
        map(res => res.data),
        catchError(() => of({ tag_groups: [], attributes: {}, price: { min: null, max: null } })),
      );
  }

  /**
   * Dev/offline: fall back to the bundled mock catalogue so the storefront
   * stays demoable without a reachable API. Production: never show that
   * stale, hand-written data to a real shopper — log the failure and hand
   * back an honest empty result instead, so a real outage reads as "no
   * results" rather than as a silently wrong catalogue.
   */
  private onApiError<T>(devFallback: T, prodFallback: T): Observable<T> {
    if (!environment.production || environment.demo) return of(devFallback);
    console.error('Citrus API request failed; showing empty result instead of stale mock data.');
    return of(prodFallback);
  }

  private emptyPage(error = false): Paginated<Product> {
    return { data: [], current_page: 1, last_page: 1, per_page: 0, total: 0, error };
  }

  private mapPage(res: ApiPaginated<ApiProduct>): Paginated<Product> {
    const data = (res.data ?? []).map(mapApiProduct);
    return {
      data,
      current_page: res.current_page ?? 1,
      last_page: res.last_page ?? 1,
      per_page: res.per_page ?? data.length,
      total: res.total ?? data.length,
    };
  }

  private toParams(filters: ProductFilters): HttpParams {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return params;
  }

  private paginateFallback(filters: ProductFilters): Paginated<Product> {
    let data = FALLBACK_PRODUCTS;
    if (filters.category) data = data.filter(p => p.category_slug === filters.category);
    if (filters.subcategory) data = data.filter(p => p.subcategory_slug === filters.subcategory);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      data = data.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    }
    return { data, current_page: 1, last_page: 1, per_page: data.length, total: data.length };
  }
}
