export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export interface OrderItem {
  product_name: string;
  sku: string;
  colour: string | null;
  material: string | null;
  size: string | null;
  pattern: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

/** Mirrors OrderResource. `delivery` is the flat guest_* block on the order row. */
export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus | string;
  payment_status: string;
  payment_method: PaymentMethod;
  delivery: { name: string; phone: string; address: string; city: string; notes?: string | null };
  courier: string | null;
  tracking_number: string | null;
  items: OrderItem[];
  subtotal: number;
  discount_total: number;
  /**
   * What gift cards covered. Non-zero alongside a 'cod'/'sslcommerz'
   * payment_method is an order paid partly by card — the remainder is
   * collected the usual way.
   */
  gift_card_total: number;
  shipping_total: number;
  vat_total: number;
  tax_total: number;
  gateway_fee: number;
  gateway_fee_charged_to_customer: boolean;
  grand_total: number;
  placed_at: string;
}

/**
 * 'gift_card' is never chosen by the customer — the backend sets it when gift
 * cards settle the entire bill and there is nothing left to collect.
 */
export type PaymentMethod = 'cod' | 'sslcommerz' | 'gift_card';

/**
 * The entire body POST /api/orders accepts. Deliberately has no items: the
 * backend builds the order from the caller's persisted cart so it can't
 * disagree with the quote it just returned. Sync the cart first — see
 * `CartService.syncToServer()`.
 */
export interface PlaceOrderRequest {
  name: string;
  phone: string;
  /** Optional — when given, the order confirmation and status updates are emailed here too. */
  email?: string;
  address: string;
  city: string;
  /** Customer's delivery instructions — stored separately from the address. */
  delivery_notes?: string;
  payment_method: PaymentMethod;
  /**
   * Gift cards to spend on this order. Send only the codes the quote actually
   * allocated (`gift_card_codes`) — passing one the quote left unused would
   * consume it for nothing, since a card is spent whole.
   */
  gift_card_codes?: string[];
}

export interface OrderPage {
  data: Order[];
  current_page: number;
  last_page: number;
  total: number;
}
