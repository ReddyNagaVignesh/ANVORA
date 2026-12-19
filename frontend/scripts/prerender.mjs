// After the build, writes a copy of index.html for each public page (dist/explore/index.html and so on)
// with that page's own title, description and address already in it. Google, WhatsApp and other link
// previews then see the right words before any JavaScript runs. The page itself still loads the same app.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES, SITE_URL, fullTitle, clip } from '../src/config/seo.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const base = readFileSync(`${dist}index.html`, 'utf8');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function swap(html, re, value, label) {
  if (!re.test(html)) throw new Error(`prerender: ${label} not found in index.html`);
  return html.replace(re, value);
}

for (const page of PAGES) {
  if (page.path === '/') continue;
  const title = attr(fullTitle(page.title));
  const description = attr(clip(page.description));
  const url = `${SITE_URL}${page.path}`;
  let html = base;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`, 'title');
  html = swap(html, /(<meta name="description" content=")[^"]*"/, `$1${description}"`, 'description');
  html = swap(html, /(<meta property="og:description" content=")[^"]*"/, `$1${description}"`, 'og:description');
  html = swap(html, /(<meta name="twitter:description" content=")[^"]*"/, `$1${description}"`, 'twitter:description');
  html = swap(html, /(<meta property="og:title" content=")[^"]*"/, `$1${title}"`, 'og:title');
  html = swap(html, /(<meta name="twitter:title" content=")[^"]*"/, `$1${title}"`, 'twitter:title');
  html = swap(html, /(<meta property="og:url" content=")[^"]*"/, `$1${url}"`, 'og:url');
  html = swap(html, /(<link rel="canonical" href=")[^"]*"/, `$1${url}"`, 'canonical');
  html = html.replace(/\s*<script type="application\/ld\+json">[^<]*<\/script>/, '');
  mkdirSync(`${dist}${page.path.slice(1)}`, { recursive: true });
  writeFileSync(`${dist}${page.path.slice(1)}/index.html`, html);
}
console.log(`prerender: wrote ${PAGES.length - 1} page heads`);
