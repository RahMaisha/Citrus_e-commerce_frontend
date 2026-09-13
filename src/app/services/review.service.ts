import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Review, SubmitReviewRequest } from '../models/review.model';
import { ApiEnvelope, ApiPaginated } from './api-shapes';
import { ApiIdentityService } from './api-identity.service';

/**
 * Product reviews, moderated in the admin Review module — these endpoints only
 * ever return approved ones.
 */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private http = inject(HttpClient);
  private identity = inject(ApiIdentityService);

  /** GET /api/products/{slug}/reviews — paginated, approved reviews only. */
  getReviews(slug: string, page = 1): Observable<ApiPaginated<Review>> {
    return this.http
      .get<ApiPaginated<Review>>(`${environment.apiUrl}/products/${slug}/reviews`, { params: { page } })
      .pipe(catchError(() => of({ data: [], current_page: 1, last_page: 1, per_page: 0, total: 0 })));
  }

  /** GET /api/reviews/featured — admin-curated, spans products. */
  featured(): Observable<Review[]> {
    return this.http
      .get<ApiEnvelope<Review[]>>(`${environment.apiUrl}/reviews/featured`)
      .pipe(map(res => res.data ?? []), catchError(() => of([])));
  }

  /**
   * POST /api/reviews. The route is flat, not nested under the product — this
   * service previously posted to /products/{sku}/reviews, which has no POST
   * route and would always have 404'd.
   *
   * Requires a signed-in customer; the backend also rejects with 422 if they
   * have already reviewed the product or never received it.
   */
  submitReview(payload: SubmitReviewRequest): Observable<Review> {
    return this.http
      .post<ApiEnvelope<Review>>(`${environment.apiUrl}/reviews`, payload, {
        headers: this.identity.headers(),
      })
      .pipe(map(res => res.data));
  }
}
