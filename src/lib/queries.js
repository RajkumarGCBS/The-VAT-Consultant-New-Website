// Queries shared by the client portal and the admin dashboard.
const db = require('../db');
const { vatPeriods, ctPeriods, todayISO } = require('./deadlines');

// A filing is "overdue" when its due date has passed and it is not filed or cancelled.
const FILING_COLS = `
  f.id, f.client_id, f.tax_type, f.period_label, f.period_start, f.period_end, f.due_date,
  f.status, f.amount_aed, f.fta_reference, f.filed_at, f.notes, f.assigned_to,
  (f.status NOT IN ('filed','cancelled') AND f.due_date < (now() AT TIME ZONE 'Asia/Dubai')::date) AS overdue,
  (f.due_date - (now() AT TIME ZONE 'Asia/Dubai')::date) AS days_left`;

const INVOICE_COLS = `
  i.id, i.number, i.client_id, i.issue_date, i.due_date, i.status, i.subtotal, i.vat_amount, i.total,
  i.paid_at, i.payment_ref, i.notes,
  (i.status = 'sent' AND i.due_date < (now() AT TIME ZONE 'Asia/Dubai')::date) AS overdue`;

async function clientFilings(clientId, { limit = 200 } = {}) {
  return db.many(
    `SELECT ${FILING_COLS} FROM filings f WHERE f.client_id = $1 AND f.status <> 'cancelled'
      ORDER BY (f.status = 'filed'), f.due_date LIMIT $2`,
    [clientId, limit]
  );
}

// Compliance score: share of filings due in the last 12 months that were filed on or
// before the due date, minus points for anything overdue right now. 0–100.
async function complianceScore(clientId) {
  const r = await db.one(
    `SELECT
       count(*) FILTER (WHERE due_date >= (now() - interval '12 months')::date AND due_date < now()::date) AS due_total,
       count(*) FILTER (WHERE due_date >= (now() - interval '12 months')::date AND due_date < now()::date
                          AND status = 'filed' AND filed_at::date <= due_date) AS on_time,
       count(*) FILTER (WHERE status NOT IN ('filed','cancelled') AND due_date < now()::date) AS overdue
     FROM filings WHERE client_id = $1 AND status <> 'cancelled'`,
    [clientId]
  );
  const base = r.due_total ? Math.round((r.on_time / r.due_total) * 100) : 100;
  return { score: Math.max(0, base - r.overdue * 15), on_time: r.on_time, due_total: r.due_total, overdue: r.overdue };
}

/**
 * Create upcoming VAT and Corporate Tax filings for a client from their settings.
 * Existing filings for the same period are left untouched.
 */
async function generateFilings(clientId, { vatCount = 4, ctCount = 2 } = {}) {
  const c = await db.one('SELECT id, vat_period, vat_first_period_end, fy_end_month FROM clients WHERE id = $1', [clientId]);
  if (!c) return [];
  const from = todayISO(); // only filings that are still to come; add older ones by hand if needed
  const periods = [];
  if (c.vat_period !== 'none') {
    const anchor = c.vat_first_period_end || '2026-03-31';
    periods.push(...vatPeriods(c.vat_period, anchor, from, vatCount));
  }
  periods.push(...ctPeriods(c.fy_end_month, from, ctCount));
  const created = [];
  for (const p of periods) {
    const row = await db.one(
      `INSERT INTO filings (client_id, tax_type, period_label, period_start, period_end, due_date)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (client_id, tax_type, period_end) DO NOTHING
       RETURNING id, tax_type, period_label, due_date`,
      [clientId, p.tax_type, p.period_label, p.period_start, p.period_end, p.due_date]
    );
    if (row) created.push(row);
  }
  return created;
}

module.exports = { FILING_COLS, INVOICE_COLS, clientFilings, complianceScore, generateFilings };
