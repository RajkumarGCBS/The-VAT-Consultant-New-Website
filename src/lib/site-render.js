// Builds public pages on request with the React server bundle that
// `npm run build` leaves in client/dist-ssr. Used for the blog, whose articles
// live in the database: a change in /superadmin shows on the site at once.
// Finished pages are kept in memory until something changes (invalidate()).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const db = require('../db');
const { schemaObjects } = require('./schema-code');

const clientDir = path.join(__dirname, '..', '..', 'client');
const ORIGIN = 'https://thevatconsultant.com';
const MAX_PAGES = 600;

let bundle = null;        // the loaded server bundle
let bundleStamp = 0;      // its file time, to pick up a new build
const pages = new Map();  // path -> html
let blog = null;          // { posts: [cards], bySlug: Map, index, indexJson }

async function ssr() {
  const file = path.join(clientDir, 'dist-ssr', 'entry-server.js');
  const stamp = fs.statSync(file).mtimeMs;
  if (!bundle || stamp !== bundleStamp) {
    bundle = await import(pathToFileURL(file).href + '?t=' + stamp);
    bundleStamp = stamp;
    pages.clear();
  }
  return bundle;
}
const template = () => fs.readFileSync(path.join(clientDir, 'dist', '_template.html'), 'utf8');

const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

// Every published article, newest first (without the article text).
async function loadBlog() {
  if (blog) return blog;
  const rows = await db.many(
    `SELECT id, slug, title, seo_title, description, excerpt, image, topic, published_on::text AS date, length(html) AS len
       FROM blog_posts WHERE status = 'published' AND published_on <= current_date
      ORDER BY published_on DESC, id DESC`);
  const posts = rows.map((r) => ({
    id: r.id, slug: r.slug, title: r.title, seoTitle: r.seo_title, description: r.description, excerpt: r.excerpt || '',
    image: r.image, topic: r.topic, date: r.date,
    minutes: Math.max(1, Math.round(r.len / 1500)),   // replaced by a word count once the text is loaded
  }));
  const { card } = await ssr();
  const indexJson = JSON.stringify(posts.map(card));
  const v = crypto.createHash('sha1').update(indexJson).digest('hex').slice(0, 10);
  blog = { posts, bySlug: new Map(posts.map((p) => [p.slug, p])), index: '/api/public/blog-index?v=' + v, indexJson };
  return blog;
}

// The HTML for a blog address, or null when there is no such page.
async function blogPage(p) {
  if (pages.has(p)) return pages.get(p);
  const m = await ssr();
  const b = await loadBlog();
  let r = null;
  const list = p === '/blog' ? 1 : (p.match(/^\/blog\/page\/(\d{1,4})$/) || [])[1];
  if (list) {
    const n = Number(list);
    if (n >= 1 && n <= m.pageCount(b.posts) && !(n === 1 && p !== '/blog')) r = m.listRoute(b.posts, n, b.index);
  } else {
    const slug = (p.match(/^\/blog\/([a-z0-9-]+)$/) || [])[1];
    const post = slug && b.bySlug.get(slug);
    if (post) {
      const row = await db.one('SELECT html, schema_code, tags FROM blog_posts WHERE id = $1', [post.id]);
      const full = { ...post, html: row.html, ld: schemaObjects(row.schema_code), keywords: (row.tags || []).join(', '), minutes: Math.max(1, Math.round(words(row.html) / 220)) };
      r = m.postRoute(b.posts, full);
    }
  }
  if (!r) return null;
  const html = m.page(template(), r);
  if (pages.size >= MAX_PAGES) pages.delete(pages.keys().next().value);
  pages.set(p, html);
  return html;
}

async function blogIndexJson() { return (await loadBlog()).indexJson; }

// sitemap.xml: the site's pages from the build, then the blog from the database.
async function sitemap() {
  const m = await ssr();
  const b = await loadBlog();
  const today = new Date().toISOString().slice(0, 10);
  const urls = m.ROUTES.map((r) => [r.path, today]);
  for (let n = 1; n <= m.pageCount(b.posts); n++) urls.push([n === 1 ? '/blog' : '/blog/page/' + n, today]);
  for (const p of b.posts) urls.push(['/blog/' + p.slug, p.date]);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([u, d]) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>${d}</lastmod></url>`).join('\n') + '\n</urlset>\n';
}

// Call after any change to blog articles.
function invalidate() { blog = null; pages.clear(); }

module.exports = { blogPage, blogIndexJson, sitemap, invalidate };
