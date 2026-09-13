import { Injectable, signal } from '@angular/core';

const COOKIE_KEY = 'nti_cookie_consent';

// Small cross-component UI coordinator. Right now it just tracks whether the
// visitor has resolved the cookie banner, so the newsletter pop-up can wait
// its turn instead of firing on top of the cookie bar.
@Injectable({ providedIn: 'root' })
export class UiStateService {
  private cookieDecidedSig = signal(this.initialCookieState());

  /** True once the visitor has accepted/declined cookies (or if storage is unavailable). */
  cookieDecided = this.cookieDecidedSig.asReadonly();

  private initialCookieState(): boolean {
    try {
      return typeof localStorage === 'undefined' || !!localStorage.getItem(COOKIE_KEY);
    } catch {
      return true;
    }
  }

  markCookieDecided(): void {
    this.cookieDecidedSig.set(true);
  }
}
