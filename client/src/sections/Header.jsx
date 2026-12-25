import { useEffect, useRef, useState } from 'react';
import { useLang, useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';
import { MENUS, MenuItem, MegaServices } from '../lib/menu.jsx';
import { normalise } from '../routes.js';
import { SERVICES } from '../lib/services.js';

// Is the current page inside this menu? (Service pages belong to Services.)
const inMenu = (m, here) => m.items.some((i) => i.href === here)
  || (m.id === 'ddServices' && SERVICES.some((s) => s.slug === here))
  || (m.id === 'ddInd' && here === '/industries');

export default function Header() {
  const t = useT();
  const { wa } = useSite();
  // The current page, so its menu item can be marked. Empty until the page runs.
  const [here, setHere] = useState('');
  useEffect(() => setHere(normalise(location.pathname)), []);
  const { lang, toggle } = useLang();
  const [drop, setDrop] = useState(null);      // open dropdown id
  const [menu, setMenu] = useState(false);     // mobile menu
  const [scrolled, setScrolled] = useState(false);
  const hd = useRef(null);
  const burger = useRef(null);

  // Close dropdowns on outside click; Escape closes everything.
  useEffect(() => {
    const onDoc = (e) => { if (!e.target.closest('.hd-item')) setDrop(null); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setDrop(null);
      setMenu((m) => { if (m) burger.current?.focus(); return false; });
    };
    const onResize = () => { if (window.innerWidth > 1100) setMenu(false); };
    const onScroll = () => setScrolled(window.scrollY > 40);
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // The mobile menu sits under the header and locks page scrolling while open.
  useEffect(() => {
    if (!menu) return;
    document.documentElement.style.setProperty('--hdh', hd.current.getBoundingClientRect().bottom + 'px');
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [menu]);

  const ddButton = (id) => ({
    'aria-expanded': drop === id,
    onClick: (e) => { e.stopPropagation(); setDrop((d) => (d === id ? null : id)); },
  });
  const ddItem = (base, id) => base + (drop === id ? ' open' : '');
  // Following any link in a dropdown or the mobile menu closes it.
  const closeOnLink = (e) => { if (e.target.closest('a')) { setDrop(null); setMenu(false); } };
  const langButton = {
    onClick: (e) => { e.preventDefault(); toggle(); },
    lang: lang === 'ar' ? 'en' : 'ar',
    'aria-label': lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية',
  };
  const langFull = lang === 'ar' ? 'English' : 'العربية';
  const langShort = lang === 'ar' ? 'EN' : 'ع';

  return (
    <header className={'site-hd' + (scrolled ? ' scrolled' : '')} id="siteHd" ref={hd}>
      <div className="hd-main">
        <div className="hd-wrap">
          <a aria-label={t("The VAT Consultant home")} className="hd-logo" href="/">
            <img alt="The VAT Consultant" src="/assets/img/logo.svg?v=2" />
          </a>
          <nav aria-label={t("Primary")} className="hd-nav">
            <ul>
              <li>
                <a className="hd-link" href="/" aria-current={here === '/' ? 'page' : undefined}>
                  {t("Home")}
                </a>
              </li>
              {MENUS.map((m) => (
                <li className={ddItem('hd-item' + (m.id === 'ddServices' ? ' mega' : ''), m.id)} key={m.id}>
                  <button aria-controls={m.id} {...ddButton(m.id)} className={'hd-link' + (inMenu(m, here) ? ' here' : '')} type="button">
                    {t(m.label)}
                    <svg aria-hidden="true" className="cr" fill="none" height="12" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" width="12">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {m.id === 'ddServices' ? (
                    <div className="hd-drop dd-mega" id={m.id} onClick={closeOnLink}>
                      <MegaServices t={t} current={here} wa={wa} />
                    </div>
                  ) : (
                    <div className="hd-drop dd-grid" id={m.id} onClick={closeOnLink}>
                      {m.items.map((it) => <MenuItem item={it} t={t} current={here} key={it.key} />)}
                    </div>
                  )}
                </li>
              ))}
              <li>
                <a className="hd-link" href="/contact-us" aria-current={here === '/contact-us' ? 'page' : undefined}>
                  {t("Contact")}
                </a>
              </li>
            </ul>
          </nav>
          <div className="hd-actions">
            <button className="hd-btn ghost hd-lang" type="button" data-lang-toggle="" data-i18n-skip="" {...langButton}>
              <svg className="lg-ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className="lg-full">
                {langFull}
              </span>
              <span className="lg-short">
                {langShort}
              </span>
            </button>
            {" "}
            <a aria-label={t("Client and team login")} className="hd-btn ghost hd-login" href="/portal/">
              <svg aria-hidden="true" fill="none" height="17" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24" width="17">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              <span>
                {t("Login")}
              </span>
            </a>
            {" "}
            <a aria-label={t("WhatsApp Now")} className="hd-btn wa hd-wa" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20free%20advice%20on%20VAT%20%2F%20Corporate%20Tax%20for%20my%20business.")} rel="noopener" target="_blank">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
              </svg>
              <span>
                {t("WhatsApp Now")}
              </span>
            </a>
            {" "}
            <button aria-controls="mbMenu" aria-expanded={menu} aria-label={t(menu ? 'Close menu' : 'Open menu')} className="hd-burger" type="button" ref={burger} onClick={() => setMenu((m) => !m)}>
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </div>
      <div className="mb-menu" hidden={!menu} id="mbMenu" onClick={closeOnLink}>
        <button className="mb-lang" type="button" data-lang-toggle="" data-i18n-skip="" {...langButton}>
          <span className="lg-full">
            {langFull}
          </span>
          <span className="lg-short">
            {langShort}
          </span>
          <span aria-hidden="true">
            {"🌐"}
          </span>
        </button>
        {" "}
        <a className="mb-link" href="/">
          {t("Home")}
        </a>
        {MENUS.map((m) => (
          <details className="mb-acc" key={m.id}>
            <summary>
              {t(m.label)}
              <svg aria-hidden="true" className="cr" fill="none" height="12" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" width="12">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div className="mb-body">
              {m.items.map((it) => <MenuItem item={it} t={t} current={here} key={it.key} />)}
            </div>
          </details>
        ))}
        <a className="mb-link" href="/contact-us">
          {t("Contact")}
        </a>
        <a className="mb-link" href="/partners">
          {t("Become a partner")}
        </a>
        <div className="mb-cta">
          <a className="hd-btn wa" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20free%20advice%20on%20VAT%20%2F%20Corporate%20Tax%20for%20my%20business.")} rel="noopener" target="_blank">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
            </svg>
            {t("WhatsApp Now")}
          </a>
          <a className="hd-btn ghost" href="/portal/">
            <svg aria-hidden="true" fill="none" height="17" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24" width="17">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
            {t("Client login")}
          </a>
        </div>
        <div className="mb-contact">
          <a href="tel:+97143931773">
            <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="15">
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
            {"+971 4 393 1773"}
          </a>
          <a href="tel:+971567019408">
            <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="15">
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
            {"+971 56 701 9408"}
          </a>
          <a href="mailto:info@thevatconsultant.com">
            <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="15">
              <rect height="14" rx="2" width="18" x="3" y="5" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            {t("info@thevatconsultant.com")}
          </a>
          <span className="hd-badge">
            <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="15">
              <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            {t("FTA Approved Tax Agency")}
          </span>
        </div>
      </div>
    </header>
  );
}
