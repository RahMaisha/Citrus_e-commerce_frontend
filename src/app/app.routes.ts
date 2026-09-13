import { Routes } from '@angular/router';
import {Landing} from './pages/landing/landing';
import {NotFound} from './pages/not-found/not-found';
import {ProductDetails} from './pages/product-details/product-details';
import {ProductList} from './pages/product-list/product-list';
import {Checkout} from './pages/checkout/checkout';
import {ReturnPolicy} from './pages/return-policy/return-policy';
import {PagePlaceholder} from './pages/page-placeholder/page-placeholder';
import {AboutUs} from './pages/about-us/about-us';
import {OurPeople} from './pages/our-people/our-people';
import {TermsConditions} from './pages/terms-conditions/terms-conditions';
import {PrivacyPolicy} from './pages/privacy-policy/privacy-policy';
import {CookiePolicy} from './pages/cookie-policy/cookie-policy';
import {Faqs} from './pages/faqs/faqs';
import {ContactUs} from './pages/contact-us/contact-us';
import {Cart} from './pages/cart/cart';
import {Account} from './pages/account/account';
import {Wishlist} from './pages/wishlist/wishlist';
import {OrderConfirmation} from './pages/order-confirmation/order-confirmation';


export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Landing },

  // Category browsing, up to 3 levels deep:
  //   /category/womens-fashion               (top-level)
  //   /category/womens-fashion/saree         (subcategory)
  //   /category/jewellery                    (top-level, currently empty)
  // ProductList itself checks the category's `status` and renders a Coming Soon
  // state inline when it isn't `active`, instead of a separate ComingSoon route.
  { path: 'category/:slug', component: ProductList },
  { path: 'category/:slug/:subslug', component: ProductList },
  { path: 'category/:slug/:subslug/:leafslug', component: ProductList },

  // Global search, e.g. /search?q=saree
  { path: 'search', component: ProductList },

  { path: 'item/:sku', component: ProductDetails },

  // Cart + guest checkout — no login required to purchase.
  { path: 'cart', component: Cart },
  { path: 'checkout', component: Checkout },
  { path: 'order-confirmation', component: OrderConfirmation },

  // Customer account + favourites (§9.1). Frontend-only until the auth API exists.
  { path: 'account', component: Account },
  { path: 'login', redirectTo: 'account' },
  { path: 'register', redirectTo: 'account' },
  { path: 'wishlist', component: Wishlist },

  // Static policy pages — first of the footer's placeholder ("#") links to
  // get real content. Others below use PagePlaceholder until their content
  // is written; swap `component` to a real page (see ReturnPolicy) as each
  // one is ready — the footer link itself doesn't need to change.
  { path: 'return-exchange-refund-policy', component: ReturnPolicy },

  // Who We Are
  { path: 'about-us', component: AboutUs },
  { path: 'our-people', component: OurPeople },
  { path: 'artisans', component: PagePlaceholder, data: { title: 'Artisans' } },
  { path: 'careers', component: PagePlaceholder, data: { title: 'Careers' } },
  { path: 'news-events', component: PagePlaceholder, data: { title: 'News & Events' } },

  // Legal
  { path: 'terms-conditions', component: TermsConditions },
  { path: 'privacy-policy', component: PrivacyPolicy },
  { path: 'cookie-policy', component: CookiePolicy },
  { path: 'vat-information', component: PagePlaceholder, data: { title: 'VAT Information' } },
  { path: 'trading-license', component: PagePlaceholder, data: { title: 'Trading License' } },
  { path: 'sitemap', component: PagePlaceholder, data: { title: 'Sitemap' } },

  // Customer Service
  { path: 'contact-us', component: ContactUs },
  { path: 'how-to-order', component: PagePlaceholder, data: { title: 'How to Order' } },
  { path: 'shipping-delivery', component: PagePlaceholder, data: { title: 'Shipping & Delivery' } },
  { path: 'track-order', component: PagePlaceholder, data: { title: 'Track Your Order' } },
  { path: 'rewards', component: PagePlaceholder, data: { title: 'Rewards' } },
  { path: 'faqs', component: Faqs },

  { path:'404', component:NotFound },
  { path: '**', redirectTo: '404' }
];
