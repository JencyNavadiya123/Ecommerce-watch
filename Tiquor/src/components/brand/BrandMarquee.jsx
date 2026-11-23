import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import BrandMark from './BrandMark';

/**
 * Static row of brand logo cards.
 */
function BrandMarquee({ brands, title, allHref, allLabel = 'All brands' }) {
  const viewportRef = useRef(null);
  const setRef = useRef(null);
  const copies = 1;

  if (!brands.length) return null;

  return (
    <nav className="bm is-static" aria-label={title}>
      <div className="bm-head">
        <h2>{title}</h2>
        {allHref && <a className="brand-link" href={allHref}>{allLabel} <ArrowUpRight size={15} strokeWidth={1.5} /></a>}
      </div>
      <div
        ref={viewportRef}
        className="bm-viewport"
      >
        <div className="bm-track">
          {Array.from({ length: copies }, (_, copy) => (
            <div className="bm-set" ref={copy === 0 ? setRef : undefined} aria-hidden={copy > 0 || undefined} key={copy}>
              {brands.map((brand) => (
                <a
                  className="bm-item"
                  href={brand.href}
                  key={brand.slug}
                  tabIndex={copy > 0 ? -1 : undefined}
                  draggable={false}
                >
                  <BrandMark brand={brand} />
                  <span>{brand.name}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default BrandMarquee;
