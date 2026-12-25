// Header submenus. The desktop dropdowns and the phone menu are both drawn
// from this list. Each item has an icon, a title and a one-line description.
// Every item links to its own page (`href`).
import { INDUSTRIES, industryPath } from './industries.js';
import { categoryOf, serviceByName } from './services.js';

const Icon = ({ children }) => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const ICONS = {
  // Services
  vat: <Icon><path d="M19 5 5 19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></Icon>,
  ct: <Icon><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M2 21h20M8 7h4M8 11h4M8 15h4" /></Icon>,
  accounting: <Icon><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01" /></Icon>,
  excise: <Icon><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></Icon>,
  esr: <Icon><path d="M9 3h6v3H9z" /><path d="M9 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-3" /><path d="m9 14 2 2 4-4" /></Icon>,
  more: <Icon><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Icon>,
  // Industries
  trading: <Icon><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></Icon>,
  'real-estate': <Icon><path d="M3 21h18M5 21V9l7-5 7 5v12" /><path d="M10 21v-6h4v6" /></Icon>,
  'free-zone': <Icon><path d="M4 4h16v16H4z" strokeDasharray="3 3" /><path d="M9 12l2 2 4-4" /></Icon>,
  ecommerce: <Icon><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.2a2 2 0 0 0 2 1.8h7.6a2 2 0 0 0 2-1.6L21 8H6" /></Icon>,
  construction: <Icon><path d="M2 20h20M4 20v-6a8 8 0 0 1 16 0v6" /><path d="M12 6v4M9 7l1 3M15 7l-1 3" /></Icon>,
  healthcare: <Icon><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></Icon>,
  hospitality: <Icon><path d="M17 8h1a4 4 0 0 1 0 8h-1" /><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" /><path d="M6 2v3M10 2v3M14 2v3" /></Icon>,
  professional: <Icon><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20" /></Icon>,
  // Tax tools
  deadlines: <Icon><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></Icon>,
  glance: <Icon><path d="M3 3v18h18" /><path d="M8 17v-5M12 17V8M16 17v-3M20 17V6" /></Icon>,
  news: <Icon><path d="M4 4h13v16H6a2 2 0 0 1-2-2z" /><path d="M17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3" /></Icon>,
  faq: <Icon><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" /></Icon>,
};

export const MENUS = [
  {
    id: 'ddServices', label: 'Services', items: [
      { key: 'vat', href: '/vat-services', title: 'VAT', desc: 'Registration, returns, audits and refunds' },
      { key: 'ct', href: '/corporate-tax', title: 'Corporate Tax', desc: 'Registration, filing and advisory' },
      { key: 'accounting', href: '/accounting-services', title: 'Accounting', desc: 'Bookkeeping, CFO and audit support' },
      { key: 'excise', href: '/excise-tax', title: 'Excise Tax', desc: 'Registration and excise returns' },
      { key: 'esr', href: '/esr-services', title: 'ESR', desc: 'Notification, registration and filing' },
      { key: 'more', href: '/more-services', title: 'More services', desc: 'goAML, TRC, customs and business setup' },
    ],
  },
  {
    id: 'ddInd', label: 'Industries',
    items: INDUSTRIES.map((i) => ({ key: i.id, href: industryPath(i.id), title: i.name, desc: i.desc })),
  },
  {
    id: 'ddTools', label: 'Tax tools', items: [
      { key: 'deadlines', href: '/tax-deadlines', title: 'Tax deadlines', desc: 'Live countdowns to every tax deadline' },
      { key: 'glance', href: '/uae-tax-at-a-glance', title: 'UAE tax at a glance', desc: 'Rates, thresholds and a worked example' },
      { key: 'news', href: '/tax-news', title: 'Latest tax news', desc: 'FTA and Ministry of Finance updates' },
      { key: 'faq', href: '/faq', title: 'FAQ', desc: 'Answers to common UAE tax questions' },
    ],
  },
];

// The Services mega menu: one column group per category, each listing its
// services by name, in this order, then the "Not sure what you need?" card.
const MEGA = [
  ['vat', ['VAT Registration', 'VAT De-Registration', 'VAT Return Filing', 'VAT Amendment', 'VAT Audit', 'VAT Refund']],
  ['ct', ['CT Implementation', 'CT Advisory', 'CT Registration', 'CT Filing']],
  ['accounting', ['Bookkeeping', 'Outsource CFO', 'Internal Audit', 'External Audit', 'Inventory Audit', 'Backlog Accounting']],
  ['excise', ['Excise Tax Registration', 'Excise Returns']],
  ['esr', ['ESR Notification', 'ESR Registration', 'ESR Filing']],
  ['more', ['goAML Registration', 'Tax Residency (TRC)', 'Custom Registration', 'Business Setup', 'Company Liquidation']],
];

const WA_HELP = 'https://wa.me/971567019408?text=' + encodeURIComponent('Hello, I am not sure which tax service I need. Can you advise?');

export function MegaServices({ t, current, wa }) {
  return (
    <>
      {MEGA.map(([id, names]) => {
        const c = categoryOf(id);
        return (
          <div className="mg-col" key={id}>
            <a className="mg-h" href={c.slug} aria-current={c.slug === current ? 'page' : undefined}>{t(c.name)}</a>
            <ul>
              {names.map(serviceByName).filter(Boolean).map((s) => (
                <li key={s.slug}><a href={s.slug} aria-current={s.slug === current ? 'page' : undefined}>{t(s.name)}</a></li>
              ))}
            </ul>
          </div>
        );
      })}
      <div className="mg-cta">
        <span className="mg-badge">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
          {t('FTA Approved')}
        </span>
        <b>{t('Not sure what you need?')}</b>
        <p>{t('Speak to a UAE tax specialist and find the right service for your business.')}</p>
        <a className="mg-wa" href={wa(WA_HELP)} target="_blank" rel="noopener">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41z" /></svg>
          {t('WhatsApp Now')}
        </a>
        <span className="mg-art" aria-hidden="true">
          <svg className="mg-wave" viewBox="0 0 300 140" preserveAspectRatio="none"><path d="M0 92C70 40 150 18 220 30S290 60 300 52V140H0Z" /></svg>
          <img className="mg-pic" src="/assets/img/menu-advisor.webp" alt="" loading="lazy" width="460" height="565" />
        </span>
      </div>
    </>
  );
}

// One submenu item. `current` is the path of the page being shown.
export function MenuItem({ item, t, current }) {
  return (
    <a className="dd-i" href={item.href} aria-current={item.href === current ? 'page' : undefined}>
      <span className="dd-ic">{ICONS[item.key]}</span>
      <b>{t(item.title)}</b>
      <span className="dd-d">{t(item.desc)}</span>
    </a>
  );
}
