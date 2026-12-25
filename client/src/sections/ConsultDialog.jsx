import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { EMAIL_RE, PHONE_RE, sendLead } from '../lib/leads.js';
import { useSite } from '../site.jsx';

export default function ConsultDialog() {
  const t = useT();
  const { wa, refCode, consultOpen, closeConsult, consultOpener } = useSite();
  const dlg = useRef(null);
  const form = useRef(null);
  const doneBtn = useRef(null);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Open / close the native <dialog> to match state.
  useEffect(() => {
    const d = dlg.current;
    if (!d || typeof d.showModal !== 'function') return;
    if (consultOpen && !d.open) {
      setDone(false); setMsg('');
      d.showModal();
      document.documentElement.classList.add('cm-open');
      setTimeout(() => form.current?.name.focus(), 50);
    } else if (!consultOpen && d.open) d.close();
  }, [consultOpen]);

  // Escape, the close buttons and a click on the backdrop all end here.
  const onClose = () => {
    document.documentElement.classList.remove('cm-open');
    closeConsult();
    consultOpener.current?.focus();
  };
  const onBackdrop = (e) => { if (e.target === dlg.current) dlg.current.close(); };
  const close = () => dlg.current?.close();

  // Free consultation -> POST /api/public/leads
  const onSubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const data = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), company: f.company.value.trim(), service: f.service.value, website: f.website.value };
    if (refCode) data.ref = refCode;
    if (!data.service) delete data.service;
    if (data.name.length < 2) { setMsg('Please enter your name.'); f.name.focus(); return; }
    if (!PHONE_RE.test(data.phone)) { setMsg('Please enter a valid phone number.'); f.phone.focus(); return; }
    if (!EMAIL_RE.test(data.email)) { setMsg('Please enter a valid email address.'); f.email.focus(); return; }
    if (data.company.length < 2) { setMsg('Please enter your company name.'); f.company.focus(); return; }
    setBusy(true); setMsg('');
    const r = await sendLead(data);
    setBusy(false);
    if (r.ok) { f.reset(); setDone(true); setTimeout(() => doneBtn.current?.focus(), 0); } else setMsg(r.error);
  };
  return (
    <dialog id="consult" className="cm" aria-labelledby="cm-title" ref={dlg} onClose={onClose} onClick={onBackdrop}>
      <div className="cm-in">
        <button type="button" className="cm-x" data-cm-close="" aria-label={t("Close")} onClick={close}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
        <div className="cm-form-wrap" hidden={done}>
          <span className="cm-eyebrow">
            {t("Free consultation")}
          </span>
          <h2 className="cm-h" id="cm-title">
            {t("Book your free consultation")}
          </h2>
          <p className="cm-sub">
            {t("Leave your details and a UAE tax specialist will call you back.")}
          </p>
          <form id="cmForm" noValidate ref={form} onSubmit={onSubmit}>
            <div className="cm-grid">
              <label>
                <span>
                  {t("Full name")}
                </span>
                <input name="name" autoComplete="name" required maxLength="120" />
              </label>
              {" "}
              <label>
                <span>
                  {t("Phone")}
                </span>
                <input name="phone" type="tel" autoComplete="tel" required maxLength="24" placeholder={t("+971 5x xxx xxxx")} dir="ltr" />
              </label>
              {" "}
              <label>
                <span>
                  {t("Email")}
                </span>
                <input name="email" type="email" autoComplete="email" required maxLength="200" />
              </label>
              {" "}
              <label>
                <span>
                  {t("Company")}
                </span>
                <input name="company" autoComplete="organization" required maxLength="200" />
              </label>
              {" "}
              <label className="full">
                <span>
                  {t("Service you need")}
                </span>
                <select name="service">
                  <option value="">
                    {t("Choose a service")}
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
            <label className="cm-hp" aria-hidden="true">
              {t("Website")}
              <input name="website" tabIndex="-1" autoComplete="off" />
            </label>
            {" "}
            <button type="submit" className="cm-btn" disabled={busy}>
              {t("Request my free consultation")}
            </button>
            <p className="cm-msg" role="status" aria-live="polite">{t(msg)}</p>
          </form>
          <p className="cm-alt">
            {t("Prefer WhatsApp? ")}
            <a href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20would%20like%20a%20free%20tax%20consultation.")} target="_blank" rel="noopener">
              {t("Chat with us")}
            </a>
          </p>
        </div>
        <div className="cm-done" hidden={!done}>
          <svg aria-hidden="true" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="m8 12 3 3 5-6" />
          </svg>
          <h2 className="cm-h">
            {t("Thank you!")}
          </h2>
          <p className="cm-sub">
            {t("We have your details. A UAE tax specialist will call you shortly.")}
          </p>
          <button type="button" className="cm-btn" data-cm-close="" ref={doneBtn} onClick={close}>
            {t("Close")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
