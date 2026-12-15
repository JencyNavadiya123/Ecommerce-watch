import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getBrandByName } from '../../data/brands';
import { getCategoryHref } from '../../data/categories';
import { products } from '../../data/products';
import { brandLink, SHOP_PATH } from '../../utils/hash';
import { takePerGroup } from '../../utils/products';
import WatchShowcase from '../showcase/WatchShowcase';

const CARD_POSITIONS = ['is-left', 'is-center', 'is-right'];

/**
 * Closing invitation for the "Our story" page: a navy caseback panel with the call to
 * action and occasion shortcuts, beside a fanned trio of the three newest watches —
 * bigger arch cards, gently floating over faint concentric guide rings, with level labels.
 * content: ABOUT_CONTENT.closing
 */
function StoryClosing({ content }) {
  const podiumRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  // The newest piece from each of the three most recent houses, read from the
  // live catalogue on render (products are listed newest first).
  const newest = useMemo(() => takePerGroup(products, 'brand', 1).slice(0, 3), []);

  // Play the watches' entrance once, when the showcase scrolls into view.
  useEffect(() => {
    const element = podiumRef.current;
    if (!element || !('IntersectionObserver' in window)) {
      setRevealed(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: '-12% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const moments = content.moments
    .map((moment) => ({ ...moment, href: getCategoryHref(moment.gender, moment.category) }))
    .filter((moment) => moment.href);

  return (
    <section className="story-closing" aria-labelledby="story-closing-title">
      <div className="story-closing-panel">
        <div className="story-closing-copy">
          <p className="eyebrow">{content.eyebrow}</p>
          <h2 id="story-closing-title">
            {content.titleLead} <em>{content.titleAccent}</em>
          </h2>
          <p className="story-closing-intro">{content.intro}</p>
          <div className="story-actions">
            <a className="gold-button" href={SHOP_PATH}>{content.primaryCta} <span>→</span></a>
            <a className="story-text-link" href={brandLink()}>
              {content.secondaryCta} <ArrowUpRight size={15} strokeWidth={1.5} />
            </a>
          </div>
        </div>

        {newest.length > 0 && (
          <div className="story-closing-visual">
            <div className={`podium ${revealed ? 'is-revealed' : ''}`} ref={podiumRef}>
              <span className="podium-rings" aria-hidden="true" />
              <span className="podium-glow" aria-hidden="true" />

              <div className="podium-stage">
                {newest.map((product, index) => (
                  <a
                    className={`podium-item ${CARD_POSITIONS[index]}`}
                    href={brandLink(getBrandByName(product.brand)?.slug)}
                    key={product.id}
                    aria-label={`${product.name}, from the ${product.brand} collection`}
                  >
                    <span className="podium-float">
                      <WatchShowcase image={product.image} alt={product.name} fit={product.fit} size="mini" shape="arch" />
                    </span>
                    <span className="podium-name">{product.brand}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {moments.length > 0 && (
          <nav className="story-moments" aria-label={content.momentsLabel}>
            <p>{content.momentsLabel}</p>
            <ul>
              {moments.map((moment) => (
                <li key={moment.label}>
                  <a href={moment.href}>
                    <span>{moment.label}</span>
                    <small>{moment.category}</small>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}

export default StoryClosing;
