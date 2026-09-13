import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiEnvelope, ApiMenu, ApiMenuItem } from './api-shapes';

/** UI-facing menu item — kept flatter than the raw API row for template use. */
export interface MenuItem {
  id: number;
  label: string;
  /** Tag slug for internal category links; absent on raw-URL items. */
  slug?: string;
  /** Admin-uploaded tag image, if one's been set (Admin > Tags). */
  image?: string | null;
  routerLink?: any[];
  href?: string;
  children: MenuItem[];
}

/**
 * Header + footer navigation. Backend returns menu items that carry either a
 * `tag` (internal category link → /category/<slug>) or a `url` (raw external
 * link like /about-us), never both — this service normalises both shapes into
 * a single MenuItem list the header/footer components can render uniformly.
 */
@Injectable({ providedIn: 'root' })
export class MenuService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/menus`;

  get(code: 'header' | 'footer'): Observable<MenuItem[]> {
    return this.http.get<ApiEnvelope<ApiMenu>>(`${this.base}/${code}`).pipe(
      map(res => this.mapItems(res.data.items ?? [])),
      catchError(() => of([] as MenuItem[])),
    );
  }

  private mapItems(items: ApiMenuItem[]): MenuItem[] {
    return items.map(it => ({
      id: it.id,
      label: it.label,
      slug: it.tag?.slug,
      image: it.tag?.image,
      routerLink: it.tag ? ['/category', it.tag.slug] : undefined,
      href: it.tag ? undefined : (it.url ?? undefined),
      children: this.mapItems(it.children ?? []),
    }));
  }
}
