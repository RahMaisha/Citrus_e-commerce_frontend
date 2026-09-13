import {Component, inject, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, signal} from '@angular/core';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzCollapseModule } from 'ng-zorro-antd/collapse';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzIconModule } from 'ng-zorro-antd/icon';
import {CommonModule} from '@angular/common';
import {NzDrawerModule} from 'ng-zorro-antd/drawer';
import {RouterLink} from '@angular/router';
import {NzRadioModule} from 'ng-zorro-antd/radio';
import {ProductService} from '../../services/product.service';
import {productTileImage} from '../../services/product-mapper';
import {CategoryService} from '../../services/category.service';
import {PopupService} from '../../services/popup.service';
import {Product} from '../../models/product.model';
import {Category} from '../../models/category.model';

interface HeroSlide {
  image: string;
  mobileImage: string;
  tagline: string;
  subtitle: string;
  ctaText: string;
  ctaLink: any[];
}

interface TrustBadge {
  icon: string;
  label: string;
  desc: string;
}

interface FeaturedInLogo {
  name: string;
}

interface FeaturedCategoryTile {
  name: string;
  image: string;
  link: any[];
}

interface PromoBanner {
  image: string;
  mobileImage: string;
  alt: string;
}

interface HalfBanner {
  image: string;
  alt: string;
  link: any[];
}

interface PromoPopupContent {
  image: string;
}

