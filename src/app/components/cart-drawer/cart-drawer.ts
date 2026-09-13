import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { CartService } from '../../services/cart.service';

// Global slide-out mini cart. Opens from the header cart icon and after
// "Add to Cart" on the product page, instead of jumping straight to checkout.
@Component({
  selector: 'nti-cart-drawer',
  imports: [CurrencyPipe, NzDrawerModule, NzIconModule, NzButtonModule],
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.less',
})
export class CartDrawer {
  cart = inject(CartService);
  private router = inject(Router);

  changeQty(index: number, delta: number, current: number): void {
    this.cart.updateQuantity(index, current + delta);
  }

  remove(index: number): void {
    this.cart.removeItem(index);
  }

  goCheckout(): void {
    this.cart.closeDrawer();
    this.router.navigate(['/checkout']);
  }

  goCart(): void {
    this.cart.closeDrawer();
    this.router.navigate(['/cart']);
  }

  continueShopping(): void {
    this.cart.closeDrawer();
  }
}
