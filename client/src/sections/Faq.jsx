import { useEffect, useRef, useState } from 'react';
import { useLang, useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';

// `heading` is "h1" when this section is the main content of its own page.
export default function Faq({ heading: H = 'h2' }) {
  const t = useT();
  // On its own page (/faq) the section has no photo; the homepage keeps it.
  const photo = H !== 'h1';
  const { wa } = useSite();
  // One answer open at a time; the first starts open.
  const [open, setOpen] = useState(0);
  const toggle = (k) => setOpen((o) => (o === k ? -1 : k));
  const { lang } = useLang();
  const list = useRef(null);
  const fig = useRef(null);
  // The photo keeps one fixed height: the list's height with only the first answer open
  // (how the page loads), so opening other answers never resizes it.
  useEffect(() => {
    const measure = () => {
      const l = list.current, f = fig.current; if (!l || !f) return;
      const answers = [...l.querySelectorAll(':scope > div > p')];
      const saved = answers.map((p) => p.style.display);
      answers.forEach((p, i) => { p.style.display = i === 0 ? 'block' : 'none'; });
      f.style.setProperty('--faq-h', l.offsetHeight + 'px');
      answers.forEach((p, i) => { p.style.display = saved[i]; });
    };
    measure();
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [lang]);
  return (
    <section id="faq" style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "32px"}} className="s-padding-56px-36px">
      <div style={photo ? {display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap"} : {display: "flex", flexDirection: "column", gap: "16px", alignItems: "center", textAlign: "center"}}>
        <H style={{margin: "0px", flex: photo ? "1 1 520px" : "none", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-520px">
          {t("Frequently asked questions")}
        </H>
        <p style={{margin: "0px", flex: photo ? "1 1 260px" : "none", maxWidth: photo ? "380px" : "560px", fontSize: "15px", lineHeight: "1.6", color: "rgb(107, 103, 99)"}}>
          {t("Clear answers to the questions UAE businesses ask us most about VAT and Corporate Tax.")}
        </p>
      </div>
      <div className="faq-grid" style={{display: "grid", gridTemplateColumns: photo ? "minmax(0,3fr) minmax(0,2fr)" : "minmax(0,1fr)", gap: "40px", alignItems: "start", justifyItems: photo ? undefined : "center"}}>
        <div ref={list} style={{borderTop: "1px solid rgb(236, 234, 230)", ...(photo ? {} : {width: "100%", maxWidth: "900px"})}}>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 0} onClick={() => toggle(0)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("Why should I hire a tax consultant in Dubai?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 0 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 0 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("UAE tax rules change often and penalties are steep. A consultant keeps your registrations, filings and records correct, so you avoid fines and claim every relief you are entitled to.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 1} onClick={() => toggle(1)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("What is Corporate Tax in the UAE?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 1 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 1 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("A federal tax on business profits. Taxable income up to AED 375,000 is taxed at 0%, and income above that at 9%.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 2} onClick={() => toggle(2)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("Who needs to register for Corporate Tax in Dubai?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 2 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 2 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("All UAE companies and other juridical persons, including free-zone entities, plus individuals whose business turnover exceeds AED 1 million in a year.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 3} onClick={() => toggle(3)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("Do Free Zone companies pay Corporate Tax?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 3 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 3 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("A Qualifying Free Zone Person can pay 0% on qualifying income if it meets the conditions; other income is taxed at the standard 9%.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 4} onClick={() => toggle(4)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("What happens if I fail to register for Corporate Tax?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 4 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 4 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("The FTA can impose an AED 10,000 penalty for late registration.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 5} onClick={() => toggle(5)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("What is VAT in the UAE?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 5 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 5 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("A 5% tax on most goods and services, in place since 1 January 2018.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 6} onClick={() => toggle(6)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("When is VAT registration mandatory in the UAE?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 6 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 6 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("When your taxable supplies and imports exceed AED 375,000 over the past 12 months, or are expected to in the next 30 days. Voluntary registration is possible from AED 187,500.")}
              </span>
            </p>
          </div>
          <div style={{borderBottom: "1px solid rgb(236, 234, 230)"}}>
            <button aria-expanded={open === 7} onClick={() => toggle(7)} style={{width: "100%", background: "none", border: "0px", padding: "22px 0px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "24px", textAlign: "left", fontSize: "19px", color: "rgb(28, 28, 26)"}}>
              <span className="sc-interp">
                {t("What services does a VAT consultant provide?")}
              </span>
              <span aria-hidden="true" className={'faq-chev' + (open === 7 ? ' is-open' : '')}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <p style={{display: open === 7 ? 'block' : 'none', margin: "0px 0px 22px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)", maxWidth: "760px"}}>
              <span className="sc-interp">
                {t("Registration, return filing, audits, refunds, de-registration and ongoing advisory — plus Corporate Tax, excise, accounting and ESR support.")}
              </span>
            </p>
          </div>
        </div>
        <figure ref={fig} className={photo ? "faq-fig" : undefined} style={photo ? {margin: "0", position: "relative", borderRadius: "24px", overflow: "hidden", background: "#FFF6B8"} : {margin: "0", width: "100%", display: "flex", justifyContent: "center"}}>
          {photo && <img alt="A consultant holding a folder, with the Burj Khalifa behind her" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MDAgOTAwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjcwMCIgaGVpZ2h0PSI5MDAiIGZpbGw9IiNGRkY2QjgiLz4KPGNpcmNsZSBjeD0iMzUwIiBjeT0iMzAwIiByPSIxOTAiIGZpbGw9IiNGNkRGNEEiLz4KPHRleHQgeD0iMzUwIiB5PSIzODAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJJbnRlcixBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjI2MCIgZm9udC13ZWlnaHQ9IjcwMCIgZmlsbD0iIzFDMUMxQSI+PzwvdGV4dD4KPGc+PHJlY3QgeD0iNjAiIHk9IjUyMCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSIxMTAiIHJ4PSIzMCIgZmlsbD0iI0ZGRkZGRiIvPjxwYXRoIGQ9Ik0xMjAgNjMwIGwtMTQgMzQgbDQ2IC0zNHoiIGZpbGw9IiNGRkZGRkYiLz48cmVjdCB4PSI5NiIgeT0iNTU2IiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI0NGQ0FDMSIvPjxyZWN0IHg9Ijk2IiB5PSI1ODYiIHdpZHRoPSIxMzAiIGhlaWdodD0iMTQiIHJ4PSI3IiBmaWxsPSIjQ0ZDQUMxIi8+PC9nPgo8Zz48cmVjdCB4PSIzMzAiIHk9IjY2MCIgd2lkdGg9IjMyMCIgaGVpZ2h0PSIxMTAiIHJ4PSIzMCIgZmlsbD0iIzFDMUMxQSIvPjxwYXRoIGQ9Ik01OTAgNzcwIGwxNCAzNCBsLTQ2IC0zNHoiIGZpbGw9IiMxQzFDMUEiLz48cmVjdCB4PSIzNjYiIHk9IjY5NiIgd2lkdGg9IjIxMCIgaGVpZ2h0PSIxNCIgcng9IjciIGZpbGw9IiNGNkRGNEEiLz48cmVjdCB4PSIzNjYiIHk9IjcyNiIgd2lkdGg9IjE0MCIgaGVpZ2h0PSIxNCIgcng9IjciIGZpbGw9IiM2QjY3NjMiLz48L2c+CjxjaXJjbGUgY3g9IjEyMCIgY3k9IjE1MCIgcj0iNDAiIGZpbGw9IiNGRkZGRkYiLz48dGV4dCB4PSIxMjAiIHk9IjE2NyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkludGVyLEFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDgiIGZvbnQtd2VpZ2h0PSI3MDAiIGZpbGw9IiMxQzFDMUEiPj88L3RleHQ+CjxjaXJjbGUgY3g9IjU5MCIgY3k9IjQ3MCIgcj0iMzAiIGZpbGw9IiMxQzFDMUEiLz48dGV4dCB4PSI1OTAiIHk9IjQ4MyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkludGVyLEFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMzYiIGZvbnQtd2VpZ2h0PSI3MDAiIGZpbGw9IiNGNkRGNEEiPiE8L3RleHQ+Cjwvc3ZnPg==" src="/assets/img/faq-uae-skyline.jpg" style={{position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 20%"}} />}
          <figcaption style={{...(photo ? {position: "absolute", left: "50%", transform: "translateX(-50%)", width: "calc(100% - 32px)", bottom: "16px"} : {width: "100%"}), maxWidth: "420px", boxSizing: "border-box", background: "#1C1C1A", color: "#FFFFFF", borderRadius: "16px", padding: "16px", display: "flex", flexDirection: "column", gap: "10px", alignItems: "center", textAlign: "center"}}>
            <b style={{fontSize: "16px"}}>
              {t("Still have a question?")}
            </b>
            <span style={{fontSize: "14px", color: "#D4D1CC"}}>
              {t("Ask a UAE tax specialist directly.")}
            </span>
            <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20have%20a%20tax%20question%20that%20is%20not%20in%20your%20FAQ.")} rel="noopener" style={{alignSelf: "center", background: "#F6DF4A", color: "#1C1C1A", textDecoration: "none", fontWeight: "600", padding: "11px 18px", borderRadius: "999px", fontSize: "14px"}} target="_blank">
              {t("Ask on WhatsApp")}
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
