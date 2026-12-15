import { useEffect } from 'react';

/**
 * Site-wide scroll motion, mounted once in the layout.
 *
 * - [data-reveal] (values: up, fade, wipe, words, rule, left) gets a data-in attribute the first time it scrolls into
 *   view. Elements added later (lazy pages, loaded data) are picked up by a MutationObserver.
 *   Optional data-delay="120" staggers it, in ms.
 * - [data-parallax="0.15"] drifts at that fraction of the scroll speed relative to the viewport centre.
 * - --scroll-progress (0–1) on <html> drives the reading-progress bar.
 *
 * Nothing is hidden unless <html> has the `motion` class, which is only added when the visitor has not
 * asked for reduced motion. So with JS off or reduced motion on, every element simply shows.
 */
export function useScrollMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches || !('IntersectionObserver' in window)) return undefined;
    root.classList.add('motion');

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target;
          if (el.dataset.delay) el.style.setProperty('--d', el.dataset.delay);
          el.setAttribute('data-in', '');
          io.unobserve(el);
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );

    const watch = (scope) => {
      if (!(scope instanceof Element)) return;
      if (scope.matches('[data-reveal]:not([data-in])')) io.observe(scope);
      scope.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => io.observe(el));
    };
    watch(document.body);
    const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(watch)));
    mo.observe(document.body, { childList: true, subtree: true });

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const max = root.scrollHeight - window.innerHeight;
        root.style.setProperty('--scroll-progress', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
        const mid = window.innerHeight / 2;
        document.querySelectorAll('[data-parallax]').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
          const speed = Number(el.dataset.parallax) || 0.1;
          el.style.setProperty('--py', `${((r.top + r.height / 2 - mid) * -speed).toFixed(1)}px`);
        });
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      root.classList.remove('motion');
    };
  }, []);
}
