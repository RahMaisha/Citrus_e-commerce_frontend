/** Mirrors ReviewResource from the backend. */
export interface Review {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  customer_name: string;
  verified_purchase?: boolean;
  /** Present on /reviews/featured, which spans products. */
  product?: { name: string; slug: string };
  created_at: string;
}

/**
 * Body for POST /api/reviews. The route is NOT nested under the product — the
 * product is identified here by its numeric id — and it requires a signed-in
 * customer who has actually received the item (ReviewEligibility), so the
 * backend can reject with 422 for "already reviewed" or "not purchased".
 */
export interface SubmitReviewRequest {
  product_id: number;
  rating: number;
  title?: string;
  body: string;
}
