import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';

export { ROUTES } from './routes.js';
export { listRoute, postRoute, pageCount, card } from './lib/blog-data.js';

const ORIGIN = 'https://thevatconsultant.com';

export function render(path = '/', data = null) {
  return renderToString(<StrictMode><App path={path} data={data} /></StrictMode>);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON that is safe inside a <script> element
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
// Replace one tag in the template, and fail loudly if it is not there.
const swap = (html, re, value) => {
  if (!re.test(html)) throw new Error('page: template has no match for ' + re);
  return html.replace(re, () => value);
};

// The full HTML of one page. `template` is the built index.html with its
// <!--app--> placeholder; `r` is { path, title, description, data?, image?, article? }.
export function page(template, r) {
  const url = ORIGIN + r.path;
  let html = template;
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${esc(r.title)}</title>`);
  html = swap(html, /<meta content="[^"]*" name="description">/, `<meta content="${esc(r.description)}" name="description">`);
  html = swap(html, /<meta content="[^"]*" property="og:title">/, `<meta content="${esc(r.title)}" property="og:title">`);
  html = swap(html, /<meta content="[^"]*" property="og:description">/, `<meta content="${esc(r.description)}" property="og:description">`);
  html = swap(html, /<meta content="[^"]*" property="og:url">/, `<meta content="${esc(url)}" property="og:url">\n<link rel="canonical" href="${esc(url)}">`);
  html = html.replace('<!--app-->', () => render(r.path, r.data || null));
  if (r.data) html = html.replace('</body>', () => `<script type="application/json" id="page-data">${json(r.data)}</script>\n</body>`);
  if (r.image) html = html.replace('</head>', () => `<meta content="${esc(ORIGIN + r.image)}" property="og:image">\n</head>`);
  if (r.article) {
    const a = r.article;
    html = swap(html, /<meta content="website" property="og:type">/, '<meta content="article" property="og:type">');
    const ld = {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: a.title, description: a.description, datePublished: a.date,
      image: a.image ? ORIGIN + a.image : undefined, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'The VAT Consultant', url: ORIGIN + '/' },
      publisher: { '@type': 'Organization', name: 'The VAT Consultant', logo: { '@type': 'ImageObject', url: ORIGIN + '/assets/img/apple-touch-icon.png' } },
    };
    html = html.replace('</head>', () => `<script type="application/ld+json">${json(ld)}</script>\n</head>`);
    // the article's own schema code and tags, from /superadmin
    for (const extra of a.ld || []) html = html.replace('</head>', () => `<script type="application/ld+json">${json(extra)}</script>\n</head>`);
    if (a.keywords) html = html.replace('</head>', () => `<meta content="${esc(a.keywords)}" name="keywords">\n</head>`);
  }
  return html;
}
