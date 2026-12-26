import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { useNow } from '../hooks/useNow.js';
import { useCarousel } from '../hooks/useCarousel.jsx';
import { deadlineCard, roadmapState } from '../lib/deadlines.js';
import { useSite } from '../site.jsx';

// `heading` is "h1" when this section is the main content of its own page.
export default function Deadlines({ heading: H = 'h2' }) {
  const t = useT();
  const { wa } = useSite();
  const now = useNow(1000);
  const card = { vat: deadlineCard('vat', now), ct: deadlineCard('ct', now), einv: deadlineCard('einv', now) };
  const ROADMAP = ['2026-07-01', '2026-10-30', '2027-01-01', '2027-03-31', '2027-07-01', '2027-10-01'];
  const rm = roadmapState(ROADMAP, now);
  const dotStyle = (i) => ({ position: 'absolute', top: '0', left: '0', width: '22px', height: '22px', borderRadius: '50%', border: '2px solid #A8A49E', background: rm[i] ? (rm[i] === 'passed' ? '#1C1C1A' : '#F6DF4A') : '#1C1C1A', color: rm[i] === 'passed' ? '#F6DF4A' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' });
  const nextChip = (i) => rm[i] === 'next' ? <span style={{ alignSelf: 'flex-start', fontSize: '12px', fontWeight: '600', background: '#F6DF4A', color: '#1C1C1A', borderRadius: '999px', padding: '2px 8px' }}>{t('Next')}</span> : null;
  const row = useCarousel('deadlines');
  // Roadmap animation: when it scrolls into view a yellow line grows from the first step to the
  // next one, the steps appear one by one and the next step pulses. The line is measured from
  // the dots themselves, so it follows the layout (row on desktop, column on phones, RTL).
  const nextIdx = rm.indexOf('next') >= 0 ? rm.indexOf('next') : (rm.every((x) => x === 'passed') ? rm.length - 1 : -1);
  const rmBox = useRef(null);
  const [rmIn, setRmIn] = useState(false);
  const [rmReady, setRmReady] = useState(false);
  const [prog, setProg] = useState(null);
  useEffect(() => {
    const el = rmBox.current; if (!el) return;
    setRmReady(true);
    if (!('IntersectionObserver' in window)) { setRmIn(true); return; }
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setRmIn(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = rmBox.current; if (!el || nextIdx < 0) { setProg(null); return; }
    const measure = () => {
      const dots = el.querySelectorAll('.rm-dot'); if (!dots[nextIdx]) return;
      // Layout offsets (not getBoundingClientRect), so the entrance animation's transforms do not skew the line.
      const c = (d) => { const li = d.offsetParent; return [li.offsetLeft + d.offsetLeft + d.offsetWidth / 2, li.offsetTop + d.offsetTop + d.offsetHeight / 2]; };
      const [x0, y0] = c(dots[0]); const [x1, y1] = c(dots[nextIdx]);
      const vertical = Math.abs(x1 - x0) < 2 && nextIdx > 0;
      setProg(vertical ? { left: x0 - 1, top: y0, width: 2, height: y1 - y0, v: true, rtl: false }
        : { left: Math.min(x0, x1), top: y0 - 1, width: Math.abs(x1 - x0), height: 2, v: false, rtl: x1 < x0 });
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [nextIdx]);
  return (
    <section id="deadlines" style={{maxWidth: "1280px", margin: "0 auto", padding: "28px 36px 56px"}}>
      <div style={{background: "#1C1C1A", color: "#FFFFFF", borderRadius: "24px", padding: "clamp(24px,4vw,48px)", display: "flex", flexDirection: "column", gap: "32px"}} className="s-padding">
        <div style={{display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-end", justifyContent: "space-between"}}>
          <H style={{margin: "0", fontSize: "52px", lineHeight: "1.1", textTransform: "uppercase", maxWidth: "620px", color: "#FFFFFF"}}>
            {t("UAE tax deadlines, counting down")}
          </H>
          <p style={{margin: "0", maxWidth: "380px", fontSize: "15px", lineHeight: "1.6", color: "#D4D1CC"}}>
            {t("Your exact dates depend on your tax period and revenue. Message us and we’ll confirm yours.")}
          </p>
        </div>
        <div ref={row.ref} className={row.cls.trim() || undefined} {...row.props} style={{display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: "16px"}}>
          <article className="dl" data-dl="vat" style={{background: "#252321", border: "1px solid #3A3835", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px"}}>
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#A8A49E"}}>
                {t("VAT")}
              </span>
              <span data-status="" style={{fontSize: "12px", borderRadius: "999px", padding: "4px 10px", background: card.vat.bg, color: card.vat.fg || "#1C1C1A", fontWeight: card.vat.fg === "#FFFFFF" ? 600 : undefined}}>
                {t(card.vat.status)}
              </span>
            </div>
            <h3 style={{margin: "0", fontSize: "24px", lineHeight: "1.2", color: "#FFFFFF"}} className="s-font-size-24px">
              {t("VAT return due")}
            </h3>
            <div aria-live="off" role="timer" style={{display: "flex", gap: "8px"}}>
              <div style={{flex: "1", background: "#F6DF4A", color: "#1C1C1A", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="d" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.vat.d}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Days")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="h" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.vat.h}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Hours")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="m" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.vat.m}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Mins")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="s" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.vat.s}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Secs")}
                </span>
              </div>
            </div>
            <p data-when="" style={{margin: "0", fontSize: "15px", color: "#FFFFFF"}}>
              {t(card.vat.when)}
            </p>
            <ul style={{listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px"}}>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Due 28 days after each monthly or quarterly tax period ends")}
                </span>
              </li>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Payment of VAT due is required by the same date")}
                </span>
              </li>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("A nil return is still required if you had no sales")}
                </span>
              </li>
            </ul>
            <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20need%20help%20filing%20my%20VAT%20return%20before%20the%2028th.")} rel="noopener" style={{marginTop: "auto", alignSelf: "flex-start", background: "#FFFFFF", color: "#1C1C1A", textDecoration: "none", fontSize: "14px", padding: "11px 18px", borderRadius: "999px"}} target="_blank">
              {t("Get help on WhatsApp ↗")}
            </a>
          </article>
          <article className="dl" data-dl="ct" style={{background: "#252321", border: "1px solid #3A3835", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px"}}>
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#A8A49E"}}>
                {t("Corporate Tax")}
              </span>
              <span data-status="" style={{fontSize: "12px", borderRadius: "999px", padding: "4px 10px", background: card.ct.bg, color: card.ct.fg || "#1C1C1A", fontWeight: card.ct.fg === "#FFFFFF" ? 600 : undefined}}>
                {t(card.ct.status)}
              </span>
            </div>
            <h3 style={{margin: "0", fontSize: "24px", lineHeight: "1.2", color: "#FFFFFF"}} className="s-font-size-24px">
              {t("CT return due")}
            </h3>
            <div aria-live="off" role="timer" style={{display: "flex", gap: "8px"}}>
              <div style={{flex: "1", background: "#F6DF4A", color: "#1C1C1A", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="d" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.ct.d}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Days")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="h" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.ct.h}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Hours")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="m" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.ct.m}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Mins")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="s" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.ct.s}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Secs")}
                </span>
              </div>
            </div>
            <p data-when="" style={{margin: "0", fontSize: "15px", color: "#FFFFFF"}}>
              {t(card.ct.when)}
            </p>
            <ul style={{listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px"}}>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Due 9 months after your financial year ends (shown for a 31 December year-end)")}
                </span>
              </li>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("File the return and pay the tax due by the same date")}
                </span>
              </li>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Late filing: AED 500 per month for the first 12 months, then AED 1,000 per month")}
                </span>
              </li>
            </ul>
            <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20need%20help%20with%20my%20Corporate%20Tax%20return.")} rel="noopener" style={{marginTop: "auto", alignSelf: "flex-start", background: "#FFFFFF", color: "#1C1C1A", textDecoration: "none", fontSize: "14px", padding: "11px 18px", borderRadius: "999px"}} target="_blank">
              {t("Get help on WhatsApp ↗")}
            </a>
          </article>
          <article className="dl" data-dl="einv" style={{background: "#252321", border: "1px solid #3A3835", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px"}}>
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#A8A49E"}}>
                {t("E-invoicing")}
              </span>
              <span data-status="" style={{fontSize: "12px", borderRadius: "999px", padding: "4px 10px", background: card.einv.bg, color: card.einv.fg || "#1C1C1A", fontWeight: card.einv.fg === "#FFFFFF" ? 600 : undefined}}>
                {t(card.einv.status)}
              </span>
            </div>
            <h3 style={{margin: "0", fontSize: "24px", lineHeight: "1.2", color: "#FFFFFF"}} className="s-font-size-24px">
              {t("E-invoicing go-live")}
            </h3>
            <div aria-live="off" role="timer" style={{display: "flex", gap: "8px"}}>
              <div style={{flex: "1", background: "#F6DF4A", color: "#1C1C1A", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="d" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.einv.d}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Days")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="h" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.einv.h}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Hours")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="m" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.einv.m}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Mins")}
                </span>
              </div>
              <div style={{flex: "1", background: "#2E2C2A", color: "#FFFFFF", borderRadius: "14px", padding: "12px 6px", textAlign: "center"}}>
                <span data-u="s" style={{display: "block", fontSize: "30px", lineHeight: "1", fontVariantNumeric: "tabular-nums"}}>
                  {card.einv.s}
                </span>
                <span style={{fontSize: "11px", opacity: ".8"}}>
                  {t("Secs")}
                </span>
              </div>
            </div>
            <p data-when="" style={{margin: "0", fontSize: "15px", color: "#FFFFFF"}}>
              {t(card.einv.when)}
            </p>
            <ul style={{listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px"}}>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Applies whether or not you are VAT registered")}
                </span>
              </li>
              <li style={{display: "flex", gap: "8px", fontSize: "13px", lineHeight: "1.5", color: "#D4D1CC"}}>
                <span aria-hidden="true" style={{color: "#F6DF4A"}}>
                  {"•"}
                </span>
                <span>
                  {t("Phase 2 and the full timeline are in the roadmap below")}
                </span>
              </li>
            </ul>
            <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20need%20help%20getting%20ready%20for%20UAE%20e-invoicing.")} rel="noopener" style={{marginTop: "auto", alignSelf: "flex-start", background: "#FFFFFF", color: "#1C1C1A", textDecoration: "none", fontSize: "14px", padding: "11px 18px", borderRadius: "999px"}} target="_blank">
              {t("Get help on WhatsApp ↗")}
            </a>
          </article>
        </div>
        {row.nav}
        <div className={'dl-roadmap' + (rmReady ? ' rm-ready' : '') + (rmIn ? ' rm-in' : '')} style={{'--rm-n': Math.max(nextIdx, 0), background: "#242220", border: "1px solid #3A3835", borderRadius: "20px", padding: "24px", color: "#FFFFFF", display: "flex", flexDirection: "column", gap: "14px", minWidth: "0"}}>
          <div style={{display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center"}}>
            <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#A8A49E"}}>
              {t("E-invoicing roadmap")}
            </span>
            <span style={{fontSize: "13px", color: "#A8A49E"}}>
              <span style={{display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1C1C1A", border: "1px solid #A8A49E", marginRight: "6px"}} />
              {t("Passed ")}
              <span style={{display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#F6DF4A", margin: "0 6px 0 14px", border: "1px solid #1C1C1A"}} />
              {t("Next")}
            </span>
          </div>
          <div ref={rmBox} style={{position: "relative"}}>
            <div aria-hidden="true" style={{position: "absolute", left: "11px", right: "11px", top: "10px", height: "2px", background: "#3A3835"}} className="s-top-10px" />
            {prog && <div aria-hidden="true" className={'rm-prog' + (prog.v ? ' v' : '') + (prog.rtl ? ' rtl' : '')} style={{left: prog.left + 'px', top: prog.top + 'px', width: prog.width + 'px', height: prog.height + 'px'}} />}
            <ol className="roadmap" style={{listStyle: "none", margin: "0", padding: "0", display: "grid", gridTemplateColumns: "repeat(6,minmax(0,1fr))", gap: "14px"}}>
              <li className="rm" data-d="2026-07-01" style={{'--i': 0, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[0] === 'next' ? ' is-next' : '')} style={dotStyle(0)}>{rm[0] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("1 Jul 2026")}
                </span>
                {nextChip(0)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Pilot and voluntary adoption")}
                </span>
              </li>
              <li className="rm" data-d="2026-10-30" style={{'--i': 1, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[1] === 'next' ? ' is-next' : '')} style={dotStyle(1)}>{rm[1] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("30 Oct 2026")}
                </span>
                {nextChip(1)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Phase 1 appoints provider")}
                </span>
              </li>
              <li className="rm" data-d="2027-01-01" style={{'--i': 2, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[2] === 'next' ? ' is-next' : '')} style={dotStyle(2)}>{rm[2] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("1 Jan 2027")}
                </span>
                {nextChip(2)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Phase 1 live (AED 50M+)")}
                </span>
              </li>
              <li className="rm" data-d="2027-03-31" style={{'--i': 3, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[3] === 'next' ? ' is-next' : '')} style={dotStyle(3)}>{rm[3] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("31 Mar 2027")}
                </span>
                {nextChip(3)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Phase 2 appoints provider")}
                </span>
              </li>
              <li className="rm" data-d="2027-07-01" style={{'--i': 4, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[4] === 'next' ? ' is-next' : '')} style={dotStyle(4)}>{rm[4] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("1 Jul 2027")}
                </span>
                {nextChip(4)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Phase 2 live (under AED 50M)")}
                </span>
              </li>
              <li className="rm" data-d="2027-10-01" style={{'--i': 5, position: "relative", display: "flex", flexDirection: "column", gap: "6px", paddingTop: "30px", minWidth: "0"}}>
                <span className={'rm-dot' + (rm[5] === 'next' ? ' is-next' : '')} style={dotStyle(5)}>{rm[5] === 'passed' ? '✓' : null}</span>
                <span style={{fontSize: "14px", fontWeight: "600"}}>
                  {t("1 Oct 2027")}
                </span>
                {nextChip(5)}
                <span style={{fontSize: "13px", lineHeight: "1.45", color: "#A8A49E"}}>
                  {t("Government entities live")}
                </span>
              </li>
            </ol>
          </div>
        </div>
        <p style={{margin: "0", fontSize: "12px", color: "#8F8B85"}}>
          {t("VAT and Corporate Tax count down to 11:59 pm Dubai time on the due date; e-invoicing counts down to the start of the go-live day. Where a deadline falls on a weekend or public holiday, it moves to the next working day. Sources: Federal Tax Authority; Ministry of Finance e-invoicing decisions.")}
        </p>
      </div>
    </section>
  );
}
