// After `vite build`, render every page of the site to HTML so search engines
// and first paint get real content. "/" goes to dist/index.html and every other
// page to dist/<path>/index.html, each with its own title and description.
// Also writes dist/sitemap.xml.
//
// Blog pages are built from content/blog/posts.json as a fallback: the server
// builds them from the database on request (src/lib/site-render.js) and only
// uses these files when it cannot. For that it keeps the server bundle
// (dist-ssr/) and the empty page template (dist/_template.html).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ORIGIN = 'https://thevatconsultant.com';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const { page, ROUTES, listRoute, postRoute, pageCount, card } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> placeholder');
fs.writeFileSync(path.join(dist, '_template.html'), template);

// ---------- Blog (fallback copy) ----------
const posts = JSON.parse(fs.readFileSync(path.join(root, 'content', 'blog', 'posts.json'), 'utf8'));
const indexJson = JSON.stringify(posts.map(card));
const indexName = `blog-index.${crypto.createHash('sha1').update(indexJson).digest('hex').slice(0, 10)}.json`;
fs.mkdirSync(path.join(dist, 'app'), { recursive: true });
fs.writeFileSync(path.join(dist, 'app', indexName), indexJson);
const BLOG = [];
for (let n = 1; n <= pageCount(posts); n++) BLOG.push(listRoute(posts, n, '/app/' + indexName));
for (const p of posts) BLOG.push(postRoute(posts, p));

for (const r of [...ROUTES, ...BLOG]) {
  const html = page(template, r);
  const file = r.path === '/' ? path.join(dist, 'index.html') : path.join(dist, ...r.path.split('/').filter(Boolean), 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// The sitemap lists the site's pages; the server adds the blog from the database.
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dist, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  [...ROUTES, ...BLOG].map((r) => `  <url><loc>${ORIGIN}${r.path}</loc><lastmod>${r.article ? r.article.date : today}</lastmod></url>`).join('\n') +
  '\n</urlset>\n');

console.log(`Pre-rendered ${ROUTES.length} pages, ${BLOG.length} blog pages and sitemap.xml`);
