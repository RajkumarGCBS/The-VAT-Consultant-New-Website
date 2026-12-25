// Turns a list of blog articles into the data each blog page needs.
// Used by the build (scripts/prerender.js) and by the server, which builds blog
// pages from the database (src/lib/site-render.js).
// A post: { slug, title, seoTitle, description, excerpt, date, image, topic, minutes, html? }
export const PER_PAGE = 24;
const SITE = 'The VAT Consultant';

export const card = (p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date, image: p.image, topic: p.topic, minutes: p.minutes });

export function topicCounts(posts) {
  const counts = {};
  for (const p of posts) counts[p.topic] = (counts[p.topic] || 0) + 1;
  return counts;
}

export const pageCount = (posts) => Math.max(1, Math.ceil(posts.length / PER_PAGE));

// /blog (n = 1) and /blog/page/n
export function listRoute(posts, n, index) {
  const path = n === 1 ? '/blog' : '/blog/page/' + n;
  const title = 'UAE Tax Blog | VAT, Corporate Tax & Accounting Guides' + (n > 1 ? ' - Page ' + n : '') + ' | ' + SITE;
  return {
    path, title,
    description: 'Practical guides on UAE VAT, Corporate Tax, e-invoicing and accounting from FTA-approved tax experts at The VAT Consultant.',
    data: { route: { path, kind: 'blog', title }, page: n, pages: pageCount(posts), total: posts.length, counts: topicCounts(posts), index, posts: posts.slice((n - 1) * PER_PAGE, n * PER_PAGE).map(card) },
  };
}

// The "In this article" list: every <h2 id="..."> in the text.
export function tocOf(html) {
  const out = [];
  const re = /<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g;
  let m;
  while ((m = re.exec(html))) out.push([m[1], m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/:$/, '').trim()]);
  return out;
}

// /blog/<slug>. `posts` is every published article (newest first), `post` has its html.
export function postRoute(posts, post) {
  const path = '/blog/' + post.slug;
  const title = post.seoTitle || post.title + ' | ' + SITE;
  const same = posts.filter((x) => x.topic === post.topic);
  const at = same.findIndex((x) => x.slug === post.slug);
  const related = [same[at + 1], same[at - 1], same[at + 2], same[at - 2], same[at + 3]].filter(Boolean).slice(0, 3).map(card);
  return {
    path, title, description: post.description || post.excerpt || '', image: post.image, article: post,
    data: {
      route: { path, kind: 'post', title },
      post: { ...card(post), html: post.html, toc: post.toc || tocOf(post.html) },
      related,
    },
  };
}
