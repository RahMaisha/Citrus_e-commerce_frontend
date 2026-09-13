import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiStateService } from '../../services/ui-state.service';

const KEY = 'nti_cookie_consent';

// Cookie consent bar — shows once until the visitor chooses, then remembers
// the choice in localStorage. Links to the Cookie Policy page.
@Component({
  selector: 'nti-cookie-consent',
  imports: [RouterLink],
  templateUrl: './cookie-consent.html',
  styleUrl: './cookie-consent.less',
})
export class CookieConsent {
  private uiState = inject(UiStateService);
  visible = signal(this.shouldShow());

  private shouldShow(): boolean {
    if (typeof localStorage === 'undefined') return false;
    return !localStorage.getItem(KEY);
  }

  accept(): void { this.store('accepted'); }
  decline(): void { this.store('declined'); }

  private store(value: string): void {
    try { localStorage.setItem(KEY, value); } catch { /* ignore */ }
    this.visible.set(false);
    // Let the newsletter pop-up take its turn now the bar is gone.
    this.uiState.markCookieDecided();
  }
}
