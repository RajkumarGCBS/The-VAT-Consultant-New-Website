import { useEffect, useState } from 'react';
import { useT } from '../i18n.jsx';
import { useMedia } from '../hooks/useCarousel.jsx';
import { useSite } from '../site.jsx';

export default function FloatPill() {
  const t = useT();
  const { wa } = useSite();
  const phone = useMedia();
  // Hidden over the hero, the contact block and the footer's legal line. null until the page runs.
  const [hide, setHide] = useState(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const seen = { hero: true, contact: false, legal: false };
    const upd = () => setHide(seen.hero || seen.contact || seen.legal);
    upd();
    const watch = (el, key, opts) => {
      if (!el) return null;
      const io = new IntersectionObserver((es) => { seen[key] = es[0].isIntersecting; upd(); }, opts);
      io.observe(el);
      return io;
    };
    const obs = [
      watch(document.getElementById('top'), 'hero', { threshold: 0.25 }),
      watch(document.getElementById('whatsapp'), 'contact'),
      watch(document.querySelector('.ft-legal'), 'legal'),
    ].filter(Boolean);
    return () => obs.forEach((o) => o.disconnect());
  }, []);

  // On phones, step aside when a swipe row's arrows are near the bottom of the screen.
  useEffect(() => {
    if (!phone) { setAway(false); return; }
    let raf = 0;
    const check = () => {
      raf = 0;
      const H = window.innerHeight;
      setAway([...document.querySelectorAll('.mnav')].some((n) => {
        if (!n.offsetParent) return false;
        const b = n.getBoundingClientRect();
        return b.bottom > H - 96 && b.top < H;
      }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [phone]);

  const state = hide === null ? {} : { transition: 'opacity .25s ease', opacity: hide ? '0' : '1', pointerEvents: hide ? 'none' : 'auto' };
  return (
    <a aria-label={t("Ask our tax experts on WhatsApp")} href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20free%20advice%20on%20VAT%20/%20Corporate%20Tax%20for%20my%20business.")} id="float-pill" className={away ? 'fab-away' : undefined} rel="noopener" style={{...state, position: "fixed", left: "50%", bottom: "20px", transform: "translateX(-50%)", width: "360px", maxWidth: "calc(100% - 48px)", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgb(255, 255, 255)", border: "1.5px solid rgb(246, 223, 74)", borderRadius: "999px", padding: "6px 6px 6px 22px", textDecoration: "none", color: "rgb(107, 103, 99)", fontSize: "15px", boxShadow: "rgba(28, 28, 26, 0.12) 0px 10px 30px", zIndex: "50"}} target="_blank">
      {t("Ask our tax experts anything")}
      <span style={{width: "44px", height: "44px", borderRadius: "50%", background: "rgb(28, 28, 26)", display: "flex", alignItems: "center", justifyContent: "center"}}>
        <svg aria-hidden="true" fill="none" height="18" stroke="#F6DF4A" strokeWidth="2" viewBox="0 0 24 24" width="18">
          <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
        </svg>
      </span>
    </a>
  );
}
