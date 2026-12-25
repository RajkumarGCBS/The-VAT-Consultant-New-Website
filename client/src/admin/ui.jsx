// Shared pieces of the admin app: navigation, icons, buttons, form fields,
// pop-ups, messages, tables, page numbers and small charts.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// ---------- Navigation (/superadmin/...) ----------
export const BASE = '/superadmin';
const listeners = new Set();
export function navigate(to, replace) {
  if (to === location.pathname + location.search) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  listeners.forEach((f) => f());
  window.scrollTo(0, 0);
}
export function useLocation() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    listeners.add(f); window.addEventListener('popstate', f);
    return () => { listeners.delete(f); window.removeEventListener('popstate', f); };
  }, []);
  return { path: location.pathname.replace(/\/+$/, '') || BASE, query: new URLSearchParams(location.search) };
}
export function Link({ to, children, ...p }) {
  return (
    <a href={to} {...p} onClick={(e) => {
      if (p.onClick) p.onClick(e);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || p.target) return;
      e.preventDefault(); navigate(to);
    }}>{children}</a>
  );
}
// Keep a page's filters in the address bar, so Back and refresh keep them.
export function useQueryState(defaults) {
  const { query } = useLocation();
  const state = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, query.get(k) ?? v]));
  const set = (patch) => {
    const next = { ...state, ...patch };
    if (!('page' in patch)) next.page = defaults.page ?? '';
    const q = new URLSearchParams(Object.entries(next).filter(([k, v]) => v !== '' && v != null && String(v) !== String(defaults[k] ?? '')));
    navigate(location.pathname + (q.toString() ? '?' + q : ''), true);
  };
  return [state, set];
}

