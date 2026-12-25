import { useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { setGutter, useCarousel } from '../hooks/useCarousel.jsx';
import { useSite } from '../site.jsx';

// `heading` is "h1" when this section is the main content of its own page.
export default function News({ heading: H = 'h2' }) {
  const t = useT();
  const { wa } = useSite();
  const [filter, setFilter] = useState('all');
  const row = useCarousel('news', [filter]);
  const group = useRef(null);
  useLayoutEffect(() => {
    if (!row.phone) return;
    const fix = () => setGutter(group.current);
    fix(); window.addEventListener('resize', fix);
    return () => window.removeEventListener('resize', fix);
  }, [row.phone]);
  const btn = (f) => ({
    'aria-pressed': filter === f,
    onClick: () => setFilter(f),
    style: { border: '1px solid ' + (filter === f ? '#F6DF4A' : '#DDD9D2'), background: filter === f ? '#F6DF4A' : '#FFFFFF', borderRadius: '999px', padding: '10px 18px', fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit', color: '#1C1C1A' },
  });
  const card = (src) => ({ background: '#FFFFFF', border: '1px solid #ECEAE6', borderRadius: '20px', padding: '22px', display: filter === 'all' || filter === src ? 'flex' : 'none', flexDirection: 'column', gap: '12px', minWidth: '0' });
  return (
    <section id="news" style={{borderTop: "1px solid #ECEAE6"}}>
      <div style={{maxWidth: "1280px", margin: "0 auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "28px"}} className="s-padding">
        <div style={{display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-end", justifyContent: "space-between"}}>
          <div style={{display: "flex", flexDirection: "column", gap: "10px"}}>
            <H style={{margin: "0", fontSize: "52px", lineHeight: "1.1", textTransform: "uppercase"}}>
              {t("Latest tax news")}
            </H>
            <p style={{margin: "0", maxWidth: "520px", fontSize: "15px", lineHeight: "1.6", color: "#6B6763"}}>
              {t("The newest announcements from the Federal Tax Authority and the Ministry of Finance, explained in plain English. Updated 9 December 2026.")}
            </p>
          </div>
          <div aria-label={t("Filter news")} role="group" ref={group} style={{display: "flex", flexWrap: "wrap", gap: "8px"}}>
            <button {...btn('all')} className="nf" data-f="all" type="button">
              {t("All")}
            </button>
            {" "}
            <button {...btn('fta')} className="nf" data-f="fta" type="button">
              {t("FTA")}
            </button>
            {" "}
            <button {...btn('mof')} className="nf" data-f="mof" type="button">
              {t("Ministry of Finance")}
            </button>
          </div>
        </div>
        <div ref={row.ref} className={row.cls.trim() || undefined} {...row.props} style={{display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,320px),1fr))", gap: "16px"}}>
          <article className="news lift" data-src="fta" style={card('fta')}>
            <img className="news-img" src="/assets/img/news/fta-service-improvements.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#F6DF4A", borderRadius: "999px", padding: "4px 10px"}}>
                {t("FTA")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("1 Dec 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("FTA rolls out 130+ service improvements")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("Faster registration and refunds under the Zero Government Bureaucracy Programme, including an AI-powered tourist VAT refund platform.")}
            </p>
            <a href="https://tax.gov.ae/en/media.centre/news/federal.tax.authority.showcases.service.improvement.achievements.at.4th.meeting.of.the.third.phase.of.the.zero.government.bureaucracy.programme.aspx" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
          <article className="news lift" data-src="mof" style={card('mof')}>
            <img className="news-img" src="/assets/img/news/tax-information-exchange-forum.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#E6E3DD", borderRadius: "999px", padding: "4px 10px"}}>
                {t("Ministry of Finance")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("18 Nov 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("Tax Information Exchange Forum held in Dubai")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("The Ministry is strengthening how the UAE shares tax information with other countries, in line with international standards.")}
            </p>
            <a href="https://mof.gov.ae/en/news/ministry-of-finance-hosts-tax-information-exchange-forum-to-reinforce-compliance-with-international-standards-and-promote-transparency/" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
          <article className="news lift" data-src="fta" style={card('fta')}>
            <img className="news-img" src="/assets/img/news/corporate-tax-revenue-2025.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#F6DF4A", borderRadius: "999px", padding: "4px 10px"}}>
                {t("FTA")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("11 Nov 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("Corporate Tax revenue up 33.9% for 2025")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("On-time filing improved across Corporate Tax, VAT and Excise Tax. Excise returns are due 15 December and VAT returns 28 December.")}
            </p>
            <a href="https://tax.gov.ae/en/media.centre/news/fta.announces.corporate.tax.vat.and.excise.tax.and.tax.compliance.rates.statistics.aspx" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
          <article className="news lift" data-src="mof" style={card('mof')}>
            <img className="news-img" src="/assets/img/news/e-invoicing-ras-al-khaimah.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#E6E3DD", borderRadius: "999px", padding: "4px 10px"}}>
                {t("Ministry of Finance")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("27 Sep 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("E-invoicing awareness tour reaches Ras Al Khaimah")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("The Ministry and the FTA continue workshops across the emirates ahead of mandatory e-invoicing from 1 January 2027.")}
            </p>
            <a href="https://mof.gov.ae/en/news/ministry-of-finance-hosts-awareness-event-in-ras-al-khaimah-on-latest-einvoicing-updates/" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
          <article className="news lift" data-src="mof" style={card('mof')}>
            <img className="news-img" src="/assets/img/news/pillar-two-information-return.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#E6E3DD", borderRadius: "999px", padding: "4px 10px"}}>
                {t("Ministry of Finance")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("25 Aug 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("New rules on Pillar Two information returns")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("Ministerial Decision No. 133 of 2026 sets out which entities in large multinational groups must file.")}
            </p>
            <a href="https://mof.gov.ae/en/news/ministry-of-finance-issues-ministerial-decision-on-requirements-for-filing-pillar-two-information-return/" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
          <article className="news lift" data-src="mof" style={card('mof')}>
            <img className="news-img" src="/assets/img/news/small-business-relief-2029.webp?v=2" alt="" width="960" height="540" loading="lazy" decoding="async" />
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"}}>
              <span style={{fontSize: "12px", fontWeight: "600", background: "#E6E3DD", borderRadius: "999px", padding: "4px 10px"}}>
                {t("Ministry of Finance")}
              </span>
              <time style={{fontSize: "13px", color: "#6B6763"}}>
                {t("7 Aug 2026")}
              </time>
            </div>
            <h3 style={{margin: "0", fontSize: "20px", lineHeight: "1.3"}}>
              {t("Small Business Relief extended to 2029")}
            </h3>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#6B6763"}}>
              {t("Businesses with revenue of AED 3 million or less can keep claiming relief for tax periods ending on or before 31 December 2029.")}
            </p>
            <a href="https://mof.gov.ae/en/news/ministry-of-finance-announces-extension-of-small-business-relief-for-corporate-tax-purposes-until-31-december-2029/" rel="noopener" style={{marginTop: "auto", fontSize: "14px", color: "#1C1C1A", textDecoration: "underline", textUnderlineOffset: "3px"}} target="_blank">
              {t("Read the official announcement ↗")}
            </a>
          </article>
        </div>
        {row.nav}
        <div style={{display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #ECEAE6", paddingTop: "20px"}}>
          <span style={{fontSize: "14px", color: "#6B6763"}}>
            {t("Not sure how an update affects your business?")}
          </span>
          <div style={{display: "flex", flexWrap: "wrap", gap: "10px"}}>
            <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20have%20a%20question%20about%20a%20recent%20FTA%20or%20Ministry%20of%20Finance%20update.")} rel="noopener" style={{background: "#1C1C1A", color: "#FFFFFF", textDecoration: "none", padding: "12px 20px", borderRadius: "999px", fontSize: "14px"}} target="_blank">
              {t("Ask us on WhatsApp")}
            </a>
            {" "}
            <a className="pill" href="https://tax.gov.ae/en/" rel="noopener" style={{border: "1px solid #DDD9D2", color: "#1C1C1A", textDecoration: "none", padding: "11px 18px", borderRadius: "999px", fontSize: "14px"}} target="_blank">
              {t("FTA website ↗")}
            </a>
            {" "}
            <a className="pill" href="https://mof.gov.ae/en/media-center/press-release-archives/" rel="noopener" style={{border: "1px solid #DDD9D2", color: "#1C1C1A", textDecoration: "none", padding: "11px 18px", borderRadius: "999px", fontSize: "14px"}} target="_blank">
              {t("Ministry of Finance news ↗")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
