import { useEffect } from 'react';
import { fullTitle } from '../config/seo.js';

export function useDocumentTitle(title) {
  useEffect(() => {
    const t = fullTitle(title);
    document.title = t;
    // Link previews (WhatsApp, X, LinkedIn) read these.
    document.head.querySelector('meta[property="og:title"]')?.setAttribute('content', t);
    document.head.querySelector('meta[name="twitter:title"]')?.setAttribute('content', t);
  }, [title]);
}
