import { useEffect } from 'react';
import { useLang, useT } from '../i18n.jsx';
import { useCarousel } from '../hooks/useCarousel.jsx';
import { useSite } from '../site.jsx';

export default function Process() {
  const t = useT();
  const { openConsult } = useSite();
  const { lang } = useLang();
  const row = useCarousel('steps');

  // Every white text box in a row of step cards gets the same height.
  useEffect(() => {
    const grid = row.ref.current; if (!grid) return;
    const boxes = () => [...grid.querySelectorAll('.lift')].map((c) => {
      const b = c.lastElementChild;
      return b && b.querySelector('h3') ? { c, b } : null;
    }).filter(Boolean);
    const equalise = () => {
      const list = boxes();
      list.forEach((x) => { x.b.style.boxSizing = 'border-box'; x.b.style.minHeight = ''; });
      const rows = {};
      list.forEach((x) => { const k = Math.round(x.c.getBoundingClientRect().top + window.scrollY); (rows[k] = rows[k] || []).push(x); });
      Object.values(rows).forEach((r) => { const h = Math.max(...r.map((x) => x.b.offsetHeight)); r.forEach((x) => { x.b.style.minHeight = h + 'px'; }); });
    };
    let timer;
    const later = () => { clearTimeout(timer); timer = setTimeout(equalise, 60); };
    equalise();
    window.addEventListener('load', equalise);
    window.addEventListener('resize', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalise);
    return () => { clearTimeout(timer); window.removeEventListener('load', equalise); window.removeEventListener('resize', later); };
  }, [lang, row.ref]);
  return (
    <section id="process" style={{borderTop: "1px solid rgb(236, 234, 230)"}}>
      <div style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "40px"}} className="s-padding-56px-36px s-padding">
        <div style={{display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap"}}>
          <h2 style={{margin: "0px", flex: "1 1 520px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-520px">
            {t("Our process, in four simple steps")}
          </h2>
          <p style={{margin: "0px", flex: "1 1 260px", maxWidth: "320px", fontSize: "15px", lineHeight: "1.6", color: "rgb(107, 103, 99)"}}>
            {t("From the first call to ongoing compliance, you always know what happens next and who is handling it.")}
          </p>
          <a onClick={openConsult} className="pill" href="#whatsapp" data-consult="" aria-haspopup="dialog" style={{background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", textDecoration: "none", padding: "18px 40px", borderRadius: "999px", fontSize: "15px"}}>
            {t("Book a consultation")}
          </a>
        </div>
        <div ref={row.ref} className={row.cls.trim() || undefined} {...row.props} style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px"}}>
          <div className="lift s-min-height-440px" style={{borderRadius: "24px", background: "rgb(246, 245, 242)", minHeight: "440px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", overflow: "hidden"}}>
            <img className="step-img" alt="A consultant reviewing a report with a client, with the Dubai skyline behind them" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgODgwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSI4ODAiIGZpbGw9IiNGNkY1RjIiLz4KPHJlY3QgeD0iNDAiIHk9IjQwIiB3aWR0aD0iNTIwIiBoZWlnaHQ9IjMwMCIgcng9IjIwIiBmaWxsPSIjRUFGMkY1Ii8+CjxyZWN0IHg9IjAiIHk9IjE3NyIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjE2MyIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI2NCIgeT0iMTk2IiB3aWR0aD0iNDgiIGhlaWdodD0iMTQ0IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjEyNSIgeT0iMjQ0IiB3aWR0aD0iMzYiIGhlaWdodD0iOTYiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iMTcyIiB5PSIxNjciIHdpZHRoPSI1NiIgaGVpZ2h0PSIxNzMiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iMjMzIiB5PSIyMjMiIHdpZHRoPSI0OCIgaGVpZ2h0PSIxMTciIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iMjUwIiB5PSIyMDQiIHdpZHRoPSIxNCIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjI5MyIgeT0iMTY0IiB3aWR0aD0iNTkiIGhlaWdodD0iMTc2IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjMxMyIgeT0iMTQ0IiB3aWR0aD0iMTgiIGhlaWdodD0iMjAiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIzNjIiIHk9IjE2MCIgd2lkdGg9IjQ4IiBoZWlnaHQ9IjE4MCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI0MjMiIHk9IjE2NiIgd2lkdGg9IjM1IiBoZWlnaHQ9IjE3NCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI0MzYiIHk9IjE0NiIgd2lkdGg9IjEwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNDcwIiB5PSIyNjYiIHdpZHRoPSIzMSIgaGVpZ2h0PSI3NCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI0ODEiIHk9IjI0NyIgd2lkdGg9IjkiIGhlaWdodD0iMjAiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI1MTkiIHk9IjE3MCIgd2lkdGg9IjM4IiBoZWlnaHQ9IjE3MCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSI1MzMiIHk9IjE1MCIgd2lkdGg9IjEyIiBoZWlnaHQ9IjIwIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNTY5IiB5PSIxOTkiIHdpZHRoPSI0MiIgaGVpZ2h0PSIxNDEiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNjE4IiB5PSIyMzYiIHdpZHRoPSI1MSIgaGVpZ2h0PSIxMDQiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNjgwIiB5PSIxNTkiIHdpZHRoPSIyOCIgaGVpZ2h0PSIxODEiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNjg5IiB5PSIxMzkiIHdpZHRoPSI4IiBoZWlnaHQ9IjIwIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNzIyIiB5PSIyMDQiIHdpZHRoPSI0MCIgaGVpZ2h0PSIxMzYiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iNzgwIiB5PSIyMzIiIHdpZHRoPSIzMSIgaGVpZ2h0PSIxMDgiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iODE4IiB5PSIyMjYiIHdpZHRoPSI1MCIgaGVpZ2h0PSIxMTQiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iODM2IiB5PSIyMDYiIHdpZHRoPSIxNSIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9Ijg4MSIgeT0iMjU4IiB3aWR0aD0iNjIiIGhlaWdodD0iODIiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iOTYxIiB5PSIyMDgiIHdpZHRoPSI0MSIgaGVpZ2h0PSIxMzIiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iOTc1IiB5PSIxODkiIHdpZHRoPSIxMiIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjEwMDUiIHk9IjI3NyIgd2lkdGg9IjU4IiBoZWlnaHQ9IjYzIiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjEwMjYiIHk9IjI1NyIgd2lkdGg9IjE3IiBoZWlnaHQ9IjIwIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iMTA4MSIgeT0iMTkzIiB3aWR0aD0iMzAiIGhlaWdodD0iMTQ3IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjExMjciIHk9IjIwMiIgd2lkdGg9IjQ2IiBoZWlnaHQ9IjEzOCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxMTQzIiB5PSIxODMiIHdpZHRoPSIxNCIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjExODYiIHk9IjIyOSIgd2lkdGg9IjM2IiBoZWlnaHQ9IjExMSIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxMjMwIiB5PSIyNzUiIHdpZHRoPSI0MyIgaGVpZ2h0PSI2NSIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxMjg5IiB5PSIyNTMiIHdpZHRoPSIzMyIgaGVpZ2h0PSI4NyIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxMzAxIiB5PSIyMzQiIHdpZHRoPSIxMCIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjEzMjciIHk9IjI2NiIgd2lkdGg9IjI4IiBoZWlnaHQ9Ijc0IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjEzNjYiIHk9IjE3NyIgd2lkdGg9IjM2IiBoZWlnaHQ9IjE2MyIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxMzc5IiB5PSIxNTciIHdpZHRoPSIxMSIgaGVpZ2h0PSIyMCIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjE0MTQiIHk9IjI1NCIgd2lkdGg9IjM2IiBoZWlnaHQ9Ijg2IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjE0NjAiIHk9IjIwNiIgd2lkdGg9IjMzIiBoZWlnaHQ9IjEzNCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cmVjdCB4PSIxNTAwIiB5PSIyMjkiIHdpZHRoPSIyOCIgaGVpZ2h0PSIxMTEiIHJ4PSIzIiBmaWxsPSIjRDNERUUzIi8+PHJlY3QgeD0iMTU0NCIgeT0iMjIzIiB3aWR0aD0iNTQiIGhlaWdodD0iMTE3IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjE2MDIiIHk9IjI0NCIgd2lkdGg9IjM3IiBoZWlnaHQ9Ijk2IiByeD0iMyIgZmlsbD0iI0QzREVFMyIvPjxyZWN0IHg9IjE2NTYiIHk9IjE2MiIgd2lkdGg9IjU1IiBoZWlnaHQ9IjE3OCIgcng9IjMiIGZpbGw9IiNEM0RFRTMiLz48cGF0aCBkPSJNNDA2LjI1LDM0MCBMNDA2LjI1LDI5NS4wIEw0MDguNzI1LDI5NS4wIEw0MDguNzI1LDI1MC4wIEw0MTEuMiwyNTAuMCBMNDExLjIsMjEwLjAgTDQxMy40LDIxMC4wIEw0MTMuNCwxNzUuMCBMNDE1LjMyNSwxNzUuMCBMNDE1LjMyNSwxNDUuMCBMNDE2Ljk3NSwxNDUuMCBMNDE2Ljk3NSwxMjAuMCBMNDE4LjM1LDEyMC4wIEw0MTguMzUsMTAyLjUgTDQxOS4zMTI1LDEwMi41IEw0MTkuMzEyNSwxMDIuNSBMNDIwLDkwIEw0MjAuNjg3NSwxMDIuNSBMNDIwLjY4NzUsMTAyLjUgTDQyMC42ODc1LDEwMi41IEw0MjEuNjUsMTAyLjUgTDQyMS42NSwxMjAuMCBMNDIxLjY1LDEyMC4wIEw0MjMuMDI1LDEyMC4wIEw0MjMuMDI1LDE0NS4wIEw0MjMuMDI1LDE0NS4wIEw0MjQuNjc1LDE0NS4wIEw0MjQuNjc1LDE3NS4wIEw0MjQuNjc1LDE3NS4wIEw0MjYuNiwxNzUuMCBMNDI2LjYsMjEwLjAgTDQyNi42LDIxMC4wIEw0MjguOCwyMTAuMCBMNDI4LjgsMjUwLjAgTDQyOC44LDI1MC4wIEw0MzEuMjc1LDI1MC4wIEw0MzEuMjc1LDI5NS4wIEw0MzEuMjc1LDI5NS4wIEw0MzMuNzUsMjk1LjAgTDQzMy43NSwzNDAuMCBaIiBmaWxsPSIjQzNEMUQ4Ii8+CjxyZWN0IHg9IjQwIiB5PSI0MCIgd2lkdGg9IjUyMCIgaGVpZ2h0PSIzMDAiIHJ4PSIyMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjQ0ZDQUMxIiBzdHJva2Utd2lkdGg9IjYiLz4KPHJlY3QgeD0iMjk2IiB5PSI0MCIgd2lkdGg9IjgiIGhlaWdodD0iMzAwIiBmaWxsPSIjQ0ZDQUMxIi8+CjxjaXJjbGUgY3g9IjE3MCIgY3k9IjM4MCIgcj0iNTIiIGZpbGw9IiNDNjhCNUUiLz48cGF0aCBkPSJNMTE4IDM3MiBxNTIgLTcwIDEwNCAwIHYtMjAgcS01MiAtNTUgLTEwNCAweiIgZmlsbD0iIzFDMUMxQSIvPgo8cGF0aCBkPSJNODAgNTYwIHEwIC0xMjAgOTAgLTEyMCBxOTAgMCA5MCAxMjB6IiBmaWxsPSIjMUMxQzFBIi8+CjxjaXJjbGUgY3g9IjQzMCIgY3k9IjM4MCIgcj0iNTIiIGZpbGw9IiNFOUMzQTAiLz48cGF0aCBkPSJNMzcyIDM4MCBxMCAtODAgNTggLTgwIHE1OCAwIDU4IDgwIHEtMTAgLTQwIC01OCAtNDAgcS00OCAwIC01OCA0MHoiIGZpbGw9IiM1QTNBMjIiLz4KPHBhdGggZD0iTTM0MCA1NjAgcTAgLTEyMCA5MCAtMTIwIHE5MCAwIDkwIDEyMHoiIGZpbGw9IiNGNkRGNEEiLz4KPHJlY3QgeD0iMzAiIHk9IjUyMCIgd2lkdGg9IjU0MCIgaGVpZ2h0PSIzMCIgcng9IjEwIiBmaWxsPSIjQjg5MzZBIi8+CjxyZWN0IHg9IjI1MCIgeT0iNDkwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjM0IiByeD0iNiIgZmlsbD0iI0ZGRkZGRiIvPjxyZWN0IHg9IjI2MiIgeT0iNTAwIiB3aWR0aD0iNzYiIGhlaWdodD0iNSIgcng9IjIiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIyNjIiIHk9IjUxMiIgd2lkdGg9IjUwIiBoZWlnaHQ9IjUiIHJ4PSIyIiBmaWxsPSIjQ0ZDQUMxIi8+CjxyZWN0IHg9IjEyMCIgeT0iNDg2IiB3aWR0aD0iMzQiIGhlaWdodD0iMzQiIHJ4PSI4IiBmaWxsPSIjRkZGRkZGIi8+PHJlY3QgeD0iNDUwIiB5PSI0ODYiIHdpZHRoPSIzNCIgaGVpZ2h0PSIzNCIgcng9IjgiIGZpbGw9IiNGRkZGRkYiLz4KPGc+PHJlY3QgeD0iNzAiIHk9IjIwMCIgd2lkdGg9IjE3MCIgaGVpZ2h0PSI4MCIgcng9IjIyIiBmaWxsPSIjRkZGRkZGIi8+PHBhdGggZD0iTTEyMCAyODAgbC0xMCAyNiBsMzQgLTI2eiIgZmlsbD0iI0ZGRkZGRiIvPjxyZWN0IHg9Ijk0IiB5PSIyMjYiIHdpZHRoPSIxMjAiIGhlaWdodD0iOSIgcng9IjQiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI5NCIgeT0iMjQ2IiB3aWR0aD0iODAiIGhlaWdodD0iOSIgcng9IjQiIGZpbGw9IiNDRkNBQzEiLz48L2c+CjxnPjxyZWN0IHg9IjM2MCIgeT0iMTcwIiB3aWR0aD0iMTcwIiBoZWlnaHQ9IjgwIiByeD0iMjIiIGZpbGw9IiMxQzFDMUEiLz48cGF0aCBkPSJNNDcwIDI1MCBsMTIgMjYgbC0zNCAtMjZ6IiBmaWxsPSIjMUMxQzFBIi8+PHJlY3QgeD0iMzg0IiB5PSIxOTYiIHdpZHRoPSIxMjAiIGhlaWdodD0iOSIgcng9IjQiIGZpbGw9IiNGNkRGNEEiLz48cmVjdCB4PSIzODQiIHk9IjIxNiIgd2lkdGg9IjcwIiBoZWlnaHQ9IjkiIHJ4PSI0IiBmaWxsPSIjQThBNDlFIi8+PC9nPgo8L3N2Zz4=" src="/assets/img/step-consultation-uae.jpg?v=5" style={{position: "absolute", inset: "0px", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%"}} />
            <span style={{position: "relative", alignSelf: "flex-end", fontSize: "36px", lineHeight: "1", padding: "12px 16px", borderRadius: "16px", background: "rgb(246, 245, 242)", color: "rgb(28, 28, 26)"}}>
              {"0"}
              <span className="sc-interp">
                {"1"}
              </span>
            </span>
            <div style={{position: "relative", background: "rgb(255, 255, 255)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px"}}>
              <h3 style={{margin: "0px", fontSize: "18px"}}>
                <span className="sc-interp">
                  {t("Consultation")}
                </span>
              </h3>
              <p style={{margin: "0px", fontSize: "13px", lineHeight: "1.55", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("We conduct a detailed consultation session with our clients to understand their business structure, tax obligations, and compliance challenges.")}
                </span>
              </p>
            </div>
          </div>
          <div className="lift s-min-height-440px" style={{borderRadius: "24px", background: "rgb(255, 246, 184)", minHeight: "440px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", overflow: "hidden"}}>
            <img className="step-img" alt="A consultant explaining a tax plan to a client, pointing at the figures" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgODgwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSI4ODAiIGZpbGw9IiNGRkY2QjgiLz4KPHJlY3QgeD0iNzAiIHk9IjkwIiB3aWR0aD0iNDYwIiBoZWlnaHQ9IjI5MCIgcng9IjE4IiBmaWxsPSIjMUMxQzFBIi8+CjxyZWN0IHg9Ijg4IiB5PSIxMDgiIHdpZHRoPSI0MjQiIGhlaWdodD0iMjUwIiByeD0iOCIgZmlsbD0iI0ZGRkZGRiIvPgo8cmVjdCB4PSIxMTAiIHk9IjEyOCIgd2lkdGg9IjE1MCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNDRkNBQzEiLz4KPHJlY3QgeD0iMTIwIiB5PSIyOTAiIHdpZHRoPSIzOCIgaGVpZ2h0PSI1MCIgcng9IjQiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxNzIiIHk9IjI1MCIgd2lkdGg9IjM4IiBoZWlnaHQ9IjkwIiByeD0iNCIgZmlsbD0iI0NGQ0FDMSIvPjxyZWN0IHg9IjIyNCIgeT0iMjEwIiB3aWR0aD0iMzgiIGhlaWdodD0iMTMwIiByeD0iNCIgZmlsbD0iIzFDMUMxQSIvPjxyZWN0IHg9IjI3NiIgeT0iMTgwIiB3aWR0aD0iMzgiIGhlaWdodD0iMTYwIiByeD0iNCIgZmlsbD0iI0Y2REY0QSIvPgo8Y2lyY2xlIGN4PSI0MjAiIGN5PSIyNDAiIHI9IjY0IiBmaWxsPSIjRTZFM0REIi8+PHBhdGggZD0iTTQyMCAyNDAgTDQyMCAxNzYgQTY0IDY0IDAgMCAxIDQ4MiAyNTggWiIgZmlsbD0iI0Y2REY0QSIvPjxwYXRoIGQ9Ik00MjAgMjQwIEw0ODIgMjU4IEE2NCA2NCAwIDAgMSA0MDAgMzAxIFoiIGZpbGw9IiMxQzFDMUEiLz4KPHBhdGggZD0iTTQwIDM4MCBoNTIwIGwtMzQgMzQgaC00NTJ6IiBmaWxsPSIjM0EzODM1Ii8+CjxnIHRyYW5zZm9ybT0icm90YXRlKC04IDE3MCA1NjApIj48cmVjdCB4PSI4MCIgeT0iNDUwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjI1MCIgcng9IjE0IiBmaWxsPSIjRkZGRkZGIi8+PHJlY3QgeD0iMTQwIiB5PSI0MzgiIHdpZHRoPSI4MCIgaGVpZ2h0PSIyNiIgcng9IjgiIGZpbGw9IiMxQzFDMUEiLz4KPGNpcmNsZSBjeD0iMTEyIiBjeT0iNTEwIiByPSIxMSIgZmlsbD0iI0Y2REY0QSIvPjxyZWN0IHg9IjEzNCIgeT0iNTA0IiB3aWR0aD0iMTEwIiBoZWlnaHQ9IjEwIiByeD0iNSIgZmlsbD0iI0NGQ0FDMSIvPgo8Y2lyY2xlIGN4PSIxMTIiIGN5PSI1NTAiIHI9IjExIiBmaWxsPSIjRjZERjRBIi8+PHJlY3QgeD0iMTM0IiB5PSI1NDQiIHdpZHRoPSI5MCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNDRkNBQzEiLz4KPGNpcmNsZSBjeD0iMTEyIiBjeT0iNTkwIiByPSIxMSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjQ0ZDQUMxIiBzdHJva2Utd2lkdGg9IjQiLz48cmVjdCB4PSIxMzQiIHk9IjU4NCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMCIgcng9IjUiIGZpbGw9IiNDRkNBQzEiLz48L2c+CjxyZWN0IHg9IjM0MCIgeT0iNDUwIiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjIxMCIgcng9IjE4IiBmaWxsPSIjMUMxQzFBIi8+PHJlY3QgeD0iMzU4IiB5PSI0NzAiIHdpZHRoPSIxMTQiIGhlaWdodD0iNDQiIHJ4PSI2IiBmaWxsPSIjOUZCMzlBIi8+CjxyZWN0IHg9IjM1OCIgeT0iNTMwIiB3aWR0aD0iMzIiIGhlaWdodD0iMzAiIHJ4PSI2IiBmaWxsPSIjM0EzODM1Ii8+PHJlY3QgeD0iMzU4IiB5PSI1NzAiIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMCIgcng9IjYiIGZpbGw9IiMzQTM4MzUiLz48cmVjdCB4PSIzNTgiIHk9IjYxMCIgd2lkdGg9IjMyIiBoZWlnaHQ9IjMwIiByeD0iNiIgZmlsbD0iIzNBMzgzNSIvPjxyZWN0IHg9IjM5OCIgeT0iNTMwIiB3aWR0aD0iMzIiIGhlaWdodD0iMzAiIHJ4PSI2IiBmaWxsPSIjM0EzODM1Ii8+PHJlY3QgeD0iMzk4IiB5PSI1NzAiIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMCIgcng9IjYiIGZpbGw9IiMzQTM4MzUiLz48cmVjdCB4PSIzOTgiIHk9IjYxMCIgd2lkdGg9IjMyIiBoZWlnaHQ9IjMwIiByeD0iNiIgZmlsbD0iIzNBMzgzNSIvPjxyZWN0IHg9IjQzOCIgeT0iNTMwIiB3aWR0aD0iMzIiIGhlaWdodD0iMzAiIHJ4PSI2IiBmaWxsPSIjM0EzODM1Ii8+PHJlY3QgeD0iNDM4IiB5PSI1NzAiIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMCIgcng9IjYiIGZpbGw9IiMzQTM4MzUiLz48cmVjdCB4PSI0MzgiIHk9IjYxMCIgd2lkdGg9IjMyIiBoZWlnaHQ9IjMwIiByeD0iNiIgZmlsbD0iI0Y2REY0QSIvPgo8ZyB0cmFuc2Zvcm09InJvdGF0ZSgzNSA0NzAgNDIwKSI+PHJlY3QgeD0iNDQwIiB5PSIzODAiIHdpZHRoPSIyNiIgaGVpZ2h0PSIxMjAiIHJ4PSI2IiBmaWxsPSIjRjZERjRBIi8+PHJlY3QgeD0iNDQwIiB5PSIzNzAiIHdpZHRoPSIyNiIgaGVpZ2h0PSIyMiIgcng9IjQiIGZpbGw9IiMxQzFDMUEiLz48L2c+Cjwvc3ZnPg==" src="/assets/img/step-planning-advisor-uae.jpg?v=3" style={{position: "absolute", inset: "0px", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%"}} />
            <span style={{position: "relative", alignSelf: "flex-end", fontSize: "36px", lineHeight: "1", padding: "12px 16px", borderRadius: "16px", background: "rgb(255, 246, 184)", color: "rgb(28, 28, 26)"}}>
              {"0"}
              <span className="sc-interp">
                {"2"}
              </span>
            </span>
            <div style={{position: "relative", background: "rgb(255, 255, 255)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px"}}>
              <h3 style={{margin: "0px", fontSize: "18px"}}>
                <span className="sc-interp">
                  {t("Planning")}
                </span>
              </h3>
              <p style={{margin: "0px", fontSize: "13px", lineHeight: "1.55", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("After understanding your requirements, our tax services in Dubai create a customized tax plan that aligns with your business activities and the local compliance standards.")}
                </span>
              </p>
            </div>
          </div>
          <div className="lift s-min-height-440px" style={{borderRadius: "24px", background: "rgb(246, 223, 74)", minHeight: "440px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", overflow: "hidden"}}>
            <img className="step-img step-img-pair" alt="Two consultants reviewing a tax plan together on a tablet" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgODgwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSI4ODAiIGZpbGw9IiNGNkRGNEEiLz4KPHJlY3QgeD0iMzAwIiB5PSI3MCIgd2lkdGg9IjIzMCIgaGVpZ2h0PSIzMDAiIHJ4PSIxNiIgZmlsbD0iIzFDMUMxQSIgb3BhY2l0eT0iMC4xMiIvPgo8cmVjdCB4PSI5MCIgeT0iNjAiIHdpZHRoPSIyNTAiIGhlaWdodD0iMzMwIiByeD0iMTYiIGZpbGw9IiNGRkZGRkYiLz4KPHJlY3QgeD0iMTIwIiB5PSI5NiIgd2lkdGg9IjEyMCIgaGVpZ2h0PSIxNCIgcng9IjciIGZpbGw9IiMxQzFDMUEiLz4KPGNpcmNsZSBjeD0iMTMyIiBjeT0iMTUwIiByPSIxMyIgZmlsbD0iIzFDMUMxQSIvPjxwYXRoIGQ9Ik0xMjUgMTUwIGw1IDYgbDEwIC0xMSIgc3Ryb2tlPSIjRjZERjRBIiBzdHJva2Utd2lkdGg9IjQiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjE1NiIgeT0iMTQ0IiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjEyIiByeD0iNiIgZmlsbD0iI0NGQ0FDMSIvPjxjaXJjbGUgY3g9IjEzMiIgY3k9IjIwMCIgcj0iMTMiIGZpbGw9IiMxQzFDMUEiLz48cGF0aCBkPSJNMTI1IDIwMCBsNSA2IGwxMCAtMTEiIHN0cm9rZT0iI0Y2REY0QSIgc3Ryb2tlLXdpZHRoPSI0IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cmVjdCB4PSIxNTYiIHk9IjE5NCIgd2lkdGg9IjEzMiIgaGVpZ2h0PSIxMiIgcng9IjYiIGZpbGw9IiNDRkNBQzEiLz48Y2lyY2xlIGN4PSIxMzIiIGN5PSIyNTAiIHI9IjEzIiBmaWxsPSIjMUMxQzFBIi8+PHBhdGggZD0iTTEyNSAyNTAgbDUgNiBsMTAgLTExIiBzdHJva2U9IiNGNkRGNEEiIHN0cm9rZS13aWR0aD0iNCIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHJlY3QgeD0iMTU2IiB5PSIyNDQiIHdpZHRoPSIxMTQiIGhlaWdodD0iMTIiIHJ4PSI2IiBmaWxsPSIjQ0ZDQUMxIi8+PGNpcmNsZSBjeD0iMTMyIiBjeT0iMzAwIiByPSIxMyIgZmlsbD0iIzFDMUMxQSIvPjxwYXRoIGQ9Ik0xMjUgMzAwIGw1IDYgbDEwIC0xMSIgc3Ryb2tlPSIjRjZERjRBIiBzdHJva2Utd2lkdGg9IjQiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjE1NiIgeT0iMjk0IiB3aWR0aD0iOTYiIGhlaWdodD0iMTIiIHJ4PSI2IiBmaWxsPSIjQ0ZDQUMxIi8+CjxjaXJjbGUgY3g9IjMwMCIgY3k9IjM1MCIgcj0iNDAiIGZpbGw9IiNGNkRGNEEiIHN0cm9rZT0iIzFDMUMxQSIgc3Ryb2tlLXdpZHRoPSI2Ii8+PHBhdGggZD0iTTI4MiAzNTAgbDEyIDEzIGwyNCAtMjYiIHN0cm9rZT0iIzFDMUMxQSIgc3Ryb2tlLXdpZHRoPSI4IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPHJlY3QgeD0iMzQwIiB5PSIxNTAiIHdpZHRoPSIyMDAiIGhlaWdodD0iMTUwIiByeD0iMTgiIGZpbGw9IiMxQzFDMUEiLz4KPHBhdGggZD0iTTQ0MCAyNzAgdi04MCBNNDEwIDIyMCBsMzAgLTMwIGwzMCAzMCIgc3Ryb2tlPSIjRjZERjRBIiBzdHJva2Utd2lkdGg9IjEyIiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPHBhdGggZD0iTTYwIDQ3MCBoMTcwIGwyNCAyOCBoMjkwIHYxOTAgYTE2IDE2IDAgMCAxIC0xNiAxNiBoLTQ1MiBhMTYgMTYgMCAwIDEgLTE2IC0xNnoiIGZpbGw9IiMxQzFDMUEiLz4KPHJlY3QgeD0iODgiIHk9IjQ0MCIgd2lkdGg9IjQyMCIgaGVpZ2h0PSI4MCIgcng9IjEwIiBmaWxsPSIjRkZGRkZGIi8+PHJlY3QgeD0iMTEwIiB5PSI0NjIiIHdpZHRoPSIyMDAiIGhlaWdodD0iMTAiIHJ4PSI1IiBmaWxsPSIjQ0ZDQUMxIi8+CjxwYXRoIGQ9Ik00NCA1NDAgaDUxMiB2MTUwIGExNiAxNiAwIDAgMSAtMTYgMTYgaC00ODAgYTE2IDE2IDAgMCAxIC0xNiAtMTZ6IiBmaWxsPSIjMkUyQzJBIi8+Cjwvc3ZnPg==" src="/assets/img/step-planning-pair-uae.jpg?v=2" style={{position: "absolute", inset: "0px", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%"}} />
            <span style={{position: "relative", alignSelf: "flex-end", fontSize: "36px", lineHeight: "1", padding: "12px 16px", borderRadius: "16px", background: "rgb(246, 223, 74)", color: "rgb(28, 28, 26)"}}>
              {"0"}
              <span className="sc-interp">
                {"3"}
              </span>
            </span>
            <div style={{position: "relative", background: "rgb(255, 255, 255)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px"}}>
              <h3 style={{margin: "0px", fontSize: "18px"}}>
                <span className="sc-interp">
                  {t("Execution")}
                </span>
              </h3>
              <p style={{margin: "0px", fontSize: "13px", lineHeight: "1.55", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("This includes essential activities such as tax registrations, proper documentation, record preparation, return submissions, and timely tax filing support.")}
                </span>
              </p>
            </div>
          </div>
          <div className="lift s-min-height-440px" style={{borderRadius: "24px", background: "rgb(28, 28, 26)", minHeight: "440px", padding: "14px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", overflow: "hidden"}}>
            <img className="step-img" alt="A support advisor with a headset helping a client at her laptop" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgODgwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSI4ODAiIGZpbGw9IiMxQzFDMUEiLz4KPHJlY3QgeD0iMzAwIiB5PSI3MCIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyNTAiIHJ4PSIyMCIgZmlsbD0iIzJFMkMyQSIvPgo8cmVjdCB4PSIzMDAiIHk9IjcwIiB3aWR0aD0iMjQwIiBoZWlnaHQ9IjU4IiByeD0iMjAiIGZpbGw9IiNGNkRGNEEiLz48cmVjdCB4PSIzMDAiIHk9IjEwOCIgd2lkdGg9IjI0MCIgaGVpZ2h0PSIyMCIgZmlsbD0iI0Y2REY0QSIvPgo8cmVjdCB4PSIzNDAiIHk9IjU0IiB3aWR0aD0iMTQiIGhlaWdodD0iMzYiIHJ4PSI3IiBmaWxsPSIjRkZGRkZGIi8+PHJlY3QgeD0iNDg2IiB5PSI1NCIgd2lkdGg9IjE0IiBoZWlnaHQ9IjM2IiByeD0iNyIgZmlsbD0iI0ZGRkZGRiIvPgo8cmVjdCB4PSIzMjIiIHk9IjE1MCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzQ2NDMzRSIvPjxwYXRoIGQ9Ik0zMzIgMTcwIGw3IDggbDE0IC0xNiIgc3Ryb2tlPSIjRjZERjRBIiBzdHJva2Utd2lkdGg9IjUiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjMyMiIgeT0iMjAyIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI4IiBmaWxsPSIjM0EzODM1Ii8+PHJlY3QgeD0iMzIyIiB5PSIyNTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcng9IjgiIGZpbGw9IiMzQTM4MzUiLz48cGF0aCBkPSJNMzMyIDI3NCBsNyA4IGwxNCAtMTYiIHN0cm9rZT0iI0Y2REY0QSIgc3Ryb2tlLXdpZHRoPSI1IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cmVjdCB4PSIzNzQiIHk9IjE1MCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzNBMzgzNSIvPjxyZWN0IHg9IjM3NCIgeT0iMjAyIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI4IiBmaWxsPSIjM0EzODM1Ii8+PHBhdGggZD0iTTM4NCAyMjIgbDcgOCBsMTQgLTE2IiBzdHJva2U9IiNGNkRGNEEiIHN0cm9rZS13aWR0aD0iNSIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHJlY3QgeD0iMzc0IiB5PSIyNTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcng9IjgiIGZpbGw9IiM0NjQzM0UiLz48cmVjdCB4PSI0MjYiIHk9IjE1MCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzNBMzgzNSIvPjxwYXRoIGQ9Ik00MzYgMTcwIGw3IDggbDE0IC0xNiIgc3Ryb2tlPSIjRjZERjRBIiBzdHJva2Utd2lkdGg9IjUiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxyZWN0IHg9IjQyNiIgeT0iMjAyIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI4IiBmaWxsPSIjNDY0MzNFIi8+PHJlY3QgeD0iNDI2IiB5PSIyNTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcng9IjgiIGZpbGw9IiMzQTM4MzUiLz48cGF0aCBkPSJNNDM2IDI3NCBsNyA4IGwxNCAtMTYiIHN0cm9rZT0iI0Y2REY0QSIgc3Ryb2tlLXdpZHRoPSI1IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cmVjdCB4PSI0NzgiIHk9IjE1MCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzQ2NDMzRSIvPjxyZWN0IHg9IjQ3OCIgeT0iMjAyIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHJ4PSI4IiBmaWxsPSIjM0EzODM1Ii8+PHBhdGggZD0iTTQ4OCAyMjIgbDcgOCBsMTQgLTE2IiBzdHJva2U9IiNGNkRGNEEiIHN0cm9rZS13aWR0aD0iNSIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHJlY3QgeD0iNDc4IiB5PSIyNTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcng9IjgiIGZpbGw9IiMzQTM4MzUiLz4KPHBhdGggZD0iTTkwIDMzMCBhMTIwIDEyMCAwIDAgMSAyNDAgMCIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjIwIiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KPHJlY3QgeD0iNjYiIHk9IjMxMCIgd2lkdGg9IjYwIiBoZWlnaHQ9IjExMCIgcng9IjI2IiBmaWxsPSIjRjZERjRBIi8+PHJlY3QgeD0iMjk0IiB5PSIzMTAiIHdpZHRoPSI2MCIgaGVpZ2h0PSIxMTAiIHJ4PSIyNiIgZmlsbD0iI0Y2REY0QSIvPgo8cGF0aCBkPSJNMzI0IDQyMCBxMCA2MCAtODAgNjQiIHN0cm9rZT0iI0ZGRkZGRiIgc3Ryb2tlLXdpZHRoPSIxMCIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHJlY3QgeD0iMjE0IiB5PSI0NzAiIHdpZHRoPSI0NCIgaGVpZ2h0PSIyOCIgcng9IjE0IiBmaWxsPSIjRkZGRkZGIi8+CjxyZWN0IHg9IjE1MCIgeT0iMTIwIiB3aWR0aD0iMTMwIiBoZWlnaHQ9IjcwIiByeD0iMjAiIGZpbGw9IiNGRkZGRkYiLz48cGF0aCBkPSJNMTkwIDE5MCBsLTYgMjIgbDI2IC0yMnoiIGZpbGw9IiNGRkZGRkYiLz48Y2lyY2xlIGN4PSIxODgiIGN5PSIxNTUiIHI9IjgiIGZpbGw9IiMxQzFDMUEiLz48Y2lyY2xlIGN4PSIyMTUiIGN5PSIxNTUiIHI9IjgiIGZpbGw9IiMxQzFDMUEiLz48Y2lyY2xlIGN4PSIyNDIiIGN5PSIxNTUiIHI9IjgiIGZpbGw9IiMxQzFDMUEiLz4KPC9zdmc+" src="/assets/img/step-support-uae.jpg?v=5" style={{position: "absolute", inset: "0px", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%"}} />
            <span style={{position: "relative", alignSelf: "flex-end", fontSize: "36px", lineHeight: "1", padding: "12px 16px", borderRadius: "16px", background: "rgb(28, 28, 26)", color: "rgb(246, 223, 74)"}}>
              {"0"}
              <span className="sc-interp">
                {"4"}
              </span>
            </span>
            <div style={{position: "relative", background: "rgb(255, 255, 255)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px"}}>
              <h3 style={{margin: "0px", fontSize: "18px"}}>
                <span className="sc-interp">
                  {t("Ongoing Support")}
                </span>
              </h3>
              <p style={{margin: "0px", fontSize: "13px", lineHeight: "1.55", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("We help clients stay compliant with evolving UAE tax regulations, handling tax audits and future filings as a complete one-stop tax solution.")}
                </span>
              </p>
            </div>
          </div>
        </div>
        {row.nav}
      </div>
    </section>
  );
}
