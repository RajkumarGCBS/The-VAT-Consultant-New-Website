import { useT } from '../i18n.jsx';
import CountUp from '../components/CountUp.jsx';
import { useSite } from '../site.jsx';

export default function Why() {
  const t = useT();
  const { openConsult } = useSite();
  return (
    <section id="why" style={{borderTop: "1px solid rgb(236, 234, 230)"}}>
      <div style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "40px"}} className="s-padding-56px-36px s-padding">
        <div style={{display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap"}}>
          <h2 style={{margin: "0px", flex: "1 1 600px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-600px">
            {t("Why choose our tax consultancy services in Dubai?")}
          </h2>
          <a onClick={openConsult} className="pill" href="#whatsapp" data-consult="" aria-haspopup="dialog" style={{background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", textDecoration: "none", padding: "18px 40px", borderRadius: "999px", fontSize: "15px"}}>
            {t("Talk to an expert")}
          </a>
        </div>
        <div className="why-grid" style={{display: "grid", gridTemplateColumns: "minmax(0,5fr) minmax(0,7fr)", gap: "40px", alignItems: "start"}}>
          <figure className="why-fig" style={{margin: "0", position: "sticky", top: "96px", borderRadius: "24px", overflow: "hidden", aspectRatio: "4/5", background: "#F6F5F2"}}>
            <img alt="Two consultants standing in an office, with the Burj Khalifa behind them" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MDAgOTAwIiBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJ4TWlkWU1pZCBzbGljZSI+PHJlY3Qgd2lkdGg9IjcwMCIgaGVpZ2h0PSI5MDAiIGZpbGw9IiNGNkY1RjIiLz4KPHJlY3QgeD0iNDAiIHk9IjQwIiB3aWR0aD0iNjIwIiBoZWlnaHQ9IjQyMCIgcng9IjI0IiBmaWxsPSIjRkZGNkI4Ii8+CjxwYXRoIGQ9Ik0zNTAgOTAgbDEzMCA0NiB2OTYgYzAgOTIgLTU4IDE1MCAtMTMwIDE3OCBjLTcyIC0yOCAtMTMwIC04NiAtMTMwIC0xNzggdi05NnoiIGZpbGw9IiNGNkRGNEEiIHN0cm9rZT0iIzFDMUMxQSIgc3Ryb2tlLXdpZHRoPSIxMCIvPgo8cGF0aCBkPSJNMzAwIDI1MCBsMzggNDAgbDc4IC04NiIgc3Ryb2tlPSIjMUMxQzFBIiBzdHJva2Utd2lkdGg9IjE4IiBmaWxsPSJub25lIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPGNpcmNsZSBjeD0iMTQwIiBjeT0iMTQwIiByPSIzNCIgZmlsbD0iI0ZGRkZGRiIvPjxwYXRoIGQ9Ik0xMjYgMTQwIGwxMCAxMSBsMjAgLTIyIiBzdHJva2U9IiMxQzFDMUEiIHN0cm9rZS13aWR0aD0iNyIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CjxjaXJjbGUgY3g9IjU2NSIgY3k9IjE4MCIgcj0iMzQiIGZpbGw9IiNGRkZGRkYiLz48cGF0aCBkPSJNNTUxIDE4MCBsMTAgMTEgbDIwIC0yMiIgc3Ryb2tlPSIjMUMxQzFBIiBzdHJva2Utd2lkdGg9IjciIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgo8Y2lyY2xlIGN4PSI1NjAiIGN5PSIzODAiIHI9IjI2IiBmaWxsPSIjMUMxQzFBIi8+PHBhdGggZD0iTTU0OSAzODAgbDggOSBsMTUgLTE3IiBzdHJva2U9IiNGNkRGNEEiIHN0cm9rZS13aWR0aD0iNiIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CjxwYXRoIGQ9Ik04NC41IDc5Ny4wIHEwIC0xNTAgODUuNSAtMTUwIHE4NS41IDAgODUuNSAxNTB6IiBmaWxsPSIjMUMxQzFBIi8+PGNpcmNsZSBjeD0iMTcwIiBjeT0iNTkwIiByPSI1Mi4yIiBmaWxsPSIjQzY4QjVFIi8+PHBhdGggZD0iTTExNi4wIDU4NC42IHE1NC4wIC04NiAxMDguMCAwIHEtNiAtNjQgLTYwIC02NiBxLTU0IDIgLTYwIDY2eiIgZmlsbD0iIzFDMUMxQSIvPjxwYXRoIGQ9Ik00NDQuNSA3OTcuMCBxMCAtMTUwIDg1LjUgLTE1MCBxODUuNSAwIDg1LjUgMTUweiIgZmlsbD0iIzNBMzgzNSIvPjxjaXJjbGUgY3g9IjUzMCIgY3k9IjU5MCIgcj0iNTIuMiIgZmlsbD0iI0U5QzNBMCIvPjxwYXRoIGQ9Ik00NzYuMCA1ODQuNiBxNTQuMCAtODYgMTA4LjAgMCBxLTYgLTY0IC02MCAtNjYgcS01NCAyIC02MCA2NnoiIGZpbGw9IiM1QTNBMjIiLz48cGF0aCBkPSJNMjU1LjAgNzkwLjAgcTAgLTE1MCA5NS4wIC0xNTAgcTk1LjAgMCA5NS4wIDE1MHoiIGZpbGw9IiNGNkRGNEEiLz48Y2lyY2xlIGN4PSIzNTAiIGN5PSI1NjAiIHI9IjU4LjAiIGZpbGw9IiNEOUE1N0UiLz48cGF0aCBkPSJNMjkwLjAgNTU0LjAgcTYwLjAgLTg2IDEyMC4wIDAgcS02IC02NCAtNjAgLTY2IHEtNTQgMiAtNjAgNjZ6IiBmaWxsPSIjMkIxRDEyIi8+CjxyZWN0IHg9IjAiIHk9IjgwMCIgd2lkdGg9IjcwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNCODkzNkEiLz4KPC9zdmc+" src="/assets/img/why-uae-pair.jpg" style={{position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%"}} />
            <figcaption style={{position: "absolute", left: "16px", right: "16px", bottom: "16px", background: "#FFFFFF", borderRadius: "16px", padding: "14px 16px", fontSize: "14px", lineHeight: "1.45", boxShadow: "0 8px 24px rgba(28,28,26,.12)"}}>
              <b style={{display: "block", fontSize: "15px", marginBottom: "2px"}}>
                {t("One team, every UAE tax")}
              </b>
              <span style={{color: "#6B6763"}}>
                {t("VAT, Corporate Tax, excise and accounting under one roof.")}
              </span>
            </figcaption>
          </figure>
          <div style={{borderBottom: "1px solid rgb(227, 224, 218)"}} className="why-list">
            <div className="tile" style={{borderTop: "1px solid rgb(227, 224, 218)", padding: "32px 20px", display: "flex", flexWrap: "wrap", gap: "20px 40px", alignItems: "center"}}>
              <div style={{flex: "0 0 240px", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{alignSelf: "flex-start", fontSize: "64px", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em", color: "rgb(28, 28, 26)", fontVariantNumeric: "tabular-nums"}}>
                  {t("FTA")}
                </CountUp>
                <span style={{fontSize: "13px", lineHeight: "1.35", color: "rgb(107, 103, 99)"}}>
                  {t("approved tax agency")}
                </span>
              </div>
              <h3 style={{flex: "1 1 220px", margin: "0px", fontSize: "26px", lineHeight: "1.2"}}>
                <span className="sc-interp">
                  {t("Deep Tax Expertise")}
                </span>
              </h3>
              <p style={{flex: "2 1 340px", margin: "0px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)"}}>
                {t("Our consultants cover every area of UAE tax, from VAT and Corporate Tax to excise and ESR, under one roof.")}
              </p>
            </div>
            <div className="tile" style={{borderTop: "1px solid rgb(227, 224, 218)", padding: "32px 20px", display: "flex", flexWrap: "wrap", gap: "20px 40px", alignItems: "center"}}>
              <div style={{flex: "0 0 240px", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{alignSelf: "flex-start", fontSize: "64px", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em", color: "rgb(28, 28, 26)", fontVariantNumeric: "tabular-nums"}}>
                  {"30%"}
                </CountUp>
                <span style={{fontSize: "13px", lineHeight: "1.35", color: "rgb(107, 103, 99)"}}>
                  <span className="sc-interp">
                    {t("potential savings through smart planning")}
                  </span>
                </span>
              </div>
              <h3 style={{flex: "1 1 220px", margin: "0px", fontSize: "26px", lineHeight: "1.2"}}>
                <span className="sc-interp">
                  {t("Proactive Tax Strategy")}
                </span>
              </h3>
              <p style={{flex: "2 1 340px", margin: "0px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)"}}>
                {t("We spot tax risks before they become penalties, and find legitimate savings through smart planning and structuring.")}
              </p>
            </div>
            <div className="tile" style={{borderTop: "1px solid rgb(227, 224, 218)", padding: "32px 20px", display: "flex", flexWrap: "wrap", gap: "20px 40px", alignItems: "center"}}>
              <div style={{flex: "0 0 240px", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{alignSelf: "flex-start", fontSize: "64px", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em", color: "rgb(28, 28, 26)", fontVariantNumeric: "tabular-nums"}}>
                  {"24/7"}
                </CountUp>
                <span style={{fontSize: "13px", lineHeight: "1.35", color: "rgb(107, 103, 99)"}}>
                  <span className="sc-interp">
                    {t("access to your VAT expert")}
                  </span>
                </span>
              </div>
              <h3 style={{flex: "1 1 220px", margin: "0px", fontSize: "26px", lineHeight: "1.2"}}>
                <span className="sc-interp">
                  {t("Dedicated Support")}
                </span>
              </h3>
              <p style={{flex: "2 1 340px", margin: "0px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("Access your dedicated VAT expert in the UAE anytime through desktop or mobile. Professional help is just a click away.")}
                </span>
              </p>
            </div>
            <div className="tile" style={{borderTop: "1px solid rgb(227, 224, 218)", padding: "32px 20px", display: "flex", flexWrap: "wrap", gap: "20px 40px", alignItems: "center"}}>
              <div style={{flex: "0 0 240px", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{alignSelf: "flex-start", fontSize: "64px", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em", color: "rgb(28, 28, 26)", fontVariantNumeric: "tabular-nums"}}>
                  {"100%"}
                </CountUp>
                <span style={{fontSize: "13px", lineHeight: "1.35", color: "rgb(107, 103, 99)"}}>
                  <span className="sc-interp">
                    {t("accuracy guarantee on every filing")}
                  </span>
                </span>
              </div>
              <h3 style={{flex: "1 1 220px", margin: "0px", fontSize: "26px", lineHeight: "1.2"}}>
                <span className="sc-interp">
                  {t("Accuracy Guarantee")}
                </span>
              </h3>
              <p style={{flex: "2 1 340px", margin: "0px", fontSize: "15px", lineHeight: "1.65", color: "rgb(107, 103, 99)"}}>
                <span className="sc-interp">
                  {t("Our rigorous double-check system ensures every filing and compliance document is submitted accurately and on time.")}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
