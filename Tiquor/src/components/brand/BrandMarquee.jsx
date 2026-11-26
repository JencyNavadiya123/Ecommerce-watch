import { ArrowUpRight } from 'lucide-react';
import BrandMark from './BrandMark';

/**
 * Continuously auto-scrolling row of brand logo cards. The set is duplicated
 * so the CSS marquee loops seamlessly; the duplicates are hidden from assistive
 * tech and keyboard focus, and the animation pauses on hover / respects
 * prefers-reduced-motion (handled in CSS).
 */
function BrandMarquee({ brands, title, allHref, allLabel = 'All brands' }) {
  // Four copies keep the track wider than the viewport on large screens, so the
  // translateX(-50%) loop never reveals a gap.
  const copies = 4;

  if (!brands.length) return null;

  return (
    <nav className="bm" aria-label={title}>
      <div className="bm-head">
        <h2>{title}</h2>
        {allHref && <a className="brand-link" href={allHref}>{allLabel} <ArrowUpRight size={15} strokeWidth={1.5} /></a>}
      </div>
      <div className="bm-viewport">
        <div className="bm-track">
          {Array.from({ length: copies }, (_, copy) => (
            <div className="bm-set" aria-hidden={copy > 0 || undefined} key={copy}>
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
