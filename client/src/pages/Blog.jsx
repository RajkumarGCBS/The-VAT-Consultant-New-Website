// The blog: a list of articles (/blog, /blog/page/2, ...) and one page per
// article (/blog/<slug>). The articles live in client/content/blog/posts.json;
// scripts/prerender.js gives each page only the data it needs (see `data`).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';
import { Svg, Arrow, WaIcon, Crumbs, Band } from './Pages.jsx';

export const TOPICS = ['VAT', 'Corporate Tax', 'E-invoicing', 'Accounting & Audit', 'Tax guides'];
const WA_BLOG = 'https://wa.me/971567019408?text=Hello%2C%20I%20read%20your%20blog%20and%20have%20a%20question%20about%20my%20business.';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// "2026-12-21" -> "21 December 2026" (the Arabic switch translates this form).
export const longDate = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`; };
const thumb = (img) => img && img.replace(/\.webp$/, '-sm.webp');
const pageHref = (n) => (n <= 1 ? '/blog' : '/blog/page/' + n);

function Meta({ p }) {
  const t = useT();
  return (
    <span className="bl-meta">
      <time dateTime={p.date}>{t(longDate(p.date))}</time>
      <span aria-hidden="true">·</span>
      <span>{t(p.minutes + ' min read')}</span>
    </span>
  );
}

function PostCard({ p, big }) {
  const t = useT();
  return (
    <a className={'bl-card lift' + (big ? ' big' : '')} href={'/blog/' + p.slug}>
      <span className="bl-img">
        {p.image ? <img src={big ? p.image : thumb(p.image)} alt="" loading={big ? undefined : 'lazy'} decoding="async" width="1200" height="675" /> : <span className="bl-noimg" />}
      </span>
      <span className="bl-txt">
        <span className="bl-top"><span className="bl-chip">{t(p.topic)}</span><Meta p={p} /></span>
        <b lang="en" dir="ltr">{p.title}</b>
        <span className="bl-ex" lang="en" dir="ltr">{p.excerpt}</span>
        <em>{t('Read article')}<Arrow /></em>
      </span>
    </a>
  );
}

function Pager({ page, pages }) {
  const t = useT();
  if (pages < 2) return null;
  // First, last, and the pages around the current one.
  const nums = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="bl-pager" aria-label={t('Blog pages')}>
      {page > 1 ? <a className="bl-pg-step" href={pageHref(page - 1)} rel="prev">{t('Previous')}</a> : <span className="bl-pg-step" aria-hidden="true">{t('Previous')}</span>}
      <span className="bl-pg-nums">
        {nums.map((n, i) => (n === '…'
          ? <span key={'g' + i} className="bl-pg-gap">…</span>
          : <a key={n} href={pageHref(n)} aria-current={n === page ? 'page' : undefined}>{n}</a>))}
      </span>
      {page < pages ? <a className="bl-pg-step" href={pageHref(page + 1)} rel="next">{t('Next')}</a> : <span className="bl-pg-step" aria-hidden="true">{t('Next')}</span>}
    </nav>
  );
}

const SearchIc = () => <Svg size={20}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;

// data: { page, pages, total, posts: [cards on this page], index: url of all cards as JSON, counts: {topic: n} }
export function BlogList({ data }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('');
  const [all, setAll] = useState(null);
  const [shown, setShown] = useState(24);
  const loading = useRef(false);
  const filtering = q.trim() !== '' || topic !== '';

  // All articles are fetched only when someone searches or picks a topic.
  useEffect(() => {
    if (!filtering || all || loading.current) return;
    loading.current = true;
    fetch(data.index).then((r) => r.json()).then(setAll).catch(() => { loading.current = false; });
  }, [filtering, all, data.index]);
  useEffect(() => { setShown(24); }, [q, topic]);

  const results = useMemo(() => {
    if (!filtering || !all) return null;
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((p) => (!topic || p.topic === topic)
      && words.every((w) => (p.title + ' ' + p.excerpt).toLowerCase().includes(w)));
  }, [all, q, topic, filtering]);

  const first = data.page === 1 && !filtering;
  const cards = filtering ? (results || []).slice(0, shown) : (first ? data.posts.slice(1) : data.posts);
  return (
    <>
      <section id="top" className="bl-head">
        <Crumbs items={data.page > 1 ? [['Blog', '/blog'], ['Page ' + data.page]] : [['Blog']]} />
        <div className="bl-head-row">
          <div>
            <h1>{t('UAE tax insights')}</h1>
            <p className="bl-intro">{t('Practical guides on VAT, Corporate Tax, e-invoicing and accounting in the UAE, written by our FTA-approved tax experts.')}</p>
          </div>
          <label className="bl-search">
            <SearchIc />
            <input type="search" aria-label={t('Search articles')} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search articles')} />
          </label>
        </div>
        <div className="bl-topics" role="group" aria-label={t('Filter by topic')}>
          <button type="button" aria-pressed={topic === ''} onClick={() => setTopic('')}>{t('All articles')}<span>{data.total}</span></button>
          {TOPICS.filter((x) => data.counts[x]).map((x) => (
            <button type="button" key={x} aria-pressed={topic === x} onClick={() => setTopic(topic === x ? '' : x)}>{t(x)}<span>{data.counts[x]}</span></button>
          ))}
        </div>
      </section>
      <div className="bl-wrap">
        {first && data.posts[0] && <PostCard p={data.posts[0]} big />}
        {filtering && (
          <p className="bl-count" aria-live="polite">
            {!results ? t('Loading articles…') : results.length === 0 ? t('No articles match your search.') : t(results.length === 1 ? '1 article found' : results.length + ' articles found')}
          </p>
        )}
        <div className="bl-grid">
          {cards.map((p) => <PostCard p={p} key={p.slug} />)}
        </div>
        {filtering && results && results.length > shown && (
          <button type="button" className="pg-btn dark bl-more" onClick={() => setShown(shown + 24)}>{t('Show more articles')}</button>
        )}
        {!filtering && <Pager page={data.page} pages={data.pages} />}
        <Band chat={WA_BLOG} />
      </div>
    </>
  );
}

// data: { post: {..., html, toc: [[id, text]]}, related: [cards] }
export function BlogPost({ data }) {
  const t = useT();
  const { wa, openConsult } = useSite();
  const p = data.post;
  const hasToc = p.toc.length > 2;
  const [copied, setCopied] = useState(false);
  const url = 'https://thevatconsultant.com/blog/' + p.slug;
  const copy = () => {
    try { navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); } catch (e) { /* not allowed */ }
  };
  return (
    <>
      <section id="top" className="bl-art-head">
        <Crumbs items={[['Blog', '/blog'], [p.topic]]} />
        <span className="bl-chip">{t(p.topic)}</span>
        <h1 lang="en" dir="ltr">{p.title}</h1>
        <div className="bl-byline">
          <span className="bl-by"><img src="/assets/img/favicon.svg?v=2" alt="" width="34" height="34" /><span><b>{t('The VAT Consultant')}</b><small>{t('FTA Approved Tax Agency')}</small></span></span>
          <Meta p={p} />
        </div>
        {p.image && <img className="bl-hero-img" src={p.image} alt="" width="1200" height="675" />}
      </section>
      <div className={'bl-art' + (hasToc ? '' : ' no-toc')}>
        {hasToc && (
          <aside className="bl-toc-w">
            <nav className="bl-toc" aria-label={t('In this article')}>
              <b>{t('In this article')}</b>
              <ol lang="en" dir="ltr">{p.toc.map(([id, txt]) => <li key={id}><a href={'#' + id}>{txt}</a></li>)}</ol>
            </nav>
          </aside>
        )}
        <article className="bl-prose" lang="en" dir="ltr" dangerouslySetInnerHTML={{ __html: p.html }} />
        <aside className="bl-side">
          <div className="pg-cta">
            <b>{t('Talk to a tax expert')}</b>
            <p>{t('Get a free first consultation. Message us on WhatsApp or call our office.')}</p>
            <a className="pg-btn wa" href={wa(WA_BLOG)} target="_blank" rel="noopener"><WaIcon />{t('WhatsApp Now')}</a>
            <a className="pg-btn yellow" href="/contact-us" onClick={openConsult} data-consult="" aria-haspopup="dialog">{t('Get free advice')}</a>
          </div>
          <div className="bl-share">
            <b>{t('Share this article')}</b>
            <div>
              <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url)} target="_blank" rel="noopener" aria-label={t('Share on LinkedIn')}><Svg size={18} fill="currentColor" stroke="none"><path d="M4.5 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 9h3v12H3zm6 0h2.9v1.7c.4-.8 1.4-1.9 3.3-1.9 3.1 0 3.8 2 3.8 4.7V21h-3v-6.6c0-1.6 0-3.5-2.1-3.5s-2.4 1.6-2.4 3.4V21H9z" /></Svg></a>
              <a href={'https://wa.me/?text=' + encodeURIComponent(p.title + ' ' + url)} target="_blank" rel="noopener" aria-label={t('Share on WhatsApp')}><WaIcon /></a>
              <a href={'https://x.com/intent/post?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(p.title)} target="_blank" rel="noopener" aria-label={t('Share on X')}><Svg size={17} fill="currentColor" stroke="none"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" /></Svg></a>
              <button type="button" onClick={copy} aria-label={t('Copy link')}><Svg size={18}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Svg></button>
            </div>
            {copied && <small role="status">{t('Link copied')}</small>}
          </div>
        </aside>
      </div>
      <div className="bl-wrap bl-after">
        <Band chat={WA_BLOG} />
        {data.related.length > 0 && (
          <section className="bl-related">
            <div className="bl-rel-head">
              <h2>{t('You may also like')}</h2>
              <a href="/blog">{t('All articles')}<Arrow /></a>
            </div>
            <div className="bl-grid">{data.related.map((r) => <PostCard p={r} key={r.slug} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}
