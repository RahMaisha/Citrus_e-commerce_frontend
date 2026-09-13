import {Component, ElementRef, HostListener, inject, OnInit, signal} from '@angular/core';
import {DomSanitizer, SafeHtml} from '@angular/platform-browser';
import {NzLayoutModule} from 'ng-zorro-antd/layout';
import {NzCardModule} from 'ng-zorro-antd/card';
import {NzGridModule} from 'ng-zorro-antd/grid';
import {NzBadgeModule} from 'ng-zorro-antd/badge';
import {NzCarouselModule} from 'ng-zorro-antd/carousel';
import {NzRateModule} from 'ng-zorro-antd/rate';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {NzDividerModule} from 'ng-zorro-antd/divider';
import {NzRadioModule} from 'ng-zorro-antd/radio';
import {NzInputModule} from 'ng-zorro-antd/input';
import {FormsModule} from '@angular/forms';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {CurrencyPipe, DatePipe, NgForOf} from '@angular/common';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {HttpErrorResponse} from '@angular/common/http';
import {distinctUntilChanged, map} from 'rxjs';
import {ProductService} from '../../services/product.service';
import {productTileImage} from '../../services/product-mapper';
import {CartService} from '../../services/cart.service';
import {WishlistService} from '../../services/wishlist.service';
import {ReviewService} from '../../services/review.service';
import {AuthService} from '../../services/auth.service';
import {NzMessageService} from 'ng-zorro-antd/message';
import {Product, ProductVariant} from '../../models/product.model';
import {MAX_CART_LINE_QTY} from '../../models/cart.model';
import {Review} from '../../models/review.model';

@Component({
  selector: 'nti-product-details',
  imports: [
    NzLayoutModule,
    NzCardModule,
    NzGridModule,
    NzBadgeModule,
    NzCarouselModule,
    NzRateModule,
    NzTagModule,
    NzDividerModule,
    NzRadioModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NgForOf,
    CurrencyPipe,
    DatePipe,
    RouterLink,
  ],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss'
})
export class ProductDetails implements OnInit {
  product?: Product;
  notFound = false;

