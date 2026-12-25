// Cleans article HTML from the blog editor: only simple formatting tags and
// safe attributes are kept, so nothing can run script on the public site.
const { parse, NodeType } = require('node-html-parser');

const KEEP = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'u', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'blockquote', 'img', 'hr', 'sup', 'sub']);
const RENAME = { b: 'strong', i: 'em', h1: 'h2', h5: 'h4', h6: 'h4', div: 'p' };
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'form', 'input', 'button', 'select', 'textarea', 'svg', 'math', 'meta', 'link', 'title', 'template']);
const esc = (s) => s.replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

function safeHref(h) {
  h = String(h || '').trim();
  if (/^(https?:|mailto:|tel:)/i.test(h)) return h.replace(/^https?:\/\/(www\.)?thevatconsultant\.com(?=\/|$)/i, '') || '/';
  if (/^[/#]/.test(h) && !h.startsWith('//')) return h;
  return null;
}
const safeSrc = (s) => { s = String(s || '').trim(); return /^\/assets\/[\w./-]+$/.test(s) || /^https:\/\/[\w.-]+\/[\w./%-]+$/i.test(s) ? s : null; };

function clean(node) {
  if (node.nodeType === NodeType.TEXT_NODE) return esc(node.rawText.replace(/\u00a0|&nbsp;/g, ' '));
  if (node.nodeType !== NodeType.ELEMENT_NODE) return '';
  let tag = (node.rawTagName || '').toLowerCase();
  if (DROP.has(tag)) return '';
  tag = RENAME[tag] || tag;
  const inner = node.childNodes.map(clean).join('');
  if (!KEEP.has(tag)) return inner;
  if (tag === 'br') return '<br>';
  if (tag === 'hr') return '<hr>';
  if (tag === 'img') {
    const src = safeSrc(node.getAttribute('src'));
    return src ? `<img src="${attr(src)}" alt="${attr(node.getAttribute('alt') || '')}" loading="lazy">` : '';
  }
  if (tag === 'a') {
    const href = safeHref(node.getAttribute('href'));
    if (!href || !inner.trim()) return inner;
    return `<a href="${attr(href)}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
  }
  if (/^h[234]$/.test(tag)) {
    const t = inner.replace(/<\/?(strong|em|u|br)>/g, '').trim();
    return t ? `<${tag}>${t}</${tag}>` : '';
  }
  if (tag === 'td' || tag === 'th') {
    const span = ['colspan', 'rowspan'].map((k) => (/^\d{1,2}$/.test(node.getAttribute(k) || '') ? ` ${k}="${node.getAttribute(k)}"` : '')).join('');
    return `<${tag}${span}>${inner.trim()}</${tag}>`;
  }
  return `<${tag}>${inner}</${tag}>`;
}

// Returns { html, toc } where every h2 has an id and toc lists [id, text].
function cleanArticle(raw) {
  let html = parse(String(raw || ''), { comment: false }).childNodes.map(clean).join('')
    .replace(/\s+/g, ' ')
    .replace(/<(p|li|h[234]|strong|em|u|td|th)>\s*(<br>\s*)*<\/\1>/g, '')
    .replace(/\s*(<\/?(p|h[234]|ul|ol|li|table|thead|tbody|tr|blockquote)>)\s*/g, '$1')
    .trim();
  const used = new Set();
  const toc = [];
  const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    const t = text(inner);
    let id = slug(t), k = 2;
    while (used.has(id)) id = slug(t) + '-' + k++;
    used.add(id);
    toc.push([id, t.replace(/:$/, '')]);
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html, toc };
}

module.exports = { cleanArticle, plainText: text };
