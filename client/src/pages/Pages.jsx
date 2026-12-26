// The inner pages of the site: service categories, services, industries,
// tax tools, About and Contact. Each is a page hero followed by its content;
// App.jsx adds the header, the contact block and the footer around them.
import { Fragment, useState } from 'react';
import { PHONE_RE, EMAIL_RE, sendLead } from '../lib/leads.js';
import { useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';
import { CATEGORIES, SERVICES, categoryOf, servicesIn, serviceByName, chatAbout } from '../lib/services.js';
import { INDUSTRIES, INDUSTRIES_PAGE, industryPath } from '../lib/industries.js';
import Deadlines from '../sections/Deadlines.jsx';
import Glance from '../sections/Glance.jsx';
import News from '../sections/News.jsx';
import Faq from '../sections/Faq.jsx';
import About from '../sections/About.jsx';
import Why from '../sections/Why.jsx';
import Process from '../sections/Process.jsx';
import Reviews from '../sections/Reviews.jsx';
import Awards from '../sections/Awards.jsx';
import Trusted from '../sections/Trusted.jsx';

const WA_GENERAL = 'https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20free%20advice%20on%20VAT%20%2F%20Corporate%20Tax%20for%20my%20business.';

export const Svg = ({ children, size = 18, ...p }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
);
const Check = () => <Svg size={16}><path d="m5 12 5 5L20 7" /></Svg>;
export const Arrow = () => <Svg size={16} className="pg-arrow"><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
export const WaIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41z" />
  </svg>
);