// Open a page's "new" form when the address ends in ?new=1 (from the "+ New" menu).
export function useOpenNew(ready, open) {
  const { query } = useLocation();
  const want = query.get('new') === '1';
  useEffect(() => {
    if (ready && want) { navigate(location.pathname, true); open(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, want]);
}

// ---------- Data loading ----------
export function useLoad(fn, deps) {
  const [s, setS] = useState({ data: null, error: null, loading: true });
  const seq = useRef(0);
  const run = useCallback(() => {
    const n = ++seq.current;
    setS((o) => ({ ...o, loading: true, error: null }));
    fn().then((data) => n === seq.current && setS({ data, error: null, loading: false }))
      .catch((error) => n === seq.current && setS((o) => ({ ...o, error, loading: false })));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...s, reload: run };
}

// ---------- Icons ----------
const P = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="2" /><rect x="14" y="3" width="7" height="5" rx="2" /><rect x="14" y="12" width="7" height="9" rx="2" /><rect x="3" y="16" width="7" height="5" rx="2" /></>,
  leads: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  whatsapp: <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z" />,
  blog: <><path d="M4 4h12l4 4v12a0 0 0 0 1 0 0H4z" /><path d="M8 9h6M8 13h8M8 17h5" /></>,
  products: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  analytics: <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  clients: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1" /></>,
  filings: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 15l2 2 4-4" /></>,
  requests: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z" /></>,
  invoices: <><path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 .7V2l-1 .7L16 1l-3 2-3-2-3 2z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  inbox: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  partners: <><path d="M11 17 8 20l-5-5 3-3M13 7l3-3 5 5-3 3M8 12l4 4M12 8l4 4M7.5 13.5 13 8" /></>,
  users: <><path d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /><path d="M5 21a7 7 0 0 1 14 0" /><path d="M19 3l2 2-2 2M17 5h4" /></>,
  audit: <><path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="9" /></>,
  'down-s': <path d="m6 9 6 6 6-6" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></>,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  check: <path d="m5 12 5 5L20 7" />,
  out: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>,
  ext: <><path d="M14 4h6v6M20 4 10 14" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  down: <path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16" />,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 9.2-9.2M17 6l3 3M15 8l2 2" /></>,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  site: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
};
export const Icon = ({ name, size = 18, ...p }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>{P[name]}</svg>
);

// ---------- Buttons and fields ----------
export function Btn({ kind = 'light', icon, children, busy, className = '', ...p }) {
  return (
    <button type="button" className={`a-btn ${kind} ${className}`} disabled={busy || p.disabled} {...p}>
      {busy ? <span className="a-spin" aria-hidden="true" /> : icon && <Icon name={icon} size={17} />}
      {children && <span>{children}</span>}
    </button>
  );
}
export function Field({ label, hint, error, children, wide }) {
  return (
    <label className={'a-field' + (wide ? ' wide' : '')}>
      <span className="a-label">{label}</span>
      {children}
      {hint && !error && <small className="a-hint">{hint}</small>}
      {error && <small className="a-err">{error}</small>}
    </label>
  );
}
export function Switch({ checked, onChange, label }) {
  return (
    <label className="a-switch">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" />
      {label && <em>{label}</em>}
    </label>
  );
}
export function SearchBox({ value, onChange, placeholder = 'Search' }) {
  const [v, setV] = useState(value || '');
  const t = useRef(0);
  useEffect(() => { setV(value || ''); }, [value]);
  return (
    <label className="a-search">
      <Icon name="search" size={18} />
      <input type="search" value={v} placeholder={placeholder} aria-label={placeholder}
        onChange={(e) => { setV(e.target.value); clearTimeout(t.current); const x = e.target.value; t.current = setTimeout(() => onChange(x), 350); }} />
    </label>
  );
}

// ---------- Messages (toasts) and confirmation ----------
const ToastCtx = createContext(() => {});
export function ToastHost({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, kind = 'ok') => {
    const id = Math.random();
    setItems((a) => [...a, { id, text, kind }]);
    setTimeout(() => setItems((a) => a.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="a-toasts" role="status" aria-live="polite">
        {items.map((x) => <div key={x.id} className={'a-toast ' + x.kind}><Icon name={x.kind === 'error' ? 'x' : 'check'} size={16} />{x.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function Modal({ title, onClose, children, footer, wide }) {
  const box = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = box.current.querySelector('input,select,textarea,button:not(.a-x)');
    (el || box.current).focus();
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    document.body.classList.add('a-noscroll');
    return () => { document.removeEventListener('keydown', key); document.body.classList.remove('a-noscroll'); prev && prev.focus && prev.focus(); };
  }, [onClose]);
  return (
    <div className="a-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'a-modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} ref={box} tabIndex={-1}>
        <div className="a-modal-head"><h2>{title}</h2><button type="button" className="a-x" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        <div className="a-modal-body">{children}</div>
        {footer && <div className="a-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// await confirm('Delete this?') -> true / false
const ConfirmCtx = createContext(async () => false);
export function ConfirmHost({ children }) {
  const [q, setQ] = useState(null);
  const ask = useCallback((text, ok = 'Delete') => new Promise((resolve) => setQ({ text, ok, resolve })), []);
  const done = (v) => { q.resolve(v); setQ(null); };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {q && (
        <Modal title="Please confirm" onClose={() => done(false)}
          footer={<><Btn onClick={() => done(false)}>Cancel</Btn><Btn kind="danger" onClick={() => done(true)}>{q.ok}</Btn></>}>
          <p className="a-confirm">{q.text}</p>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);

// ---------- Layout pieces ----------
export function PageHead({ title, sub, children }) {
  useEffect(() => { document.title = title + ' | Admin | The VAT Consultant'; }, [title]);
  return (
    <div className="a-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children && <div className="a-head-act">{children}</div>}
    </div>
  );
}
export const Card = ({ title, action, children, className = '' }) => (
  <section className={'a-card ' + className}>
    {(title || action) && <div className="a-card-head">{title && <h2>{title}</h2>}{action}</div>}
    {children}
  </section>
);
export const Badge = ({ tone = 'grey', children }) => <span className={'a-badge ' + tone}>{children}</span>;
export const Empty = ({ children = 'Nothing here yet.' }) => <div className="a-empty">{children}</div>;
export function Loading({ error, retry }) {
  if (error) return <div className="a-empty error">{error.message} {retry && <Btn onClick={retry}>Try again</Btn>}</div>;
  return <div className="a-loading"><span className="a-spin" aria-hidden="true" /> Loading…</div>;
}

export function Pager({ page, pages, onPage, total }) {
  if (!pages || pages < 2) return total != null ? <div className="a-pager"><span className="a-total">{total.toLocaleString('en-US')} in total</span></div> : null;
  const p = Number(page);
  return (
    <div className="a-pager">
      {total != null && <span className="a-total">{total.toLocaleString('en-US')} in total</span>}
      <Btn icon="left" disabled={p <= 1} onClick={() => onPage(p - 1)} aria-label="Previous page" />
      <span>Page {p} of {pages}</span>
      <Btn icon="right" disabled={p >= pages} onClick={() => onPage(p + 1)} aria-label="Next page" />
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="a-tabs" role="tablist">
      {tabs.map(([k, label, n]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}>
          {label}{n != null && <span>{n.toLocaleString ? n.toLocaleString('en-US') : n}</span>}
        </button>
      ))}
    </div>
  );
}

// Columns chart: data = [{ label, a, b? }]
export function Bars({ data, a = 'a', b, aName, bName, height = 180 }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d[a] || 0, b ? d[b] || 0 : 0)));
  return (
    <div className="a-bars" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="a-bar-col" title={`${d.label}: ${d[a] || 0} ${aName || ''}${b ? `, ${d[b] || 0} ${bName || ''}` : ''}`}>
          <div className="a-bar-pair">
            <i style={{ height: `${((d[a] || 0) / max) * 100}%` }} />
            {b && <i className="b" style={{ height: `${((d[b] || 0) / max) * 100}%` }} />}
          </div>
          <small>{d.short ?? d.label}</small>
        </div>
      ))}
    </div>
  );
}
// Horizontal list with bars: rows = [{ name, value }]
export function TopList({ rows, unit = '', empty = 'No data yet.' }) {
  if (!rows || !rows.length) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...rows.map((r) => Number(r.value) || 0));
  return (
    <ul className="a-toplist">
      {rows.map((r, i) => (
        <li key={i}><span className="a-top-bar" style={{ width: `${(Number(r.value) / max) * 100}%` }} /><span className="a-top-name">{r.name}</span><b>{Number(r.value).toLocaleString('en-US')}{unit}</b></li>
      ))}
    </ul>
  );
}
