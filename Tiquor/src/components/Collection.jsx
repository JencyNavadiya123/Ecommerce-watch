import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { useHash } from '../hooks/useHash';
import { parseHash, SHOP_PATH, COLLECTION_PATH, collectionLink } from '../utils/hash';
import { formatPrice } from '../utils/price';
import { sortProducts } from '../utils/products';
import { SORT_OPTIONS } from '../data/filters';
import { fetchCollections, productsInCollection, resolveCollectionImage } from '../data/collections';
import SelectField from './common/SelectField';
import ProductCard from './product/ProductCard';
import QuickView from './product/QuickView';
import WatchShowcase from './showcase/WatchShowcase';

const COLLAGE_POSITIONS = ['is-left', 'is-center', 'is-right'];
const COLLECTION_SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  ...SORT_OPTIONS.filter((option) => option.compare),
];

// Dynamic, admin-managed collection page: "#collection?slug=wedding".
// Pulls categories from the API and the catalogue (already loaded) filtered by slug.
function Collection() {
  const { hash } = useHash();
  const slug = parseHash(hash).params.get('slug');
  const shopRef = useRef(null);
  const [collections, setCollections] = useState(null); // null = loading
  const [sortBy, setSortBy] = useState(COLLECTION_SORT_OPTIONS[0].id);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => { fetchCollections().then(setCollections); }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); setSortBy(COLLECTION_SORT_OPTIONS[0].id); }, [slug]);

  const collection = collections?.find((c) => c.slug === slug) || null;
  const items = useMemo(() => productsInCollection(slug), [slug, collections]);
  const visible = useMemo(() => sortProducts(items, sortBy), [items, sortBy]);

  if (collections === null) {
    return <div className="na-shop"><p className="ad-muted" style={{ padding: 60, textAlign: 'center' }}>Loading collection…</p></div>;
  }

  if (!collection) {
    return (
      <div className="na-shop">
        <div className="brand-empty">
          <h1>Collection not found</h1>
          <p>This collection may have been renamed or removed. Explore the full catalogue instead.</p>
          <a className="gold-button" href={SHOP_PATH}>Browse all watches</a>
        </div>
      </div>
    );
  }

  const others = collections.filter((c) => (c.productCount ?? 0) > 0);
  const brandCount = new Set(items.map((p) => p.brand)).size;
  const stats = [
    { label: 'Pieces', value: items.length },
    { label: 'Brands', value: brandCount },
    ...(items.length ? [{ label: 'From', value: formatPrice(Math.min(...items.map((p) => p.price))) }] : []),
  ];
  const showcase = items.slice(0, 3);

  return (
    <div className="category-page">
      {others.length > 1 && (
        <div className="ch-toolbar">
          <nav className="ch-tabs" aria-label="Collections">
            <div className="ch-tab-group">
              <span className="ch-label">Collections</span>
              <div className="ch-chips">
                {others.map((c) => (
                  <a
                    className={`ch-chip ${c.slug === collection.slug ? 'is-active' : ''}`}
                    href={collectionLink(c.slug)}
                    key={c.slug}
                    aria-current={c.slug === collection.slug ? 'page' : undefined}
                  >
                    {c.name}
                    <span className="ch-chip-count">{c.productCount ?? 0}</span>
                  </a>
                ))}
              </div>
            </div>
          </nav>
        </div>
      )}

      <section className="bh ch" aria-labelledby="collection-title">
        <span className="bh-watermark" aria-hidden="true">{collection.name}</span>
        <div className="bh-inner">
          <div className="bh-copy">
            <a className="brand-crumb" href={SHOP_PATH}><ArrowLeft size={15} strokeWidth={1.5} /> All watches</a>
            <p className="eyebrow bh-reveal" style={{ '--d': 1 }}>Collection</p>
            <h1 id="collection-title" className="bh-reveal" style={{ '--d': 2 }}>
              The <em>{collection.name}</em>
            </h1>
            <p className="bh-tagline bh-reveal" style={{ '--d': 3 }}>
              {collection.description || `A curated edit of ${collection.name.toLowerCase()} timepieces from the house.`}
            </p>
            <dl className="bh-facts bh-reveal" style={{ '--d': 4 }}>
              {stats.map((stat) => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
            </dl>
            {items.length > 0 && (
              <button
                className="gold-button bh-cta bh-reveal"
                style={{ '--d': 5 }}
                type="button"
                onClick={() => shopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })}
              >
                Explore the pieces <ArrowDown size={16} strokeWidth={1.5} />
              </button>
            )}
          </div>

          {showcase.length > 0 && (
            <div className="bx-collage ch-collage">
              {showcase.map((product, index) => (
                <button
                  className={`bx-collage-item ${COLLAGE_POSITIONS[index]}`}
                  type="button"
                  key={product.id}
                  aria-label={`Quick view: ${product.name}`}
                  onClick={() => setQuickViewProduct(product)}
                >
                  <span className="bx-collage-float" style={{ '--d': index }}>
                    <WatchShowcase image={product.image} alt={product.name} fit={product.fit} size="mini" shape="arch" />
                    <span className="bx-collage-name">{product.brand}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="na-shop ch-shop" aria-label={collection.name} ref={shopRef}>
        <div className="ch-results">
          <span aria-live="polite">Showing {visible.length} {visible.length === 1 ? 'piece' : 'pieces'}</span>
          {visible.length > 0 && (
            <div className="ch-sort">
              <span className="ch-label" aria-hidden="true">Sort</span>
              <SelectField label="Sort by" value={sortBy} options={COLLECTION_SORT_OPTIONS} onChange={setSortBy} />
            </div>
          )}
        </div>

        {visible.length > 0 ? (
          <div className="na-grid category-grid" key={collection.slug}>
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} position={index + 1} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        ) : (
          <div className="brand-empty">
            <p>No watches are assigned to this collection yet. Tag products with “{collection.name}” in the admin panel and they’ll appear here.</p>
          </div>
        )}
      </section>

      {quickViewProduct && (
        <QuickView product={quickViewProduct} label={collection.name} onClose={() => setQuickViewProduct(null)} />
      )}
    </div>
  );
}

export default Collection;
