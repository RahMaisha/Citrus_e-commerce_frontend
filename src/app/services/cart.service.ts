import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, concat, forkJoin, last, map, of, switchMap, tap } from 'rxjs';
import { CartItem, MAX_CART_LINE_QTY } from '../models/cart.model';
import { ApiCart } from './api-shapes';
import { ServerCartService } from './server-cart.service';
import { ProductService } from './product.service';

const STORAGE_KEY = 'cart';

/**
 * The cart the UI renders — kept in localStorage so the drawer, header badge
 * and cart page stay instant and survive a reload.
 *
 * It is NOT the cart the backend orders from. POST /api/orders (and
 * POST /api/checkout/quote) build from the server-side cart resolved by
 * `CartResolver`, and ignore any item list the client sends. So every mutation
 * here is mirrored to /api/cart via ServerCartService, and `syncToServer()`
 * reconciles the two wholesale before checkout quotes or places an order.
 *
 * Mirroring is best-effort and never blocks the UI: if a mirror fails (offline,
 * API down), the item still shows locally and `syncToServer()` pushes it across
 * at checkout. Items with no `variantId` can't be mirrored at all — see
 * `unsyncableItems`.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private server = inject(ServerCartService);
  private products = inject(ProductService);

  private itemsSignal = signal<CartItem[]>(this.loadFromStorage());

  items = this.itemsSignal.asReadonly();
  count = computed(() => this.itemsSignal().reduce((n, i) => n + i.quantity, 0));
  subtotal = computed(() => this.itemsSignal().reduce((s, i) => s + i.price * i.quantity, 0));

  /**
   * Lines that can never reach the backend because they carry no variant id —
   * a cart saved before this integration, or a product served from the offline
   * fallback catalogue. Checkout surfaces these instead of silently placing a
   * short order.
   */
  unsyncableItems = computed(() => this.itemsSignal().filter(i => i.variantId == null));

  // Slide-out mini-cart drawer state (shared by header, product page, drawer).
  private drawerSignal = signal(false);
  isDrawerOpen = this.drawerSignal.asReadonly();
  openDrawer(): void { this.drawerSignal.set(true); }
  closeDrawer(): void { this.drawerSignal.set(false); }

  addItem(item: CartItem): void {
    this.itemsSignal.update(items => {
      const existing = this.indexOfMatch(items, item);
      if (existing === -1) return [...items, item];
      // The backend merges by variant on POST /cart/items, so the local cart
      // has to merge too or the two end up with different line counts.
      const copy = [...items];
      copy[existing] = { ...copy[existing], quantity: copy[existing].quantity + item.quantity };
      return copy;
    });
    this.persist();

    if (item.variantId != null) {
      this.mirror(this.server.addItem(item.variantId, item.quantity));
    }
  }

  /**
   * Capped at `MAX_CART_LINE_QTY`, same ceiling the PDP quantity stepper
   * uses (see its `changeQuantity()`) — not real stock (doc 5.2 forbids
   * exposing exact quantities to the frontend), just a sane bound so a line
   * can't run away unbounded. Enforced here, the one place every caller
   * (cart page, checkout, drawer) funnels through, rather than duplicated
   * per caller — checkout previously re-implemented this same check
   * locally, which is how the cart page ended up with no cap at all. The
   * real stock check happens server-side at order placement, which 422s
   * "Insufficient stock" if the line can't be filled.
   */
  updateQuantity(index: number, quantity: number): void {
    if (quantity < 1 || quantity > MAX_CART_LINE_QTY) return;
    const item = this.itemsSignal()[index];
    if (!item) return;

    this.itemsSignal.update(items => {
      const copy = [...items];
      copy[index] = { ...copy[index], quantity };
      return copy;
    });
    this.persist();

    if (item.serverItemId != null) {
      this.mirror(this.server.updateItem(item.serverItemId, quantity));
    } else if (item.variantId != null) {
      // Never made it across the first time — add it at the new quantity.
      this.mirror(this.server.addItem(item.variantId, quantity));
    }
  }

  removeItem(index: number): void {
    const item = this.itemsSignal()[index];
    this.itemsSignal.update(items => items.filter((_, i) => i !== index));
    this.persist();

    if (item?.serverItemId != null) {
      this.mirror(this.server.removeItem(item.serverItemId));
    }
  }

  /**
   * Empties the local cart. The server cart is emptied by the backend itself
   * when an order is placed (OrderPlacer deletes the cart items inside the same
   * transaction), so this is only the local half.
   */
  clear(): void {
    this.itemsSignal.set([]);
    localStorage.removeItem(STORAGE_KEY);
  }

  /**
   * Re-resolves the backend variant id for any line missing one, by looking the
   * product up again and matching on the colour/size the customer chose.
   *
   * Without this, a cart saved before variant ids were captured (or saved while
   * the API was unreachable, so the offline fallback catalogue — which has no
   * variants — supplied the product) is permanently unorderable: it can't
   * mirror to the server, so the quote 422s as "cart empty" and shipping never
   * calculates. The old behaviour was to tell the customer to remove and re-add
   * the items themselves, which is our bookkeeping problem, not theirs.
   *
   * Best-effort: a line that still can't be resolved (product withdrawn, that
   * colour/size gone) is left alone for `unsyncableItems` to surface.
   */
  recoverMissingVariantIds(): Observable<void> {
    const broken = this.itemsSignal().filter(i => i.variantId == null);
    if (!broken.length) return of(void 0);

    const slugs = [...new Set(broken.map(i => i.id))];
    const lookups = slugs.map(slug =>
      this.products.getProduct(slug).pipe(catchError(() => of(undefined))),
    );

    return forkJoin(lookups).pipe(
      tap(products => {
        const norm = (v: string | null | undefined) => (v ?? '').trim().toLowerCase();
        const bySlug = new Map(slugs.map((slug, i) => [slug, products[i]]));

        this.itemsSignal.update(items => items.map(item => {
          if (item.variantId != null) return item;

          const variants = bySlug.get(item.id)?.variants ?? [];
          if (!variants.length) return item;

          // Same progressive fallback the product page uses when adding to
          // cart, so a recovered line resolves to the same variant it would
          // have had originally.
          const byBoth = variants.filter(v =>
            norm(v.colour ?? 'Default') === norm(item.color) && norm(v.size) === norm(item.size));
          const byColour = variants.filter(v => norm(v.colour ?? 'Default') === norm(item.color));
          const bySize = variants.filter(v => norm(v.size) === norm(item.size));
          const pool = byBoth.length ? byBoth : byColour.length ? byColour : bySize.length ? bySize : variants;

          const variant = pool.find(v => v.inStock) ?? pool[0];
          if (!variant) return item;

          // Re-price from the variant too: a cart sitting in localStorage for
          // weeks may be holding a price that has since changed. The server
          // prices the order regardless, so a stale local price would only
          // ever mislead the customer at checkout.
          return { ...item, variantId: variant.id, sku: variant.sku, price: variant.price ?? item.price };
        }));

        this.persist();
      }),
      map(() => void 0),
    );
  }

  /**
   * Makes the backend cart match this one exactly, then returns what the server
   * holds. Checkout calls this before quoting and again before placing the
   * order: anything that never mirrored across (a failed request, an item added
   * while offline) would otherwise be silently missing from the order, and
   * anything stale left server-side would be silently added to it.
   */
  syncToServer(): Observable<ApiCart> {
    return this.server.get().pipe(
      switchMap(remote => {
        const pending = new Map(remote.items.map(i => [i.variant_id, i]));
        const ops: Observable<ApiCart>[] = [];

        for (const item of this.itemsSignal()) {
          if (item.variantId == null) continue;
          const match = pending.get(item.variantId);
          if (!match) {
            ops.push(this.server.addItem(item.variantId, item.quantity));
          } else if (match.quantity !== item.quantity) {
            ops.push(this.server.updateItem(match.id, item.quantity));
          }
          pending.delete(item.variantId);
        }

        // Whatever is left server-side was removed locally (or belongs to an
        // older visit) — drop it so the order matches what the customer sees.
        for (const stale of pending.values()) {
          ops.push(this.server.removeItem(stale.id));
        }

        // Sequential, not parallel: every one of these writes the same cart.
        return ops.length ? concat(...ops).pipe(last()) : of(remote);
      }),
      tap(cart => this.adoptServerIds(cart)),
    );
  }

  /**
   * Call right after a successful login/register. Folds this browser's
   * guest-session server cart into the now-signed-in customer's own server
   * cart (`CartMerger` sums matching-variant quantities server-side, so an
   * existing customer cart from a past visit isn't overwritten, just added
   * to). The local cart is then reconciled *from* that merged result rather
   * than the usual local-pushes-to-server direction `syncToServer()` uses —
   * pushing the pre-login local quantities over the merge result would
   * silently undo the addition the merge just did.
   */
  mergeGuestCartAfterLogin(): void {
    this.server.mergeGuestCart().subscribe({
      next: cart => this.adoptMergedCart(cart),
      // Best-effort: syncToServer() still runs before checkout and will get
      // a correct (if not merged) cart either way.
      error: () => { /* left as-is */ },
    });
  }

  /** Reconciles the local cart to match a just-merged server cart — quantities win from the server, not the local copy. */
  private adoptMergedCart(cart: ApiCart): void {
    const byVariant = new Map((cart.items ?? []).map(i => [i.variant_id, i]));

    this.itemsSignal.update(items => {
      const merged = items.map(item => {
        if (item.variantId == null) return item;
        const match = byVariant.get(item.variantId);
        if (!match) return item;
        byVariant.delete(item.variantId);
        return { ...item, quantity: match.quantity, serverItemId: match.id };
      });

      // Whatever's left existed in the customer's cart before this guest
      // session (e.g. added on another visit) — pull it into the local view
      // too, so it's not invisible until the next full syncToServer().
      const added: CartItem[] = [...byVariant.values()].map(i => ({
        id: i.product.slug,
        name: i.product.name,
        image: '',
        color: i.variant.colour ?? '',
        size: i.variant.size ?? '',
        quantity: i.quantity,
        price: i.variant.price,
        variantId: i.variant_id,
        serverItemId: i.id,
        sku: i.variant.sku,
      }));

      return [...merged, ...added];
    });
    this.persist();
  }

  /** Pull the server cart's item ids back onto the matching local lines. */
  private adoptServerIds(cart: ApiCart): void {
    const byVariant = new Map((cart.items ?? []).map(i => [i.variant_id, i.id]));
    this.itemsSignal.update(items =>
      items.map(item =>
        item.variantId != null && byVariant.has(item.variantId)
          ? { ...item, serverItemId: byVariant.get(item.variantId) }
          : item,
      ),
    );
    this.persist();
  }

  /** Fire-and-forget mirror — failures are recovered by `syncToServer()`. */
  private mirror(call: Observable<ApiCart>): void {
    call.subscribe({
      next: cart => this.adoptServerIds(cart),
      error: () => { /* retried wholesale at checkout */ },
    });
  }

  /** Same line? Match on variant when we have one, else on the visible options. */
  private indexOfMatch(items: CartItem[], item: CartItem): number {
    if (item.variantId != null) {
      return items.findIndex(i => i.variantId === item.variantId);
    }
    return items.findIndex(
      i => i.variantId == null && i.id === item.id && i.color === item.color && i.size === item.size,
    );
  }

  private loadFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.itemsSignal()));
  }
}
