// On phones (<= 760px) a grid of cards becomes a swipe row with arrows and position dots.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';

const PHONE = '(max-width:760px)';

export function useMedia(query = PHONE) {
  const [match, setMatch] = useState(false); // false on the server and the first render
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setMatch(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [query]);
  return match;
}

// Let a scrolling row bleed to the screen edge (or the edge of the coloured panel it sits in).
export function setGutter(el) {
  if (!el) return;
  el.style.removeProperty('--g');
  const host = el.parentElement, r = host.getBoundingClientRect(), cs = getComputedStyle(host);
  let edge = 0;
  for (let a = host; a && a !== document.body; a = a.parentElement) {
    const c = getComputedStyle(a);
    if (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && parseFloat(c.borderTopLeftRadius) > 0) { edge = a.getBoundingClientRect().left; break; }
  }
  el.style.setProperty('--g', Math.max(12, Math.round(r.left + parseFloat(cs.paddingLeft || 0) - edge)) + 'px');
}

const Left = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>);
const Right = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>);

/**
 * const c = useCarousel('news', [filter]);
 * <div ref={c.ref} className={'grid' + c.cls} {...c.props}>…cards…</div>{c.nav}
 * `deps` rebuild the row when its visible cards change (tab or filter).
 */
export function useCarousel(name, deps = []) {
  const t = useT();
  const phone = useMedia();
  const ref = useRef(null);
  const kids = useRef([]);
  const [st, setSt] = useState({ n: 0, i: 0, start: true, end: false, mt: null });

  const pad = (el) => parseFloat(getComputedStyle(el).paddingLeft) || 0;
  const current = useCallback(() => {
    const el = ref.current; if (!el) return 0;
    let best = 0, bd = 1e9;
    kids.current.forEach((k, i) => { const d = Math.abs((k.offsetLeft - el.offsetLeft - pad(el)) - el.scrollLeft); if (d < bd) { bd = d; best = i; } });
    return best;
  }, []);

  // Row height = tallest card that is at least half on screen.
  const fit = useCallback(() => {
    const el = ref.current; if (!el) return;
    const L = el.scrollLeft, R = L + el.clientWidth, base = el.getBoundingClientRect().left - L;
    let h = 0;
    kids.current.forEach((k) => {
      const kl = k.getBoundingClientRect().left - base, kr = kl + k.offsetWidth, vis = Math.min(kr, R) - Math.max(kl, L);
      if (vis >= k.offsetWidth * 0.5) h = Math.max(h, k.offsetHeight);
    });
    if (h) { const cs = getComputedStyle(el); el.style.height = (h + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) + 'px'; }
  }, []);

  const mark = useCallback(() => {
    const el = ref.current; if (!el || !kids.current.length) return;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const i = end ? kids.current.length - 1 : current();
    fit();
    setSt((s) => ({ ...s, n: kids.current.length, i, start: el.scrollLeft <= 4, end }));
  }, [current, fit]);

  const go = useCallback((i) => {
    const el = ref.current; const k = kids.current[Math.max(0, Math.min(i, kids.current.length - 1))];
    if (!el || !k) return;
    el.scrollTo({ left: k.offsetLeft - el.offsetLeft - pad(el), behavior: 'smooth' });
  }, []);

  // Build on phones, tear down on wider screens; rebuild when the visible cards change.
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    if (!phone) { el.style.height = ''; return; }
    setGutter(el);
    kids.current = [...el.children].filter((k) => getComputedStyle(k).display !== 'none');
    const pcs = getComputedStyle(el.parentElement);
    const mt = (pcs.display.includes('flex') || pcs.display.includes('grid')) ? (14 - (parseFloat(pcs.rowGap) || 0)) + 'px' : null;
    setSt((s) => ({ ...s, mt }));
    el.scrollLeft = 0;
    mark();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, mark, ...deps]);

  useEffect(() => {
    const el = ref.current; if (!phone || !el) return;
    let t;
    const onScroll = () => { clearTimeout(t); t = setTimeout(mark, 50); };
    const onResize = () => { setGutter(el); mark(); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('load', mark);
    return () => { clearTimeout(t); el.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); window.removeEventListener('load', mark); };
  }, [phone, mark]);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(st.i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(st.i - 1); }
  };

  const nav = phone ? (
    <div className="mnav" style={{ display: st.n > 1 ? undefined : 'none', marginTop: st.mt || undefined }}>
      <button type="button" className="marr" aria-label={t('Previous ' + name)} disabled={st.start} onClick={() => go(st.i - 1)}><Left /></button>
      <div className="mdots" aria-hidden="true">
        {Array.from({ length: st.n }, (_, j) => (
          <button key={j} type="button" tabIndex={-1} data-i={j} aria-current={j === st.i ? 'true' : 'false'} onClick={() => go(j)} />
        ))}
      </div>
      <button type="button" className="marr" aria-label={t('Next ' + name)} disabled={st.end} onClick={() => go(st.i + 1)}><Right /></button>
    </div>
  ) : null;

  return { ref, phone, cls: phone ? ' mcar' : '', props: phone ? { tabIndex: 0, onKeyDown } : {}, nav };
}
