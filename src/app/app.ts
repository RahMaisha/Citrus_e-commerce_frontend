import {Component, HostListener, signal} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {Footer} from './components/footer/footer';
import {NzLayoutModule} from 'ng-zorro-antd/layout';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {Header} from './components/header/header';
import {CartDrawer} from './components/cart-drawer/cart-drawer';
import {CookieConsent} from './components/cookie-consent/cookie-consent';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    Header,
    Footer,
    NzLayoutModule,
    NzIconModule,
    CartDrawer,
    CookieConsent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  // Global "jump to top" FAB -- shown on every page once the user has
  // scrolled past the fold, style reference: kalki's mobile back-to-top.
  showBackToTop = signal(false);

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.showBackToTop.set(window.scrollY > 400);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
