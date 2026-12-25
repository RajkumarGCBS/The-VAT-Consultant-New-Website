import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { PHONE_RE, sendLead } from '../lib/leads.js';
import { useSite } from '../site.jsx';

export default function Whatsapp() {
  const t = useT();
  const { wa, refCode } = useSite();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Call-back request -> POST /api/public/leads
  const onSubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const data = { name: f.name.value.trim(), phone: f.phone.value.trim(), service: f.service.value, website: f.website.value };
    if (refCode) data.ref = refCode;
    if (data.name.length < 2) { setMsg('Please enter your name.'); f.name.focus(); return; }
    if (!PHONE_RE.test(data.phone)) { setMsg('Please enter a valid phone number.'); f.phone.focus(); return; }
    setBusy(true); setMsg('Sending…');
    const r = await sendLead(data);
    if (r.ok) { f.reset(); setMsg('Thank you! A tax consultant will call you shortly.'); } else setMsg(r.error);
    setBusy(false);
  };
  return (
    <section id="whatsapp" style={{maxWidth: "1280px", margin: "0px auto", padding: "56px 36px 56px"}} className="s-padding-56px-36px">
      <div style={{background: "rgb(246, 223, 74)", borderRadius: "24px", padding: "40px 40px", textAlign: "center", display: "flex", flexDirection: "column", gap: "14px", alignItems: "center"}} className="s-padding">
        <h2 style={{margin: "0px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}}>
          {t("Talk to our tax experts")}
        </h2>
        <p style={{margin: "0px", fontSize: "17px"}}>
          {t("Tell us about your business and get clear advice on VAT, Corporate Tax and e-invoicing from a UAE tax specialist.")}
        </p>
        <div style={{display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center", marginTop: "4px"}}>
          <a className="pill" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20free%20advice%20on%20VAT%20/%20Corporate%20Tax%20for%20my%20business.")} rel="noopener" style={{background: "rgb(28, 28, 26)", color: "rgb(255, 255, 255)", textDecoration: "none", padding: "14px 36px", borderRadius: "999px", fontSize: "15px"}} target="_blank">
            {t("WhatsApp Now")}
          </a>
          <a className="pill" href="tel:+971567019408" style={{background: "rgb(255, 255, 255)", textDecoration: "none", padding: "14px 36px", borderRadius: "999px", fontSize: "15px"}}>
            {"+971 56 701 9408"}
          </a>
        </div>
        <form id="cbForm" className="cb-form" noValidate onSubmit={onSubmit}>
          <p className="cb-title">
            {t("Or request a call back")}
          </p>
          <div className="cb-row">
            <label>
              <span>
                {t("Your name")}
              </span>
              <input name="name" autoComplete="name" required maxLength="120" />
            </label>
            {" "}
            <label>
              <span>
                {t("Phone / WhatsApp")}
              </span>
              <input name="phone" type="tel" autoComplete="tel" required placeholder={t("+971 5x xxx xxxx")} maxLength="24" />
            </label>
            {" "}
            <label>
              <span>
                {t("Service")}
              </span>
              <select name="service">
                <option value="">
                  {t("Choose…")}
                </option>
                <option value="VAT">
                  {t("VAT")}
                </option>
                <option value="Corporate Tax">
                  {t("Corporate Tax")}
                </option>
                <option value="E-invoicing">
                  {t("E-invoicing")}
                </option>
                <option value="Accounting & Audit">
                  {t("Accounting & Audit")}
                </option>
                <option value="Excise Tax">
                  {t("Excise Tax")}
                </option>
                <option value="ESR">
                  {t("ESR")}
                </option>
                <option value="Business Setup">
                  {t("Business Setup")}
                </option>
                <option value="Other">
                  {t("Other")}
                </option>
              </select>
            </label>
          </div>
          <label className="cb-hp" aria-hidden="true">
            {t("Website")}
            <input name="website" tabIndex="-1" autoComplete="off" />
          </label>
          {" "}
          <button type="submit" className="cb-btn" disabled={busy}>
            {t("Call me back")}
          </button>
          <p className="cb-msg" role="status" aria-live="polite">{t(msg)}</p>
        </form>
      </div>
    </section>
  );
}
