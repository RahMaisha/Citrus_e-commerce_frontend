/**
 * Flat per-line cap shared by the PDP quantity stepper, the cart page, and
 * checkout — not real stock (doc 5.2 forbids exposing exact quantities to
 * the frontend), just a sane ceiling high enough for a family/occasion-size
 * order. The real stock check happens server-side at order placement, which
 * 422s "Insufficient stock" if the line can't be filled.
 */
export const MAX_CART_LINE_QTY = 30;

export interface CartItem {
  id: string;      // product slug
  name: string;
  image: string;
  color: string;
  size: string;
  quantity: number;
  price: number;

  /**
   * Backend `product_variants.id`. This is the only thing POST /api/cart/items
   * accepts, and POST /api/orders builds the order from the persisted server
   * cart — so an item without a variantId can be shown locally but can never
   * be ordered. Optional because carts saved before the API integration (and
   * the offline fallback catalogue) don't have one.
   */
  variantId?: number;

  /** Backend `cart_items.id`, learned from the cart response after a sync. */
  serverItemId?: number;

  /** Variant SKU — display only. */
  sku?: string;
}
