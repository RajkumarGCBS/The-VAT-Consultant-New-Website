// Every page of the public site. The build pre-renders each path to
// dist/<path>/index.html, and the server serves exactly these paths.
import { CATEGORIES, SERVICES } from './lib/services.js';
import { INDUSTRIES, industryPath } from './lib/industries.js';

const SITE = 'The VAT Consultant';

export const ROUTES = [
  {
    path: '/', kind: 'home',
    title: 'VAT Consultants in Dubai, UAE | VAT, Corporate Tax & Accounting | The VAT Consultant',
    description: 'FTA-approved VAT consultants in Dubai with 19+ years of experience. VAT registration, VAT return filing, Corporate Tax, excise, accounting and ESR services across the UAE.',
  },
  ...CATEGORIES.map((c) => ({ path: c.slug, kind: 'category', id: c.id, title: c.title, description: c.intro })),
  ...SERVICES.map((s) => ({ path: s.slug, kind: 'service', slug: s.slug, title: s.title, description: s.intro })),
  {
    path: '/industries', kind: 'industries',
    title: 'Industries We Serve | UAE Tax by Sector | ' + SITE,
    description: 'VAT and Corporate Tax support for trading, real estate, free zone, e-commerce, construction, healthcare, hospitality and professional services businesses in the UAE.',
  },
  ...INDUSTRIES.map((i) => ({
    path: industryPath(i.id), kind: 'industry', id: i.id,
    title: `${i.name} Tax Services in UAE | VAT & Corporate Tax | ${SITE}`, description: i.intro,
  })),
  { path: '/tax-deadlines', kind: 'tool', id: 'deadlines', title: 'UAE Tax Deadlines 2026 | VAT, Corporate Tax & E-invoicing | ' + SITE, description: 'Live countdowns to the next VAT return, Corporate Tax return and e-invoicing deadlines in the UAE.' },
  { path: '/uae-tax-at-a-glance', kind: 'tool', id: 'glance', title: 'UAE Tax at a Glance | Rates & Thresholds | ' + SITE, description: 'UAE VAT and Corporate Tax rates, registration thresholds and a worked Corporate Tax example.' },
  { path: '/tax-news', kind: 'tool', id: 'news', title: 'Latest UAE Tax News | FTA & Ministry of Finance Updates | ' + SITE, description: 'The newest FTA and Ministry of Finance announcements, explained in plain language.' },
  { path: '/faq', kind: 'tool', id: 'faq', title: 'UAE Tax FAQ | VAT & Corporate Tax Questions | ' + SITE, description: 'Answers to common questions about UAE VAT, Corporate Tax and working with The VAT Consultant.' },
  { path: '/about-us', kind: 'about', title: 'About The VAT Consultant | Trusted Tax Experts in UAE', description: 'A Dubai-based, FTA-approved tax agency of chartered accountants helping UAE businesses with VAT, Corporate Tax, accounting and audit.' },
  { path: '/contact-us', kind: 'contact', title: 'Contact The VAT Consultant | VAT & Tax Experts in Dubai', description: 'Call, WhatsApp, email or visit The VAT Consultant in Al Karama, Dubai. Request a call back from a tax expert.' },
];

// "/vat-audit/" and "/vat-audit" are the same page.
export const normalise = (p) => (p && p !== '/' ? p.replace(/\/+$/, '') : '/') || '/';
export const findRoute = (p) => ROUTES.find((r) => r.path === normalise(p)) || null;