@Component({
  selector: 'nti-landing',
  imports: [
    CommonModule,
    NzLayoutModule,
    NzGridModule,
    NzMenuModule,
    NzButtonModule,
    NzInputModule,
    NzSelectModule,
    NzCardModule,
    NzTagModule,
    NzStatisticModule,
    NzAvatarModule,
    NzTabsModule,
    NzCollapseModule,
    NzDividerModule,
    NzBadgeModule,
    NzAlertModule,
    NzIconModule,
    NzDrawerModule,
    NzRadioModule,
    RouterLink
  ],
  templateUrl: './landing.html',
  styleUrls: ['./landing.less', './banner-bg.css']
})
export class Landing implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('newArrivalsScroll') newArrivalsScrollRef?: ElementRef<HTMLElement>;
  @ViewChild('saleScroll') saleScrollRef?: ElementRef<HTMLElement>;

  productService: ProductService = inject(ProductService);
  categoryService: CategoryService = inject(CategoryService);
  private popupService: PopupService = inject(PopupService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  private revealObserver?: IntersectionObserver;

  isLoggedIn = signal(false);
  loading = false;
  products: Product[] = [];
  // Actually tagged 'new-arrival' — separate from `products` (unfiltered,
  // sorted purely by creation date) so this rail reflects the admin's own
  // curation instead of whatever 4 products happen to be newest overall.
  newArrivalsList: Product[] = [];

  // Fallback tile image for categories without their own `image` set yet.
  bannerImages = ['thumbnails/ils_modest_banner.jpg', 'thumbnails/ils_handicrafts_banner.jpg', 'thumbnails/ils_handicrafts_banner.jpg'];

  // --- 3.2 Promotional pop-up ---------------------------------------------
  // Shown once per browser session, a beat after landing so it doesn't feel jarring.
  // Swap the copy/offer below once stakeholders confirm the actual trigger content (doc Section 8).
  showPopup = signal(false);
  private readonly popupDismissKey = 'nti_popup_dismissed';

  // Single full-bleed image pop-up -- copy is baked into the artwork itself.
  // Overwritten by the admin Popup module (GET /api/popup) when one is live;
  // the backend currently returns `{ data: null }`, so this shipped artwork is
  // what renders until a campaign is scheduled.
  promo: PromoPopupContent = {
    image: 'POPUP.webp',
  };
  promoAlt = '';
  // The "Explore Our Collections" button is drawn into the artwork itself,
  // not a real element — without a real href behind it, the whole popup was
  // just an unclickable image. Defaults to the full catalogue so it does
  // what it visually promises; a live admin campaign (GET /api/popup)
  // overwrites this with its own link_url in ngOnInit below.
  promoLink: string | null = '/search';

  // --- 3.3 Hero slider ------------------------------------------------------
  // Style reference: Aarong's full-bleed photographic slider — image edge-to-edge,
  // bottom-left caption over a dark scrim, minimal chevron arrows.
  // See the hero image size guidance in the landing.less header comment for the
  // exact crop/resolution to brief the photography team on.
  heroSlides: HeroSlide[] = [
    {
      image: 'thumbnails/hero1.webp',
      mobileImage: 'hero-mobile-1.webp',
      tagline: 'Step Into Style',
      subtitle: 'New Collection 2026',
      ctaText: 'Shop Now',
      ctaLink: ['/search'],
    },
    {
      image: 'thumbnails/hero2.webp',
      mobileImage: 'hero-mobile-2.webp',
      tagline: 'Effortless Grace',
      subtitle: 'Abaya & Kaftan Collection',
      ctaText: 'Shop Now',
      ctaLink: ['/category', 'womens-fashion', 'abaya'],
    },
    {
      image: 'thumbnails/hero3.webp',
      mobileImage: 'hero-mobile-3.webp',
      tagline: 'Crafted With Love',
      subtitle: 'Boutique Sarees & Blouses',
      ctaText: 'Shop Now',
      ctaLink: ['/category', 'womens-fashion', 'saree'],
    },
  ];
  currentSlide = signal(0);
  private slideTimer?: ReturnType<typeof setInterval>;
  private newArrivalsTimer?: ReturnType<typeof setInterval>;
  private saleTimer?: ReturnType<typeof setInterval>;

  // --- Promo banner (before Sale) --------------------------------------------
  // Full-bleed image banner — copy is baked into the artwork itself.
  promoBanner: PromoBanner = {
    image: 'banner1.webp',
    mobileImage: 'banner_1_mobile.webp',
    alt: 'Elegance, Handcrafted, Perfection',
  };

  // --- Half banner duo (between Category and New Arrivals) -- two matched
  // lifestyle shots with copy baked into the artwork, laid out side by side. --
  halfBanners: HalfBanner[] = [
    { image: 'banner-half-1.webp', alt: 'Designed to Inspire Confidence', link: ['/category', 'womens-fashion'] },
    { image: 'banner-half-2.webp', alt: 'Luxury Rooted Tradition', link: ['/category', 'jewellery'] },
  ];

  // --- As Featured In ----------------------------------------------------
  // No licensed logo files exist yet, so each outlet renders as a plain
  // typographic wordmark (styled in landing.less) instead of an <img>.
  // Swap to real logo files once they're available.
  featuredIn: FeaturedInLogo[] = [
    { name: 'Channel i' },
    { name: 'Al Jazeera' },
    { name: 'The Daily Star' },
    { name: 'Prothom Alo' },
    { name: 'Somoy TV' },
    { name: 'BBC Bangla' },
  ];

  // Placeholder count for the shimmer skeleton cards shown while products load.
  skeletonCards = [0, 1, 2, 3];

  // --- 3.8 Trust & conversion elements ---------------------------------------
  trustBadges: TrustBadge[] = [
    { icon: 'safety-certificate', label: 'Secure Checkout', desc: 'PCI-compliant payments' },
    { icon: 'lock', label: 'HTTPS Encrypted', desc: 'Your data stays private' },
    { icon: 'wallet', label: 'Cash on Delivery', desc: 'Pay when it arrives' },
    { icon: 'reload', label: 'Easy Returns', desc: 'Hassle-free exchange' },
  ];

  ngOnInit() {
    this.categoryService.loadCategoryTree();
    this.loading = true;
    this.productService.getAllProducts().subscribe(res => {
      this.products = res.data;
      this.loading = false;
    });
    // No per_page cap here (unlike the earlier version of this call) — the
    // rail is a scrollable row with left/right arrows same as Sale, so
    // capping the fetch at 4 left nothing to scroll to. `saleProducts`
    // below has the same shape and isn't capped either.
    this.productService.getAllProducts({ tags: 'new-arrival' }).subscribe(res => {
      this.newArrivalsList = res.data;
    });

    // A live campaign from the admin Popup module replaces the shipped artwork.
    this.popupService.get().subscribe(popup => {
      if (!popup?.image) return;
      this.promo = { image: popup.image };
      this.promoAlt = popup.title ?? '';
      this.promoLink = popup.link_url ?? null;
    });

    // Auto-rotate hero slides every 5s.
    this.slideTimer = setInterval(() => this.nextSlide(), 5000);

    // Newsletter pop-up — a beat after landing, once per browser session.
    if (typeof sessionStorage === 'undefined' || !sessionStorage.getItem(this.popupDismissKey)) {
      setTimeout(() => this.showPopup.set(true), 1100);
    }
  }

  ngAfterViewInit() {
    this.setupScrollReveal();

    // Auto-advance the New Arrivals & Sale rails like the hero carousel;
    // manual arrows (scrollByAmount) still work as an override.
    this.newArrivalsTimer = setInterval(() => this.autoScrollRail(this.newArrivalsScrollRef, 316), 3500);
    this.saleTimer = setInterval(() => this.autoScrollRail(this.saleScrollRef, 316), 4000);
  }

  ngOnDestroy() {
    if (this.slideTimer) clearInterval(this.slideTimer);
    if (this.newArrivalsTimer) clearInterval(this.newArrivalsTimer);
    if (this.saleTimer) clearInterval(this.saleTimer);
    this.revealObserver?.disconnect();
  }

  private autoScrollRail(ref: ElementRef<HTMLElement> | undefined, amount: number): void {
    const el = ref?.nativeElement;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 10;
    if (atEnd) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: amount, behavior: 'smooth' });
    }
  }

  // Progressive-enhancement scroll reveal: only now (in the browser, after the
  // view exists) do we opt in by adding `js-reveal` to <body>. That's what
  // makes [data-reveal] elements start hidden — so if this code never runs,
  // everything stays visible. Each tagged section fades/slides in once, then
  // we stop observing it.
  private setupScrollReveal(): void {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;

    const targets = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>('[data-reveal]')
    );
    if (!targets.length) return;

    document.body.classList.add('js-reveal');

    this.revealObserver = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    targets.forEach((el) => this.revealObserver!.observe(el));
  }

  closePopup(): void {
    this.showPopup.set(false);
    sessionStorage?.setItem(this.popupDismissKey, '1');
  }

  nextSlide(): void {
    this.currentSlide.update(i => (i + 1) % this.heroSlides.length);
  }

  prevSlide(): void {
    this.currentSlide.update(i => (i - 1 + this.heroSlides.length) % this.heroSlides.length);
  }

  goToSlide(i: number): void {
    this.currentSlide.set(i);
  }

  // --- Touch swipe (mobile replaces the arrow buttons -- see the
  // @media max-width:768px block in landing.less that hides .hero-v2-nav) ---
  private heroTouchStartX = 0;
  private static readonly SWIPE_THRESHOLD = 40;

  onHeroTouchStart(event: TouchEvent): void {
    this.heroTouchStartX = event.changedTouches[0].clientX;
  }

  onHeroTouchEnd(event: TouchEvent): void {
    const deltaX = event.changedTouches[0].clientX - this.heroTouchStartX;
    if (deltaX > Landing.SWIPE_THRESHOLD) {
      this.prevSlide();
    } else if (deltaX < -Landing.SWIPE_THRESHOLD) {
      this.nextSlide();
    }
  }

  get featuredCategory(): Category | undefined {
    return this.categoryService.categoryTree().find(c => c.status === 'active');
  }

  get homeDecorCategory(): Category | undefined {
    return this.categoryService.categoryTree().find(c => c.slug === 'home-decor');
  }

  // --- 3.4 Category row -- landing page display only ---------------------
  // Curated 5-tile set for the homepage rail per stakeholder direction. This
  // is NOT the real taxonomy -- Abaya, Saree, and Co-Ord Set still live under
  // Women's Fashion everywhere else (routes, footer, header nav all unchanged).
  featuredCategoryTiles: FeaturedCategoryTile[] = [
    { name: 'Abaya', image: 'category/abaya.jpg', link: ['/category', 'womens-fashion', 'abaya'] },
    { name: 'Saree', image: 'category/saree.jpg', link: ['/category', 'womens-fashion', 'saree'] },
    { name: 'Jewellery', image: 'category/jwellery.jpg', link: ['/category', 'jewellery'] },
    { name: 'Home Decor', image: 'category/home_decor.jpg', link: ['/category', 'home-decor'] },
    { name: 'Co-Ord Set', image: 'category/co-ords.jpg', link: ['/category', 'womens-fashion', 'co-ord-set'] },
  ];

  /**
   * 3.4 Category / Sub Category rails — arrow buttons scroll their row
   * horizontally by exactly one tile. `direction` is -1 (left) or 1 (right);
   * the actual distance is measured from the first tile's rendered width
   * (plus its gap) rather than a fixed px guess, so it stays correct at
   * every responsive breakpoint (5/4/3/2/1 tiles per view).
   */
  scrollByAmount(el: HTMLElement, direction: -1 | 1): void {
    const firstCard = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap || '16') || 16;
    const cardWidth = firstCard?.getBoundingClientRect().width ?? 296;
    el.scrollBy({ left: direction * (cardWidth + gap), behavior: 'smooth' });
  }

  /** 3.5 New Arrivals -- every product tagged 'new-arrival', scrollable same as Sale; "View more" links to the full catalogue. */
  get newArrivals(): Product[] {
    return this.newArrivalsList;
  }

  /** 3.6 Sale -- same card design as New Arrivals, scrolled instead of paginated. */
  get saleProducts(): Product[] {
    return this.products.filter(p => p.originalPrice > p.price);
  }

  /** Tile image — index 0 primary, 1 the hover swap. Undefined if none. */
  tileImage(product: Product, index = 0): string | undefined {
    return productTileImage(product, index);
  }

  discountPercent(product: Product): number {
    if (!product.originalPrice) return 0;
    return Math.round((1 - product.price / product.originalPrice) * 100);
  }

  /** 3.8 Availability indicator -- status only, never a quantity (doc 5.2). */
  isInStock(product: Product): boolean {
    return product.inStock > 0;
  }

}
