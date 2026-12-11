import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchCollections, resolveCollectionImage } from '../../data/collections';
import { collectionLink } from '../../utils/hash';

// "Shop by collection" — a premium grid of the admin-managed collections
// (MongoDB categories) that have at least one product. Renders nothing when
// there are no such collections, so it stays invisible until you create one.
function CollectionShowcase() {
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    let alive = true;
    fetchCollections().then((rows) => {
      if (alive) setCollections(rows.filter((c) => (c.productCount ?? 0) > 0));
    });
    return () => { alive = false; };
  }, []);

  if (collections.length === 0) return null;

  return (
    <section className="col-showcase" aria-labelledby="col-showcase-title">
      <header className="col-showcase-head">
        <p className="eyebrow" data-reveal style={{ '--d': 0 }}>Curated edits</p>
        <h2 id="col-showcase-title" data-reveal style={{ '--d': 1 }}>Shop by <em>collection</em></h2>
        <p className="col-showcase-intro" data-reveal style={{ '--d': 2 }}>
          Explore our houses by occasion and mood — hand-picked timepieces grouped into signature collections.
        </p>
      </header>

      <div className="col-grid">
        {collections.map((c, i) => {
          const img = resolveCollectionImage(c.image);
          return (
            <a className="col-card" href={collectionLink(c.slug)} key={c.slug} style={{ '--d': i }}>
              <span className="col-card-media">
                {img
                  ? <img src={img} alt={c.name} loading="lazy" />
                  : <span className="col-card-media-empty" aria-hidden="true" />}
                <span className="col-card-count">{c.productCount} {c.productCount === 1 ? 'piece' : 'pieces'}</span>
              </span>
              <span className="col-card-body">
                <strong className="col-card-name">{c.name}</strong>
                {c.description && <span className="col-card-desc">{c.description}</span>}
                <span className="col-card-cta">Explore <ArrowRight size={15} strokeWidth={1.8} /></span>
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export default CollectionShowcase;
