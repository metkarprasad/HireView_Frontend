import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const resetScrollPositions = () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

  if (document.documentElement) {
    document.documentElement.scrollTop = 0;
    document.documentElement.scrollLeft = 0;
  }

  if (document.body) {
    document.body.scrollTop = 0;
    document.body.scrollLeft = 0;
  }

  const containers = document.querySelectorAll(
    '#root, main, [data-scroll-container="true"]'
  );
  containers.forEach((el) => {
    if (el.scrollTop !== 0) el.scrollTop = 0;
    if (el.scrollLeft !== 0) el.scrollLeft = 0;
  });
};

/**
 * Global route scroll manager.
 * Resets window, document, and persistent layout scroll containers to (0, 0)
 * on every route navigation (push, replace, dynamic param change, and back/forward).
 */
const ScrollToTop = () => {
  const { pathname, search, key } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      const previous = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = previous;
      };
    }
    return undefined;
  }, []);

  useLayoutEffect(() => {
    resetScrollPositions();

    // Re-apply on the next animation frame so lazy-loaded Suspense boundaries
    // or layout updates after navigation cannot retain a stale scroll offset.
    const rafId = window.requestAnimationFrame(() => {
      resetScrollPositions();
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, search, key]);

  return null;
};

export default ScrollToTop;
