import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { NEW_ARRIVAL_CONTENT } from '../data/content';
import { ALL, DEFAULT_FILTERS, GENDER_OPTIONS, PRICE_RANGES, SORT_OPTIONS } from '../data/filters';
import { getBrandByName } from '../data/brands';
import { brands, products } from '../data/products';
import { useHash } from '../hooks/useHash';
import { parseHash, shopLink, SHOP_PATH } from '../utils/hash';
import { getDiscount } from '../utils/price';
import { countBy, filterProducts, sortProducts, takePerGroup } from '../utils/products';
import { slugify } from '../utils/slugify';
import BrandMark from './brand/BrandMark';
import SelectField from './common/SelectField';
import ProductCard from './product/ProductCard';
import ProductSpotlight from './product/ProductSpotlight';
import QuickView from './product/QuickView';
import CollectionShowcase from './collection/CollectionShowcase';

const { showcase, shop, latest } = NEW_ARRIVAL_CONTENT;

// These lists are derived from the live catalogue (`products` / `brands`), whose
// contents are swapped in from the API at startup (see loadProductsFromApi).
// They MUST be computed during render — not at module scope — or they would
// freeze the bundled fallback data and never reflect the database.
function buildArrivalData() {
  // The catalogue is listed newest first, so the first few products are the
  // latest arrivals across every brand.
  const latestArrivals = products.slice(0, latest.count);
  // The listing shows each brand's newest pieces (capped per brand).
  const newArrivals = takePerGroup(products, 'brand', shop.perBrand);
  const brandCounts = countBy(newArrivals, 'brand');
  const brandTabs = [
    { id: ALL, label: 'All brands', count: newArrivals.length },
    ...brands.map((brand) => ({ id: brand, label: brand, count: brandCounts[brand] })),
  ];
  // "Fresh from": the houses with the most recent arrivals, newest first.
  const freshBrands = takePerGroup(products, 'brand', 1)
    .slice(0, shop.freshCount)
    .map((product) => getBrandByName(product.brand))
    .filter(Boolean);
  const moreBrands = brands.length - freshBrands.length;
  const stats = [
    { label: 'Pieces', value: newArrivals.length },
    { label: 'Houses', value: brands.length },
    { label: 'Save up to', value: newArrivals.length ? `${Math.max(...newArrivals.map(getDiscount))}%` : '—', accent: true },
  ];
  return { latestArrivals, newArrivals, brandTabs, freshBrands, moreBrands, stats };
}

function ArrivalShowcase() {
  return (
    <section className="arrival-showcase" aria-labelledby="showcase-title">
      <video className="arrival-showcase-video" autoPlay muted loop playsInline aria-label={showcase.videoLabel}>
        <source src={showcase.videoSrc} type="video/mp4" />
      </video>
      <div className="arrival-showcase-overlay" />
      <div className="arrival-showcase-copy">
        <p className="eyebrow" data-reveal style={{ '--d': 0 }}>{showcase.eyebrow}</p>
        <h1 id="showcase-title" data-reveal style={{ '--d': 1 }}>{showcase.titleLead}<br /><span>{showcase.titleAccent}</span></h1>
        <p data-reveal style={{ '--d': 2 }}>{showcase.tagline}</p>
      </div>
    </section>
  );
}

// "#new?brand=timex&gender=men" -> filters, or null when the link carries no filters.
const filtersFromHash = (hash) => {
  const { params } = parseHash(hash);
  const brandSlug = params.get('brand');          
  const gender = params.get('gender');
  if (!brandSlug && !gender) return null;

  return {
    ...DEFAULT_FILTERS,
    brand: brands.find((brand) => slugify(brand) === brandSlug) || ALL,
    gender: GENDER_OPTIONS.some((option) => option.id === gender) ? gender : ALL,
  };
};

