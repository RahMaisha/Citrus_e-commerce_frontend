import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { WishlistService } from '../../services/wishlist.service';

// Wishlist / Favourites (Requirements §9.1). Client-side for now — reads from
// WishlistService (localStorage). Saved from the product page heart / header.
@Component({
  selector: 'nti-wishlist',
  imports: [CommonModule, RouterLink, NzIconModule],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.less',
})
export class Wishlist {
  wishlist = inject(WishlistService);

  remove(id: string): void {
    this.wishlist.remove(id);
  }

  clearAll(): void {
    this.wishlist.clear();
  }
}
