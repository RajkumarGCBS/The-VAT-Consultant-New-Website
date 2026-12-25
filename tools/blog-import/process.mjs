// Turn the downloaded live-blog pages into clean content for the new site.
// node process.mjs <blogdir> <outdir>   (outdir = client/content/blog)
// Writes <outdir>/posts.json and a list of images to download (images.json).
import fs from 'node:fs';
import { parse, NodeType } from 'node-html-parser';

const [dir, out] = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync(`${dir}/list.json`, 'utf8'));
const ORIGIN = /^https?:\/\/(www\.)?thevatconsultant\.com/i;

const KEEP = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'blockquote', 'img', 'hr', 'sup', 'sub']);
const RENAME = { b: 'strong', i: 'em', h1: 'h2', h5: 'h4', h6: 'h4' };
const DROP = new Set(['script', 'style', 'iframe', 'noscript', 'form', 'input', 'button', 'svg', 'meta', 'link', 'title', 'o:p']);
const esc = (s) => s.replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const images = new Map();   // remote url -> local path
const links = new Map();    // internal path -> count
const imgLocal = (src) => {
  if (!src) return null;
  src = src.trim();
  if (src.startsWith('/')) src = 'https://thevatconsultant.com' + src;
  if (!ORIGIN.test(src)) return null;   // only our own images
  const base = src.split('?')[0].split('/').pop().replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const local = `/assets/img/blog/${base}.webp`;
  images.set(src, local);
  return local;
};
// Old-site pages that have another address (or none) on the new site.
const LINK_MAP = {
  '/best-vat-services-in-dubai': '/vat-services',
  '/vat-services-vat-tax-consultancy-services': '/vat-services',
  '/register-tax-agent-uae-vat': '/vat-services',
  '/register-for-vat-uae': '/vat-services-vat-registration-services-uae',
  '/vat-registration': '/vat-services-vat-registration-services-uae',
  '/tax-registration-number-trn': '/blog/uae-tax-registration-number-trn-explained-eligibility',
  '/vat-registration-check-trn-validity-uae': '/blog/how-to-check-trn-legitimacy-in-uae',
  '/blog/late-enrollment-punishments-in-uae-corporate-charge': '/blog/uae-corporate-tax-late-registration-penalty',
  '/pricing': '/blog/vat-and-corporate-tax-consultant-fees-uae',
  '/#': null,
};
const fixHref = (h) => {
  if (!h) return null;
  h = h.trim();
  if (/^(mailto:|tel:)/i.test(h)) return h.replace(/\s+/g, '');
  if (h.startsWith('#')) return h;
  if (ORIGIN.test(h)) h = h.replace(ORIGIN, '') || '/';
  if (h.startsWith('/')) {
    h = (h.replace(/\/+$/, '') || '/').replace(/,|%2c/gi, '');
    links.set(h, (links.get(h) || 0) + 1);
    return h in LINK_MAP ? LINK_MAP[h] : h;
  }
  if (/^https?:\/\//i.test(h)) return h;
  return null;
};

// Serialise a node with only the allowed tags and attributes.
function clean(node) {
  if (node.nodeType === NodeType.TEXT_NODE) return esc(node.rawText.replace(/\u00a0|&nbsp;/g, ' '));
  if (node.nodeType !== NodeType.ELEMENT_NODE) return '';
  let tag = (node.rawTagName || '').toLowerCase();
  if (DROP.has(tag)) return '';
  tag = RENAME[tag] || tag;
  const inner = node.childNodes.map(clean).join('');
  if (!KEEP.has(tag)) return inner;   // span, div, font, u...: keep the text only
  if (tag === 'br') return '<br>';
  if (tag === 'hr') return '<hr>';
  if (tag === 'img') {
    const src = imgLocal(node.getAttribute('src'));
    return src ? `<img src="${src}" alt="${attr(node.getAttribute('alt') || '')}" loading="lazy">` : '';
  }
  if (tag === 'a') {
    const href = fixHref(node.getAttribute('href'));
    if (!href || !inner.trim()) return inner;
    const ext = /^https?:/.test(href);
    return `<a href="${attr(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
  }
  if (/^h[234]$/.test(tag)) {   // headings: plain text, no bold inside
    const txt = inner.replace(/<\/?(strong|em)>/g, '').trim();
    return txt ? `<${tag}>${txt}</${tag}>` : '';
  }
  if (tag === 'td' || tag === 'th') {
    const span = ['colspan', 'rowspan'].map((k) => node.getAttribute(k) ? ` ${k}="${attr(node.getAttribute(k))}"` : '').join('');
    return `<${tag}${span}>${inner.trim()}</${tag}>`;
  }
  return `<${tag}>${inner}</${tag}>`;
}

// Word pastes lists as <p class="MsoListParagraph..."> with the bullet or number
// inside <!--[if !supportLists]--> ... <!--[endif]-->. Turn runs of them into real lists.
function wordLists(html) {
  const re = /<p[^>]*class="?MsoListParagraph[^"> ]*"?[^>]*>([\s\S]*?)<\/p>/gi;
  const marker = /<!--\[if !supportLists\]-->([\s\S]*?)<!--\[endif\]-->/i;
  let outHtml = '', last = 0, run = null;
  const flush = () => { if (run) { outHtml += `<${run.tag}>${run.items.map((i) => `<li>${i}</li>`).join('')}</${run.tag}>`; run = null; } };
  let m;
  while ((m = re.exec(html))) {
    const between = html.slice(last, m.index);
    if (between.replace(/<!--[\s\S]*?-->/g, '').trim()) { flush(); outHtml += between; }
    const mk = m[1].match(marker);
    const mtxt = mk ? mk[1].replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').trim() : '';
    const tag = /^(\d+|[a-z]|[ivx]+)[.)]/i.test(mtxt) ? 'ol' : 'ul';
    if (run && run.tag !== tag) flush();
    if (!run) run = { tag, items: [] };
    run.items.push(m[1].replace(marker, ''));
    last = re.lastIndex;
  }
  flush();
  return outHtml + html.slice(last);
}

const tidy = (h) => h
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\s+/g, ' ')
  .replace(/<(p|li|h[234]|strong|em|td|th)>\s*(<br>\s*)*<\/\1>/g, '')   // empty blocks
  .replace(/<p>\s*(<br>\s*)+/g, '<p>').replace(/(\s*<br>)+\s*<\/p>/g, '</p>')
  .replace(/<\/strong>\s*<strong>/g, ' ')
  .replace(/\s*(<\/?(p|h[234]|ul|ol|li|table|thead|tbody|tr|blockquote)>)\s*/g, '$1')
  .replace(/<p> /g, '<p>').replace(/ <\/p>/g, '</p>')
  .replace(/<(ol|ul)>((?:<li><h[234]>[\s\S]*?<\/h[234]><\/li>)+)<\/\1>/g, (m, t, items) => items.replace(/<\/?li>/g, ''))   // headings wrapped in lists
  .replace(/<li><p>([\s\S]*?)<\/p><\/li>/g, (m, x) => (x.includes('<p>') ? m : `<li>${x}</li>`))
  .trim()
  .replace(/^(<br>)+|(<br>)+$/g, '');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (d) => { const m = d.trim().match(/^(\w+) (\d{1,2}), (\d{4})$/); return m ? `${m[3]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}` : null; };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

// One topic per article, for the filter on the blog page.
function topicOf(title, cats) {
  const tt = title.toLowerCase(), all = (title + ' ' + cats.join(' ')).toLowerCase();
  if (/e-?invoic/.test(all)) return 'E-invoicing';
  if (/residency certificate|\btrc\b|pricing|about us|tax agent|tax returns- proven/.test(tt)) return 'Tax guides';
  if (/corporate tax|corporation tax|\bct\b|taxable income|transfer pricing|tax group|tax loss|free zone person|small business relief|partnership|pension|investment fund|family foundation|exempt person|resident|realisation|participation exemption|interest expenditure|entertainment expenditure|deductions?\b|anti-abuse|restructuring|qualifying group|juridical|master file|financial statements|record keeping|tax credits|applications and elections|clarifications|transitional rules|government controlled|effective management|exempt income|subsidiar/.test(tt)) return 'Corporate Tax';
  if (/vat|value added|tax invoice|input tax|supply|supplies|trn|tourist|refund|giban|e-guarantee|fta|tax registration|zero-rated|exempt|designated zone|reverse charge|bill-to-ship|import/.test(tt)) return 'VAT';
  if (/audit|account|bookkeeping|inventory|software|program|computeriz|business reports|financial|notes to/.test(tt)) return 'Accounting & Audit';
  if (/corporate tax/.test(all)) return 'Corporate Tax';
  if (/vat/.test(all)) return 'VAT';
  return 'Tax guides';
}

const posts = [], missing = [];
for (const item of list) {
  const file = `${dir}/raw/${item.slug}.html`;
  if (!fs.existsSync(file)) { missing.push(item.slug); continue; }
  const raw = fs.readFileSync(file, 'utf8');
  const doc = parse(raw, { comment: true });
  // The text sits between <div class="contend"> and <div class="contact">.
  const a = raw.indexOf('<div class="contend">'), b = raw.indexOf('<div class="contact">', a);
  if (a < 0 || b < 0) { missing.push(item.slug + ' (no body)'); continue; }
  const bodyHtml = raw.slice(a + '<div class="contend">'.length, b).replace(/<\/div>\s*$/, '');
  const bodyDoc = parse(wordLists(bodyHtml), { comment: false });
  const title = (doc.querySelector('h1.blog-title')?.text || item.title).replace(/\s+/g, ' ').trim();
  let html = tidy(bodyDoc.childNodes.map(clean).join(''));
  // The live pages repeat the title as the first heading of the text.
  const first = html.match(/^<h[234]>([\s\S]*?)<\/h[234]>/);
  if (first && text(first[1]).toLowerCase() === title.toLowerCase()) html = html.slice(first[0].length);
  const cats = [...new Set((doc.querySelector('.catagery')?.querySelectorAll('a') || []).map((a) => a.text.trim().replace(/\s+/g, ' ')))];
  const desc = (doc.querySelector('meta[name="description"]')?.getAttribute('content') || '').trim();
  const seo = (doc.querySelector('title')?.text || '').trim();
  const firstP = text((html.match(/<p>([\s\S]*?)<\/p>/) || [, ''])[1]);
  const excerpt = (desc.length > 60 ? desc : firstP).replace(/\s+/g, ' ');
  const words = text(html).split(' ').length;
  posts.push({
    slug: item.slug.replace(/,/g, ''),
    topic: topicOf(title, cats),
    title,
    seoTitle: seo,
    description: desc || firstP.slice(0, 160),
    excerpt: excerpt.length > 170 ? excerpt.slice(0, 167).replace(/\s+\S*$/, '') + '…' : excerpt,
    date: iso(item.date) || item.date,
    image: imgLocal(item.image),
    cats,
    minutes: Math.max(1, Math.round(words / 220)),
    html,
  });
}
// Headings get ids for the "In this article" list.
const slugify = (x) => x.toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
for (const p of posts) {
  // Older articles mark sections with a bold line or an h3 instead of an h2.
  if (!p.html.includes('<h2')) {
    if (p.html.includes('<h3>')) p.html = p.html.replace(/<(\/?)h3>/g, '<$1h2>');
    else p.html = p.html.replace(/<p><strong>([^<]{3,110})<\/strong><\/p>/g, (m, x) => (/[.,;]$/.test(x.trim()) ? m : `<h2>${x.trim().replace(/:$/, '')}</h2>`));
  }
  const used = new Set();
  p.toc = [];
  p.html = p.html.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    let id = slugify(text(inner)), k = 2;
    while (used.has(id)) id = slugify(text(inner)) + '-' + k++;
    used.add(id);
    p.toc.push([id, text(inner).replace(/:$/, '')]);
    return `<h2 id="${id}">${inner}</h2>`;
  });
}
posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/posts.json`, JSON.stringify(posts));
fs.writeFileSync(`${dir}/images.json`, JSON.stringify([...images], null, 1));
fs.writeFileSync(`${dir}/links.json`, JSON.stringify([...links].sort((a, b) => b[1] - a[1]), null, 1));
console.log(posts.length, 'posts;', images.size, 'images;', links.size, 'internal links; missing:', missing.length, missing.slice(0, 5));