function NewArrival() {
  const { bag } = useShop();
  const location = useHash();
  const shopRef = useRef(null);
  const brandTabsRef = useRef(null);
  const [filters, setFilters] = useState(() => filtersFromHash(location.hash) || DEFAULT_FILTERS);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Derived from the live catalogue on every render (see buildArrivalData).
  const { latestArrivals, newArrivals, brandTabs, freshBrands, moreBrands, stats } = useMemo(
    () => buildArrivalData(),
    [],
  );

  // The home page shows only the latest arrivals; "#new" (and its filter links) shows the full listing.
  const isFullListing = parseHash(location.hash).path === SHOP_PATH;
  const wasFullListing = useRef(isFullListing);

  // "View all" opens the full listing in place, so bring the products into view.
  useEffect(() => {
    if (isFullListing && !wasFullListing.current) {
      shopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
    wasFullListing.current = isFullListing;
  }, [isFullListing]);

  // Let a plain vertical mouse wheel scroll the brand tabs sideways, so every
  // brand is reachable on desktop (not just by touch swipe or shift-wheel).
  useEffect(() => {
    const el = brandTabsRef.current;
    if (!el) return undefined;
    const onWheel = (event) => {
      if (event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      const atStart = el.scrollLeft <= 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isFullListing]);

  // Menu links such as "#new?brand=timex" set the filters and scroll to the products.
  useEffect(() => {
    const linkedFilters = filtersFromHash(location.hash);
    if (!linkedFilters) return;
    setFilters(linkedFilters);
    shopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [location]);

  // Once the shopper changes filters by hand, drop the link's query so the same
  // menu link works again next time.
  const updateFilters = (next) => {
    setFilters(next);
    if (window.location.hash.includes('?')) window.history.replaceState(null, '', SHOP_PATH);
  };
  const setFilter = (key) => (value) => updateFilters({ ...filters, [key]: value });
  const isFiltered = Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== DEFAULT_FILTERS[key]);

  const visibleProducts = useMemo(
    () => sortProducts(filterProducts(newArrivals, filters), filters.sortBy),
    [filters],
  );
  // The first match is featured as the large spotlight; the rest fill the grid
  // below it as normal cards.
  const [spotlight, ...gridProducts] = visibleProducts;

  return (
    <div className="new-arrival-page">
      <ArrivalShowcase />

      <section className="na-shop" aria-labelledby="shop-arrivals-title" ref={shopRef}>
        <header className="na-head">
          <div className="na-head-copy">
            <p className="eyebrow" data-reveal style={{ '--d': 0 }}>{shop.eyebrow}</p>
            <h1 id="shop-arrivals-title" data-reveal style={{ '--d': 1 }}>{shop.titleLead} <em>{shop.titleAccent}</em></h1>
            <p className="na-head-intro" data-reveal style={{ '--d': 2 }}>{shop.intro}</p>
          </div>
          <aside className="na-ledger" aria-label={shop.ledgerLabel}>
            <span className="na-ledger-jewel" aria-hidden="true">✦</span>
            <div className="na-ledger-label">
              <p>{shop.freshLabel}</p>
              {moreBrands > 0 && <p className="na-ledger-more"><strong>+{moreBrands}</strong> {shop.moreLabel}</p>}
            </div>
            <ul className="na-ledger-brands">
              {freshBrands.map((brand) => (
                <li key={brand.slug}>
                  <a href={shopLink({ brand: brand.slug })} aria-label={`New arrivals from ${brand.name}`}>
                    <BrandMark brand={brand} size="sm" />
                  </a>
                </li>
              ))}
            </ul>
            <dl className="na-ledger-stats">
              {stats.map((stat) => (
                <div className={stat.accent ? 'is-accent' : ''} key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </header>

        {isFullListing ? (
          <>
            <div className="na-toolbar">
              <div className="na-brand-tabs" role="group" aria-label="Shop new arrivals by brand" ref={brandTabsRef}>
                {brandTabs.map((tab) => (
                  <button
                    className={filters.brand === tab.id ? 'is-active' : ''}
                    type="button"
                    key={tab.id}
                    aria-pressed={filters.brand === tab.id}
                    onClick={() => setFilter('brand')(tab.id)}
                  >
                    {tab.label}<sup>{tab.count}</sup>
                  </button>
                ))}
              </div>
              <div className="na-toolbar-controls">
                <SelectField label="For" value={filters.gender} options={GENDER_OPTIONS} onChange={setFilter('gender')} />
                <SelectField label="Price range" value={filters.priceRange} options={PRICE_RANGES} onChange={setFilter('priceRange')} />
                <SelectField label="Sort by" value={filters.sortBy} options={SORT_OPTIONS} onChange={setFilter('sortBy')} />
              </div>
            </div>

            <div className="na-results">
              <div className="na-results-left">
                <span aria-live="polite">Showing {visibleProducts.length} of {newArrivals.length} pieces</span>
                {isFiltered && (
                  <button className="na-reset" type="button" onClick={() => updateFilters(DEFAULT_FILTERS)}>
                    Clear filters <X size={14} />
                  </button>
                )}
              </div>
              {bag.length > 0 && (
                <span className="bag-status">
                  <Check size={15} /> {bag.length} {bag.length === 1 ? 'piece' : 'pieces'} in bag
                </span>
              )}
            </div>

            {spotlight && <ProductSpotlight product={spotlight} badge={shop.spotlightBadge} onQuickView={setQuickViewProduct} />}

            <div className="na-grid">
              {gridProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} position={index + 2} onQuickView={setQuickViewProduct} />
              ))}
            </div>

            {visibleProducts.length === 0 && <p className="empty-arrivals">{shop.emptyMessage}</p>}
          </>
        ) : (
          <>
            {latestArrivals.length > 0 ? (
              <div className="na-grid na-latest">
                {latestArrivals.map((product, index) => (
                  <ProductCard key={product.id} product={product} position={index + 1} onQuickView={setQuickViewProduct} />
                ))}
              </div>
            ) : (
              <p className="empty-arrivals">{latest.emptyMessage}</p>
            )}
            <div className="na-view-all">
              <a className="gold-button" href={SHOP_PATH}>{latest.viewAllLabel} <span>→</span></a>
            </div>
          </>
        )}
      </section>

      {!isFullListing && <CollectionShowcase />}

      {quickViewProduct && (
        <QuickView product={quickViewProduct} label="New arrival" onClose={() => setQuickViewProduct(null)} />
      )}
    </div>
  );
}

export default NewArrival;
  