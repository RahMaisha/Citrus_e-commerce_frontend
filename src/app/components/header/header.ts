import {Component, ElementRef, ViewChild, inject, OnInit} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {NzFlexModule} from 'ng-zorro-antd/flex';
import {NzMenuModule} from 'ng-zorro-antd/menu';
import {Router, RouterLink, RouterLinkActive} from '@angular/router';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzDrawerModule} from 'ng-zorro-antd/drawer';
import {NzIconDirective} from 'ng-zorro-antd/icon';
import {NzBadgeModule} from 'ng-zorro-antd/badge';
import {CurrencyPipe} from '@angular/common';
import {Subject, debounceTime, distinctUntilChanged, switchMap} from 'rxjs';
import {CartService} from '../../services/cart.service';
import {CategoryService} from '../../services/category.service';
import {WishlistService} from '../../services/wishlist.service';
import {ProductService} from '../../services/product.service';
import {ApiProductSuggestion} from '../../services/api-shapes';

@Component({
  selector: 'nti-header',
  imports: [
    NzFlexModule,
    NzMenuModule,
    NzButtonModule,
    NzDrawerModule,
    RouterLink,
    RouterLinkActive,
    NzIconDirective,
    NzBadgeModule,
    FormsModule,
    CurrencyPipe,
  ],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header implements OnInit {

  cartService = inject(CartService);
  categoryService = inject(CategoryService);
  wishlistService = inject(WishlistService);
  private productService = inject(ProductService);
  private router = inject(Router);
  isCollapsed = false;

  // --- Search -------------------------------------------------------------
  // The icon used to be a bare routerLink to /search, which just opened an
  // unfiltered listing — there was nowhere to type a term. It now expands an
  // inline input and navigates to /search?q=…, the query ProductList reads and
  // forwards to GET /api/search.
  @ViewChild('searchInput') private searchInputRef?: ElementRef<HTMLInputElement>;
  searchOpen = false;
  searchTerm = '';

  // Live typeahead — debounced against GET /api/search/suggest so every
  // keystroke doesn't fire a request; distinctUntilChanged skips re-querying
  // when a keystroke didn't actually change the trimmed term (e.g. a held key
  // repeat, or typing then immediately backspacing to the same value).
  suggestions: ApiProductSuggestion[] = [];
  private searchInput$ = new Subject<string>();

  constructor() {
    this.searchInput$
      .pipe(
        debounceTime(200),
        distinctUntilChanged(),
        switchMap(q => this.productService.suggest(q)),
      )
      .subscribe(results => (this.suggestions = results));
  }

  onSearchTermChange(): void {
    this.searchInput$.next(this.searchTerm.trim());
  }

  openSearch(): void {
    this.searchOpen = true;
    // Focus once the input actually exists in the DOM.
    setTimeout(() => this.searchInputRef?.nativeElement.focus());
  }

  closeSearch(): void {
    this.searchOpen = false;
    this.searchTerm = '';
    this.suggestions = [];
  }

  goToSuggestion(slug: string): void {
    this.closeSearch();
    this.router.navigate(['/item', slug]);
  }

  submitSearch(): void {
    const q = this.searchTerm.trim();
    if (!q) {
      this.closeSearch();
      return;
    }
    this.router.navigate(['/search'], { queryParams: { q } });
    this.searchOpen = false;
    this.suggestions = [];
  }

  // Which top-level category's mega panel is open (by id), or null.
  activeMega: number | string | null = null;
  private closeTimer?: ReturnType<typeof setTimeout>;

  // Open (or switch) the panel; cancels any pending close so moving from the
  // nav link down into the panel doesn't flicker it shut.
  openMega(cat: { id: number | string; children?: unknown[] }): void {
    clearTimeout(this.closeTimer);
    this.activeMega = cat.children && cat.children.length ? cat.id : null;
  }

  // Deferred close — cancelled if the pointer lands on the panel in time.
  scheduleClose(): void {
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => (this.activeMega = null), 130);
  }

  // Immediate close (on link click / navigation).
  closeMega(): void {
    clearTimeout(this.closeTimer);
    this.activeMega = null;
  }

  ngOnInit(): void {
    this.categoryService.loadCategoryTree();
  }
}
