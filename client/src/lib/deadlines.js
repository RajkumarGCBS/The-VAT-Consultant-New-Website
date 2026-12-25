// Next UAE tax deadlines, in Dubai time (UTC+4, no daylight saving).
const D = (y, m, d, h, mi) => Date.UTC(y, m, d, h - 4, mi || 0, 0);
const fmt = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' });

// VAT: the 28th of the month, 11:59 pm.
function nextVat(now) {
  const d = new Date(now + 4 * 3600e3), y = d.getUTCFullYear(), m = d.getUTCMonth();
  let t = D(y, m, 28, 23, 59);
  if (t <= now) t = D(y, m + 1, 28, 23, 59);
  return { t, label: 'Next common due date: ' + fmt(t) };
}
// Corporate Tax: 30 September for a 31 December year end.
function nextCt(now) {
  let y = new Date(now + 4 * 3600e3).getUTCFullYear();
  let t = D(y, 8, 30, 23, 59);
  if (t <= now) { y++; t = D(y, 8, 30, 23, 59); }
  return { t, label: 'Due ' + fmt(t) + ' for the year ending 31 December ' + (y - 1) };
}
// E-invoicing milestones.
const EI = [
  [D(2027, 0, 1, 0, 0), 'Phase 1 go-live: '],
  [D(2027, 2, 31, 23, 59), 'Phase 2 service provider deadline: '],
  [D(2027, 6, 1, 0, 0), 'Phase 2 go-live: '],
  [D(2027, 9, 1, 0, 0), 'Government entities go-live: '],
];
function nextEi(now) {
  for (const [t, label] of EI) if (t > now) return { t, label: label + fmt(t) };
  return null;
}
const NEXT = { vat: nextVat, ct: nextCt, einv: nextEi };
const pad = (n) => (n < 10 ? '0' : '') + n;

// Everything one deadline card shows. `now` is null before the page has loaded.
export function deadlineCard(kind, now) {
  if (now == null) return { d: '--', h: '--', m: '--', s: '--', when: 'Due', status: 'Live', bg: '#F6DF4A' };
  const r = NEXT[kind](now);
  if (!r) return { d: '--', h: '--', m: '--', s: '--', when: 'All phases are now live', status: 'In force', bg: '#F6DF4A' };
  const s = Math.max(0, Math.floor((r.t - now) / 1000));
  const days = Math.floor(s / 86400);
  return {
    d: String(days), h: pad(Math.floor(s % 86400 / 3600)), m: pad(Math.floor(s % 3600 / 60)), s: pad(s % 60),
    when: r.label,
    status: days <= 7 ? 'Due this week' : (days <= 30 ? 'Due soon' : 'Upcoming'),
    bg: days <= 7 ? '#DC2626' : (days <= 30 ? '#F6DF4A' : '#FFF6B8'),
    fg: days <= 7 ? '#FFFFFF' : '#1C1C1A',
  };
}

// E-invoicing roadmap: dates (Dubai midnight) that have passed, and the next one.
export function roadmapState(dates, now) {
  if (now == null) return dates.map(() => null);
  let next = false;
  return dates.map((d) => {
    const t = Date.parse(d + 'T00:00:00+04:00');
    if (t <= now) return 'passed';
    if (!next) { next = true; return 'next'; }
    return null;
  });
}
