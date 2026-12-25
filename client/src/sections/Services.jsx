import { useLayoutEffect, useRef } from 'react';
import { useT } from '../i18n.jsx';
import { setGutter, useCarousel } from '../hooks/useCarousel.jsx';
import { useSite } from '../site.jsx';
import { CATEGORIES } from '../lib/services.js';

// Tab order on this section, as category ids from lib/services.js.
const TAB_CATS = ['vat', 'ct', 'excise', 'accounting', 'esr', 'more'];

// Card descriptions wrap onto exactly three lines: when a text is short enough
// to fit in fewer, its paragraph is narrowed until it fills three. Measured in
// the browser, so it follows the screen size, zoom, font and language.
function fitThreeLines(root) {
  if (!root) return;
  const lines = (span) => new Set([...span.getClientRects()].map((r) => Math.round(r.top))).size;
  for (const p of root.querySelectorAll('.sv-desc')) {
    const span = p.firstElementChild;
    p.style.maxWidth = '';
    if (!span || !p.offsetParent || lines(span) >= 3) continue;
    const full = p.clientWidth;
    let lo = Math.floor(full * 0.25), hi = full;   // widest width that still gives 3 lines
    p.style.maxWidth = lo + 'px';
    if (lines(span) < 3) { p.style.maxWidth = ''; continue; }
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      p.style.maxWidth = mid + 'px';
      if (lines(span) >= 3) lo = mid; else hi = mid;
    }
    p.style.maxWidth = lo + 'px';
    if (lines(span) !== 3) p.style.maxWidth = '';
  }
}

