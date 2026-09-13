import { Component } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Order } from '../../models/order.model';

/**
 * Lands here right after a successful checkout — replaces the old
 * toast-then-redirect-home behaviour with an actual confirmation page
 * showing the order number, items, and delivery details.
 *
 * `checkout.ts` passes the just-placed Order via router navigation `state`
 * rather than a re-fetchable URL: there's no guest-accessible order lookup
 * on the backend (`GET /api/orders/{orderNumber}` requires auth:customer),
 * so a guest reloading this page or sharing its URL genuinely can't recover
 * the order — the fallback view below covers that case with a generic
 * "you're all set" message instead of an error.
 */
@Component({
  selector: 'nti-order-confirmation',
  imports: [CurrencyPipe, DatePipe, RouterLink, NzIconModule],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.less',
})
export class OrderConfirmation {
  order: Order | null = (history.state?.['order'] as Order | undefined) ?? null;
}
