import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CartService } from '../../services/cart.service';

// Full cart page (the "View Cart" destination from the mini-cart drawer).
@Component({
  selector: 'nti-cart',
  imports: [CurrencyPipe, RouterLink, NzIconModule],
  templateUrl: './cart.html',
  styleUrl: './cart.less',
})
export class Cart {
  cart = inject(CartService);

  changeQty(index: number, delta: number, current: number): void {
    this.cart.updateQuantity(index, current + delta);
  }

  remove(index: number): void {
    this.cart.removeItem(index);
  }
}
