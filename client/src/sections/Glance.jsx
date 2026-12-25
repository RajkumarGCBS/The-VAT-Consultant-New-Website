import { useT } from '../i18n.jsx';
import TaxCalculator from '../components/TaxCalculator.jsx';
import { useCarousel } from '../hooks/useCarousel.jsx';

// `heading` is "h1" when this section is the main content of its own page.
export default function Glance({ heading: H = 'h2' }) {
  const t = useT();
  const row = useCarousel('tax facts');
  return (
    <section id="glance" style={{background: "#F6F5F2", borderTop: "1px solid #ECEAE6"}}>
      <div style={{maxWidth: "1280px", margin: "0 auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "28px"}} className="s-padding">
        <div style={{display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-end", justifyContent: "space-between"}}>
          <H style={{margin: "0", fontSize: "52px", lineHeight: "1.1", textTransform: "uppercase"}}>
            {t("UAE tax at a glance")}
          </H>
          <p style={{margin: "0", maxWidth: "420px", fontSize: "15px", lineHeight: "1.6", color: "#6B6763"}}>
            {t("The key rates and thresholds every UAE business should know, in one view.")}
          </p>
        </div>
        <div ref={row.ref} className={'glance-grid' + row.cls} {...row.props} style={{display: "grid", gridTemplateColumns: "repeat(12,minmax(0,1fr))", gap: "16px"}}>
          <div className="g4" style={{border: "1px solid #ECEAE6", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px", minWidth: "0", background: "#1C1C1A", borderColor: "#1C1C1A", color: "#FFFFFF"}}>
            <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#A8A49E"}}>
              {t("Headline rates")}
            </span>
            <div className="rates" style={{display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "12px"}}>
              <div style={{background: "#F6DF4A", color: "#1C1C1A", borderRadius: "16px", padding: "18px"}}>
                <div style={{fontSize: "56px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.04em"}}>
                  {"5%"}
                </div>
                <div style={{fontSize: "14px", marginTop: "8px"}}>
                  {t("VAT standard rate")}
                </div>
              </div>
              <div style={{background: "#2E2C2A", borderRadius: "16px", padding: "18px"}}>
                <div style={{fontSize: "56px", lineHeight: "1", fontWeight: "600", letterSpacing: "-0.04em"}}>
                  {"9%"}
                </div>
                <div style={{fontSize: "14px", marginTop: "8px", color: "#D4D1CC"}}>
                  {t("Corporate Tax on profit above AED 375,000")}
                </div>
              </div>
            </div>
            <p style={{margin: "0", fontSize: "14px", lineHeight: "1.5", color: "#D4D1CC"}}>
              {t("Taxable profit up to AED 375,000 is taxed at ")}
              <b style={{color: "#FFFFFF"}}>
                {"0%"}
              </b>
              {"."}
            </p>
          </div>
          <TaxCalculator />
          <div className="g6" style={{background: "#FFFFFF", border: "1px solid #ECEAE6", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px", minWidth: "0"}}>
            <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#6B6763"}}>
              {t("VAT registration thresholds")}
            </span>
            <p style={{margin: "0", fontSize: "15px", lineHeight: "1.5", color: "#6B6763"}}>
              {t("Based on taxable supplies and imports over the past 12 months, or expected in the next 30 days.")}
            </p>
            <div style={{position: "relative", margin: "34px 6px 8px"}} className="s-margin-34px-6px-8px">
              <div style={{height: "14px", borderRadius: "999px", background: "linear-gradient(90deg,#E6E3DD 0 50%,#FFF6B8 50% 100%)", position: "relative", overflow: "visible"}} className="s-linear-gradient-90deg">
                <div style={{position: "absolute", inset: "0 0 0 100%"}} />
              </div>
              <span style={{position: "absolute", left: "50%", top: "-30px", transform: "translateX(-50%)", fontSize: "12px", whiteSpace: "nowrap", background: "#FFF6B8", borderRadius: "999px", padding: "3px 9px"}} className="s-top-30px">
                {t("Voluntary")}
              </span>
              {" "}
              <span style={{position: "absolute", right: "0", top: "-30px", fontSize: "12px", whiteSpace: "nowrap", background: "#F6DF4A", borderRadius: "999px", padding: "3px 9px"}} className="s-top-30px">
                {t("Mandatory")}
              </span>
              {" "}
              <span style={{position: "absolute", left: "50%", top: "-6px", width: "3px", height: "26px", background: "#1C1C1A", transform: "translateX(-50%)"}} />
              {" "}
              <span style={{position: "absolute", right: "0", top: "-6px", width: "3px", height: "26px", background: "#1C1C1A"}} />
            </div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "13px", color: "#6B6763"}}>
              <span style={{whiteSpace: "nowrap"}}>
                {t("AED 0")}
              </span>
              <span style={{textAlign: "center"}}>
                <b style={{color: "#1C1C1A", fontSize: "16px"}}>
                  {t("AED 187,500")}
                </b>
                <br />
                {t("may register")}
              </span>
              <span style={{textAlign: "right"}}>
                <b style={{color: "#1C1C1A", fontSize: "16px"}}>
                  {t("AED 375,000")}
                </b>
                <br />
                {t("must register")}
              </span>
            </div>
          </div>
          <div className="g6" style={{background: "#FFFFFF", border: "1px solid #ECEAE6", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px", minWidth: "0"}}>
            <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#6B6763"}}>
              {t("Small Business Relief")}
            </span>
            <div style={{display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap"}}>
              <svg aria-hidden="true" height="140" style={{flex: "none"}} viewBox="0 0 140 140" width="140">
                <circle cx="70" cy="70" fill="none" r="62" stroke="#F6DF4A" strokeWidth="10" />
                <text fill="#1C1C1A" fontFamily="'Plus Jakarta Sans',sans-serif" fontSize="23" fontWeight="700" textAnchor="middle" x="70" y="68">
                  {t("AED 3M")}
                </text>
                <text fill="#6B6763" fontFamily="'Plus Jakarta Sans',sans-serif" fontSize="11" textAnchor="middle" x="70" y="88">
                  {t("or less revenue")}
                </text>
              </svg>
              <div style={{flex: "1 1 200px", display: "flex", flexDirection: "column", gap: "8px"}}>
                <p style={{margin: "0", fontSize: "18px", lineHeight: "1.4"}}>
                  {t("Businesses with revenue of AED 3 million or less can elect to be treated as having no taxable income.")}
                </p>
                <p style={{margin: "0", fontSize: "14px", color: "#6B6763"}}>
                  {t("Now extended to tax periods ending on or before ")}
                  <b style={{color: "#1C1C1A"}}>
                    {t("31 December 2029")}
                  </b>
                  {"."}
                </p>
              </div>
            </div>
          </div>
        </div>
        {row.nav}
        <p style={{margin: "0", fontSize: "12px", color: "#8F8B85"}}>
          {t("General information only, not tax advice. Sources: Federal Tax Authority; Ministry of Finance.")}
        </p>
      </div>
    </section>
  );
}
