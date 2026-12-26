import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';

export default function Trusted() {
  const t = useT();
  const { wa } = useSite();
  // Checklist animation: once the list scrolls into view the lines slide in one by one and the ticks pop.
  // ck-ready is only set once JS runs, so without JS the list simply shows.
  const list = useRef(null);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = list.current; if (!el) return;
    setReady(true);
    if (!('IntersectionObserver' in window)) { setShown(true); return; }
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section id="trusted" style={{maxWidth: "1280px", margin: "0 auto", padding: "112px 36px 56px", display: "flex", flexWrap: "wrap", gap: "32px", alignItems: "stretch"}}>
      <aside className="book-band" style={{flex: "2 1 360px", minWidth: "0", background: "#1C1C1A", color: "#FFFFFF", borderRadius: "24px", padding: "clamp(28px,3.5vw,40px)", display: "flex", flexDirection: "column", gap: "22px", position: "relative", overflow: "hidden"}}>
        <span aria-hidden="true" className="bb-glow" style={{position: "absolute", right: "-90px", top: "-90px", width: "260px", height: "260px", borderRadius: "50%", background: "radial-gradient(circle,rgba(246,223,74,.25),rgba(246,223,74,0) 70%)"}} />
        <div style={{position: "relative", display: "flex", flexDirection: "column", gap: "10px"}}>
          <h2 style={{margin: "0", fontSize: "clamp(30px,4.07vw,52px)", lineHeight: "1.08", letterSpacing: "-0.02em", color: "#FFFFFF", textTransform: "none"}}>
            {t("Book your free consultation")}
          </h2>
          <p style={{margin: "0", fontSize: "15px", lineHeight: "1.6", color: "#D4D1CC"}}>
            {t("Tell us about your business and we’ll confirm what you need to file, and when.")}
          </p>
        </div>
        <ul ref={list} className={'ck-list' + (ready ? ' ck-ready' : '') + (shown ? ' ck-in' : '')} style={{position: "relative", listStyle: "none", margin: "0", padding: "20px 0 0", borderTop: "1px solid rgba(255,255,255,.15)", display: "flex", flexDirection: "column", gap: "12px"}}>
          <li style={{'--i': 0, display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.45"}}>
            <span aria-hidden="true" className="ck-ic" style={{flex: "none", width: "22px", height: "22px", borderRadius: "50%", background: "#F6DF4A", color: "#1C1C1A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginTop: "1px"}}>
              {"✓"}
            </span>
            {t("We check your VAT, Corporate Tax and e-invoicing obligations")}
          </li>
          <li style={{'--i': 1, display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.45"}}>
            <span aria-hidden="true" className="ck-ic" style={{flex: "none", width: "22px", height: "22px", borderRadius: "50%", background: "#F6DF4A", color: "#1C1C1A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginTop: "1px"}}>
              {"✓"}
            </span>
            {t("We deal with the FTA on your behalf")}
          </li>
          <li style={{'--i': 2, display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.45"}}>
            <span aria-hidden="true" className="ck-ic" style={{flex: "none", width: "22px", height: "22px", borderRadius: "50%", background: "#F6DF4A", color: "#1C1C1A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginTop: "1px"}}>
              {"✓"}
            </span>
            {t("Advice for free zone and mainland companies, including Qualifying Free Zone rules")}
          </li>
          <li style={{'--i': 3, display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.45"}}>
            <span aria-hidden="true" className="ck-ic" style={{flex: "none", width: "22px", height: "22px", borderRadius: "50%", background: "#F6DF4A", color: "#1C1C1A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginTop: "1px"}}>
              {"✓"}
            </span>
            {t("Clean, audit-ready records if the FTA reviews you")}
          </li>
          <li style={{'--i': 4, display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "15px", lineHeight: "1.45"}}>
            <span aria-hidden="true" className="ck-ic" style={{flex: "none", width: "22px", height: "22px", borderRadius: "50%", background: "#F6DF4A", color: "#1C1C1A", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginTop: "1px"}}>
              {"✓"}
            </span>
            {t("One team for VAT, Corporate Tax, excise, accounting and ESR")}
          </li>
        </ul>
        <div style={{position: "relative", marginTop: "auto", display: "flex", flexWrap: "wrap", gap: "10px"}}>
          <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20to%20book%20a%20free%20consultation%20for%20my%20business.")} rel="noopener" style={{background: "#F6DF4A", color: "#1C1C1A", textDecoration: "none", fontWeight: "600", padding: "15px 24px", borderRadius: "999px", fontSize: "15px"}} target="_blank">
            {t("Book on WhatsApp")}
          </a>
          {" "}
          <a className="pill" href="tel:+97143931773" style={{border: "1px solid rgba(255,255,255,.4)", color: "#FFFFFF", textDecoration: "none", padding: "14px 22px", borderRadius: "999px", fontSize: "15px"}}>
            {t("Call +971 4 393 1773")}
          </a>
        </div>
      </aside>
    </section>
  );
}
