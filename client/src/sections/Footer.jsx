import { useEffect, useRef } from 'react';
import { useT } from '../i18n.jsx';
import { useMedia } from '../hooks/useCarousel.jsx';
import { useSite } from '../site.jsx';
import { INDUSTRIES, industryPath } from '../lib/industries.js';
import { categoryOf, servicesIn } from '../lib/services.js';

// Footer service columns in display order, with the key each column had before.
const FT_SERVICES = [['vat', 's0'], ['ct', 's1'], ['accounting', 's3'], ['excise', 's2'], ['esr', 's4'], ['more', 's5']];

export default function Footer() {
  const t = useT();
  const { wa, openConsult } = useSite();
  const phone = useMedia();
  const ft = useRef(null);

  // Link columns are always open on wider screens and fold up on phones.
  useEffect(() => {
    ft.current.querySelectorAll('.fcol').forEach((d) => { d.open = !phone; });
  }, [phone]);
  const onSummary = (e) => { if (!phone) e.preventDefault(); };
  return (
    <footer id="company" className="site-ft" ref={ft}>
      <div className="ft-main">
        <div className="ft-wrap">
          <div className="ft-top">
            <div className="ft-brand">
              <a href="/" className="ft-logo" aria-label={t("The VAT Consultant – back to top")}>
                <img alt="The VAT Consultant" src="/assets/img/logo-dark.svg?v=2" />
              </a>
              <p className="ft-tag">
                {t("We help businesses navigate the complex world of ")}
                <span>
                  {t("TAX.")}
                </span>
              </p>
              <span className="ft-badge">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                {t("FTA Approved Tax Agency")}
              </span>
            </div>
            <div className="ft-reach">
              <ul className="ft-contact">
                <li>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  <a href="https://www.google.com/maps/search/?api=1&query=Hamsah-A%20Building%2C%203A%20St%2C%20Al%20Karama%2C%20Dubai" target="_blank" rel="noopener">
                    <address>
                      {t("Office 413, 4th Floor, Hamsah-A Building, 3A St, Al Karama, Dubai")}
                    </address>
                  </a>
                </li>
                <li>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                  </svg>
                  <span>
                    <a href="tel:+971567019408">
                      {"+971 56 701 9408"}
                    </a>
                    <a href="tel:+97143931773">
                      {"+971 4 393 1773"}
                    </a>
                  </span>
                </li>
                <li>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18v12H3z" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                  <a href="mailto:info@thevatconsultant.com">
                    {t("info@thevatconsultant.com")}
                  </a>
                </li>
              </ul>
            </div>
            <div className="ft-side">
              <div className="ft-box ft-alert">
                <span className="ft-box-ic">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
                    <path d="M10 20a2 2 0 0 0 4 0" />
                  </svg>
                </span>
                <div>
                  <b>
                    {t("Never miss an FTA deadline")}
                  </b>
                  <p>
                    {t("Get VAT, Corporate Tax and e-invoicing reminders on WhatsApp.")}
                  </p>
                  <a className="fbtn fbtn-yel" href={wa("https://wa.me/971567019408?text=Hello%2C%20please%20send%20me%20VAT%2C%20Corporate%20Tax%20and%20e-invoicing%20deadline%20reminders.")} target="_blank" rel="noopener">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                    </svg>
                    {t("Get reminders")}
                  </a>
                </div>
              </div>
            </div>
          </div>
          <nav className="ft-links" aria-label={t("Footer")}>
            <div className="ft-svc">
              <span className="ft-label">
                {t("Our services")}
              </span>
              <div className="ft-svc-grid">
                {FT_SERVICES.map(([id, key]) => {
                  const c = categoryOf(id);
                  return (
                    <details className="fcol" data-fcol={key} open key={id}>
                      <summary onClick={onSummary}>
                        <span>
                          {t(c.name)}
                        </span>
                        <i aria-hidden="true" />
                      </summary>
                      <div className="fcol-links">
                        {servicesIn(id).map((x) => (
                          <a className="fl" href={x.slug} key={x.slug}>
                            {t(x.name)}
                          </a>
                        ))}
                        <a className="fl fl-all" href={c.slug}>
                          {t("View all")}
                        </a>
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
            <div className="ft-more-w">
              <span className="ft-label">
                {t("Explore")}
              </span>
              <div className="ft-more">
                <details className="fcol" data-fcol="co" open>
                  <summary onClick={onSummary}>
                    <span>
                      {t("Company")}
                    </span>
                    <i aria-hidden="true" />
                  </summary>
                  <div className="fcol-links">
                    <a className="fl" href="/about-us">
                      {t("About us")}
                    </a>
                    <a className="fl" href="/about-us#why">
                      {t("Why choose us")}
                    </a>
                    <a className="fl" href="/about-us#about">
                      {t("Made in UAE")}
                    </a>
                    <a className="fl" href="/about-us#process">
                      {t("Our process")}
                    </a>
                    <a className="fl" href="/about-us#reviews">
                      {t("Client reviews")}
                    </a>
                    <a className="fl" href="/about-us#awards">
                      {t("Awards & media")}
                    </a>
                    <a onClick={openConsult} className="fl" href="/contact-us" data-consult="" aria-haspopup="dialog">
                      {t("Free consultation")}
                    </a>
                    <a className="fl" href="/partners">
                      {t("Become a partner")}
                    </a>
                    <a className="fl" href="/contact-us">
                      {t("Contact us")}
                    </a>
                  </div>
                </details>
                <details className="fcol" data-fcol="in" open>
                  <summary onClick={onSummary}>
                    <span>
                      {t("Industries")}
                    </span>
                    <i aria-hidden="true" />
                  </summary>
                  <div className="fcol-links">
                    {INDUSTRIES.map((i) => (
                      <a className="fl" href={industryPath(i.id)} key={i.id}>
                        {t(i.name)}
                      </a>
                    ))}
                  </div>
                </details>
                <details className="fcol" data-fcol="tt" open>
                  <summary onClick={onSummary}>
                    <span>
                      {t("Tax tools")}
                    </span>
                    <i aria-hidden="true" />
                  </summary>
                  <div className="fcol-links">
                    <a className="fl" href="/tax-deadlines">
                      {t("Tax deadlines")}
                    </a>
                    <a className="fl" href="/uae-tax-at-a-glance">
                      {t("UAE tax at a glance")}
                    </a>
                    <a className="fl" href="/tax-news">
                      {t("Latest tax news")}
                    </a>
                    <a className="fl" href="/blog">
                      {t("Blog")}
                    </a>
                    <a className="fl" href="/faq">
                      {t("FAQ")}
                    </a>
                    <a className="fl ext" href="https://tax.gov.ae" target="_blank" rel="noopener">
                      {t("FTA & EmaraTax ")}
                      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 4h6v6" />
                        <path d="M20 4 10 14" />
                        <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                      </svg>
                    </a>
                    <a className="fl ext" href="https://mof.gov.ae" target="_blank" rel="noopener">
                      {t("Ministry of Finance ")}
                      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 4h6v6" />
                        <path d="M20 4 10 14" />
                        <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                      </svg>
                    </a>
                  </div>
                </details>
                <details className="fcol" data-fcol="cl" open>
                  <summary onClick={onSummary}>
                    <span>
                      {t("Clients")}
                    </span>
                    <i aria-hidden="true" />
                  </summary>
                  <div className="fcol-links">
                    <a className="fl" href="/portal/" target="_blank" rel="noopener">
                      {t("Client login")}
                    </a>
                    <a className="fl" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20am%20an%20existing%20client%20and%20need%20help%20with%20my%20account.")} target="_blank" rel="noopener">
                      {t("Client support")}
                    </a>
                    <a className="fl" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20to%20upload%20documents%20for%20my%20VAT%20/%20Corporate%20Tax%20filing.")} target="_blank" rel="noopener">
                      {t("Send documents")}
                    </a>
                    <a onClick={openConsult} className="fl" href="/contact-us" data-consult="" aria-haspopup="dialog">
                      {t("Book a consultation")}
                    </a>
                    <a className="fl" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20a%20quote%20for%20your%20services.")} target="_blank" rel="noopener">
                      {t("Get a quote")}
                    </a>
                  </div>
                </details>
                <div className="ft-em">
                  <span className="ft-label">
                    {t("Serving all seven emirates")}
                  </span>
                  <ul>
                    <li>
                      {t("Dubai")}
                    </li>
                    <li>
                      {t("Abu Dhabi")}
                    </li>
                    <li>
                      {t("Sharjah")}
                    </li>
                    <li>
                      {t("Ajman")}
                    </li>
                    <li>
                      {t("Umm Al Quwain")}
                    </li>
                    <li>
                      {t("Ras Al Khaimah")}
                    </li>
                    <li>
                      {t("Fujairah")}
                    </li>
                  </ul>
                  <div className="ft-follow">
                    <span className="ft-label">
                      {t("Follow us")}
                    </span>
                    <div className="ft-soc">
                    <a className="fsoc" href="https://www.facebook.com/people/The-VAT-Consultant/100093155177809/" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on Facebook")}>
                      <svg aria-hidden="true" fill="currentColor" height="20" stroke="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5z" />
                      </svg>
                    </a>
                    <a className="fsoc" href="https://www.instagram.com/the_vat_consultant/" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on Instagram")}>
                      <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.3 6.6h.01" />
                      </svg>
                    </a>
                    <a className="fsoc" href="https://x.com/vat_consultants" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on X (Twitter)")}>
                      <svg aria-hidden="true" fill="currentColor" height="20" stroke="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" />
                      </svg>
                    </a>
                    <a className="fsoc" href="https://www.youtube.com/@TheVATConsultant" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on YouTube")}>
                      <svg aria-hidden="true" fill="currentColor" height="20" stroke="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z" />
                      </svg>
                    </a>
                    <a className="fsoc" href="https://in.pinterest.com/thevatconsultant/" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on Pinterest")}>
                      <svg aria-hidden="true" fill="currentColor" height="20" stroke="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.8 0-2.5-1.8-4.3-4.4-4.3-3 0-4.8 2.3-4.8 4.6 0 .9.3 1.9.8 2.4.1.1.1.2.1.3l-.3 1.2c0 .2-.2.3-.4.2-1.4-.6-2.2-2.6-2.2-4.2 0-3.4 2.5-6.6 7.2-6.6 3.8 0 6.7 2.7 6.7 6.3 0 3.8-2.4 6.8-5.7 6.8-1.1 0-2.2-.6-2.5-1.3l-.7 2.6c-.2 1-.9 2.2-1.4 2.9A10 10 0 1 0 12 2z" />
                      </svg>
                    </a>
                    <a className="fsoc" href="https://ae.linkedin.com/company/thevatconsultant" target="_blank" rel="noopener" aria-label={t("The VAT Consultant on LinkedIn")}>
                      <svg aria-hidden="true" fill="currentColor" height="20" stroke="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
                        <path d="M4.5 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 9h3v12H3zm6 0h2.9v1.7c.4-.8 1.4-1.9 3.3-1.9 3.1 0 3.8 2 3.8 4.7V21h-3v-6.6c0-1.6 0-3.5-2.1-3.5s-2.4 1.6-2.4 3.4V21H9z" />
                      </svg>
                    </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </nav>
          <div className="ft-legal">
            <span>
              {t("© 2026 The VAT Consultant. All rights reserved.")}
            </span>
            {" "}
            <span className="ft-legal-r">
              <button type="button" className="ft-up" aria-label={t("Back to top")} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 19V5" />
                  <path d="m5 12 7-7 7 7" />
                </svg>
                <span>
                  {t("Top")}
                </span>
              </button>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