export default function Services() {
  const t = useT();
  const { openConsult, wa, tab, setTab } = useSite();
  const row = useCarousel('services', [tab]);
  const tablist = useRef(null);
  const section = useRef(null);
  useLayoutEffect(() => {
    const el = section.current;
    let frame = 0;
    const fit = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => fitThreeLines(el)); };
    fitThreeLines(el);
    // refit when a card changes width (window resize, phone swipe row, tab switch)
    const widths = new WeakMap();
    const ro = new ResizeObserver((list) => {
      let changed = false;
      for (const e of list) { const w = Math.round(e.contentRect.width); if (widths.get(e.target) !== w) { widths.set(e.target, w); changed = true; } }
      if (changed) fit();
    });
    el.querySelectorAll('article').forEach((card) => ro.observe(card));
    // and when the text changes (English <-> Arabic)
    const mo = new MutationObserver(fit);
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    // and when a font finishes loading (the Arabic font loads on first switch)
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener?.('loadingdone', fit);
    return () => { ro.disconnect(); mo.disconnect(); document.fonts?.removeEventListener?.('loadingdone', fit); cancelAnimationFrame(frame); };
  }, [tab, t]);
  useLayoutEffect(() => {
    if (!row.phone) return;
    const fix = () => setGutter(tablist.current);
    fix(); window.addEventListener('resize', fix);
    return () => window.removeEventListener('resize', fix);
  }, [row.phone]);
  const tabProps = (i) => ({
    'aria-selected': tab === i,
    onClick: () => setTab(i),
  });
  const tabStyle = (i) => ({ border: '1px solid ' + (tab === i ? 'rgb(246, 223, 74)' : 'rgb(221, 217, 210)'), borderRadius: '999px', padding: '12px 22px', fontSize: '15px', background: tab === i ? 'rgb(246, 223, 74)' : 'rgb(255, 255, 255)', color: 'rgb(28, 28, 26)' });
  // Only the open tab's panel is the phone swipe row.
  const panel = (i) => ({ ref: tab === i ? row.ref : undefined, className: tab === i ? row.cls.trim() || undefined : undefined, ...(tab === i ? row.props : {}) });
  const panelStyle = (i) => ({ display: tab === i ? 'grid' : 'none', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' });
  return (
    <section id="services" ref={section} style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "36px"}} className="s-padding-56px-36px">
      <div style={{display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap"}}>
        <h2 style={{margin: "0px", flex: "1 1 520px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-520px">
          {t("Every UAE tax service, one expert team")}
        </h2>
        <p style={{margin: "0px", flex: "1 1 260px", maxWidth: "320px", fontSize: "15px", lineHeight: "1.6", color: "rgb(107, 103, 99)"}}>
          {t("From registration to returns, audits and refunds, every tax your business deals with is handled by one team.")}
        </p>
        <a onClick={openConsult} className="pill" href="#whatsapp" data-consult="" aria-haspopup="dialog" style={{background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", textDecoration: "none", padding: "18px 40px", borderRadius: "999px", fontSize: "15px"}}>
          {t("Get free advice")}
        </a>
      </div>
      <div aria-label={t("Service categories")} role="tablist" ref={tablist} style={{display: "flex", gap: "8px", flexWrap: "wrap"}}>
        <button {...tabProps(0)} role="tab" style={tabStyle(0)}>
          <span className="sc-interp">
            {t("VAT")}
          </span>
        </button>
        <button {...tabProps(1)} role="tab" style={tabStyle(1)}>
          <span className="sc-interp">
            {t("Corporate Tax")}
          </span>
        </button>
        <button {...tabProps(2)} role="tab" style={tabStyle(2)}>
          <span className="sc-interp">
            {t("Excise Tax")}
          </span>
        </button>
        <button {...tabProps(3)} role="tab" style={tabStyle(3)}>
          <span className="sc-interp">
            {t("Accounting")}
          </span>
        </button>
        <button {...tabProps(4)} role="tab" style={tabStyle(4)}>
          <span className="sc-interp">
            {t("ESR")}
          </span>
        </button>
        <button {...tabProps(5)} role="tab" style={tabStyle(5)}>
          <span className="sc-interp">
            {t("More Services")}
          </span>
        </button>
      </div>
      <div aria-label={t("VAT services")} role="tabpanel" {...panel(0)} style={panelStyle(0)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 11v6M9 14h6" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-services-vat-registration-services-uae">
              {t("VAT Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register your business under VAT with the FTA, with all paperwork handled for you.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M9 14h6" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-services-vat-de-registration-services">
              {t("VAT De-Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Cancel your VAT registration cleanly when your business no longer needs it.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20De-Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT De-Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 17v-6M9 14l3-3 3 3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-services-vat-return-filing-uae">
              {t("VAT Return Filing")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Accurate, on-time VAT returns so you never face a late-filing penalty.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20Return%20Filing.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT Return Filing ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M4 20h4L19 9l-4-4L4 16z" />
              <path d="M13 7l4 4" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-amendment">
              {t("VAT Amendment")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Update your VAT registration whenever your business details change.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20Amendment.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT Amendment ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z" />
              <path d="M20 20l-5.6-5.6" />
              <path d="M8 10l1.5 1.5 2.5-3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-audit">
              {t("VAT Audit")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("A full review of your VAT records to keep you compliant and audit-ready.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20Audit.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT Audit ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
              <path d="M12 7v10M14.5 9.5c0-1-1-1.5-2.5-1.5s-2.5.6-2.5 1.7c0 2.3 5 1.3 5 3.6 0 1.1-1 1.7-2.5 1.7s-2.5-.5-2.5-1.5" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-refund">
              {t("VAT Refund")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Claim back the VAT you are entitled to, with complete documentation.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20VAT%20Refund.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about VAT Refund ↗")}
          </a>
        </article>
      </div>
      {tab === 0 && row.nav}
      <div aria-label={t("Corporate Tax services")} role="tabpanel" {...panel(1)} style={panelStyle(1)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
              <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/corporate-tax-implementation">
              {t("CT Implementation")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Set up your books and processes for Corporate Tax from day one.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20CT%20Implementation.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about CT Implementation ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M9 18h6M10 21h4" />
              <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/corporate-tax-advisory">
              {t("CT Advisory")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Expert advice tailored to your structure, free-zone status and growth plans.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20CT%20Advisory.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about CT Advisory ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 11v6M9 14h6" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/corporate-tax-registration">
              {t("CT Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register your business for UAE Corporate Tax before the deadline.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20CT%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about CT Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 17v-6M9 14l3-3 3 3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/corporate-tax-filing-uae">
              {t("CT Filing")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Prepare and file your Corporate Tax return accurately and on time.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20CT%20Filing.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about CT Filing ↗")}
          </a>
        </article>
      </div>
      {tab === 1 && row.nav}
      <div aria-label={t("Excise Tax services")} role="tabpanel" {...panel(2)} style={panelStyle(2)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
              <path d="M3 8l9 5 9-5M12 13v8" />
              <path d="M7.5 5.5l9 5" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/excise-registration">
              {t("Excise Tax Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register for excise tax if you import, produce or store excise goods.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Excise%20Tax%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Excise Tax Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 17v-6M9 14l3-3 3 3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/excise-tax-returns">
              {t("Excise Returns")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Timely excise return submissions with full supporting records.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Excise%20Returns.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Excise Returns ↗")}
          </a>
        </article>
      </div>
      {tab === 2 && row.nav}
      <div aria-label={t("Accounting services")} role="tabpanel" {...panel(3)} style={panelStyle(3)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M4 4h11a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3z" />
              <path d="M4 18a3 3 0 0 1 3-3h11" />
              <path d="M8 8h6" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/accounting-book-keeping">
              {t("Bookkeeping")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Clean, reconciled books every month, ready for tax and audit.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Bookkeeping.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Bookkeeping ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M3 20h18" />
              <path d="M5 16l5-5 4 4 6-7" />
              <path d="M16 8h4v4" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-services-outsource-cfo-services">
              {t("Outsource CFO")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Senior finance leadership without the cost of a full-time hire.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Outsource%20CFO.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Outsource CFO ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z" />
              <path d="M20 20l-5.6-5.6" />
              <path d="M8 10l1.5 1.5 2.5-3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/internal-audit">
              {t("Internal Audit")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Independent review of your controls, processes and risks.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Internal%20Audit.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Internal Audit ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
              <path d="m9 12 2 2 4-4" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/external-auditing">
              {t("External Audit")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Meet legal requirements with certified external audit support.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20External%20Audit.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about External Audit ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
              <path d="M3 8l9 5 9-5M12 13v8" />
              <path d="M7.5 5.5l9 5" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/inventory-audit">
              {t("Inventory Audit")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Verify stock levels and valuations against your records.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Inventory%20Audit.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Inventory Audit ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
              <path d="M12 7v5l3 2" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/vat-backlog-accounting">
              {t("Backlog Accounting")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Catch up on pending periods quickly and correctly.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Backlog%20Accounting.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Backlog Accounting ↗")}
          </a>
        </article>
      </div>
      {tab === 3 && row.nav}
      <div aria-label={t("ESR services")} role="tabpanel" {...panel(4)} style={panelStyle(4)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z" />
              <path d="M10 21h4" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/esr-notification">
              {t("ESR Notification")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Submit your Economic Substance notification on time.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20ESR%20Notification.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about ESR Notification ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
              <path d="M3 12h18" />
              <path d="M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/esr-registration">
              {t("ESR Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register your entity under the Economic Substance Regulations.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20ESR%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about ESR Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M12 17v-6M9 14l3-3 3 3" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/esr-filing">
              {t("ESR Filing")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Prepare and file your economic substance report.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20ESR%20Filing.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about ESR Filing ↗")}
          </a>
        </article>
      </div>
      {tab === 4 && row.nav}
      <div aria-label={t("More Services services")} role="tabpanel" {...panel(5)} style={panelStyle(5)}>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
              <path d="m9 12 2 2 4-4" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/goaml-registration">
              {t("goAML Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register on goAML to meet UAE anti-money-laundering rules.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20goAML%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about goAML Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12z" />
              <path d="M8.5 13.5 7 21l5-3 5 3-1.5-7.5" />
              <path d="" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/tax-residency-certificate-uae">
              {t("Tax Residency (TRC)")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Get your Tax Residency Certificate to claim treaty benefits.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Tax%20Residency%20%28TRC%29.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Tax Residency (TRC) ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M3 7h11v9H3z" />
              <path d="M14 10h4l3 3v3h-7" />
              <path d="M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/custom-registration">
              {t("Custom Registration")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Register with UAE customs to import and export goods.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Custom%20Registration.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Custom Registration ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M3 7h18v13H3z" />
              <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M3 13h18" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/business-setup-consultants-experts">
              {t("Business Setup")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Start your company in the UAE with end-to-end support.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Business%20Setup.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Business Setup ↗")}
          </a>
        </article>
        <article className="lift" style={{background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "28px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "230px"}}>
          <span style={{width: "48px", height: "48px", borderRadius: "14px", background: "rgb(255, 246, 184)", display: "flex", alignItems: "center", justifyContent: "center"}}>
            <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
              <path d="M3 4h18v4H3z" />
              <path d="M5 8v12h14V8" />
              <path d="M10 12h4" />
            </svg>
          </span>
          <h3 style={{margin: "0px", fontSize: "21px"}}>
            <a className="sv-link sc-interp" href="/company-liquidation">
              {t("Company Liquidation")}
            </a>
          </h3>
          <p className="sv-desc" style={{margin: "0px", fontSize: "14px", lineHeight: "1.55", color: "rgb(107, 103, 99)", flexGrow: "1"}}>
            <span className="sc-interp">
              {t("Close your company properly, with all tax obligations settled.")}
            </span>
          </p>
          <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20help%20with%20Company%20Liquidation.")} rel="noopener" style={{alignSelf: "flex-start", background: "rgb(255, 255, 255)", textDecoration: "none", fontSize: "14px", padding: "11px 20px", borderRadius: "999px"}} target="_blank">
            {t("Ask about Company Liquidation ↗")}
          </a>
        </article>
      </div>
      {tab === 5 && row.nav}
      {(() => {
        const c = CATEGORIES.find((x) => x.id === TAB_CATS[tab]);
        return (
          <a className="sv-all" href={c.slug}>
            {t('View all ' + c.name + ' services')}
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        );
      })()}
    </section>
  );
}
