import {Component, OnInit, inject} from '@angular/core';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import emailjs from '@emailjs/browser';
import {debounceTime, distinctUntilChanged, firstValueFrom} from 'rxjs';
import {NzFormModule} from 'ng-zorro-antd/form';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzDividerModule} from 'ng-zorro-antd/divider';
import {NzInputModule} from 'ng-zorro-antd/input';
import {NzGridModule} from 'ng-zorro-antd/grid';
import {DecimalPipe, NgForOf, NgIf, SlicePipe} from '@angular/common';
import {HttpErrorResponse} from '@angular/common/http';
import {CartService} from '../../services/cart.service';
import {CheckoutService} from '../../services/checkout.service';
import {OrderService} from '../../services/order.service';
import {AuthService} from '../../services/auth.service';
import {AddressService} from '../../services/address.service';
import {NzMessageService} from 'ng-zorro-antd/message';
import {Router, RouterLink} from '@angular/router';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {environment} from '../../../environments/environment';
import {CartItem, MAX_CART_LINE_QTY} from '../../models/cart.model';
import {ApiCheckoutQuote} from '../../services/api-shapes';
import {Address} from '../../models/address.model';

@Component({
  selector: 'nti-checkout',
  imports: [
    NzFormModule,
    ReactiveFormsModule,
    // The gift card field is a plain [(ngModel)] input — it is not part of
    // the delivery form group, since it isn't submitted with the order.
    FormsModule,
    NzIconModule,
    NzButtonModule,
    NzDividerModule,
    NzInputModule,
    NzGridModule,
    NgIf,
    NgForOf,
    DecimalPipe,
    SlicePipe,
    RouterLink,
    NzTagModule,
  ],
  templateUrl: './checkout.html',
  styleUrl: './checkout.less'
})
export class Checkout implements OnInit {
  private fb = inject(FormBuilder);
  private cartService = inject(CartService);
  private checkoutService = inject(CheckoutService);
  private orderService = inject(OrderService);
  private addressService = inject(AddressService);
  private message = inject(NzMessageService);
  private router = inject(Router);
  auth = inject(AuthService);

  form!: FormGroup;
  placing = false;
  quoting = false;

  /**
   * False until stale cart lines have had a chance to re-resolve. The
   * "no longer available" notice is suppressed until then, so it can never
   * accuse an item of being unavailable before anything has checked.
   */
  availabilityChecked = false;

  /**
   * Signed-in customers' saved address book — otherwise there'd be no point
   * to saving one, since checkout never offered a way to reuse it and the
   * customer had to retype the same address on every order. Empty for guests
   * (the endpoint is auth-gated) and silently ignored if it fails to load.
   */
  savedAddresses: Address[] = [];
  selectedAddressId: number | 'new' = 'new';

  /**
   * The backend's price breakdown (POST /api/checkout/quote), rendered as
   * returned. Nothing on this page recomputes shipping/VAT/total — the order is
   * placed from the same server-side cart the quote was priced from, so the
   * total shown is the total charged.
   */
  quote: ApiCheckoutQuote | null = null;

  /* --- gift cards ------------------------------------------------------- */

  /** Codes the customer has entered and the backend accepted. */
  appliedGiftCards: string[] = [];
  giftCardInput = '';
  giftCardError = '';
  applyingGiftCard = false;

  /**
   * One card per order. Mirrors the backend's own limit — the server rejects
   * a second code regardless, this just avoids offering a field that can't
   * succeed.
   */
  readonly maxGiftCards = 1;

  get cartItems(): CartItem[] { return this.cartService.items(); }
  get subtotal(): number { return this.quote?.subtotal ?? this.cartService.subtotal(); }
  get shipping(): number { return this.quote?.shipping_total ?? 0; }
  get total(): number { return this.quote?.grand_total ?? this.cartService.subtotal(); }

  /** What the applied card actually covers, per the backend's quote. */
  get giftCardApplied(): number { return this.quote?.gift_card_total ?? 0; }

  /** Valid cards this order didn't need — left unspent rather than burned. */
  get unusedGiftCards(): string[] { return this.quote?.gift_card_unused_codes ?? []; }

