import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Category } from '../models/category.model';
import { Paginated, Product, ProductFilters } from '../models/product.model';
import { ApiEnvelope, ApiPaginated, ApiProduct, ApiTag } from './api-shapes';
import { mapApiProduct } from './product-mapper';
import { MenuItem, MenuService } from './menu.service';
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from './fallback-data';

/**
 * Categories the storefront should present as "Coming Soon" rather than as an
 * empty listing. The backend models tag status as active/inactive only — it has
 * no coming_soon state — so this stays a frontend override until a status field
 * exists on tags. Remove a slug here the moment its products go live.
 */
const COMING_SOON_SLUGS = new Set<string>(['jewellery', 'home-decor']);

/**
 * Menu entries suppressed from the storefront nav.
 *
 * These come from the admin Menu module, so the real fix for any slug listed
 * here is to remove the item there — this is only a frontend override so the
 * nav isn't blocked on an admin change. `new-arrival` is hidden because its tag
 * currently has zero products, i.e. it's a nav link to an empty page.
 */
const HIDDEN_NAV_SLUGS = new Set<string>(['new-arrival']);

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private http = inject(HttpClient);
  private menu = inject(MenuService);

  /** Full category tree, kept in a signal so header/footer/landing can share one load. */
  categoryTree = signal<Category[]>([]);
  private loaded = false;

  /**
   * Loads the storefront taxonomy once and caches it in `categoryTree`.
   *
   * There is no /api/categories on the backend — the taxonomy is modelled as
   * tags, and the navigation an admin actually edits lives in the Menu module
   * (GET /api/menus/header). So the tree's *structure* (labels, slugs, nesting,
   * ordering) comes from that menu, which is what makes an admin's tag/menu
   * change show up on the storefront at all.
   *
   * Imagery is merged in from FALLBACK_CATEGORIES by slug: neither the menu nor
   * the tag payload carries an image yet (every tag's `image` is null), and the
   * landing page renders `cat.image` directly, so taking the menu wholesale
   * would blank those tiles.
   *
   * In dev, if the menu request fails or comes back empty, the hard-coded
   * tree is used so the nav stays demoable offline. In production, an empty
   * menu response (backend down or genuinely empty) renders an empty nav
   * rather than inventing categories that don't exist in the real,
   * admin-managed menu — showing the hard-coded set there would silently
   * misrepresent the real catalogue to a shopper.
   */
  loadCategoryTree(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.menu.get('header').subscribe(items => {
      const tree = this.menuToCategories(items);
      this.categoryTree.set(tree.length ? tree : (environment.production && !environment.demo ? [] : FALLBACK_CATEGORIES));
    });
  }

  /**
   * A single category. Resolves from the loaded menu tree first (it carries the
   * children the listing page's subcategory rail needs), then GET /api/tags/{slug}
   * for anything reachable by URL but absent from the nav, then the local tree.
   */
  getCategory(slug: string): Observable<Category | undefined> {
    const fromTree = this.findInTree(this.categoryTree(), slug);
    if (fromTree) return of(fromTree);

    return this.http.get<ApiEnvelope<ApiTag>>(`${environment.apiUrl}/tags/${slug}`).pipe(
      map(res => this.tagToCategory(res.data)),
      catchError(() => of(environment.production ? undefined : this.findInFallback(slug))),
    );
  }

  /**
   * Menu items → the Category shape the header/footer/landing already render.
   *
   * Image resolution: an admin-uploaded tag image (Admin > Tags > Edit) wins
   * first — that's the real, editable source. Falls back to the slug's own
   * bundled artwork, then the parent category's image, then whatever default
   * the template applies. Before every tag had an admin-settable image, a
   * menu-only subcategory (Kaftan, Kimono, Koti…) would otherwise drop
   * straight to the generic placeholder illustration and look broken next to
   * its siblings — the bundled-artwork fallback still covers that case for
   * tags nobody's uploaded an image for yet.
   */
  private menuToCategories(items: MenuItem[], parentId: number | null = null, parentImage?: string): Category[] {
    return items
      .filter(item => !!item.slug && !HIDDEN_NAV_SLUGS.has(item.slug))
      .map((item, index) => {
        const local = this.findInFallback(item.slug!);
        const image = item.image ?? local?.image ?? parentImage;
        return {
          id: item.id,
          name: item.label,
          slug: item.slug!,
          parent_id: parentId,
          status: COMING_SOON_SLUGS.has(item.slug!) ? 'coming_soon' : 'active',
          sort_order: index + 1,
          image,
          children: this.menuToCategories(item.children ?? [], item.id, image),
        } as Category;
      });
  }

  private tagToCategory(tag: ApiTag): Category {
    const local = this.findInFallback(tag.slug);
    return {
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      parent_id: null,
      status: COMING_SOON_SLUGS.has(tag.slug) ? 'coming_soon' : 'active',
      sort_order: tag.sort_order ?? 0,
      image: tag.image ?? local?.image,
      children: local?.children,
    };
  }

  private findInTree(cats: Category[], slug: string): Category | undefined {
    for (const c of cats) {
      if (c.slug === slug) return c;
      const hit = c.children ? this.findInTree(c.children, slug) : undefined;
      if (hit) return hit;
    }
    return undefined;
  }

  /**
   * The backend has no /categories resource — the storefront taxonomy is
   * modelled as tags, so a category slug is a tag slug and its products come
   * from GET /api/tags/{slug}/products. Going through the real endpoint (rather
   * than the fallback catalogue) is what gives these products their variant
   * ids, without which nothing on the listing page can be ordered.
   */
  getCategoryProducts(slug: string, filters: ProductFilters = {}): Observable<Paginated<Product>> {
    // No pagination UI on the listing page yet — the sidebar filters/sorts
    // client-side over the full category result, so fetch a full page
    // (backend caps at 100) rather than the default 24, or products past
    // the first page would silently never be filterable/sortable at all.
    let params = new HttpParams().set('per_page', String(filters.page ? 24 : 100));
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http
      .get<ApiPaginated<ApiProduct>>(`${environment.apiUrl}/tags/${slug}/products`, { params })
      .pipe(
        map(res => ({
          data: (res.data ?? []).map(mapApiProduct),
          current_page: res.current_page ?? 1,
          last_page: res.last_page ?? 1,
          per_page: res.per_page ?? (res.data?.length ?? 0),
          total: res.total ?? (res.data?.length ?? 0),
        })),
        catchError(() => {
          if (environment.production && !environment.demo) {
            console.error('Citrus API request failed; showing empty result instead of stale mock data.');
            return of({ data: [], current_page: 1, last_page: 1, per_page: 0, total: 0, error: true } as Paginated<Product>);
          }
          return of(this.paginateFallback(slug));
        }),
      );
  }

  private paginateFallback(slug: string): Paginated<Product> {
    const data = FALLBACK_PRODUCTS.filter(p => p.category_slug === slug || p.subcategory_slug === slug);
    return { data, current_page: 1, last_page: 1, per_page: data.length, total: data.length };
  }

  private findInFallback(slug: string): Category | undefined {
    const walk = (cats: Category[]): Category | undefined => {
      for (const c of cats) {
        if (c.slug === slug) return c;
        if (c.children) {
          const hit = walk(c.children);
          if (hit) return hit;
        }
      }
      return undefined;
    };
    return walk(FALLBACK_CATEGORIES);
  }
}
