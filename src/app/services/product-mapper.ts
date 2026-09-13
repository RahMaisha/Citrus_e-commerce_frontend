import { Product, ProductColor, ProductVariant } from '../models/product.model';
import { ApiProduct, ApiProductImage, ApiProductVariant } from './api-shapes';
import { FALLBACK_PRODUCTS } from './fallback-data';

// Cheap deterministic pseudo-hex from the colour name so the swatch dots have
// something to render — backend has no colour hex column. Named-colour lookups
// hit CSS's built-in list first, then fall back to a hashed pastel.
const NAMED_HEX: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#e02424', pink: '#ffc0cb',
  'hot pink': '#ff69b4', orange: '#ffa500', yellow: '#ffff00', green: '#008000',
  blue: '#1e90ff', 'peacock blue': '#1f75fe', navy: '#0a1a4a', gold: '#d4af37',
  golden: '#d4af37', silver: '#c0c0c0', maroon: '#800000', meron: '#800000',
  copper: '#b87333', olive: '#808000', 'light olive': '#a0a03d', ash: '#b2beb5',
  purple: '#663399', 'light purple': '#b19cd9', 'deep purple': '#4b0082',
  lavender: '#e6e6fa', 'paste': '#f8ebdd', 'pinkish multi': '#f6b8c8',
};

function colourToHex(name: string | null | undefined): string {
  if (!name) return '#7a4533';
  const key = name.trim().toLowerCase();
  if (NAMED_HEX[key]) return NAMED_HEX[key];
  // Deterministic pastel from name hash.
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) & 0xffffff;
  return '#' + h.toString(16).padStart(6, '0');
}

function primaryDepartment(p: ApiProduct): { name?: string; slug?: string; sub?: string } {
  const tags = p.tags ?? [];
  const dept = tags.find(t => t.group?.code === 'department');
  const sub  = tags.find(t => t.group?.code === 'product_type' || t.group?.code === 'subcategory');
  return { name: dept?.name, slug: dept?.slug, sub: sub?.slug };
}

/** Group variants by colour, choosing images that belong to the variant (or the
 *  product's primary image as fallback). */
function buildColors(variants: ApiProductVariant[], images: ApiProductImage[], slug: string): ProductColor[] {
  const primary = images.find(i => i.isPrimary)?.url;
  const byColour = new Map<string, { hex: string; variantIds: Set<number> }>();

  for (const v of variants) {
    const key = (v.colour ?? 'Default').trim();
    if (!byColour.has(key)) {
      byColour.set(key, { hex: colourToHex(v.colour), variantIds: new Set() });
    }
    byColour.get(key)!.variantIds.add(v.id);
  }

  if (byColour.size === 0) {
    // No variants — synthesise a single colour bucket so the gallery still renders.
    const list = images.length ? images.map(i => i.url) : (primary ? [primary] : []);
    return [{
      name: 'Default',
      hex: '#7a4533',
      images: list.length ? list : localImagesFor(slug, 'Default'),
    }];
  }

  return [...byColour.entries()].map(([name, { hex, variantIds }]) => {
    // Colour first, then the legacy per-variant pin. The admin assigns by
    // colour now (one photo covers every size), but images pinned to a
    // single variant before that still belong to this gallery.
    const key = name.trim().toLowerCase();
    const own = images
      .filter(i =>
        (i.colour != null && i.colour.trim().toLowerCase() === key) ||
        (i.variantId != null && variantIds.has(i.variantId)))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map(i => i.url);
    // Product-level: no colour AND no variant pin. An image belonging to a
    // different colour must not leak in here as a fallback.
    const untagged = images.filter(i => i.colour == null && i.variantId == null).map(i => i.url);
    const list = own.length ? own : (untagged.length ? untagged : (primary ? [primary] : []));
    // Nothing from the backend for this colour — use the bundled artwork.
    return { name, hex, images: list.length ? list : localImagesFor(slug, name) };
  });
}

/**
 * Local imagery for a product the backend has no images for.
 *
 * Every product in the live catalogue currently comes back with `images: []`,
 * which would render blank tiles and an empty gallery. Rather than ship holes,
 * fall back to the artwork bundled with the frontend, matched on slug (the
 * bundled ids are upper-case, e.g. NBH-S001, while API slugs are lower-case).
 * Any product whose images the admin later uploads takes precedence
 * automatically — this only ever fills a gap, it never overrides the API.
 */
function localImagesFor(slug: string, colourName: string): string[] {
  const local = FALLBACK_PRODUCTS.find(p => p.id.toLowerCase() === slug.toLowerCase());
  if (!local?.colors?.length) return [];

  const key = colourName.trim().toLowerCase();
  const sameColour = local.colors.find(c => c.name.trim().toLowerCase() === key);
  return (sameColour ?? local.colors[0]).images ?? [];
}

/**
 * Gallery image for a product tile — index 0 is the primary, 1 the hover swap.
 * Returns undefined when the product has no image at that slot.
 *
 * Lives here rather than inline in the templates on purpose. As a template
 * expression (`product.colors[0]?.images?.[0]`) the `?.` was both a compiler
 * warning (NG8107 — the declared type says `colors` is always an array, so the
 * guard reads as redundant) and, when the type turned out to be wrong at
 * runtime, the source of a crash: unmapped API data has no `colors` at all, so
 * `colors[0]` threw inside change detection. Keeping the access in TypeScript
 * silences the warning without giving up the guard.
 */
export function productTileImage(p: Product, index = 0): string | undefined {
  return p.colors?.[0]?.images?.[index];
}

export function mapApiProduct(p: ApiProduct): Product {
  const { name: catName, slug: catSlug, sub: subSlug } = primaryDepartment(p);
  const variants = p.variants ?? [];
  const sizes = [...new Set(variants.map(v => v.size).filter((s): s is string => !!s))];
  const inStockCount = variants.filter(v => v.inStock).length;
  // `price`/`priceMax` come back null for a product with no priced variants.
  const variantPrices = variants.map(v => v.price).filter(n => typeof n === 'number');
  const price = p.price ?? (variantPrices.length ? Math.min(...variantPrices) : 0);
  // Only variants with an actual `priceSale` are genuinely discounted — a
  // variant's `priceOriginal` is just its own regular price, so folding all
  // of them (or priceMax) into this would turn ordinary price variation
  // across colours/sizes into a fabricated "was" price and discount %.
  const saleVariants = variants.filter(v => v.priceSale != null);
  const priceOriginal = saleVariants.length ? Math.max(price, ...saleVariants.map(v => v.priceOriginal)) : price;

  return {
    id: p.slug,                              // routes/lookups keyed on backend slug
    db_id: p.db_id,
    name: p.name,
    category: catName ?? (p.productType ?? ''),
    category_slug: catSlug,
    subcategory_slug: subSlug,
    price,
    originalPrice: priceOriginal || price,
    rating: p.rating ?? 0,
    reviews: p.reviews ?? 0,
    description: p.description ?? '',
    sizes: sizes.length ? sizes : ['Free Size'],
    colors: buildColors(variants, p.images ?? [], p.slug),
    variants: variants.map((v): ProductVariant => ({
      id: v.id,
      sku: v.sku,
      colour: v.colour,
      size: v.size,
      material: v.material,
      pattern: v.pattern,
      price: v.price,
      priceOriginal: v.priceOriginal,
      inStock: v.inStock,
    })),
    features: p.features ?? [],
    inStock: inStockCount || (p.inStock ? 1 : 0),
  };
}