  private route: ActivatedRoute = inject(ActivatedRoute);
  private router: Router = inject(Router);
  private productService: ProductService = inject(ProductService);
  private cartService: CartService = inject(CartService);
  private wishlistService: WishlistService = inject(WishlistService);
  private reviewService: ReviewService = inject(ReviewService);
  auth: AuthService = inject(AuthService);
  private message: NzMessageService = inject(NzMessageService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private sanitizer: DomSanitizer = inject(DomSanitizer);

  selectedSize = '';
  selectedColorIndex = 0;
  quantity = 1;
  currentImageIndex = 0;

  // Premium UI state
  wishlisted = false;
  showStickyBar = false;
  zoomActive = false;
  zoomOrigin = '50% 50%';

  toggleWishlist(): void {
    if (!this.product) return;
    this.wishlisted = this.wishlistService.toggle(this.product);
    this.message.success(this.wishlisted ? 'Added to wishlist' : 'Removed from wishlist');
  }

  // Cursor-follow zoom on the main image.
  onZoomMove(e: MouseEvent): void {
    const t = e.currentTarget as HTMLElement;
    const r = t.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    this.zoomOrigin = `${x}% ${y}%`;
  }

  // Reveal the sticky buy bar once the main action buttons scroll out of view.
  @HostListener('window:scroll')
  onScroll(): void {
    const actions = this.host.nativeElement.querySelector('.actions');
    if (!actions) {
      this.showStickyBar = false;
      return;
    }
    this.showStickyBar = actions.getBoundingClientRect().bottom < 0;
  }

  ngOnInit(): void {
    // Subscribe rather than read `route.snapshot` once: Angular reuses this
    // same component instance when navigating from one product's page to
    // another (both match the same `item/:sku` route), so ngOnInit doesn't
    // re-run — a snapshot read here would leave the page stuck showing the
    // first product forever, e.g. clicking a "You May Also Like" tile would
    // change the URL but never actually load the new product.
    this.route.paramMap
      .pipe(
        map(params => params.get('sku')),
        distinctUntilChanged(),
      )
      .subscribe(sku => {
        this.loadProduct(sku);
        // A real page load would land at the top; reusing this component for
        // a same-route navigation (e.g. from "You May Also Like") wouldn't
        // otherwise move the scroll position off wherever the link was.
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
  }

  private loadProduct(sku: string | null): void {
    if (!sku) {
      this.notFound = true;
      return;
    }
    this.notFound = false;

    this.productService.getProduct(sku).subscribe(product => {
      if (!product) {
        this.notFound = true;
        return;
      }
      this.product = product;
      this.wishlisted = this.wishlistService.has(product.id);
      this.selectedColorIndex = 0;
      // Prefer the first in-stock size for the default colour so shoppers
      // don't land on a sold-out size with no indication why Add to Cart
      // is greyed out; fall back to sizes[0] only if everything's sold out.
      this.selectedSize = product.sizes.find(s => this.isSizeAvailable(s)) ?? product.sizes[0];
      this.currentImageIndex = 0;
      this.quantity = 1;
      this.loadReviews();
      this.loadRelated(product.id);
    });
  }

  // --- Related products ("You may also like") --------------------------------
  relatedProducts = signal<Product[]>([]);

  private loadRelated(slug: string): void {
    this.relatedProducts.set([]);
    this.productService.getRelatedProducts(slug).subscribe({
      next: list => this.relatedProducts.set(list),
      error: () => { /* non-essential section — page still works without it */ },
    });
  }

  relatedTileImage(product: Product, index = 0): string | undefined {
    return productTileImage(product, index);
  }

  relatedIsOnSale(product: Product): boolean {
    return product.originalPrice > product.price;
  }

  relatedDiscountPercent(product: Product): number {
    if (!product.originalPrice) return 0;
    return Math.round((1 - product.price / product.originalPrice) * 100);
  }

  relatedIsInStock(product: Product): boolean {
    return product.inStock > 0;
  }

  /** Same rail-scrolling behaviour as the landing page's Sale/New Arrivals rails and the category listing's subcategory rail — one tile at a time, measured from the first tile's actual rendered width so it's correct at every breakpoint. */
  scrollByAmount(el: HTMLElement, direction: -1 | 1): void {
    const firstTile = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16;
    const tileWidth = firstTile?.getBoundingClientRect().width ?? 296;
    el.scrollBy({ left: direction * (tileWidth + gap), behavior: 'smooth' });
  }

  // --- Reviews --------------------------------------------------------------
  reviewsList = signal<Review[]>([]);
  reviewsLoading = signal(false);
  showReviewForm = signal(false);
  submittingReview = signal(false);
  reviewSubmitted = signal(false);
  reviewError = signal<string | null>(null);

  reviewRating = 5;
  reviewTitle = '';
  reviewBody = '';

  private loadReviews(): void {
    if (!this.product) return;
    this.reviewsLoading.set(true);
    this.reviewService.getReviews(this.product.id).subscribe({
      next: (page) => { this.reviewsList.set(page.data ?? []); this.reviewsLoading.set(false); },
      error: () => this.reviewsLoading.set(false),
    });
  }

  openReviewForm(): void {
    this.reviewError.set(null);
    this.showReviewForm.set(true);
  }

  submitReview(): void {
    if (!this.product?.db_id || this.submittingReview() || !this.reviewBody.trim()) return;
    this.reviewError.set(null);
    this.submittingReview.set(true);

    this.reviewService.submitReview({
      product_id: this.product.db_id,
      rating: this.reviewRating,
      title: this.reviewTitle.trim() || undefined,
      body: this.reviewBody.trim(),
    }).subscribe({
      next: () => {
        this.submittingReview.set(false);
        this.showReviewForm.set(false);
        this.reviewSubmitted.set(true);
        this.reviewTitle = '';
        this.reviewBody = '';
        this.reviewRating = 5;
      },
      error: (err) => {
        this.submittingReview.set(false);
        this.reviewError.set(this.extractReviewError(err));
      },
    });
  }

  private extractReviewError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) return 'Please sign in to write a review.';
      if (err.error?.message) return err.error.message;
    }
    return 'Could not submit your review. Please try again.';
  }

