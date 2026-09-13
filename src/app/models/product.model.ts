export interface ProductColor {
  name: string;
  hex: string;
  images: string[];   // this color's own gallery — selecting the color swaps to these
}

export interface ProductVariant {
  id: number;
  sku: string;
  colour: string | null;
  size: string | null;
  material: string | null;
  pattern: string | null;
  price: number;
  priceOriginal: number;
  inStock: boolean;
}

export interface Product {
  id: string;                 // SKU, e.g. 'NBH-S001' — used as the route/API identifier
  db_id?: number;              // real numeric backend id — needed for reviews/wishlist endpoints keyed by id, not slug
  name: string;
  category: string;           // display name, e.g. 'Designer Blouse'
  category_slug?: string;     // top-level category slug, e.g. 'womens-fashion'
  subcategory_slug?: string;  // immediate (leaf) category slug, e.g. 'blouse' or 'saree'
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  description: string;
  sizes: string[];
  colors: ProductColor[];      // always at least one entry — colors[0] is the default gallery
  variants?: ProductVariant[];
  features: string[];
  inStock: number;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  /** Set when this is a fetch-failure fallback (prod), not a genuinely empty result — lets the UI show "couldn't load" instead of "no results". */
  error?: boolean;
}

export interface ProductFilters {
  category?: string;
  subcategory?: string;
  search?: string;
  /** Comma-joined values — matches ProductFilters::parseAttributes on the backend. */
  colour?: string;
  size?: string;
  /** Comma-joined tag slugs — matches ProductFilters::parseTagsByGroupCode on the backend. */
  tags?: string;
  min_price?: number;
  max_price?: number;
  sort?: string;
  page?: number;
  per_page?: number;
}
