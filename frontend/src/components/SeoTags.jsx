import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SITE_URL, DEFAULT_DESCRIPTION, PAGES, DESTINATION_PAGES, isPrivatePath, clip,
} from '../config/seo.js';

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Keeps the page description, official address and search-engine hints in step with the page shown. Renders nothing. */
export default function SeoTags() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const page = PAGES.find((p) => p.path === path);
    const destPage = DESTINATION_PAGES[path];
    const slug = destPage ? new URLSearchParams(search).get('destination') : null;
    let cancelled = false;

    function apply(dest) {
      if (cancelled) return;
      const description = clip(dest ? destPage.description(dest) : page?.description || DEFAULT_DESCRIPTION);
      const url = `${SITE_URL}${path}${dest ? `?destination=${dest.slug}` : ''}`;
      const indexable = Boolean(page) && !isPrivatePath(path);
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
      setMeta('property', 'og:url', url);
      setMeta('name', 'robots', indexable ? 'index, follow' : 'noindex, follow');
      setCanonical(url);
    }

    apply(null);
    // The destination facts load only on destination pages, so other pages stay as light as before.
    if (slug) {
      import('../generated/seoDestinations.js')
        .then(({ SEO_DESTINATIONS }) => {
          const dest = SEO_DESTINATIONS.find((d) => d.slug === slug);
          if (dest) apply(dest);
        })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [pathname, search]);

  return null;
}
