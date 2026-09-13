import {Component, HostListener, inject, OnInit} from '@angular/core';
import {ProductService} from '../../services/product.service';
import {productTileImage} from '../../services/product-mapper';
import {CategoryService} from '../../services/category.service';
import {CurrencyPipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {combineLatest} from 'rxjs';
import {Product, ProductFilters} from '../../models/product.model';
import {Category} from '../../models/category.model';
import {ApiFacets} from '../../services/api-shapes';
import {ComingSoon} from '../coming-soon/coming-soon';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'rating';
type FilterPanel = 'colour' | 'price' | null;
type SidebarSection = 'category' | 'price' | 'colour' | 'size' | 'discount';

interface ColourOption { name: string; hex: string; available: boolean }
interface SizeOption { value: string; available: boolean }
interface SubcategoryAvailability { slug: string; available: boolean }

@Component({
  selector: 'nti-product-list',
  imports: [
    CurrencyPipe,
    FormsModule,
    NzIconModule,
    RouterLink,
    ComingSoon,
  ],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css'
})
export class ProductList implements OnInit {

  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private route = inject(ActivatedRoute);

  products: Product[] = [];
  filteredProducts: Product[] = [];
  category?: Category;
  parentSlug = '';
  activeSubSlug = '';
  parentCategoryName = '';
  title = 'All Products';
  loading = true;
  loadError = false;

  // --- Route context (category browse vs. text search) --------------------
  private effectiveSlug: string | null = null;
  private searchQuery = '';
  private saleOnly = false;

  // --- Sidebar filters ------------------------------------------------------
  // Colour/size/subcategory availability comes from GET /api/products/facets
  // (spec §6 progressive narrowing) — scoped to the whole category/search, not
  // just whatever page of products happened to be fetched. Selecting any of
  // them re-fetches both the product list and the facets server-side; only
  // the discount filter has no backend equivalent and stays client-side.
  availableColors: ColourOption[] = [];
  selectedColors = new Set<string>();

  availableSizes: SizeOption[] = [];
  selectedSizes = new Set<string>();

  subcategoryAvailability: SubcategoryAvailability[] = [];
  selectedSubcategories = new Set<string>();

  minPrice: number | null = null;
  maxPrice: number | null = null;
  private appliedMinPrice: number | null = null;
  private appliedMaxPrice: number | null = null;

  minDiscount = 0; // 0 = no discount filter

  sortOption: SortOption = 'newest';

  openSections = new Set<SidebarSection>(['category', 'price', 'colour', 'size', 'discount']);
  mobileFiltersOpen = false;

  // Legacy top pill dropdowns (kept for the compact toolbar on small screens
  // where the sidebar collapses) -- harmless if unused elsewhere.
  openFilter: FilterPanel = null;

  ngOnInit() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, qp]) => {
      const slug = params.get('slug');
      const subslug = params.get('subslug');
      const leafslug = params.get('leafslug');

      this.parentSlug = slug || '';
      this.activeSubSlug = leafslug || subslug || '';
      this.resetFilters();

      if (slug) {
        // Always browse the deepest slug present in the URL.
        this.searchQuery = '';
        this.saleOnly = false;
        this.loadCategoryMeta(leafslug || subslug || slug);
      } else {
        this.effectiveSlug = null;
        this.searchQuery = qp.get('q') || '';
        this.saleOnly = qp.get('sale') === '1';
        this.category = undefined;
        this.title = this.searchQuery ? `Search results for "${this.searchQuery}"` : (this.saleOnly ? 'On Sale' : 'All Products');
        this.refresh();
      }
    });
  }

  retry(): void {
    this.refresh();
  }

  private loadCategoryMeta(effectiveSlug: string): void {
    this.loading = true;
    this.loadError = false;
    this.category = undefined;
    this.parentCategoryName = '';

    // Breadcrumb needs the top-level category's display name whenever we're
    // browsing one of its subcategories (e.g. Home > Women's Fashion > Abaya).
    if (this.activeSubSlug) {
      this.categoryService.getCategory(this.parentSlug).subscribe(parent => {
        this.parentCategoryName = parent?.name || '';
      });
    }

    this.categoryService.getCategory(effectiveSlug).subscribe(category => {
      this.category = category;
      this.title = category?.name || 'Products';
      this.effectiveSlug = effectiveSlug;

      // A category flagged coming_soon renders the Coming Soon state inline
      // instead of fetching products for it.
      if (category && category.status !== 'active') {
        this.loading = false;
        return;
      }

      this.refresh();
    });
  }

  /**
   * Re-fetches the product list and the filter facets for whatever context is
   * currently active (category or search), using the current filter/sort
   * selections. Called on initial load and on every filter/sort change — the
   * product list, no longer fetched-then-filtered-in-memory, and the sidebar
   * option lists both come from the server now.
   */
  private refresh(): void {
    this.loading = true;
    this.loadError = false;

    const filters = this.buildFilterParams();
    const products$ = this.effectiveSlug
      ? this.categoryService.getCategoryProducts(this.effectiveSlug, filters)
      : this.productService.search(this.searchQuery, filters);

    products$.subscribe(res => {
      this.loadError = res.error === true;
      const data = this.saleOnly ? res.data.filter(p => p.originalPrice > p.price) : res.data;
      this.products = data;
      this.applyDiscountFilter();
      this.loading = false;
    });

    this.productService.getFacets(this.buildFacetParams()).subscribe(facets => this.applyFacets(facets));
  }

  private buildFilterParams(): ProductFilters {
    const params: ProductFilters = { per_page: 100 };
    if (this.selectedColors.size) params.colour = [...this.selectedColors].join(',');
    if (this.selectedSizes.size) params.size = [...this.selectedSizes].join(',');
    if (this.selectedSubcategories.size) params.tags = [...this.selectedSubcategories].join(',');
    if (this.appliedMinPrice !== null) params.min_price = this.appliedMinPrice;
    if (this.appliedMaxPrice !== null) params.max_price = this.appliedMaxPrice;
    if (this.sortOption !== 'newest') params.sort = this.sortOption;
    return params;
  }

  /**
   * Same selections as `buildFilterParams()`, plus the category's own tag
   * slug — the products fetch gets that for free from the URL path
   * (`TagController::products`), but `/api/products/facets` has no route
   * scoping of its own, so it has to be told explicitly or it'd compute
   * availability across the whole catalogue instead of just this category.
   */
  private buildFacetParams(): Record<string, string> {
    const params: Record<string, string> = {};
    const tags = [...(this.effectiveSlug ? [this.effectiveSlug] : []), ...this.selectedSubcategories];
    if (tags.length) params['tags'] = tags.join(',');
    if (this.selectedColors.size) params['colour'] = [...this.selectedColors].join(',');
    if (this.selectedSizes.size) params['size'] = [...this.selectedSizes].join(',');
    if (this.appliedMinPrice !== null) params['min_price'] = String(this.appliedMinPrice);
    if (this.appliedMaxPrice !== null) params['max_price'] = String(this.appliedMaxPrice);
    if (this.searchQuery) params['q'] = this.searchQuery;
    return params;
  }

  private applyFacets(facets: ApiFacets): void {
    const colourAttr = facets.attributes['colour'] ?? [];
    this.availableColors = colourAttr.map(o => ({
      name: o.value ?? '',
      hex: this.colourHex(o.value ?? ''),
      available: o.available,
    }));

    const sizeAttr = facets.attributes['size'] ?? [];
    this.availableSizes = sizeAttr.map(o => ({ value: o.value ?? '', available: o.available }));

    const productTypeGroup = facets.tag_groups.find(g => g.code === 'product_type');
    this.subcategoryAvailability = (productTypeGroup?.options ?? []).map(o => ({
      slug: o.slug ?? '',
      available: o.available,
    }));
  }

  /** Swatches don't carry a real hex from the backend — reuse the same deterministic colour lookup the product cards/PDP already use, kept local since this file has no other need to import the mapper's full colour table. */
  private colourHex(name: string): string {
    const existing = this.products.flatMap(p => p.colors).find(c => c.name.toLowerCase() === name.toLowerCase());
    return existing?.hex ?? '#7a4533';
  }

  isSubcategoryAvailable(slug: string): boolean {
    const entry = this.subcategoryAvailability.find(s => s.slug === slug);
    return entry?.available ?? true;
  }

  private resetFilters(): void {
    this.selectedColors = new Set<string>();
    this.selectedSizes = new Set<string>();
    this.selectedSubcategories = new Set<string>();
    this.minPrice = null;
    this.maxPrice = null;
    this.appliedMinPrice = null;
    this.appliedMaxPrice = null;
    this.minDiscount = 0;
    this.sortOption = 'newest';
    this.openFilter = null;
    this.mobileFiltersOpen = false;
  }

  // --- Sidebar accordion ----------------------------------------------------
  isSectionOpen(section: SidebarSection): boolean {
    return this.openSections.has(section);
  }

  toggleSection(section: SidebarSection): void {
    if (this.openSections.has(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  toggleMobileFilters(): void {
    this.mobileFiltersOpen = !this.mobileFiltersOpen;
  }

  /**
   * Subcategory rail — arrow buttons scroll the row by exactly one tile.
   * `direction` is -1 (left) or 1 (right); the distance is measured from the
   * first tile's rendered width (plus its gap) rather than a fixed px guess,
   * so it stays correct at every responsive breakpoint (5/4/3/2 per view).
   */
  scrollByAmount(el: HTMLElement, direction: -1 | 1): void {
    const firstTile = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16;
    const tileWidth = firstTile?.getBoundingClientRect().width ?? 180;
    el.scrollBy({left: direction * (tileWidth + gap), behavior: 'smooth'});
  }

  // --- Legacy top dropdown open/close (compact toolbar) --------------------
  toggleFilterDropdown(panel: FilterPanel): void {
    this.openFilter = this.openFilter === panel ? null : panel;
  }

  // Clicks inside the filter UI stop propagation (see product-list.html),
  // so any click that reaches here originated outside it.
  @HostListener('document:click')
  closeFilterDropdowns(): void {
    this.openFilter = null;
  }

  // --- Product Category (subcategory) filter --------------------------------
  isSubcategorySelected(slug: string): boolean {
    return this.selectedSubcategories.has(slug);
  }

  toggleSubcategory(slug: string): void {
    if (this.selectedSubcategories.has(slug)) {
      this.selectedSubcategories.delete(slug);
    } else {
      this.selectedSubcategories.add(slug);
    }
    this.refresh();
  }

  // --- Colour filter --------------------------------------------------------
  isColorSelected(name: string): boolean {
    return this.selectedColors.has(name);
  }

  toggleColor(name: string): void {
    if (this.selectedColors.has(name)) {
      this.selectedColors.delete(name);
    } else {
      this.selectedColors.add(name);
    }
    this.refresh();
  }

  // --- Size filter ------------------------------------------------------
  isSizeSelected(size: string): boolean {
    return this.selectedSizes.has(size);
  }

  toggleSize(size: string): void {
    if (this.selectedSizes.has(size)) {
      this.selectedSizes.delete(size);
    } else {
      this.selectedSizes.add(size);
    }
    this.refresh();
  }

  // --- Discount filter (client-side — no backend equivalent) --------------
  setMinDiscount(value: number): void {
    this.minDiscount = this.minDiscount === value ? 0 : value;
    this.applyDiscountFilter();
  }

  // --- Price filter -----------------------------------------------------
  applyPriceFilter(): void {
    this.appliedMinPrice = this.minPrice;
    this.appliedMaxPrice = this.maxPrice;
    this.refresh();
  }

  clearPriceFilter(): void {
    this.minPrice = null;
    this.maxPrice = null;
    this.appliedMinPrice = null;
    this.appliedMaxPrice = null;
    this.refresh();
  }

  hasActiveFilters(): boolean {
    return this.selectedColors.size > 0
      || this.selectedSizes.size > 0
      || this.selectedSubcategories.size > 0
      || this.appliedMinPrice !== null
      || this.appliedMaxPrice !== null
      || this.minDiscount > 0;
  }

  clearAllFilters(): void {
    this.selectedColors.clear();
    this.selectedSizes.clear();
    this.selectedSubcategories.clear();
    this.minDiscount = 0;
    this.minPrice = null;
    this.maxPrice = null;
    this.appliedMinPrice = null;
    this.appliedMaxPrice = null;
    this.sortOption = 'newest';
    this.refresh();
  }

  // --- Sort (server-side — same request as any other filter change) -------
  applySort(): void {
    this.refresh();
  }

  /** The only filter left with no backend equivalent — applied over whatever the server already filtered/sorted. */
  private applyDiscountFilter(): void {
    this.filteredProducts = this.minDiscount > 0
      ? this.products.filter(p => this.discountPercent(p) >= this.minDiscount)
      : this.products;
  }

  /** Tile image — index 0 primary, 1 the hover swap. Undefined if none. */
  tileImage(product: Product, index = 0): string | undefined {
    return productTileImage(product, index);
  }

  /** Discount badge -- same calculation as the landing page's Sale rail. */
  discountPercent(product: Product): number {
    if (!product.originalPrice) return 0;
    return Math.round((1 - product.price / product.originalPrice) * 100);
  }

  isOnSale(product: Product): boolean {
    return product.originalPrice > product.price;
  }

  isInStock(product: Product): boolean {
    return product.inStock > 0;
  }
}
