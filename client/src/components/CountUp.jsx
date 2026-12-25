// A number such as "19+" or "350+" that counts up from 0 when it scrolls into view.
import { useEffect, useRef, useState } from 'react';

const DURATION = 1600;

export default function CountUp({ children, ...rest }) {
  const final = String(children);
  // Values without digits ("FTA") or with a slash ("24/7") are shown as they are.
  const animate = /\d/.test(final) && !/\//.test(final);
  const [text, setText] = useState(final);
  const el = useRef(null);

  useEffect(() => {
    if (!animate) { setText(final); return; }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { setText(final); return; }
    setText(final.replace(/\d+/g, '0'));
    let raf = 0, done = false;
    const run = () => {
      let start = null;
      const step = (now) => {
        if (start === null) start = now;
        const p = Math.min((now - start) / DURATION, 1), ease = 1 - Math.pow(1 - p, 3);
        setText(p < 1 ? final.replace(/\d+/g, (n) => String(Math.round(+n * ease))) : final);
        if (p < 1) raf = requestAnimationFrame(step); else done = true;
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.disconnect(); run(); } });
    }, { threshold: 0 });
    io.observe(el.current);
    // safety net: never leave a zero on screen
    const safety = setTimeout(() => { if (!done && !raf) setText(final); }, 4000);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(safety); };
  }, [final, animate]);

  return <span ref={el} className="countup" {...rest}>{text}</span>;
}
