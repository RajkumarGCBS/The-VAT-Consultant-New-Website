// Top bar of /superadmin, like the old admin: a "+ New" menu and a search box
// that finds enquiries, articles and products as you type.
import { useEffect, useRef, useState } from 'react';
import { api, fmtAed, fmtDate } from './api.js';
import { BASE, Icon, navigate } from './ui.jsx';

// Close a pop-up when clicking outside it or pressing Escape.
function useOutside(ref, open, close) {
  useEffect(() => {
    if (!open) return undefined;
    const click = (e) => { if (ref.current && !ref.current.contains(e.target)) close(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', click);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key); };
  }, [open, close, ref]);
}

const NEW = [
  ['blog', '/blog/new', 'Blog article', 'blog'],
  ['products', '/products?new=1', 'Product', 'products'],
  ['calendar', '/calendar?new=1', 'Calendar note', 'calendar'],
  ['users', '/users?new=1', 'User', 'users'],
];

export function NewMenu({ can }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useOutside(box, open, () => setOpen(false));
  const items = NEW.filter(([k]) => can(k));
  if (!items.length) return null;
  return (
    <div className="a-pop-w" ref={box}>
      <button type="button" className="a-btn light a-new-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="plus" size={17} /><span>New</span>
      </button>
      {open && (
        <div className="a-pop" role="menu">
          {items.map(([, to, label, icon]) => (
            <button key={to} type="button" role="menuitem" onClick={() => { setOpen(false); navigate(BASE + to); }}>
              <Icon name={icon} size={17} />{label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function TopSearch({ can }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const timer = useRef(0);
  const seq = useRef(0);
  useOutside(box, open, () => setOpen(false));
  if (!can('leads') && !can('blog') && !can('products')) return null;

  const run = (v) => {
    clearTimeout(timer.current);
    if (v.trim().length < 2) { setRes(null); return; }
    timer.current = setTimeout(() => {
      const n = ++seq.current;
      api.get('/api/cms/search?q=' + encodeURIComponent(v.trim()))
        .then((r) => { if (n === seq.current) { setRes(r); setOpen(true); } })
        .catch(() => {});
    }, 250);
  };
  const go = (to) => { setOpen(false); setQ(''); setRes(null); navigate(BASE + to); };
  const none = res && !res.leads.length && !res.posts.length && !res.products.length;
  return (
    <div className="a-pop-w a-top-search" ref={box}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go((can('leads') ? '/customer-data?q=' : '/blog?q=') + encodeURIComponent(q.trim())); }}>
        <label className="a-search">
          <Icon name="search" size={18} />
          <input type="search" value={q} placeholder="Search…" aria-label="Search enquiries, articles and products"
            onChange={(e) => { setQ(e.target.value); run(e.target.value); }} onFocus={() => res && setOpen(true)} />
        </label>
      </form>
      {open && res && (
        <div className="a-pop a-pop-search">
          {none && <p className="a-pop-none">Nothing found for “{q.trim()}”.</p>}
          {res.leads.length > 0 && <><h3>Customer data</h3>{res.leads.map((l) => (
            <button key={l.id} type="button" onClick={() => go('/customer-data?q=' + encodeURIComponent(l.phone || l.name))}>
              <Icon name="leads" size={16} /><span><b>{l.name}</b><small>{l.phone}{l.page ? ' · ' + l.page : ''} · {fmtDate(l.created_at)}</small></span>
            </button>
          ))}</>}
          {res.posts.length > 0 && <><h3>Blog</h3>{res.posts.map((p) => (
            <button key={p.id} type="button" onClick={() => go('/blog/' + p.id)}>
              <Icon name="blog" size={16} /><span><b>{p.title}</b><small>{p.status === 'draft' ? 'Draft' : 'Published'}</small></span>
            </button>
          ))}</>}
          {res.products.length > 0 && <><h3>Products</h3>{res.products.map((p) => (
            <button key={p.id} type="button" onClick={() => go('/products')}>
              <Icon name="products" size={16} /><span><b>{p.title}</b><small>{fmtAed(p.price_aed)}</small></span>
            </button>
          ))}</>}
        </div>
      )}
    </div>
  );
}
