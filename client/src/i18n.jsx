// English / Arabic language switch.
// The page is written in English; t() returns the Arabic text when Arabic is on.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AR, MON } from './ar-dictionary.js';

const monthRe = new RegExp('\\b(\\d{1,2}) (' + Object.keys(MON).sort((a, b) => b.length - a.length).join('|') + ') (\\d{4})\\b', 'g');
const arDate = (s) => s.replace(monthRe, (m, d, mon, y) => d + ' ' + MON[mon] + ' ' + y);

// Sentences that contain a changing value (amounts, dates, service names).
const PATTERNS = [
  [/^AED ([\d,.]+)$/, (m, a) => a + ' درهم'],
  [/^AED ([\d,.]+) × 9% =$/, (m, a) => a + ' درهم × 9% ='],
  [/^Ask about (.+) ↗$/, (m, a) => 'اسأل عن ' + (AR[a] || a) + ' ↗'],
  [/^View all (.+) services$/, (m, a) => 'عرض جميع خدمات ' + (AR[a] || a)],
  [/^More (.+) services$/, (m, a) => 'المزيد من خدمات ' + (AR[a] || a)],
  [/^Next common due date: (.+)$/, (m, a) => 'الموعد المعتاد التالي: ' + arDate(a)],
  [/^Due (.+) for the year ending (.+)$/, (m, a, b) => 'يستحق في ' + arDate(a) + ' عن السنة المنتهية في ' + arDate(b)],
  [/^Phase 1 go-live: (.+)$/, (m, a) => 'إطلاق المرحلة الأولى: ' + arDate(a)],
  [/^Phase 2 service provider deadline: (.+)$/, (m, a) => 'آخر موعد لتعيين مزود خدمة المرحلة الثانية: ' + arDate(a)],
  [/^Phase 2 go-live: (.+)$/, (m, a) => 'إطلاق المرحلة الثانية: ' + arDate(a)],
  [/^Government entities go-live: (.+)$/, (m, a) => 'إطلاق الجهات الحكومية: ' + arDate(a)],
  [/^The newest announcements .*Updated (.+)\.$/, (m, a) => 'أحدث إعلانات الهيئة الاتحادية للضرائب ووزارة المالية، مشروحة بلغة بسيطة. آخر تحديث ' + arDate(a) + '.'],
  [/^AED ([\d,]+) taxed at 0 percent and AED ([\d,]+) taxed at 9 percent$/, (m, a, b) => a + ' درهم بنسبة 0% و' + b + ' درهم بنسبة 9%'],
  [/^\d{1,2} \w+ \d{4}$/, (m) => arDate(m)],
  [/^(\d+) min read$/, (m, a) => a + ' دقائق قراءة'],
  [/^(\d+) articles found$/, (m, a) => 'تم العثور على ' + a + ' مقالاً'],
  [/^Page (\d+)$/, (m, a) => 'الصفحة ' + a],
];

// Arabic for one piece of English text, or null when there is none.
export function toArabic(s) {
  const k = String(s).replace(/\s+/g, ' ').trim();
  if (!k || !/[A-Za-z]/.test(k)) return null;
  let r = null;
  if (Object.prototype.hasOwnProperty.call(AR, k)) r = AR[k];
  else for (const [re, fn] of PATTERNS) { const m = k.match(re); if (m) { r = fn(...m); break; } }
  return r === null || r === k ? null : r;
}

const TITLES = {
  en: 'VAT Consultants in Dubai, UAE | VAT, Corporate Tax & Accounting | The VAT Consultant',
  ar: 'The VAT Consultant | مستشارو ضريبة القيمة المضافة والضرائب في الإمارات',
};
const STORE_KEY = 'tvc-lang';

const LangContext = createContext({ lang: 'en', setLang: () => {}, toggle: () => {} });

export function LangProvider({ children, title }) {
  // Always start in English so the pre-rendered page and the first browser render match.
  const [lang, setLang] = useState('en');

  // Pick up ?lang=ar or the saved choice once the page has loaded.
  useEffect(() => {
    let want = 'en';
    try {
      const q = new URL(location.href).searchParams.get('lang');
      if (q) want = q === 'ar' ? 'ar' : 'en';
      else if (localStorage.getItem(STORE_KEY) === 'ar') want = 'ar';
    } catch (e) { /* storage blocked */ }
    if (want === 'ar') setLang('ar');
  }, []);

  useEffect(() => {
    const h = document.documentElement;
    h.lang = lang;
    h.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = title || TITLES[lang];
  }, [lang, title]);

  const choose = useCallback((l) => {
    setLang(l);
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* storage blocked */ }
    try {
      const u = new URL(location.href);
      if (l === 'ar') u.searchParams.set('lang', 'ar'); else u.searchParams.delete('lang');
      history.replaceState(history.state, '', u);
    } catch (e) { /* ignore */ }
  }, []);

  const value = useMemo(() => ({ lang, setLang: choose, toggle: () => choose(lang === 'ar' ? 'en' : 'ar') }), [lang, choose]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

// t("English text") -> the text in the current language (keeps surrounding spaces).
export function useT() {
  const { lang } = useContext(LangContext);
  return useCallback((s) => {
    if (lang !== 'ar' || s == null) return s;
    const r = toArabic(s);
    if (r === null) return s;
    const str = String(s);
    return str.match(/^\s*/)[0] + r + str.match(/\s*$/)[0];
  }, [lang]);
}
