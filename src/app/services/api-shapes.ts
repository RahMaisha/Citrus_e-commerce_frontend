// Raw shapes returned by the Laravel backend (`/api/*`). Only what the
// frontend consumes is typed here — extra fields are silently ignored.

export interface ApiTag {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  group_id?: number;
  sort_order?: number;
  group?: ApiTagGroup;
}

export interface ApiTagGroup {
  id: number;
  name: string;
  code: string;
  is_required?: boolean;
  is_filterable?: boolean;
  sort_order?: number;
  tags?: ApiTag[];
}

export interface ApiProductVariant {
  id: number;
  sku: string;
  colour: string | null;
  material: string | null;
  size: string | null;
  pattern: string | null;
  priceOriginal: number;
  priceSale: number | null;
  price: number;
  inStock: boolean;
  extraAttributes?: Record<string, any> | null;
}

export interface ApiProductImage {
  url: string;
  isPrimary: boolean;
  variantId: number | null;
  /**
   * Colour gallery this photo belongs to — the grain the admin panel assigns
   * at, since one photograph covers every size of a colour. Null means
   * product-level: shown for any colour with no photos of its own.
   */
  colour?: string | null;
  altText?: string | null;
  sortOrder?: number;
}

export interface ApiProduct {
  id: string | number;
  /** Real numeric primary key — needed for endpoints keyed by id, not slug (reviews, wishlist). */
  db_id?: number;
  name: string;
  slug: string;
  description: string;
  gender?: string;
  productType?: string;
  tags: ApiTag[];
  variants: ApiProductVariant[];
  images: ApiProductImage[];
  price: number;
  priceMax: number;
  priceVaries: boolean;
  rating: number;
  reviews: number;
  features: string[];
  minOrderQty?: number;
  inStock: boolean;
}

/** GET /api/search/suggest — a lightweight typeahead row, not a full ApiProduct. */
export interface ApiProductSuggestion {
  name: string;
  slug: string;
  image: string | null;
  price: number | null;
}

/** One selectable value in a facet list — a tag (id/name/slug) or an attribute value (value only), always carrying whether it's still reachable and currently applied. */
export interface ApiFacetOption {
  id?: number;
  name?: string;
  slug?: string;
  value?: string;
  available: boolean;
  selected: boolean;
}

export interface ApiTagGroupFacet {
  id: number;
  name: string;
  code: string;
  options: ApiFacetOption[];
}

/** GET /api/products/facets — progressive-narrowing filter state (spec §6): each axis's own options are computed with every OTHER active filter applied, but never its own, so a value that would return zero results still appears (available: false) instead of vanishing. */
export interface ApiFacets {
  tag_groups: ApiTagGroupFacet[];
  attributes: Record<string, ApiFacetOption[]>;
  price: { min: number | null; max: number | null };
}

export interface ApiPaginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiEnvelope<T> {
  data: T;
}

export interface ApiMenuItem {
  id: number;
  label: string;
  tag: { slug: string; name: string; image?: string | null } | null;
  url: string | null;
  sort_order: number;
  children: ApiMenuItem[];
}

export interface ApiMenu {
  code: string;
  name: string;
  items: ApiMenuItem[];
}

export interface ApiPopup {
  id: number;
  title: string;
  image: string;
  link_url: string | null;
}

export interface ApiPublicSettings {
  whatsapp_number: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  meta_pixel_id: string | null;
}

export interface ApiCartItem {
  id: number;
  variant_id: number;
  quantity: number;
  product: { name: string; slug: string };
  variant: {
    sku: string;
    colour: string | null;
    size: string | null;
    material: string | null;
    pattern: string | null;
    price: number;
  };
  in_stock: boolean;
  line_total: number;
}

export interface ApiCart {
  id: number;
  session_token: string | null;
  items: ApiCartItem[];
  subtotal: number;
}

/** POST /api/checkout/quote — PricingEngine's breakdown, rendered verbatim. */
export interface ApiCheckoutQuote {
  subtotal: number;
  discount_total: number;
  voucher_applied: number;
  shipping_total: number;
  vat_total: number;
  tax_total: number;
  /** Always reported for accounting, but only added to the total when charged. */
  gateway_fee: number;
  gateway_fee_charged_to_customer: boolean;
  grand_total: number;

  /** Combined value the applied gift cards cover. Never includes shipping. */
  gift_card_total: number;
  /**
   * Value destroyed by spending the card here — a card is consumed whole, so
   * a ৳50,000 card on a ৳40,000 order forfeits ৳10,000. Warn before the
   * order is confirmed, not after.
   */
  gift_card_forfeited: number;
  /** Codes actually allocated — these are the ones that will be spent. */
  gift_card_codes: string[];
  /**
   * Valid cards the order didn't need. A card is consumed WHOLE, so one that
   * isn't required is deliberately left unspent rather than burned for
   * nothing — surface this so the customer knows it's still theirs.
   */
  gift_card_unused_codes: string[];
  /** Per-code rejection reasons, keyed by the code the customer typed. */
  gift_card_errors: Record<string, string>;
}

export interface ApiOrder {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  delivery: { name: string; phone: string; address: string; city: string };
  items: Array<{
    product_name: string;
    sku: string;
    colour: string | null;
    material: string | null;
    size: string | null;
    pattern: string | null;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
  subtotal: number;
  discount_total: number;
  /** What gift cards covered on this order, frozen at placement. */
  gift_card_total: number;
  shipping_total: number;
  vat_total: number;
  tax_total: number;
  gateway_fee: number;
  gateway_fee_charged_to_customer: boolean;
  grand_total: number;
  placed_at: string;
}

export interface ApiCustomer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
}

export interface ApiAddress {
  id: number;
  label?: string | null;
  address: string;
  area?: string | null;
  city: string;
  postcode?: string | null;
  is_default?: boolean;
}

export interface ApiReview {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  customer_name: string;
  verified_purchase?: boolean;
  product?: { name: string; slug: string };
  created_at: string;
}
