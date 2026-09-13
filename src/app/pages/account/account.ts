import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { AddressService } from '../../services/address.service';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { Order } from '../../models/order.model';
import { Address } from '../../models/address.model';

// Account — customer sign in / create account (Requirements §9.1), plus the
// signed-in dashboard (profile, order history, address book). One route
// (`/account`) serves both: signed out shows the auth forms, signed in shows
// the dashboard — so every existing "My Account" link keeps working as-is.
@Component({
  selector: 'nti-account',
  imports: [FormsModule, RouterLink, NzIconModule, DatePipe, CurrencyPipe],
  templateUrl: './account.html',
  styleUrl: './account.less',
})
export class Account implements OnInit {
  auth = inject(AuthService);
  private orders = inject(OrderService);
  private addresses = inject(AddressService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private router = inject(Router);

  // --- Sign in / register (signed-out state) -------------------------------
  mode = signal<'signin' | 'register' | 'forgot' | 'reset'>('signin');
  submitting = signal(false);
  errorMessage = signal<string | null>(null);
  infoMessage = signal<string | null>(null);

  signIn = { email: '', password: '' };
  register = { name: '', phone: '', email: '', password: '', confirm: '' };
  forgot = { email: '' };
  reset = { code: '', password: '', confirm: '' };

  setMode(m: 'signin' | 'register' | 'forgot' | 'reset'): void {
    this.mode.set(m);
    this.errorMessage.set(null);
    this.infoMessage.set(null);
  }

  submitSignIn(valid: boolean): void {
    if (!valid || this.submitting()) return;
    this.errorMessage.set(null);
    this.submitting.set(true);

    this.auth.login({ login: this.signIn.email, password: this.signIn.password }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.onAuthenticated();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractError(err, 'Those credentials don\'t match an account.'));
      },
    });
  }

  submitRegister(valid: boolean): void {
    if (!valid || this.register.password !== this.register.confirm || this.submitting()) return;
    this.errorMessage.set(null);
    this.submitting.set(true);

    this.auth.register({
      name: this.register.name,
      phone: this.register.phone,
      email: this.register.email || undefined,
      password: this.register.password,
      password_confirmation: this.register.confirm,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.onAuthenticated();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractError(err, 'Could not create your account. Please try again.'));
      },
    });
  }

  /** Step 1 — email a reset code. Always moves on to the "enter code" screen with a generic message, matching the backend's non-enumerating response. */
  submitForgot(valid: boolean): void {
    if (!valid || this.submitting()) return;
    this.errorMessage.set(null);
    this.submitting.set(true);

    this.auth.forgotPassword(this.forgot.email).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.reset = { code: '', password: '', confirm: '' };
        this.infoMessage.set(res.message);
        this.mode.set('reset');
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractError(err, 'Something went wrong. Please try again.'));
      },
    });
  }

  /** Step 2 — spend the emailed code on a new password, then drop back to Sign In. */
  submitReset(valid: boolean): void {
    if (!valid || this.reset.password !== this.reset.confirm || this.submitting()) return;
    this.errorMessage.set(null);
    this.submitting.set(true);

    this.auth.resetPassword({
      email: this.forgot.email,
      code: this.reset.code,
      password: this.reset.password,
      password_confirmation: this.reset.confirm,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.signIn = { email: this.forgot.email, password: '' };
        this.infoMessage.set('Password updated — please sign in with your new password.');
        this.mode.set('signin');
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractError(err, 'That code is invalid or has expired.'));
      },
    });
  }

  /** Laravel validation errors (422) come back as { message, errors: { field: [msg] } }. */
  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const errors = err.error?.errors as Record<string, string[]> | undefined;
      if (errors) {
        const first = Object.values(errors)[0]?.[0];
        if (first) return first;
      }
      if (err.error?.message) return err.error.message;
    }
    return fallback;
  }

  // --- Dashboard (signed-in state) ------------------------------------------
  dashboardTab = signal<'orders' | 'addresses'>('orders');

  ordersList = signal<Order[]>([]);
  ordersLoading = signal(false);
  ordersError = signal<string | null>(null);
  expandedOrder = signal<string | null>(null);

  addressList = signal<Address[]>([]);
  addressesLoading = signal(false);
  addressesError = signal<string | null>(null);
  addressFormOpen = signal(false);
  addressSaving = signal(false);
  addressError = signal<string | null>(null);
  addressDeleteError = signal<string | null>(null);
  editingAddressId = signal<number | undefined>(undefined);
  addressForm: Address = this.emptyAddress();

  ngOnInit(): void {
    if (this.auth.isSignedIn()) this.loadDashboard();
  }

  private loadDashboard(): void {
    this.auth.fetchMe().subscribe();
    this.loadOrders();
    this.loadAddresses();
  }

  /** Runs once, right after a fresh sign-in/register — not on every dashboard load, since merging/syncing again on every page visit would just be wasted requests for an already-reconciled account. */
  private onAuthenticated(): void {
    this.cart.mergeGuestCartAfterLogin();
    this.wishlist.syncOnLogin();
    this.loadDashboard();
  }

  signOut(): void {
    this.auth.logout().subscribe(() => {
      // Favourites are per-customer (server-backed once signed in). Clearing
      // the local copy on sign-out stops them leaking into the next guest
      // session or a different account signed in on the same device —
      // signing back in re-populates it from the server via syncOnLogin().
      this.wishlist.clear();
      this.router.navigateByUrl('/');
    });
  }

  loadOrders(): void {
    this.ordersLoading.set(true);
    this.ordersError.set(null);
    this.orders.mine().subscribe({
      next: (page) => { this.ordersList.set(page.data ?? []); this.ordersLoading.set(false); },
      error: () => {
        this.ordersLoading.set(false);
        this.ordersError.set('Could not load your orders.');
      },
    });
  }

  toggleOrder(orderNumber: string): void {
    this.expandedOrder.set(this.expandedOrder() === orderNumber ? null : orderNumber);
  }

  loadAddresses(): void {
    this.addressesLoading.set(true);
    this.addressesError.set(null);
    this.addresses.list().subscribe({
      next: (list) => { this.addressList.set(list); this.addressesLoading.set(false); },
      error: () => {
        this.addressesLoading.set(false);
        this.addressesError.set('Could not load your saved addresses.');
      },
    });
  }

  openAddAddress(): void {
    this.editingAddressId.set(undefined);
    this.addressForm = this.emptyAddress();
    this.addressError.set(null);
    this.addressDeleteError.set(null);
    this.addressFormOpen.set(true);
  }

  openEditAddress(a: Address): void {
    this.editingAddressId.set(a.id);
    this.addressForm = { ...a };
    this.addressError.set(null);
    this.addressDeleteError.set(null);
    this.addressFormOpen.set(true);
  }

  cancelAddressForm(): void {
    this.addressFormOpen.set(false);
  }

  saveAddress(valid: boolean): void {
    if (!valid || this.addressSaving()) return;
    this.addressError.set(null);
    this.addressSaving.set(true);

    const id = this.editingAddressId();
    const req = id ? this.addresses.update(id, this.addressForm) : this.addresses.create(this.addressForm);
    req.subscribe({
      next: () => {
        this.addressSaving.set(false);
        this.addressFormOpen.set(false);
        this.loadAddresses();
      },
      error: (err) => {
        this.addressSaving.set(false);
        this.addressError.set(this.extractError(err, 'Could not save this address.'));
      },
    });
  }

  deleteAddress(id: number): void {
    if (!confirm('Remove this address?')) return;
    this.addressDeleteError.set(null);
    this.addresses.remove(id).subscribe({
      next: () => this.loadAddresses(),
      error: (err) => this.addressDeleteError.set(this.extractError(err, 'Could not remove this address.')),
    });
  }

  private emptyAddress(): Address {
    return { full_name: '', phone: '', address_line: '', city: '', postal_code: '' };
  }
}