  /**
   * Value the customer loses by spending this card here. A card is consumed
   * whole, so a ৳50,000 card on a ৳40,000 order forfeits ৳10,000 — they
   * deserve to see that before confirming, not discover it afterwards.
   * Computed backend-side, like every other figure in the summary.
   */
  get giftCardForfeit(): number { return this.quote?.gift_card_forfeited ?? 0; }

  /** Lines with no backend variant id — they cannot be included in an order. */
  get unsyncableItems(): CartItem[] { return this.cartService.unsyncableItems(); }

  ngOnInit(): void {
    this.form = this.fb.group({
      fullName:   ['', Validators.required],
      phone:      ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{7,15}$/)]],
      email:      ['', Validators.email],
      address:    ['', Validators.required],
      apartment:  [''],
      city:       ['', Validators.required],
      postalCode: ['', Validators.required],
      notes:      [''],
    });

    // Shipping depends on the city (inside/outside Dhaka), so re-price as it's typed.
    this.form.get('city')!.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => this.refreshQuote());

    // Heal any stale cart lines on load, NOT only when a quote runs. Quoting
    // is deliberately held back until a city is known (see below), so tying
    // recovery to it meant a customer landing on checkout was told their
    // items were unavailable before anything had actually checked them.
    void this.healCart();

    // Don't quote until a city is known — shipping varies by inside/outside
    // Dhaka, so quoting before the customer has typed one would show a
    // shipping charge guessed from an address we don't have yet. The summary
    // falls back to "Calculated once you enter a city" (see checkout.html)
    // until then; the valueChanges subscription above fires the first real
    // quote once they type one.
    if (this.form.value.city) {
      this.refreshQuote();
    }

    if (this.auth.isSignedIn()) {
      const user = this.auth.user();
      if (user?.name) this.form.patchValue({ fullName: user.name });
      if (user?.phone) this.form.patchValue({ phone: user.phone });
      if (user?.email) this.form.patchValue({ email: user.email });

      this.addressService.list().subscribe({
        next: addresses => {
          this.savedAddresses = addresses;
          const preferred = addresses.find(a => a.is_default) ?? addresses[0];
          if (preferred) this.selectAddress(preferred.id!);
        },
        error: () => { /* checkout still works with manual entry */ },
      });
    }
  }

  /**
   * Re-links any cart line that lost its backend variant id. Runs once on
   * load, before the customer has typed anything.
   *
   * `availabilityChecked` gates the "no longer available" notice: claiming an
   * item is unavailable is only honest once we've actually tried to resolve
   * it, so the notice stays hidden until this has run.
   */
  private async healCart(): Promise<void> {
    if (this.cartItems.length === 0) {
      this.availabilityChecked = true;
      return;
    }
    try {
      await firstValueFrom(this.cartService.recoverMissingVariantIds());
    } catch {
      // Leave the lines as they are — the notice below is the fallback.
    } finally {
      this.availabilityChecked = true;
    }
  }

  /** Fills the delivery fields from a saved address; 'new' clears back to a blank manual entry. */
  selectAddress(id: number | 'new'): void {
    this.selectedAddressId = id;
    if (id === 'new') {
      this.form.patchValue({ address: '', apartment: '', city: '', postalCode: '' });
      return;
    }
    const addr = this.savedAddresses.find(a => a.id === id);
    if (!addr) return;
    this.form.patchValue({
      fullName: addr.full_name || this.form.value.fullName,
      phone: addr.phone || this.form.value.phone,
      address: addr.address_line,
      apartment: addr.apartment ?? '',
      city: addr.city,
      postalCode: addr.postal_code,
    });
    this.refreshQuote();
  }

  updateQuantity(item: CartItem, delta: number): void {
    const index = this.cartItems.indexOf(item);
    const n = item.quantity + delta;
    if (index >= 0 && n >= 1 && n <= MAX_CART_LINE_QTY) {
      this.cartService.updateQuantity(index, n);
      this.refreshQuote();
    }
  }

  removeItem(idx: number): void {
    this.cartService.removeItem(idx);
    this.refreshQuote();
  }

  /**
   * Pushes the local cart to the backend, then asks it to price the result.
   * The sync has to come first: both the quote and the order are built from the
   * persisted cart, and a cart that never made it across prices (and orders) as
   * empty.
   */
  private async refreshQuote(): Promise<void> {
    if (this.cartItems.length === 0) {
      this.quote = null;
      return;
    }

    this.quoting = true;
    try {
      // Heal any line that lost its backend variant id (stale localStorage
      // cart, or one saved while the API was unreachable) before syncing —
      // otherwise those lines never reach the server, the quote comes back
      // "cart is empty", and shipping silently never calculates.
      await firstValueFrom(this.cartService.recoverMissingVariantIds());
      await firstValueFrom(this.cartService.syncToServer());
      this.quote = await firstValueFrom(
        this.checkoutService.quote(this.form.value.city || null, this.appliedGiftCards),
      );

      // A card that was fine a moment ago can stop being valid (used
      // elsewhere, voided). Drop it from the applied list so the summary and
      // the order request never disagree about what's being spent.
      this.syncAppliedGiftCards();
    } catch {
      // Leave `quote` as-is and fall back to the local subtotal in the summary;
      // placeOrder() re-syncs and surfaces the real error if it's still broken.
      this.quote = null;
    } finally {
      this.quoting = false;
    }
  }

  /**
   * Validates a code by re-quoting with it included. Nothing is spent here —
   * the backend treats a quote as a preview, so the card stays untouched
   * until the order is actually placed.
   */
  async applyGiftCard(): Promise<void> {
    const code = this.giftCardInput.trim().toUpperCase();
    if (!code || this.applyingGiftCard) return;

    if (this.appliedGiftCards.includes(code)) {
      this.giftCardError = 'That gift card has already been added.';
      return;
    }

    if (!this.form.value.city) {
      // The card is applied against a total that includes VAT, so quoting
      // before a city is known would price it against an incomplete basket.
      this.giftCardError = 'Please enter your city first so we can calculate your full total.';
      return;
    }

    this.applyingGiftCard = true;
    this.giftCardError = '';

    const candidate = [...this.appliedGiftCards, code];

    try {
      await firstValueFrom(this.cartService.syncToServer());
      const quote = await firstValueFrom(this.checkoutService.quote(this.form.value.city, candidate));

      const rejection = quote.gift_card_errors?.[code];
      if (rejection) {
        // Keep the previous quote — a bad code must not blank the summary.
        this.giftCardError = rejection;
        return;
      }

      this.quote = quote;
      this.appliedGiftCards = candidate;
      this.giftCardInput = '';
      this.syncAppliedGiftCards();
    } catch (err) {
      this.giftCardError = this.errorMessage(err);
    } finally {
      this.applyingGiftCard = false;
    }
  }

  removeGiftCard(code: string): void {
    this.appliedGiftCards = this.appliedGiftCards.filter(c => c !== code);
    this.giftCardError = '';
    this.refreshQuote();
  }

  /**
   * Keeps the applied list to what the backend actually honoured. Anything it
   * rejected is dropped and reported, so the customer is never looking at a
   * code the order won't include.
   */
  private syncAppliedGiftCards(): void {
    if (!this.quote) return;

    const errors = this.quote.gift_card_errors ?? {};
    const rejected = this.appliedGiftCards.filter(code => errors[code]);

    if (rejected.length > 0) {
      this.giftCardError = errors[rejected[0]];
      this.appliedGiftCards = this.appliedGiftCards.filter(code => !errors[code]);
    }
  }

  async placeOrder(): Promise<void> {
    if (this.form.invalid) {
      // markAsTouched() alone doesn't emit statusChanges, which is what
      // nz-form-control actually listens on to paint its red error state —
      // without also re-validating, every required field would already be
      // technically invalid+touched but stay visually plain grey.
      Object.values(this.form.controls).forEach(c => {
        c.markAsTouched();
        c.updateValueAndValidity({ onlySelf: true });
      });
      this.message.error('Please fill in all required fields');
      // Marking touched turns the field red (see nz-form-control's error
      // state) but a field below the fold is easy to miss — jump to the
      // first one so "what did I forget" is never a hunt.
      this.scrollToFirstInvalidField();
      return;
    }
    if (this.cartItems.length === 0) {
      this.message.warning('Your cart is empty');
      return;
    }
    // Try to heal stale lines before refusing the order — only block if a
    // line genuinely can't be resolved (product or that colour/size withdrawn).
    if (this.unsyncableItems.length > 0) {
      this.placing = true;
      try {
        await firstValueFrom(this.cartService.recoverMissingVariantIds());
      } catch { /* fall through to the check below */ }
      this.placing = false;
    }
    if (this.unsyncableItems.length > 0) {
      this.message.error(
        'Some items in your cart are no longer available. Please remove them before ordering.',
      );
      return;
    }

    const { fullName, phone, email, address, apartment, city, postalCode, notes } = this.form.value;

    this.placing = true;

    try {
      // The order is built server-side from the persisted cart, so make sure
      // the backend is holding exactly what the customer just confirmed.
      await firstValueFrom(this.cartService.syncToServer());

      const order = await firstValueFrom(this.orderService.placeOrder({
        name: fullName,
        phone,
        // Optional at checkout; when present the backend emails the invoice
        // and every later status update here as well as texting the phone.
        email: email || undefined,
        // Apartment and postal code fold into the single address line the
        // backend stores. Notes do NOT — they now have their own column, and
        // appending them here meant a long address silently truncated the
        // customer's delivery instructions away at 255 characters.
        address: [address, apartment, postalCode && `Postal ${postalCode}`]
          .filter(Boolean)
          .join(', ')
          .slice(0, 255),
        city,
        delivery_notes: notes || undefined,
        payment_method: 'cod',
        // Only what the quote actually allocated. Sending a card the quote
        // left unused would consume it for nothing, since a card is spent
        // whole regardless of how little of it the order needed.
        gift_card_codes: this.quote?.gift_card_codes ?? [],
      }));

      // Best-effort shop notification. The order is already committed at this
      // point, so a mail failure must not fail the checkout.
      await this.notifyByEmail(order.order_number, { fullName, phone, email, address, apartment, city, postalCode, notes })
        .catch(() => null);

      this.cartService.clear();
      this.quote = null;
      this.router.navigate(['/order-confirmation'], { state: { order } });
    } catch (err) {
      this.message.error(this.errorMessage(err));
    } finally {
      this.placing = false;
    }
  }

  /** Jumps to and focuses the first invalid field, in form (top-to-bottom) order. */
  private scrollToFirstInvalidField(): void {
    const order = ['fullName', 'phone', 'email', 'address', 'city', 'postalCode'];
    const firstInvalidName = order.find(name => this.form.get(name)?.invalid);
    if (!firstInvalidName) return;

    // Wait a tick so the just-applied error styling has rendered before scrolling.
    setTimeout(() => {
      const el = document.getElementById(firstInvalidName) as HTMLInputElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
    });
  }

  /** Surfaces what the API actually said instead of a blanket "try again". */
  private errorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error;
      if (typeof body?.message === 'string' && body.message) return body.message;
      if (body?.errors) {
        const first = Object.values(body.errors as Record<string, string[]>)[0];
        if (first?.length) return first[0];
      }
      if (err.status === 0) return 'Could not reach the server. Please check your connection.';
    }
    return 'Something went wrong. Please try again or contact us directly.';
  }

  private notifyByEmail(orderNumber: string, f: Record<string, string>): Promise<unknown> {
    const itemLines = this.cartItems
      .map(i => `• ${i.name} (${i.color} / ${i.size}) × ${i.quantity} = ৳${(i.price * i.quantity).toLocaleString()}`)
      .join('\n');

    return emailjs.send(
      environment.emailjs.serviceId,
      environment.emailjs.templateId,
      {
        order_number:     orderNumber,
        customer_name:    f['fullName'],
        customer_phone:   f['phone'],
        customer_email:   f['email'] || '—',
        delivery_address: [f['address'], f['apartment'], f['city'], f['postalCode']].filter(Boolean).join(', '),
        delivery_notes:   f['notes'] || '—',
        order_items:      itemLines,
        subtotal:         `৳${this.subtotal.toLocaleString()}`,
        shipping:         this.shipping === 0 ? 'FREE' : `৳${this.shipping.toLocaleString()}`,
        total:            `৳${this.total.toLocaleString()}`,
        order_date:       new Date().toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' }),
      },
      environment.emailjs.publicKey,
    );
  }
}