  /**
   * `description` is admin-authored HTML (bold/coloured text from the
   * admin's Quill editor), sanitized server-side by
   * HtmlSanitizer::sanitizeDescription before it's ever saved — that's the
   * actual security boundary, restricting tags to a small allowlist and
   * `style` on <span> to nothing but a `color` value.
   *
   * Angular's own [innerHTML] sanitizer strips the `style` attribute
   * outright regardless of content, which would silently drop the colour
   * formatting staff picked in the editor. bypassSecurityTrustHtml() skips
   * that second pass — safe specifically because the string reaching here
   * already went through the narrow server-side allowlist, not because the
   * source is otherwise trusted.
   */
  get sanitizedDescription(): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.product?.description ?? '');
  }

  /** Currently selected color object, or a safe empty fallback for the template. */
  get currentColor() {
    return this.product?.colors?.[this.selectedColorIndex];
  }

  /** Amazon-style: gallery swaps to the selected color's own image set. */
  get currentImages(): string[] {
    return this.currentColor?.images ?? [];
  }

  get selectedColorName(): string {
    return this.currentColor?.name ?? '';
  }

  /** Off the currently selected variant, not the product's baseline — different colours/sizes can carry different sale prices. */
  get discountPercent(): number {
    if (!this.currentOriginalPrice) return 0;
    return Math.round((1 - this.currentPrice / this.currentOriginalPrice) * 100);
  }

  /** Availability indicator -- status only, never a quantity (doc 5.2), same
   *  rule as the landing page and product listing. */
  get isInStock(): boolean {
    const variant = this.selectedVariant;
    return variant ? variant.inStock : (this.product?.inStock ?? 0) > 0;
  }

  selectSize(size: string): void {
    this.selectedSize = size;
  }

  selectColor(index: number): void {
    this.selectedColorIndex = index;
    this.currentImageIndex = 0;   // reset gallery to that color's first image
  }

  /** True if this colour has at least one in-stock variant in any size — greys out a fully sold-out swatch. Defaults to true when there's no variant data to check against. */
  isColorAvailable(colorName: string): boolean {
    const variants = this.product?.variants;
    if (!variants?.length) return true;
    const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase();
    const colour = norm(colorName);
    return variants.some(v => norm(v.colour ?? 'Default') === colour && v.inStock);
  }

  /** True if the given size is in stock for the currently selected colour. Defaults to true when there's no variant data to check against. */
  isSizeAvailable(size: string): boolean {
    const variants = this.product?.variants;
    if (!variants?.length) return true;
    const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase();
    const colour = norm(this.selectedColorName);
    const sz = norm(size);
    const forColour = variants.filter(v => norm(v.colour ?? 'Default') === colour);
    const pool = forColour.length ? forColour : variants;
    return pool.some(v => norm(v.size) === sz && v.inStock);
  }

  /**
   * Capped at `MAX_CART_LINE_QTY` rather than at `product.inStock` — that
   * field is a count of in-stock *variants* (doc 5.2 forbids exposing
   * quantities), so using it as a limit wrongly pinned single-variant
   * products to one unit. The real stock check happens server-side at
   * placement, which returns 422 "Insufficient stock" if the line can't be
   * filled.
   */
  changeQuantity(delta: number): void {
    if (!this.product) return;
    const newQty = this.quantity + delta;
    if (newQty >= 1 && newQty <= MAX_CART_LINE_QTY) {
      this.quantity = newQty;
    }
  }

  nextImage(): void {
    if (!this.currentImages.length) return;
    this.currentImageIndex = (this.currentImageIndex + 1) % this.currentImages.length;
  }

  prevImage(): void {
    if (!this.currentImages.length) return;
    this.currentImageIndex =
      (this.currentImageIndex - 1 + this.currentImages.length) % this.currentImages.length;
  }

  selectImage(index: number): void {
    this.currentImageIndex = index;
  }

  /**
   * The backend `product_variants` row for the current colour + size. This is
   * the only thing /api/cart/items accepts, and orders are built from the
   * server cart — so without it the line can be shown but never ordered.
   *
   * Falls back progressively (colour+size → colour → size → any) because the
   * two selectors are independent in the UI while the catalogue may not carry
   * every combination; and because a product with no sized variants still
   * renders the synthetic 'Free Size' option.
   */
  get selectedVariant(): ProductVariant | undefined {
    const variants = this.product?.variants ?? [];
    if (!variants.length) return undefined;

    const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase();
    const colour = norm(this.selectedColorName);
    const size = norm(this.selectedSize);

    const byBoth = variants.filter(v => norm(v.colour ?? 'Default') === colour && norm(v.size) === size);
    const byColour = variants.filter(v => norm(v.colour ?? 'Default') === colour);
    const bySize = variants.filter(v => norm(v.size) === size);
    const pool = byBoth.length ? byBoth : byColour.length ? byColour : bySize.length ? bySize : variants;

    return pool.find(v => v.inStock) ?? pool[0];
  }

  /** Price of the exact variant being bought, not the product's "from" price. */
  get currentPrice(): number {
    return this.selectedVariant?.price ?? this.product?.price ?? 0;
  }

  /** Original (pre-sale) price of the exact variant being bought. */
  get currentOriginalPrice(): number {
    return this.selectedVariant?.priceOriginal ?? this.product?.originalPrice ?? 0;
  }

  get isOnSale(): boolean {
    return this.currentOriginalPrice > this.currentPrice;
  }

  private toCartItem() {
    const variant = this.selectedVariant;
    return {
      id: this.product!.id,
      name: this.product!.name,
      image: this.currentImages[0] ?? '',
      color: this.selectedColorName,
      size: this.selectedSize,
      quantity: this.quantity,
      price: this.currentPrice,
      variantId: variant?.id,
      sku: variant?.sku,
    };
  }

  addToCart(): void {
    if (!this.product || !this.isInStock) return;
    this.cartService.addItem(this.toCartItem());
    this.cartService.openDrawer();
  }

  buyNow(): void {
    if (!this.product || !this.isInStock) return;
    this.cartService.addItem(this.toCartItem());
    this.router.navigate(['/checkout']);
  }
}
