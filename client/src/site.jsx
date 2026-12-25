// State shared across homepage sections:
//  - which service tab is open (header and footer links can open a tab),
//  - the free consultation pop-up,
//  - the referral code from /?ref=CODE (added to WhatsApp messages and the lead forms).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const SiteContext = createContext(null);
const REF_KEY = 'tvc_ref';
const REF_DAYS = 30;

function readStore() { try { return window.localStorage; } catch (e) { return null; } }

export function SiteProvider({ children }) {
  const [tab, setTab] = useState(0);
  const [consultOpen, setConsultOpen] = useState(false);
  const opener = useRef(null);
  const [ref, setRef] = useState({ code: null, type: null, discount: 0 });

  // Referral: remember ?ref=CODE for 30 days, then check it with the server.
  useEffect(() => {
    let code = null;
    const q = new URLSearchParams(location.search).get('ref');
    if (q) {
      code = q.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
      const st = readStore();
      if (st) { try { st.setItem(REF_KEY, JSON.stringify({ c: code, t: Date.now() })); } catch (e) { /* full */ } }
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
    }
    if (!code) {
      const st = readStore();
      if (st) { try { const o = JSON.parse(st.getItem(REF_KEY) || 'null'); if (o && Date.now() - o.t < REF_DAYS * 864e5) code = o.c; } catch (e) { /* bad value */ } }
    }
    if (!code) return;
    let alive = true;
    fetch('/api/public/referral/' + encodeURIComponent(code), { headers: { 'X-Requested-With': 'tvc' } })
      .then((r) => r.json())
      .then((d) => { if (alive && d.valid) setRef({ code, type: d.type, discount: Number(d.discount_aed) || 0 }); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // WhatsApp link with the referral code added to the message.
  const wa = useCallback((url) => {
    if (!ref.code) return url;
    try {
      const u = new URL(url);
      const text = u.searchParams.get('text') || 'Hello';
      if (text.indexOf(ref.code) < 0) u.searchParams.set('text', text + ' (Referral code: ' + ref.code + ')');
      return u.toString();
    } catch (e) { return url; }
  }, [ref.code]);

  // Links with data-tab="N" open that service tab and scroll to the services section.
  const openTab = useCallback((e) => {
    e.preventDefault();
    const n = Number(e.currentTarget.getAttribute('data-tab'));
    if (Number.isFinite(n)) setTab(n);
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const openConsult = useCallback((e) => {
    if (e) { e.preventDefault(); opener.current = e.currentTarget; }
    setConsultOpen(true);
  }, []);
  const closeConsult = useCallback(() => setConsultOpen(false), []);

  const value = useMemo(() => ({
    tab, setTab, openTab,
    consultOpen, openConsult, closeConsult, consultOpener: opener,
    wa, refCode: ref.code, refType: ref.type, refDiscount: ref.discount,
  }), [tab, openTab, consultOpen, openConsult, closeConsult, wa, ref]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const v = useContext(SiteContext);
  if (!v) throw new Error('useSite() must be used inside <SiteProvider>');
  return v;
}
