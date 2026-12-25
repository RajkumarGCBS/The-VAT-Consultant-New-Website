import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';

// Real Google reviews, quoted exactly as written.
const REVIEWS = [
  { av: 'RA', name: 'Raji Al-Sherif', text: '“Rini was very helpful and helped me get my registration done quickly and efficiently.”' },
  { av: 'AM', name: 'Anita Maharjan', text: '“Rini was a knowledgeable and dependable VAT consultant.”' },
  { av: 'RM', name: 'Rey Michael', text: '“Jothi handled everything fast and efficient.”' },
  { av: 'XM', name: 'Xavier Mathew', text: '“I really appreciate ms.Rini for her response on time.”' },
  { av: 'BF', name: 'Bastian Ficht', text: '“Great, no issues and quick registration.”' },
];
const EVERY = 6000;

export default function Reviews() {
  const t = useT();
  const [i, setI] = useState(0);         // review shown
  const [cap, setCap] = useState(0);     // review named in the caption (follows after the fade)
  const [fade, setFade] = useState(false);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const fig = useRef(null);

  const show = (n) => setI(((n % REVIEWS.length) + REVIEWS.length) % REVIEWS.length);

  // The caption fades out, changes name, and fades back in.
  useEffect(() => {
    if (i === cap) return;
    setFade(true);
    const id = setTimeout(() => { setCap(i); setFade(false); }, 300);
    return () => clearTimeout(id);
  }, [i, cap]);

  // Rotate every 6 s; pause while the card is hovered or focused, or the tab is hidden.
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    if (hold || hidden) return;
    const id = setInterval(() => setI((n) => (n + 1) % REVIEWS.length), EVERY);
    return () => clearInterval(id);
  }, [hold, hidden, i]);
  return (
    <section id="reviews" style={{borderTop: "1px solid rgb(236, 234, 230)"}}>
      <div style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "40px"}} className="s-padding-56px-36px s-padding">
        <div style={{display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap"}}>
          <h2 style={{margin: "0px", flex: "1 1 520px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-520px">
            {t("Trusted by thousands of business owners")}
          </h2>
          <div className="rv-btns">
            <a className="pill" href="https://www.google.com/search?q=The+VAT+Consultant+Dubai+reviews" rel="noopener" style={{background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", textDecoration: "none", padding: "18px 40px", borderRadius: "999px", fontSize: "15px"}} target="_blank">
              {t("Read all reviews on Google")}
            </a>
            <a className="pill rv-write" href="https://g.page/r/CTGJyqLxfeSaEAE/review" target="_blank" rel="noopener">
              {t("★ Review us on Google")}
            </a>
          </div>
        </div>
        <div style={{display: "flex", flexWrap: "wrap", gap: "16px"}}>
          <div style={{flex: "1 1 280px", background: "rgb(246, 223, 74)", borderRadius: "24px", padding: "32px", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "300px"}}>
            <span style={{fontSize: "15px"}}>
              {t("The VAT Consultant")}
            </span>
            <span>
              <span style={{display: "block", fontSize: "96px", lineHeight: "1"}}>
                {"5.0"}
              </span>
              <span aria-label={t("Rated 5 out of 5")} role="img" style={{display: "flex", gap: "4px", marginTop: "8px"}}>
                <svg aria-hidden="true" fill="#1C1C1A" height="24" viewBox="0 0 24 24" width="24">
                  <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
                </svg>
                <svg aria-hidden="true" fill="#1C1C1A" height="24" viewBox="0 0 24 24" width="24">
                  <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
                </svg>
                <svg aria-hidden="true" fill="#1C1C1A" height="24" viewBox="0 0 24 24" width="24">
                  <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
                </svg>
                <svg aria-hidden="true" fill="#1C1C1A" height="24" viewBox="0 0 24 24" width="24">
                  <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
                </svg>
                <svg aria-hidden="true" fill="#1C1C1A" height="24" viewBox="0 0 24 24" width="24">
                  <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
                </svg>
              </span>
            </span>
            <span style={{fontSize: "14px"}}>
              {t("Based on 1,400+ reviews · powered by Google")}
            </span>
          </div>
          <figure ref={fig} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={(e) => { if (!fig.current.contains(e.relatedTarget)) setHold(false); }} style={{flex: "2 1 560px", minWidth: "0px", margin: "0px", background: "rgb(246, 245, 242)", borderRadius: "24px", padding: "36px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "24px"}} className="s-flex-2-1-560px">
            <div aria-label={t("Rated 5 out of 5")} role="img" style={{display: "flex", gap: "3px"}}>
              <svg aria-hidden="true" fill="#F5B400" height="22" viewBox="0 0 24 24" width="22">
                <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
              <svg aria-hidden="true" fill="#F5B400" height="22" viewBox="0 0 24 24" width="22">
                <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
              <svg aria-hidden="true" fill="#F5B400" height="22" viewBox="0 0 24 24" width="22">
                <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
              <svg aria-hidden="true" fill="#F5B400" height="22" viewBox="0 0 24 24" width="22">
                <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
              <svg aria-hidden="true" fill="#F5B400" height="22" viewBox="0 0 24 24" width="22">
                <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
            </div>
            <div className="rq-nav">
              <button type="button" className="rq-arr" data-rq="-1" aria-label={t("Previous review")} onClick={() => show(i - 1)}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <button type="button" className="rq-arr" data-rq="1" aria-label={t("Next review")} onClick={() => show(i + 1)}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
            <blockquote className="rq-box" data-i18n-skip="" dir="ltr" lang="en" style={{margin: "0px", fontSize: "30px", lineHeight: "1.3"}}>
              {REVIEWS.map((r, k) => (
                <span key={r.av} className={'rq' + (k === i ? ' on' : '')} data-av={r.av} data-name={r.name} aria-hidden={k === i ? undefined : 'true'}>
                  {r.text}
                </span>
              ))}
            </blockquote>
            <figcaption className={'rq-cap' + (fade ? ' fade' : '')} style={{display: "flex", gap: "14px", alignItems: "center"}}>
              <span className="rq-av" style={{width: "48px", height: "48px", borderRadius: "50%", background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", display: "flex", alignItems: "center", justifyContent: "center"}}>
                {t(REVIEWS[cap].av)}
              </span>
              <span>
                <span className="rq-name" data-i18n-skip="" dir="ltr" style={{display: "block"}}>
                  {REVIEWS[cap].name}
                </span>
                <span style={{fontSize: "13px", color: "rgb(107, 103, 99)"}}>
                  {t("Verified Google review")}
                </span>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
