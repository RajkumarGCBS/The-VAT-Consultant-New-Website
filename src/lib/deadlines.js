// UAE tax deadline rules, used to generate filings for each client.
//
// VAT return ......... due 28 days after the end of the tax period (monthly or quarterly).
//                      FTA practice: the 28th of the month after the period ends.
// Corporate Tax ...... return and payment due within 9 months of the end of the tax period.
// Excise Tax ......... return due by the 15th of the month after the tax period (monthly).
// If a due date falls on a weekend or UAE public holiday the FTA moves it to the next
// working day; adjust the generated date by hand in the admin screen when that happens.
//
// All dates are handled as plain 'YYYY-MM-DD' strings in UTC to avoid timezone drift.

const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };

// Last day of the month that is `addMonths` after (year, month0)
function endOfMonth(year, month0, addMonths = 0) {
  return new Date(Date.UTC(year, month0 + addMonths + 1, 0));
}

function addDays(iso, days) {
  const d = fromISO(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISO(d);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function vatDueDate(periodEndIso) {
  const e = fromISO(periodEndIso);
  return toISO(new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 28)));
}

function ctDueDate(periodEndIso) {
  const e = fromISO(periodEndIso);
  return toISO(endOfMonth(e.getUTCFullYear(), e.getUTCMonth(), 9));
}

function exciseDueDate(periodEndIso) {
  const e = fromISO(periodEndIso);
  return toISO(new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 15)));
}

/**
 * VAT periods for a client between two dates.
 * @param {'monthly'|'quarterly'} cycle
 * @param {string} anchorEnd any period end date for this client (e.g. '2026-11-30')
 * @param {string} fromIso include periods whose due date is on/after this date
 * @param {number} count how many periods to return
 */
function vatPeriods(cycle, anchorEnd, fromIso, count = 4) {
  const len = cycle === 'monthly' ? 1 : 3;
  const a = fromISO(anchorEnd);
  // Move the anchor to the first period whose due date is on/after `fromIso`.
  let y = a.getUTCFullYear(), m = a.getUTCMonth();
  const periodEnd = (yy, mm) => toISO(endOfMonth(yy, mm));
  const step = (dir) => { m += dir * len; if (m > 11) { m -= 12; y += 1; } if (m < 0) { m += 12; y -= 1; } };
  while (vatDueDate(periodEnd(y, m)) < fromIso) step(1);
  for (;;) { step(-1); if (vatDueDate(periodEnd(y, m)) < fromIso) break; }
  const out = [];
  while (out.length < count) {
    step(1);
    const end = periodEnd(y, m);
    const startD = endOfMonth(y, m, -len); startD.setUTCDate(startD.getUTCDate() + 1);
    const start = toISO(startD);
    const s = fromISO(start);
    const label = len === 1
      ? `${MONTHS[m]} ${y}`
      : `${MONTHS[s.getUTCMonth()]} ${s.getUTCFullYear() !== y ? s.getUTCFullYear() + ' ' : ''}– ${MONTHS[m]} ${y}`;
    out.push({ tax_type: 'VAT', period_start: start, period_end: end, due_date: vatDueDate(end), period_label: label });
  }
  return out;
}

/** Corporate Tax periods (financial years) whose return is due on/after fromIso. */
function ctPeriods(fyEndMonth, fromIso, count = 2) {
  const from = fromISO(fromIso);
  let y = from.getUTCFullYear() - 2;
  const out = [];
  while (out.length < count && y < from.getUTCFullYear() + 3) {
    const end = toISO(endOfMonth(y, fyEndMonth - 1));
    const due = ctDueDate(end);
    if (due >= fromIso) {
      const startD = fromISO(end); startD.setUTCFullYear(startD.getUTCFullYear() - 1); startD.setUTCDate(startD.getUTCDate() + 1);
      out.push({ tax_type: 'CT', period_start: toISO(startD), period_end: end, due_date: due,
        period_label: fyEndMonth === 12 ? `FY ${y}` : `FY ${MONTHS[startD.getUTCMonth()]} ${startD.getUTCFullYear()} – ${MONTHS[fyEndMonth - 1]} ${y}` });
    }
    y += 1;
  }
  return out;
}

function todayISO(tz = 'Asia/Dubai') {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function daysBetween(fromIso, toIsoStr) {
  return Math.round((fromISO(toIsoStr) - fromISO(fromIso)) / 86400000);
}

module.exports = { vatDueDate, ctDueDate, exciseDueDate, vatPeriods, ctPeriods, todayISO, daysBetween, addDays, toISO, fromISO };