export function Crumbs({ items }) {
  const t = useT();
  return (
    <nav className="pg-crumbs" aria-label={t('Breadcrumb')}>
      <ol>
        <li><a href="/">{t('Home')}</a></li>
        {items.map(([label, href], i) => (
          <li key={i}>{href ? <a href={href}>{t(label)}</a> : <span aria-current="page">{t(label)}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

const GoogleG = () => (
  <svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);

// The top of every inner page. id="top" lets the floating pill hide over it.
// With `img`: text on the left (breadcrumb, heading, intro, buttons,
// Google rating) and the photo in a rounded card on the right with an
// "FTA Approved Tax Agency" badge.
export function PageHero({ crumbs, kicker, h1, intro, chat = WA_GENERAL, compact, img, imgPos }) {
  const t = useT();
  const { openConsult, wa } = useSite();
  if (img) {
    const rating = t('5.0 from 1,400+ Google reviews');
    return (
      <section id="top" className="pg-hero-w">
        <div className="pg-hero split">
          <div className="pg-hero-txt">
            <Crumbs items={crumbs} />
            {h1 && <h1 dir="auto">{t(h1)}</h1>}
            {intro && <p className="pg-intro" dir="auto">{t(intro)}</p>}
            <div className="pg-actions">
              <a className="pg-btn yellow" href="/contact-us" onClick={openConsult} data-consult="" aria-haspopup="dialog">
                {t('Get free advice')}
                <Svg size={18} className="pg-ne"><path d="M7 17 17 7M8 7h9v9" /></Svg>
              </a>
              <a className="pg-btn outline" href={wa(chat)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
            </div>
            <div className="pg-rating">
              <GoogleG />
              <span className="pg-stars" aria-hidden="true">{'★★★★★'}</span>
              <span>{rating.startsWith('5.0') ? <><b>5.0</b>{rating.slice(3)}</> : rating}</span>
            </div>
          </div>
          <div className="pg-hero-pic">
            <img src={img} alt="" style={imgPos ? { objectPosition: imgPos } : undefined} />
            <span className="pg-hero-badge">
              <span className="pg-badge-ic"><Svg size={20} strokeWidth="2.2"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></Svg></span>
              {t('FTA Approved Tax Agency')}
            </span>
          </div>
        </div>
      </section>
    );
  }
  const body = (
    <>
      <Crumbs items={crumbs} />
      {kicker && <span className="pg-kicker">{t(kicker)}</span>}
      {h1 && <h1 dir="auto">{t(h1)}</h1>}
      {intro && <p className="pg-intro" dir="auto">{t(intro)}</p>}
      {!compact && (
        <div className="pg-actions">
          <a className="pg-btn dark" href="/contact-us" onClick={openConsult} data-consult="" aria-haspopup="dialog">{t('Get free advice')}</a>
          <a className="pg-btn wa" href={wa(chat)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
        </div>
      )}
    </>
  );
  return (
    <section id="top" className="pg-hero-w">
      <div className={'pg-hero' + (compact ? ' compact' : '')}>{body}</div>
    </section>
  );
}

// Sticky side card: talk to an expert, then links to sibling pages.
function Aside({ chat, title, links, current }) {
  const t = useT();
  const { wa } = useSite();
  return (
    <aside className="pg-aside">
      <div className="pg-cta">
        <b>{t('Talk to a tax expert')}</b>
        <p>{t('Get a free first consultation. Message us on WhatsApp or call our office.')}</p>
        <a className="pg-btn wa" href={wa(chat)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
        <a className="pg-call" href="tel:+97143931773"><Svg size={16}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></Svg>+971 4 393 1773</a>
      </div>
      {links && (
        <nav className="pg-side" aria-label={t(title)}>
          <b>{t(title)}</b>
          {links.map(([label, href]) => (
            <a key={href} href={href} aria-current={href === current ? 'page' : undefined}>{t(label)}<Arrow /></a>
          ))}
        </nav>
      )}
    </aside>
  );
}

// A step written "Title: what happens" shows the title in bold.
function Step({ text }) {
  const t = useT();
  const s = t(text);
  const at = s.indexOf(': ');
  if (at > 0 && at < 48) {
    const rest = s.slice(at + 2);
    return <span dir="auto"><b>{s.slice(0, at)}</b>{rest.charAt(0).toUpperCase() + rest.slice(1)}</span>;
  }
  return <span dir="auto">{s}</span>;
}

const DocIcon = () => <Svg size={22}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></Svg>;

// One section of a service, category or industry page. Besides paragraphs,
// lists, steps and sub-sections it can hold numbered feature `cards`
// ([title, text] pairs), a highlighted `note`, and `docs: true`, which draws
// the section as a document checklist panel.
function Block({ b }) {
  const t = useT();
  return (
    <section className={'pg-block' + (b.docs ? ' docs' : '')}>
      <h2 dir="auto">{b.docs && <span className="pg-docic"><DocIcon /></span>}{t(b.h)}</h2>
      {b.p && b.p.map((x, i) => <p key={i} dir="auto">{t(x)}</p>)}
      {b.list && <ul className="pg-list">{b.list.map((x, i) => <li key={i}><Check /><span dir="auto">{t(x)}</span></li>)}</ul>}
      {b.cards && (
        <div className="pg-feat">
          {b.cards.map(([h, p], i) => (
            <div className="pg-fcard" key={i}>
              <span className="pg-fnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <b dir="auto">{t(h)}</b>
              <p dir="auto">{t(p)}</p>
            </div>
          ))}
        </div>
      )}
      {b.steps && <ol className="pg-steps">{b.steps.map((x, i) => <li key={i}><span>{i + 1}</span><Step text={x} /></li>)}</ol>}
      {b.subs && b.subs.map((u, i) => (
        <div className="pg-sub" key={i}>
          <h3 dir="auto">{t(u.h)}</h3>
          {u.p && u.p.map((x, j) => <p key={j} dir="auto">{t(x)}</p>)}
          {u.list && <ul className="pg-list">{u.list.map((x, j) => <li key={j}><Check /><span dir="auto">{t(x)}</span></li>)}</ul>}
        </div>
      ))}
      {b.note && (
        <div className="pg-note" role="note">
          <Svg size={20}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></Svg>
          <p dir="auto">{t(b.note)}</p>
        </div>
      )}
      {b.after && b.after.map((x, i) => <p key={i} dir="auto">{t(x)}</p>)}
    </section>
  );
}

// The key figures for a service, in a strip under the hero.
function Facts({ items }) {
  const t = useT();
  if (!items || !items.length) return null;
  return (
    <div className="pg-facts-w">
      <dl className="pg-facts" aria-label={t('Key facts')}>
        {items.map(([v, l]) => (
          <div key={v}><dt dir="auto">{t(v)}</dt><dd dir="auto">{t(l)}</dd></div>
        ))}
      </dl>
    </div>
  );
}

// A dark band halfway down a service page: free advice or WhatsApp.
export function Band({ chat }) {
  const t = useT();
  const { openConsult, wa } = useSite();
  return (
    <section className="pg-band">
      <div>
        <b>{t('Need help with this?')}</b>
        <p>{t('Our tax experts review your situation and handle everything for you, from the first document to the final approval.')}</p>
      </div>
      <div className="pg-band-act">
        <a className="pg-btn yellow" href="/contact-us" onClick={openConsult} data-consult="" aria-haspopup="dialog">{t('Get free advice')}</a>
        <a className="pg-btn wa" href={wa(chat)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
      </div>
    </section>
  );
}

function Faqs({ items }) {
  const t = useT();
  if (!items || !items.length) return null;
  return (
    <section className="pg-block">
      <h2>{t('Frequently asked questions')}</h2>
      <div className="pg-faq">
        {items.map(([q, a], i) => (
          <details key={i}>
            <summary><span dir="auto">{t(q)}</span><i aria-hidden="true" /></summary>
            <p dir="auto">{t(a)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// A grid of cards that each link to a page.
function Cards({ items }) {
  const t = useT();
  return (
    <div className="pg-cards">
      {items.map((s) => (
        <a className="pg-card lift" href={s.href} key={s.href}>
          <b dir="auto">{t(s.name)}</b>
          <span dir="auto">{t(s.desc)}</span>
          <em>{t('Learn more')}<Arrow /></em>
        </a>
      ))}
    </div>
  );
}

const card = (s) => ({ href: s.slug, name: s.name, desc: s.short });

export function ServicePage({ slug }) {
  const s = SERVICES.find((x) => x.slug === slug);
  const c = categoryOf(s.cat);
  const t = useT();
  const sibs = servicesIn(s.cat).map((x) => [x.name, x.slug]);
  const related = servicesIn(s.cat).filter((x) => x.slug !== slug).slice(0, 3);
  // The help band goes after the middle section (only on pages with 3+ sections).
  const bandAt = s.blocks.length >= 3 ? Math.ceil(s.blocks.length / 2) : -1;
  return (
    <>
      <PageHero crumbs={[[c.name, c.slug], [s.name]]} kicker={c.name} h1={s.h1} intro={s.intro} chat={chatAbout(s.name)} img={s.img || c.img} imgPos={s.img ? s.imgPos : c.imgPos} />
      <Facts items={s.facts} />
      <div className="pg-body">
        <div className="pg-main">
          {s.blocks.map((b, i) => (
            <Fragment key={i}>
              {i === bandAt && <Band chat={chatAbout(s.name)} />}
              <Block b={b} />
            </Fragment>
          ))}
          <Faqs items={s.faqs} />
          {related.length > 0 && (
            <section className="pg-block">
              <h2>{t('Related services')}</h2>
              <Cards items={related.map(card)} />
            </section>
          )}
        </div>
        <Aside chat={chatAbout(s.name)} title={'More ' + c.name + ' services'} links={sibs} current={s.slug} />
      </div>
    </>
  );
}

export function CategoryPage({ id }) {
  const t = useT();
  const c = categoryOf(id);
  // Categories with an overview: services first, then the guide, with the side card.
  if (c.blocks) {
    const others = CATEGORIES.filter((x) => x.id !== id).map((x) => [x.name, x.slug]);
    return (
      <>
        <PageHero crumbs={[[c.name]]} kicker="Services" h1={c.h1} intro={c.intro} chat={chatAbout(c.name + ' services')} img={c.img} imgPos={c.imgPos} />
        <div className="pg-body">
          <div className="pg-main">
            <section className="pg-block">
              <h2>{t(c.servicesH || 'Our ' + c.name + ' services')}</h2>
              {c.servicesP && <p dir="auto">{t(c.servicesP)}</p>}
              <Cards items={servicesIn(id).map(card)} />
            </section>
            {c.blocks.map((b, i) => <Block b={b} key={i} />)}
            <Faqs items={c.faqs} />
          </div>
          <Aside chat={chatAbout(c.name + ' services')} title="Other services" links={others} />
        </div>
      </>
    );
  }
  return (
    <>
      <PageHero crumbs={[[c.name]]} kicker="Services" h1={c.h1} intro={c.intro} chat={chatAbout(c.name + ' services')} img={c.img} imgPos={c.imgPos} />
      <div className="pg-wrap">
        <Cards items={servicesIn(id).map(card)} />
        <div className="pg-other">
          <b>{t('Other services')}</b>
          <div>
            {CATEGORIES.filter((x) => x.id !== id).map((x) => <a key={x.id} href={x.slug}>{t(x.name)}</a>)}
          </div>
        </div>
      </div>
    </>
  );
}

const industryLinks = () => INDUSTRIES.map((i) => [i.name, industryPath(i.id)]);

export function IndustriesPage() {
  const t = useT();
  const p = INDUSTRIES_PAGE;
  return (
    <>
      <PageHero crumbs={[['Industries']]} h1={p.h1} intro={p.intro} img={p.img} />
      <div className="pg-body">
        <div className="pg-main">
          <section className="pg-block">
            <h2>{t(p.cardsH)}</h2>
            <p dir="auto">{t(p.cardsP)}</p>
            <Cards items={INDUSTRIES.map((i) => ({ href: industryPath(i.id), name: i.name, desc: i.desc }))} />
          </section>
          {p.blocks.map((b, i) => <Block b={b} key={i} />)}
          <Faqs items={p.faqs} />
        </div>
        <Aside chat={WA_GENERAL} title="Our services" links={CATEGORIES.map((c) => [c.name, c.slug])} />
      </div>
    </>
  );
}

// An industry page: the sector's tax rules, then the services that help,
// then the common mistakes and the rest of the guide, then the FAQs.
export function IndustryPage({ id }) {
  const t = useT();
  const ind = INDUSTRIES.find((i) => i.id === id);
  const related = ind.services.map(serviceByName).filter(Boolean);
  const [first, ...rest] = ind.blocks;
  return (
    <>
      <PageHero crumbs={[['Industries', '/industries'], [ind.name]]} h1={ind.h1 || ind.name} intro={ind.intro} chat={ind.url} img={ind.img} imgPos={ind.imgPos} />
      <div className="pg-body">
        <div className="pg-main">
          <Block b={first} />
          <section className="pg-block">
            <h2>{t('Services for your business')}</h2>
            <p dir="auto">{t('These are the services that businesses in this sector ask us for most often.')}</p>
            <Cards items={related.map(card)} />
          </section>
          {rest.map((b, i) => <Block b={b} key={i} />)}
          <Faqs items={ind.faqs} />
        </div>
        <Aside chat={ind.url} title="Other industries" links={industryLinks()} current={industryPath(id)} />
      </div>
    </>
  );
}

const TOOLS = {
  deadlines: { name: 'Tax deadlines', Section: Deadlines },
  glance: { name: 'UAE tax at a glance', Section: Glance },
  news: { name: 'Latest tax news', Section: News },
  faq: { name: 'FAQ', Section: Faq },
};

export function ToolPage({ id }) {
  const tool = TOOLS[id];
  return (
    <>
      <PageHero compact crumbs={[['Tax tools'], [tool.name]]} />
      <div className="pg-tool"><tool.Section heading="h1" /></div>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageHero crumbs={[['About us']]} img="/assets/img/why-uae-pair.jpg" h1="Trusted tax experts in the UAE" intro="The VAT Consultant is a Dubai-based, FTA-approved tax agency. Our chartered accountants help businesses across all seven emirates with VAT, Corporate Tax, accounting and audit." />
      <About />
      <Why />
      <Process />
      <Reviews />
      <Awards />
      <Trusted />
    </>
  );
}

// Contact page: no photo hero. The top shows the ways to reach us next to a
// message form (it posts to /api/public/leads like the call-back form), then
// links for existing clients and partners.
const MAPS_LINK = 'https://www.google.com/maps/search/?api=1&query=Hamsah-A%20Building%2C%203A%20St%2C%20Al%20Karama%2C%20Dubai';
const SERVICE_OPTIONS = ['VAT', 'Corporate Tax', 'E-invoicing', 'Accounting & Audit', 'Excise Tax', 'ESR', 'Business Setup', 'Other'];

function ContactForm() {
  const t = useT();
  const { wa, refCode } = useSite();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const onSubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const v = (n) => f.elements[n].value.trim();
    const data = { name: v('name'), phone: v('phone'), email: v('email'), company: v('company'), service: f.elements.service.value, message: v('message'), website: f.elements.website.value };
    if (refCode) data.ref = refCode;
    if (data.name.length < 2) { setMsg('Please enter your name.'); f.elements.name.focus(); return; }
    if (!PHONE_RE.test(data.phone)) { setMsg('Please enter a valid phone number.'); f.elements.phone.focus(); return; }
    if (data.email && !EMAIL_RE.test(data.email)) { setMsg('Please enter a valid email.'); f.elements.email.focus(); return; }
    setBusy(true); setMsg('Sending…');
    const r = await sendLead(data);
    setBusy(false);
    if (r.ok) { setMsg(''); setDone(true); } else setMsg(r.error);
  };
  if (done) {
    return (
      <div className="ct-done" role="status">
        <span className="ct-done-ic"><Svg size={28}><path d="m5 12 5 5L20 7" /></Svg></span>
        <h2>{t('Thank you! We have your message.')}</h2>
        <p>{t('A tax consultant will contact you on the number you gave us. If it is urgent, message us on WhatsApp.')}</p>
        <div className="ct-done-act">
          <a className="pg-btn outline" href={wa(WA_GENERAL)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
          <button type="button" className="ct-link" onClick={() => setDone(false)}>{t('Send another message')}</button>
        </div>
      </div>
    );
  }
  return (
    <form className="ct-form" noValidate onSubmit={onSubmit}>
      <h2>{t('Send us a message')}</h2>
      <p className="ct-form-sub">{t('Tell us a little about your business and what you need. A tax consultant will get back to you.')}</p>
      <div className="ct-fields">
        <label><span>{t('Your name')} <i aria-hidden="true">*</i></span><input name="name" autoComplete="name" required maxLength="120" /></label>
        <label><span>{t('Phone / WhatsApp')} <i aria-hidden="true">*</i></span><input name="phone" type="tel" dir="ltr" autoComplete="tel" required placeholder={t('+971 5x xxx xxxx')} maxLength="24" /></label>
        <label><span>{t('Email')}</span><input name="email" type="email" dir="ltr" autoComplete="email" maxLength="200" /></label>
        <label><span>{t('Company name')}</span><input name="company" autoComplete="organization" maxLength="200" /></label>
        <label className="full"><span>{t('What do you need help with?')}</span>
          <select name="service" defaultValue="">
            <option value="">{t('Choose…')}</option>
            {SERVICE_OPTIONS.map((o) => <option key={o} value={o}>{t(o)}</option>)}
          </select>
        </label>
        <label className="full"><span>{t('Message')}</span><textarea name="message" rows="4" maxLength="2000" placeholder={t('For example: we are a trading company in Dubai and need to register for Corporate Tax.')} /></label>
      </div>
      <label className="cb-hp" aria-hidden="true">{t('Website')}<input name="website" tabIndex="-1" autoComplete="off" /></label>
      <button type="submit" className="pg-btn yellow ct-submit" disabled={busy}>{t(busy ? 'Sending…' : 'Send message')}<Svg className="pg-ne"><path d="M7 17 17 7M8 7h9v9" /></Svg></button>
      <p className="ct-note">{t('Fields marked * are required. We only use your details to reply to you.')}</p>
      <p className="ct-msg" role="status" aria-live="polite">{t(msg)}</p>
    </form>
  );
}

export function ContactPage() {
  const t = useT();
  const { wa } = useSite();
  const rating = t('5.0 from 1,400+ Google reviews');
  const ic = {
    wa: <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z" />,
    call: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
    mail: <><rect height="14" rx="2" width="18" x="3" y="5" /><path d="m3 7 9 6 9-6" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  };
  return (
    <>
      <section id="top" className="ct-top">
        <Crumbs items={[['Contact us']]} />
        <div className="ct-head">
          <h1 dir="auto">{t('Talk to a UAE tax expert')}</h1>
          <p className="ct-intro">{t('Questions about VAT, Corporate Tax, accounting or e-invoicing? Send us a message or reach us directly. Your first consultation is free.')}</p>
        </div>
        <div className="ct-grid">
          <div className="ct-left">
            <ul className="ct-methods">
              <li className="ct-m wa">
                <span className="ct-ic"><WaIcon /></span>
                <div><b>{t('WhatsApp')}</b><span dir="ltr">+971 56 701 9408</span></div>
                <a className="ct-go" href={wa(WA_GENERAL)} target="_blank" rel="noopener">{t('Chat now')}<Arrow /></a>
              </li>
              <li className="ct-m">
                <span className="ct-ic"><Svg size={20}>{ic.call}</Svg></span>
                <div><b>{t('Call us')}</b><span><a href="tel:+97143931773" dir="ltr">+971 4 393 1773</a><span className="ct-sep">·</span><a href="tel:+971567019408" dir="ltr">+971 56 701 9408</a></span></div>
                <a className="ct-go" href="tel:+97143931773">{t('Call now')}<Arrow /></a>
              </li>
              <li className="ct-m">
                <span className="ct-ic"><Svg size={20}>{ic.mail}</Svg></span>
                <div><b>{t('Email us')}</b><span>info@<wbr />thevatconsultant.com</span></div>
                <a className="ct-go" href="mailto:info@thevatconsultant.com">{t('Send an email')}<Arrow /></a>
              </li>
              <li className="ct-m">
                <span className="ct-ic"><Svg size={20}>{ic.pin}</Svg></span>
                <div><b>{t('Visit us')}</b><span>{t('Office 413, 4th Floor, Hamsah-A Building, 3A St, Al Karama, Dubai')}</span></div>
                <a className="ct-go" href={MAPS_LINK} target="_blank" rel="noopener">{t('Get directions')}<Arrow /></a>
              </li>
            </ul>
            <div className="pg-rating ct-rating"><GoogleG /><span className="pg-stars" aria-hidden="true">★★★★★</span><span>{rating}</span></div>
          </div>
          <div className="ct-card"><ContactForm /></div>
        </div>
      </section>

      <section className="ct-more" aria-label={t('Other ways we can help')}>
        <a className="ct-more-c lift" href="/portal/" target="_blank" rel="noopener">
          <span className="ct-ic"><Svg size={20}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg></span>
          <b>{t('Already a client?')}</b>
          <span>{t('Log in to your portal to send documents, check filings and message your consultant.')}</span>
          <em>{t('Client login')}<Arrow /></em>
        </a>
        <a className="ct-more-c lift" href="/partners">
          <span className="ct-ic"><Svg size={20}><path d="M16 11a4 4 0 1 0-8 0M3 21a7 7 0 0 1 9-6.7M21 21a7 7 0 0 0-9-6.7" /></Svg></span>
          <b>{t('Business partners')}</b>
          <span>{t('Refer clients to us and earn a fee for every business that signs up.')}</span>
          <em>{t('Become a partner')}<Arrow /></em>
        </a>
        <a className="ct-more-c lift" href="/#services">
          <span className="ct-ic"><Svg size={20}><path d="M4 6h16M4 12h16M4 18h10" /></Svg></span>
          <b>{t('Not sure what you need?')}</b>
          <span>{t('Browse our VAT, Corporate Tax, accounting and audit services.')}</span>
          <em>{t('View all services')}<Arrow /></em>
        </a>
      </section>
    </>
  );
}
