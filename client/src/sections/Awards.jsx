import { useT } from '../i18n.jsx';

export default function Awards() {
  const t = useT();
  return (
    <section id="awards" style={{borderTop: "1px solid rgb(236, 234, 230)"}}>
      <div className="aw-head">
        <h2>
          {t("Recognised across the UAE")}
        </h2>
        <p>
          {t("Featured in leading UAE business media, recognised by industry awards, and certified on the accounting software our clients use.")}
        </p>
      </div>
      <div className="aw-sub">
        <h3>
          {t("As featured in")}
        </h3>
      </div>
      <div style={{borderBlock: "1px solid rgb(236, 234, 230)"}}>
        <div className="aw-media" style={{maxWidth: "1280px", margin: "0px auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))"}}>
          <figure className="zoom" style={{margin: "0px", borderRight: "1px solid rgb(236, 234, 230)", padding: "32px 36px", display: "flex", alignItems: "center", justifyContent: "center", height: "140px", boxSizing: "border-box"}}>
            <img alt="Business24" src="https://thevatconsultant.com/assets/img/media-business24.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </figure>
          <figure className="zoom" style={{margin: "0px", borderRight: "1px solid rgb(236, 234, 230)", padding: "32px 36px", display: "flex", alignItems: "center", justifyContent: "center", height: "140px", boxSizing: "border-box"}}>
            <img alt="Khaleej Times" src="https://thevatconsultant.com/assets/img/media-khaleej-times.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </figure>
          <figure className="zoom" style={{margin: "0px", borderRight: "1px solid rgb(236, 234, 230)", padding: "32px 36px", display: "flex", alignItems: "center", justifyContent: "center", height: "140px", boxSizing: "border-box"}}>
            <img alt="Gulf News" src="https://thevatconsultant.com/assets/img/media-gulf-news.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </figure>
          <figure className="zoom" style={{margin: "0px", borderRight: "1px solid rgb(236, 234, 230)", padding: "32px 36px", display: "flex", alignItems: "center", justifyContent: "center", height: "140px", boxSizing: "border-box"}}>
            <img alt="Gulf Business" src="https://thevatconsultant.com/assets/img/media-gulf-business.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </figure>
        </div>
      </div>
      <div className="aw-sub aw-sub2">
        <h3>
          {t("Awards & recognition")}
        </h3>
      </div>
      <div className="aw-grid s-padding-0px-36px s-padding" style={{maxWidth: "1280px", margin: "0px auto", padding: "0px 36px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px"}}>
        <figure className="zoom" style={{margin: "0px", display: "flex", flexDirection: "column", gap: "10px"}}>
          <div style={{width: "100%", aspectRatio: "1 / 1", borderRadius: "24px", background: "rgb(247, 244, 239)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", boxSizing: "border-box"}}>
            <img alt="Trusted Brand" src="https://thevatconsultant.com/assets/img/award-trusted-brand.webp" style={{width: "100%", maxWidth: "180px", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <figcaption style={{fontSize: "13px", lineHeight: "1.4", color: "rgb(63, 60, 58)", textAlign: "center"}}>
            <span className="sc-interp">
              {t("Trusted Brand")}
            </span>
          </figcaption>
        </figure>
        <figure className="zoom" style={{margin: "0px", display: "flex", flexDirection: "column", gap: "10px"}}>
          <div style={{width: "100%", aspectRatio: "1 / 1", borderRadius: "24px", background: "rgb(247, 244, 239)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", boxSizing: "border-box"}}>
            <img alt="International Business Magazine Award" src="https://thevatconsultant.com/assets/img/award-international-business-magazine.webp" style={{width: "100%", maxWidth: "180px", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <figcaption style={{fontSize: "13px", lineHeight: "1.4", color: "rgb(63, 60, 58)", textAlign: "center"}}>
            <span className="sc-interp">
              {t("International Business Magazine Award")}
            </span>
          </figcaption>
        </figure>
        <figure className="zoom" style={{margin: "0px", display: "flex", flexDirection: "column", gap: "10px"}}>
          <div style={{width: "100%", aspectRatio: "1 / 1", borderRadius: "24px", background: "rgb(247, 244, 239)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", boxSizing: "border-box"}}>
            <img alt="Business Excellence Award" src="https://thevatconsultant.com/assets/img/award-business-excellence.webp" style={{width: "100%", maxWidth: "180px", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <figcaption style={{fontSize: "13px", lineHeight: "1.4", color: "rgb(63, 60, 58)", textAlign: "center"}}>
            <span className="sc-interp">
              {t("Business Excellence Award")}
            </span>
          </figcaption>
        </figure>
        <figure className="zoom" style={{margin: "0px", display: "flex", flexDirection: "column", gap: "10px"}}>
          <div style={{width: "100%", aspectRatio: "1 / 1", borderRadius: "24px", background: "rgb(247, 244, 239)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", boxSizing: "border-box"}}>
            <img alt="Peace of Mind Seal" src="https://thevatconsultant.com/assets/img/award-peace-of-mind.webp" style={{width: "100%", maxWidth: "180px", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <figcaption style={{fontSize: "13px", lineHeight: "1.4", color: "rgb(63, 60, 58)", textAlign: "center"}}>
            <span className="sc-interp">
              {t("Peace of Mind Seal")}
            </span>
          </figcaption>
        </figure>
        <figure className="zoom" style={{margin: "0px", display: "flex", flexDirection: "column", gap: "10px"}}>
          <div style={{width: "100%", aspectRatio: "1 / 1", borderRadius: "24px", background: "rgb(247, 244, 239)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", boxSizing: "border-box"}}>
            <img alt="MEA UAE Business Awards" src="https://thevatconsultant.com/assets/img/award-mea-uae-business.webp" style={{width: "100%", maxWidth: "180px", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <figcaption style={{fontSize: "13px", lineHeight: "1.4", color: "rgb(63, 60, 58)", textAlign: "center"}}>
            <span className="sc-interp">
              {t("MEA UAE Business Awards")}
            </span>
          </figcaption>
        </figure>
      </div>
      <div className="aw-sub aw-sub2">
        <h3>
          {t("Software partners")}
        </h3>
      </div>
      <div className="marquee" style={{borderBlock: "1px solid rgb(236, 234, 230)", overflow: "hidden"}}>
        <div className="marquee-track">
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="QuickBooks" src="https://thevatconsultant.com/assets/img/partner-quickbooks.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Xero" src="https://thevatconsultant.com/assets/img/partner-xero.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Zoho Books" src="https://thevatconsultant.com/assets/img/partner-zoho-books.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Odoo" src="https://thevatconsultant.com/assets/img/partner-odoo.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="XYRA" src="/assets/img/partner-xyra.webp" style={{maxWidth: "100%", maxHeight: "48px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="QuickBooks" src="https://thevatconsultant.com/assets/img/partner-quickbooks.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Xero" src="https://thevatconsultant.com/assets/img/partner-xero.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Zoho Books" src="https://thevatconsultant.com/assets/img/partner-zoho-books.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Odoo" src="https://thevatconsultant.com/assets/img/partner-odoo.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="XYRA" src="/assets/img/partner-xyra.webp" style={{maxWidth: "100%", maxHeight: "48px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="QuickBooks" src="https://thevatconsultant.com/assets/img/partner-quickbooks.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Xero" src="https://thevatconsultant.com/assets/img/partner-xero.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Zoho Books" src="https://thevatconsultant.com/assets/img/partner-zoho-books.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Odoo" src="https://thevatconsultant.com/assets/img/partner-odoo.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="XYRA" src="/assets/img/partner-xyra.webp" style={{maxWidth: "100%", maxHeight: "48px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="QuickBooks" src="https://thevatconsultant.com/assets/img/partner-quickbooks.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Xero" src="https://thevatconsultant.com/assets/img/partner-xero.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Zoho Books" src="https://thevatconsultant.com/assets/img/partner-zoho-books.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="Odoo" src="https://thevatconsultant.com/assets/img/partner-odoo.webp" style={{maxWidth: "100%", maxHeight: "56px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
          <div style={{flex: "0 0 280px", borderRight: "1px solid rgb(236, 234, 230)", height: "110px", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 40px", boxSizing: "border-box"}}>
            <img alt="XYRA" src="/assets/img/partner-xyra.webp" style={{maxWidth: "100%", maxHeight: "48px", width: "auto", height: "auto", objectFit: "contain", display: "block"}} />
          </div>
        </div>
      </div>
    </section>
  );
}
