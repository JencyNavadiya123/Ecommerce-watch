import { useEffect, useRef } from 'react';
import Announcement from './Announcement';
import Header from './Header';
import Footer from './Footer';
import { useHash } from '../../hooks/useHash';

function CommonLayout({ children }) {
  const topbarRef = useRef(null);
  const { hash } = useHash();

  // Publish the sticky topbar's live height as --topbar-h so in-page sticky
  // toolbars can pin just below it (stays correct across breakpoints and resize).
  useEffect(() => {
    const topbar = topbarRef.current;
    if (!topbar) return undefined;
    const setHeight = () => {
      document.documentElement.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
    };
    setHeight();
    const observer = new ResizeObserver(setHeight);
    observer.observe(topbar);
    return () => observer.disconnect();
  }, []);

  // One global scroll-reveal observer for every [data-reveal] element. It picks
  // up elements present now AND any added later (e.g. product cards that render
  // when the shopper filters), so nothing is ever left stuck at opacity 0.
  // Each element is revealed once, then unobserved.
  useEffect(() => {
    const revealAll = (nodes) => nodes.forEach((el) => el.classList.add('reveal-in'));
    const pending = () => document.querySelectorAll('[data-reveal]:not(.reveal-in)');

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      revealAll(pending());
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    const observePending = () => pending().forEach((el) => observer.observe(el));
    observePending();

    // Re-scan when new [data-reveal] nodes are inserted (filtering, dynamic grids).
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(observePending);
    });
    const root = document.querySelector('.page-main');
    if (root) mutations.observe(root, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
    };
  }, [hash]);

  return (
    <div className="app-shell">
      {/* Announcement + header travel together and stay pinned to the top while scrolling. */}
      <div className="app-topbar" ref={topbarRef}>
        <Announcement />
        <Header />
      </div>
      {/* Keyed by route so each page gently fades in on navigation. */}
      <main className="page-main" key={hash}>{children}</main>
      <Footer />
    </div>
  );
}

export default CommonLayout;
