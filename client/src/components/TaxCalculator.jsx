// Corporate Tax and VAT calculator in the "UAE tax at a glance" section.
import { useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../i18n.jsx';
import { useSite } from '../site.jsx';

const CT_FREE = 375000;   // profit taxed at 0%
const CT_RATE = 0.09;
const VAT_RATE = 0.05;
const MAX = 1e12;
const f0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const f2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "1,234.5" -> 1234.5
function num(v) {
  v = String(v).replace(/[^0-9.]/g, '');
  const p = v.split('.');
  if (p.length > 2) v = p[0] + '.' + p.slice(1).join('');
  const n = parseFloat(v);
  return Number.isFinite(n) ? Math.min(n, MAX) : 0;
}
// Re-format what was typed with thousands separators (and up to 2 decimals for VAT).
function tidy(value, decimals) {
  let raw = value.replace(/[^0-9.]/g, '');
  if (!decimals) raw = raw.replace(/\./g, '');
  const parts = raw.split('.');
  const int = parts[0] ? f0.format(Math.min(+parts[0], MAX)) : '';
  return int + (decimals && parts.length > 1 ? '.' + parts.slice(1).join('').slice(0, 2) : '');
}

// A number box that keeps the cursor in place while commas are added.
function useFormatted(initial, decimals) {
  const [value, setValue] = useState(initial);
  const ref = useRef(null);
  const fromEnd = useRef(null);
  const onChange = (e) => {
    const el = e.target;
    fromEnd.current = el.value.length - el.selectionStart;
    setValue(tidy(el.value, decimals));
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (fromEnd.current === null || !el || document.activeElement !== el) return;
    const p = Math.max(0, value.length - fromEnd.current);
    try { el.setSelectionRange(p, p); } catch (e) { /* not a text input */ }
    fromEnd.current = null;
  }, [value]);
  return { value, onChange, ref };
}

export default function TaxCalculator() {
  const t = useT();
  const { wa } = useSite();
  const [tab, setTab] = useState('ct');
  const [mode, setMode] = useState('ex'); // VAT amount is excluding / including VAT
  const profit = useFormatted('1,000,000', false);
  const amount = useFormatted('10,000', true);

  // Corporate Tax
  const p = num(profit.value), lo = Math.min(p, CT_FREE), hi = Math.max(0, p - CT_FREE), ct = hi * CT_RATE;
  // VAT
  const a = num(amount.value);
  const net = mode === 'ex' ? a : a / (1 + VAT_RATE);
  const gross = mode === 'ex' ? a * (1 + VAT_RATE) : a;
  const vat = gross - net;

  return (
    <div className="g8 tcalc" style={{background: "#FFFFFF", border: "1px solid #ECEAE6", borderRadius: "20px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px", minWidth: "0"}}>
      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap"}}>
        <span style={{fontSize: "12px", fontWeight: "600", letterSpacing: ".06em", textTransform: "uppercase", color: "#6B6763"}}>
          {t("Tax calculator")}
        </span>
        <div className="tc-tabs" role="group" aria-label={t("Calculator")}>
          <button type="button" aria-pressed={tab === 'ct'} data-tc="ct" onClick={() => setTab('ct')}>
            {t("Corporate Tax")}
          </button>
          <button type="button" aria-pressed={tab === 'vat'} data-tc="vat" onClick={() => setTab('vat')}>
            {t("VAT")}
          </button>
        </div>
      </div>
      <div className="tc-p" data-p="ct" hidden={tab !== 'ct'}>
        <label className="tc-l">
          <span>
            {t("Taxable profit (AED)")}
          </span>
          <input className="tc-in" id="tcProfit" inputMode="numeric" autoComplete="off" aria-describedby="tcCtNote" {...profit} />
        </label>
        <div className="tc-bar" role="img" id="tcBar" aria-label={t('AED ' + f0.format(lo) + ' taxed at 0 percent and AED ' + f0.format(hi) + ' taxed at 9 percent')}>
          <div id="tcB0" style={{background: "#E6E3DD", flex: String(lo || 0.0001)}}>
            <b id="tcB0v">
              {t('AED ' + f0.format(lo))}
            </b>
            <span>
              {t("at 0%")}
            </span>
          </div>
          <div id="tcB9" style={{background: "#F6DF4A", flex: String(hi || 0.0001), display: hi > 0 ? 'flex' : 'none'}}>
            <b id="tcB9v">
              {t('AED ' + f0.format(hi))}
            </b>
            <span>
              {t("at 9%")}
            </span>
          </div>
        </div>
        <div className="tc-res">
          <span id="tcCtEq" style={{fontSize: "15px", color: "#6B6763"}}>
            {t(hi > 0 ? 'AED ' + f0.format(hi) + ' × 9% =' : 'Profit up to AED 375,000 is taxed at 0%')}
          </span>
          <span className="tc-big" aria-live="polite">
            <span id="tcCtOut">
              {t('AED ' + f0.format(Math.round(ct)))}
            </span>
            {" "}
            <span className="tc-unit">
              {t("Corporate Tax due")}
            </span>
          </span>
        </div>
        <p id="tcCtNote" className="tc-note">
          {t("For a standard UAE company. Small Business Relief, free zone and group rules can change the result.")}
        </p>
      </div>
      <div className="tc-p" data-p="vat" hidden={tab !== 'vat'}>
        <div style={{display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end"}}>
          <label className="tc-l" style={{flex: "1 1 220px"}}>
            <span>
              {t("Amount (AED)")}
            </span>
            <input className="tc-in" id="tcAmt" inputMode="decimal" autoComplete="off" {...amount} />
          </label>
          <div className="tc-seg" role="group" aria-label={t("Amount is")}>
            <button type="button" aria-pressed={mode === 'ex'} data-m="ex" onClick={() => setMode('ex')}>
              {t("Excl. VAT")}
            </button>
            <button type="button" aria-pressed={mode === 'in'} data-m="in" onClick={() => setMode('in')}>
              {t("Incl. VAT")}
            </button>
          </div>
        </div>
        <div className="tc-vgrid">
          <div>
            <span>
              {t("Net amount")}
            </span>
            <b id="tcNet">
              {t('AED ' + f2.format(net))}
            </b>
          </div>
          <div className="hl">
            <span>
              {t("VAT at 5%")}
            </span>
            <b id="tcVat">
              {t('AED ' + f2.format(vat))}
            </b>
          </div>
          <div>
            <span>
              {t("Total incl. VAT")}
            </span>
            <b id="tcGross">
              {t('AED ' + f2.format(gross))}
            </b>
          </div>
        </div>
        <p className="tc-note">
          {t("Standard 5% rate. Zero-rated and exempt supplies are taxed differently.")}
        </p>
      </div>
      <a className="tc-cta" href={wa("https://wa.me/971567019408?text=Hello%2C%20I%20used%20your%20tax%20calculator%20and%20would%20like%20you%20to%20check%20my%20figures.")} target="_blank" rel="noopener">
        {t("Check your exact figure with an expert ↗")}
      </a>
    </div>
  );
}
