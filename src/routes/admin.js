// /api/admin – the firm's dashboard. Open to users with role 'admin' or 'staff';
// a few actions (managing staff, audit log) are admin-only.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
const { upload, cleanName, removeQuietly } = require('../lib/uploads');
const { FILING_COLS, INVOICE_COLS, clientFilings, complianceScore, generateFilings } = require('../lib/queries');
const { todayISO, addDays } = require('../lib/deadlines');
const { audit } = require('../lib/audit');
const config = require('../config');
const { getSettings, uniqueCode, ensureClientCode, linkClientToReferral, onInvoicePaid, creditsFor, findReferrer, createReferral } = require('../lib/referrals');

const router = express.Router();
router.use(requireRole('admin', 'staff'));
const adminOnly = requireRole('admin');

const uuid = z.string().uuid();
const optStr = (max) => z.string().trim().max(max).optional().nullable().transform((v) => (v === '' ? null : v));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-28');

// Readable temporary password, e.g. "tvc-7Kp4-Qm9x-2Hd"
function tempPassword() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const pick = (n) => Array.from(crypto.randomBytes(n), (b) => abc[b % abc.length]).join('');
  return `tvc-${pick(4)}-${pick(4)}-${pick(3)}`;
}

// =====================================================================
// Dashboard
// =====================================================================
router.get('/dashboard', ah(async (req, res) => {
  const today = todayISO();
  const [kpi, upcoming, overdue, requests, uploads, leads, revenue] = await Promise.all([
    db.one(`SELECT
        (SELECT count(*) FROM clients WHERE status IN ('active','onboarding')) AS active_clients,
        (SELECT count(*) FROM filings WHERE status NOT IN ('filed','cancelled') AND due_date BETWEEN $1::date AND $1::date + 30) AS due_30,
        (SELECT count(*) FROM filings WHERE status NOT IN ('filed','cancelled') AND due_date < $1::date) AS overdue,
        (SELECT count(*) FROM filings WHERE status = 'filed' AND filed_at >= date_trunc('month', now())) AS filed_this_month,
        (SELECT count(*) FROM service_requests WHERE status IN ('new','in_progress','waiting_client')) AS open_requests,
        (SELECT count(*) FROM document_requests WHERE status = 'open') AS open_doc_requests,
        (SELECT coalesce(sum(total),0) FROM invoices WHERE status = 'sent') AS unpaid_total,
        (SELECT coalesce(sum(total),0) FROM invoices WHERE status = 'sent' AND due_date < $1::date) AS overdue_total,
        (SELECT count(*) FROM messages WHERE NOT from_firm AND read_at IS NULL) AS unread_messages,
        (SELECT count(*) FROM leads WHERE status = 'new') AS new_leads,
        (SELECT count(*) FROM partners WHERE status = 'pending') AS partner_applications,
        (SELECT count(*) FROM referrals WHERE status IN ('new','contacted')) AS open_referrals,
        (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions WHERE status IN ('earned','approved')) AS commissions_owed`, [today]),
    db.many(`SELECT ${FILING_COLS}, c.company_name FROM filings f JOIN clients c ON c.id = f.client_id
              WHERE f.status NOT IN ('filed','cancelled') AND f.due_date >= $1::date
              ORDER BY f.due_date LIMIT 10`, [today]),
    db.many(`SELECT ${FILING_COLS}, c.company_name FROM filings f JOIN clients c ON c.id = f.client_id
              WHERE f.status NOT IN ('filed','cancelled') AND f.due_date < $1::date
              ORDER BY f.due_date LIMIT 10`, [today]),
    db.many(`SELECT r.id, r.status, r.created_at, s.name AS service_name, c.company_name, c.id AS client_id
               FROM service_requests r JOIN services s ON s.code = r.service_code JOIN clients c ON c.id = r.client_id
              WHERE r.status IN ('new','in_progress','waiting_client') ORDER BY r.created_at DESC LIMIT 8`),
    db.many(`SELECT d.id, d.original_name, d.created_at, c.company_name, c.id AS client_id
               FROM documents d JOIN clients c ON c.id = d.client_id
              WHERE NOT d.shared_by_firm ORDER BY d.created_at DESC LIMIT 8`),
    db.many(`SELECT id, name, phone, service, created_at FROM leads WHERE status = 'new' ORDER BY created_at DESC LIMIT 5`),
    db.many(`SELECT to_char(date_trunc('month', paid_at), 'YYYY-MM') AS month, sum(total) AS amount
               FROM invoices WHERE status = 'paid' AND paid_at >= date_trunc('month', now()) - interval '5 months'
              GROUP BY 1 ORDER BY 1`),
  ]);
  res.json({ kpi, upcoming, overdue, requests, uploads, leads, revenue });
}));

// =====================================================================
// Clients
// =====================================================================
const clientSchema = z.object({
  company_name: z.string().trim().min(2).max(200),
  trade_license: optStr(60),
  vat_trn: optStr(20).refine((v) => !v || /^\d{15}$/.test(v), 'VAT TRN must be 15 digits'),
  ct_trn: optStr(20).refine((v) => !v || /^\d{15}$/.test(v), 'CT TRN must be 15 digits'),
  emirate: z.enum(['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah']).default('Dubai'),
  free_zone: z.boolean().default(false),
  contact_name: optStr(120),
  contact_email: z.string().trim().email().max(200).optional().nullable().or(z.literal('').transform(() => null)),
  contact_phone: optStr(40),
  vat_period: z.enum(['monthly', 'quarterly', 'none']).default('quarterly'),
  vat_first_period_end: isoDate.optional().nullable().or(z.literal('').transform(() => null)),
  fy_end_month: z.coerce.number().int().min(1).max(12).default(12),
  annual_revenue_aed: z.coerce.number().nonnegative().optional().nullable(),
  assigned_staff_id: uuid.optional().nullable().or(z.literal('').transform(() => null)),
  status: z.enum(['active', 'onboarding', 'paused', 'closed']).default('active'),
  notes: optStr(4000),
});

router.get('/clients', ah(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const status = String(req.query.status || '');
  const rows = await db.many(
    `SELECT c.id, c.company_name, c.emirate, c.free_zone, c.vat_trn, c.status, c.contact_name, c.contact_email,
            c.contact_phone, c.vat_period, s.name AS staff_name,
            (SELECT min(due_date) FROM filings f WHERE f.client_id = c.id AND f.status NOT IN ('filed','cancelled')) AS next_due,
            (SELECT count(*) FROM filings f WHERE f.client_id = c.id AND f.status NOT IN ('filed','cancelled')
                AND f.due_date < (now() AT TIME ZONE 'Asia/Dubai')::date) AS overdue,
            (SELECT coalesce(sum(total),0) FROM invoices i WHERE i.client_id = c.id AND i.status = 'sent') AS unpaid,
            (SELECT count(*) FROM document_requests d WHERE d.client_id = c.id AND d.status = 'open') AS open_doc_requests
       FROM clients c LEFT JOIN users s ON s.id = c.assigned_staff_id
      WHERE ($1 = '' OR c.company_name ILIKE '%' || $1 || '%' OR c.vat_trn ILIKE '%' || $1 || '%' OR c.contact_name ILIKE '%' || $1 || '%')
        AND ($2 = '' OR c.status = $2)
      ORDER BY c.company_name LIMIT 500`, [q, status]);
  res.json({ clients: rows });
}));

router.post('/clients', ah(async (req, res) => {
  const b = clientSchema.parse(req.body);
  const row = await db.one(
    `INSERT INTO clients (company_name, trade_license, vat_trn, ct_trn, emirate, free_zone, contact_name, contact_email,
       contact_phone, vat_period, vat_first_period_end, fy_end_month, annual_revenue_aed, assigned_staff_id, status, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
    [b.company_name, b.trade_license, b.vat_trn, b.ct_trn, b.emirate, b.free_zone, b.contact_name, b.contact_email,
     b.contact_phone, b.vat_period, b.vat_first_period_end, b.fy_end_month, b.annual_revenue_aed ?? null,
     b.assigned_staff_id, b.status, b.notes]);
  const created = await generateFilings(row.id);
  await ensureClientCode(row.id);
  // Link to the referral that brought this client in (from Referrals → Convert, or a code typed in)
  let referralId = req.body.referral_id ? uuid.parse(req.body.referral_id) : null;
  if (!referralId && req.body.referral_code) {
    const ref = await findReferrer(req.body.referral_code);
    if (!ref) throw httpError(400, 'That referral code was not found.');
    const r = await createReferral(ref, { business_name: row.company_name, contact_name: row.contact_name || row.company_name,
      phone: row.contact_phone || '-', email: row.contact_email, source: 'admin' });
    referralId = r.id;
  }
  if (referralId) await linkClientToReferral(row.id, referralId);
  await audit(req, 'client_created', 'client', row.id, { filings: created.length, referral_id: referralId });
  res.status(201).json({ client: row, filings_created: created.length });
}));

router.get('/clients/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const client = await db.one(
    `SELECT c.*, s.name AS staff_name FROM clients c LEFT JOIN users s ON s.id = c.assigned_staff_id WHERE c.id = $1`, [id]);
  if (!client) throw httpError(404, 'Client not found.');
  const [filings, users, services, requests, docRequests, documents, invoices, score] = await Promise.all([
    clientFilings(id),
    db.many('SELECT id, name, email, is_active, last_login_at, must_change_pw FROM users WHERE client_id = $1 ORDER BY created_at', [id]),
    db.many(`SELECT s.code, s.name, s.category, cs.started_on FROM client_services cs JOIN services s ON s.code = cs.service_code
              WHERE cs.client_id = $1 ORDER BY s.sort_order`, [id]),
    db.many(`SELECT r.id, r.status, r.details, r.created_at, s.name AS service_name FROM service_requests r
               JOIN services s ON s.code = r.service_code WHERE r.client_id = $1 ORDER BY r.created_at DESC`, [id]),
    db.many(`SELECT id, title, description, due_date, status, created_at FROM document_requests WHERE client_id = $1
              ORDER BY (status <> 'open'), due_date NULLS LAST`, [id]),
    db.many(`SELECT id, original_name, category, size_bytes, created_at, shared_by_firm FROM documents WHERE client_id = $1
              ORDER BY created_at DESC LIMIT 100`, [id]),
    db.many(`SELECT ${INVOICE_COLS} FROM invoices i WHERE i.client_id = $1 ORDER BY i.issue_date DESC`, [id]),
    complianceScore(id),
  ]);
  const [credits, referredBy, referred] = await Promise.all([
    db.many(`SELECT id, amount_aed, kind, description, status, created_at FROM client_credits WHERE client_id = $1 ORDER BY created_at DESC`, [id]),
    db.one(`SELECT coalesce(p.company_name, rc.company_name) AS name, CASE WHEN p.id IS NOT NULL THEN 'partner' ELSE 'client' END AS type,
                   coalesce(p.id, rc.id) AS id
              FROM clients c LEFT JOIN partners p ON p.id = c.referred_by_partner_id LEFT JOIN clients rc ON rc.id = c.referred_by_client_id
             WHERE c.id = $1 AND (c.referred_by_partner_id IS NOT NULL OR c.referred_by_client_id IS NOT NULL)`, [id]),
    db.many(`SELECT id, business_name, status, created_at FROM referrals WHERE referrer_client_id = $1 ORDER BY created_at DESC`, [id]),
  ]);
  res.json({ client, filings, users, services, requests, doc_requests: docRequests, documents, invoices, compliance: score,
    credits, referred_by: referredBy, referred });
}));

router.patch('/clients/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = clientSchema.partial().parse(req.body);
  const keys = Object.keys(b);
  if (!keys.length) throw httpError(400, 'Nothing to update.');
  const sets = keys.map((k, i) => `${k} = $${i + 2}`); // keys come from the schema, never from the user
  const row = await db.one(`UPDATE clients SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING *`,
    [id, ...keys.map((k) => b[k])]);
  if (!row) throw httpError(404, 'Client not found.');
  await audit(req, 'client_updated', 'client', id, { fields: keys });
  res.json({ client: row });
}));

router.post('/clients/:id/generate-filings', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const created = await generateFilings(id);
  await audit(req, 'filings_generated', 'client', id, { count: created.length });
  res.json({ created });
}));

// Portal login for a client contact. Returns a one-time temporary password to pass on.
const clientUserSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(200) });

router.post('/clients/:id/users', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = clientUserSchema.parse(req.body);
  const exists = await db.one('SELECT id FROM clients WHERE id = $1', [id]);
  if (!exists) throw httpError(404, 'Client not found.');
  const pw = tempPassword();
  const user = await db.one(
    `INSERT INTO users (email, password_hash, name, role, client_id, must_change_pw)
     VALUES ($1,$2,$3,'client',$4,true) RETURNING id, name, email`,
    [b.email, await bcrypt.hash(pw, 12), b.name, id]);
  await audit(req, 'client_user_created', 'user', user.id, { client_id: id });
  res.status(201).json({ user, temporary_password: pw });
}));

const svcSchema = z.object({ service_code: z.string().min(1).max(60) });
router.post('/clients/:id/services', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const { service_code } = svcSchema.parse(req.body);
  await db.query('INSERT INTO client_services (client_id, service_code) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, service_code]);
  res.status(201).json({ ok: true });
}));
router.delete('/clients/:id/services/:code', ah(async (req, res) => {
  await db.query('DELETE FROM client_services WHERE client_id = $1 AND service_code = $2', [uuid.parse(req.params.id), req.params.code]);
  res.json({ ok: true });
}));

// =====================================================================
// Team (staff and admins) and user management
// =====================================================================
router.get('/staff', ah(async (req, res) => {
  res.json({ staff: await db.many(
    `SELECT id, name, email, role, is_active, last_login_at,
            (SELECT count(*) FROM clients c WHERE c.assigned_staff_id = u.id) AS clients
       FROM users u WHERE role IN ('admin','staff') ORDER BY name`) });
}));

const staffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  role: z.enum(['admin', 'staff']).default('staff'),
});
router.post('/staff', adminOnly, ah(async (req, res) => {
  const b = staffSchema.parse(req.body);
  const pw = tempPassword();
  const user = await db.one(
    `INSERT INTO users (email, password_hash, name, role, must_change_pw) VALUES ($1,$2,$3,$4,true) RETURNING id, name, email, role`,
    [b.email, await bcrypt.hash(pw, 12), b.name, b.role]);
  await audit(req, 'staff_created', 'user', user.id, { role: b.role });
  res.status(201).json({ user, temporary_password: pw });
}));

// Activate / deactivate a user, or reset their password (returns a new temporary one).
const userPatch = z.object({ is_active: z.boolean().optional(), reset_password: z.boolean().optional() });
router.patch('/users/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = userPatch.parse(req.body);
  const target = await db.one('SELECT id, role FROM users WHERE id = $1', [id]);
  if (!target) throw httpError(404, 'User not found.');
  if (target.role !== 'client' && req.user.role !== 'admin') throw httpError(403, 'Only admins can change team accounts.');
  if (id === req.user.id && b.is_active === false) throw httpError(400, 'You cannot deactivate yourself.');
  let pw = null;
  if (b.reset_password) {
    pw = tempPassword();
    await db.query('UPDATE users SET password_hash = $1, must_change_pw = true, token_version = token_version + 1 WHERE id = $2',
      [await bcrypt.hash(pw, 12), id]);
  }
  if (b.is_active !== undefined) {
    await db.query('UPDATE users SET is_active = $1, token_version = token_version + 1 WHERE id = $2', [b.is_active, id]);
  }
  await audit(req, 'user_updated', 'user', id, { is_active: b.is_active, reset: !!b.reset_password });
  res.json({ ok: true, temporary_password: pw });
}));

// =====================================================================
// Filings
// =====================================================================
router.get('/filings', ah(async (req, res) => {
  const status = String(req.query.status || '');
  const type = String(req.query.type || '');
  const clientId = req.query.client_id ? uuid.parse(req.query.client_id) : null;
  const window = String(req.query.window || ''); // 'overdue' | '30' | '90' | ''
  const today = todayISO();
  const rows = await db.many(
    `SELECT ${FILING_COLS}, c.company_name, u.name AS assignee_name
       FROM filings f JOIN clients c ON c.id = f.client_id LEFT JOIN users u ON u.id = f.assigned_to
      WHERE f.status <> 'cancelled'
        AND ($1 = '' OR f.status = $1)
        AND ($2 = '' OR f.tax_type = $2)
        AND ($3::uuid IS NULL OR f.client_id = $3)
        AND ($4 = '' OR ($4 = 'overdue' AND f.status <> 'filed' AND f.due_date < $5::date)
                     OR ($4 IN ('30','90') AND f.status <> 'filed' AND f.due_date BETWEEN $5::date AND $5::date + $4::int))
      ORDER BY (f.status = 'filed'), f.due_date LIMIT 1000`,
    [status, type, clientId, window, today]);
  res.json({ filings: rows });
}));

const filingSchema = z.object({
  client_id: uuid,
  tax_type: z.enum(['VAT', 'CT', 'EXCISE', 'ESR', 'EINVOICING', 'OTHER']),
  period_label: z.string().trim().min(1).max(80),
  period_start: isoDate.optional().nullable(),
  period_end: isoDate.optional().nullable(),
  due_date: isoDate,
  status: z.enum(['not_started', 'awaiting_docs', 'in_progress', 'review', 'filed', 'cancelled']).default('not_started'),
  amount_aed: z.coerce.number().optional().nullable(),
  fta_reference: optStr(80),
  assigned_to: uuid.optional().nullable().or(z.literal('').transform(() => null)),
  notes: optStr(4000),
});

router.post('/filings', ah(async (req, res) => {
  const b = filingSchema.parse(req.body);
  const row = await db.one(
    `INSERT INTO filings (client_id, tax_type, period_label, period_start, period_end, due_date, status, amount_aed,
       fta_reference, assigned_to, notes, filed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, CASE WHEN $7 = 'filed' THEN now() END) RETURNING id`,
    [b.client_id, b.tax_type, b.period_label, b.period_start ?? null, b.period_end ?? null, b.due_date, b.status,
     b.amount_aed ?? null, b.fta_reference, b.assigned_to ?? null, b.notes]);
  await audit(req, 'filing_created', 'filing', row.id);
  res.status(201).json({ filing: row });
}));

router.patch('/filings/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = filingSchema.omit({ client_id: true }).partial().parse(req.body);
  const keys = Object.keys(b);
  if (!keys.length) throw httpError(400, 'Nothing to update.');
  const sets = keys.map((k, i) => `${k} = $${i + 2}`);
  // Stamp filed_at the first time a filing is marked as filed; clear it if moved back.
  let extra = '';
  if (b.status === 'filed') extra = ', filed_at = coalesce(filed_at, now())';
  else if (b.status) extra = ', filed_at = NULL';
  const row = await db.one(`UPDATE filings SET ${sets.join(', ')}${extra}, updated_at = now() WHERE id = $1 RETURNING id, status`,
    [id, ...keys.map((k) => b[k] ?? null)]);
  if (!row) throw httpError(404, 'Filing not found.');
  await audit(req, 'filing_updated', 'filing', id, { fields: keys, status: b.status });
  res.json({ filing: row });
}));

// =====================================================================
// Service requests
// =====================================================================
router.get('/service-requests', ah(async (req, res) => {
  res.json({ requests: await db.many(
    `SELECT r.id, r.status, r.details, r.created_at, r.updated_at, s.name AS service_name, s.category,
            c.company_name, c.id AS client_id, u.name AS assignee_name, r.assigned_to
       FROM service_requests r JOIN services s ON s.code = r.service_code JOIN clients c ON c.id = r.client_id
       LEFT JOIN users u ON u.id = r.assigned_to
      WHERE r.status <> 'cancelled' OR r.updated_at > now() - interval '30 days'
      ORDER BY r.created_at DESC LIMIT 500`) });
}));

const reqPatch = z.object({
  status: z.enum(['new', 'in_progress', 'waiting_client', 'done', 'cancelled']).optional(),
  assigned_to: uuid.nullable().optional().or(z.literal('').transform(() => null)),
});
router.patch('/service-requests/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = reqPatch.parse(req.body);
  const row = await db.one(
    `UPDATE service_requests SET status = coalesce($2, status),
            assigned_to = CASE WHEN $3::boolean THEN $4::uuid ELSE assigned_to END, updated_at = now()
      WHERE id = $1 RETURNING id, status, client_id, service_code`,
    [id, b.status ?? null, b.assigned_to !== undefined, b.assigned_to ?? null]);
  if (!row) throw httpError(404, 'Request not found.');
  // When work is complete, the service becomes one of the client's active services.
  if (b.status === 'done') {
    await db.query('INSERT INTO client_services (client_id, service_code) VALUES ($1,$2) ON CONFLICT DO NOTHING', [row.client_id, row.service_code]);
  }
  await audit(req, 'service_request_updated', 'service_request', id, b);
  res.json({ request: row });
}));

// =====================================================================
// Document requests and documents
// =====================================================================
router.get('/document-requests', ah(async (req, res) => {
  res.json({ requests: await db.many(
    `SELECT d.id, d.title, d.description, d.due_date, d.status, d.created_at, c.company_name, c.id AS client_id,
            (SELECT count(*) FROM documents x WHERE x.request_id = d.id) AS files
       FROM document_requests d JOIN clients c ON c.id = d.client_id
      ORDER BY (d.status <> 'open'), (d.status = 'closed'), d.due_date NULLS LAST LIMIT 500`) });
}));

const docReqSchema = z.object({
  client_id: uuid,
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).default(''),
  due_date: isoDate.optional().nullable().or(z.literal('').transform(() => null)),
  filing_id: uuid.optional().nullable().or(z.literal('').transform(() => null)),
});
router.post('/document-requests', ah(async (req, res) => {
  const b = docReqSchema.parse(req.body);
  const row = await db.one(
    `INSERT INTO document_requests (client_id, filing_id, title, description, due_date, created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [b.client_id, b.filing_id ?? null, b.title, b.description, b.due_date ?? null, req.user.id]);
  if (b.filing_id) await db.query(`UPDATE filings SET status = 'awaiting_docs', updated_at = now() WHERE id = $1 AND status = 'not_started'`, [b.filing_id]);
  await db.query(`INSERT INTO messages (client_id, sender_id, from_firm, body) VALUES ($1,$2,true,$3)`,
    [b.client_id, req.user.id, `We need: ${b.title}${b.due_date ? ` (by ${b.due_date})` : ''}. Please upload it under Documents.`]);
  await audit(req, 'document_requested', 'document_request', row.id);
  res.status(201).json({ request: row });
}));

const docReqPatch = z.object({ status: z.enum(['open', 'received', 'closed']) });
router.patch('/document-requests/:id', ah(async (req, res) => {
  const { status } = docReqPatch.parse(req.body);
  const row = await db.one('UPDATE document_requests SET status = $2 WHERE id = $1 RETURNING id, status', [uuid.parse(req.params.id), status]);
  if (!row) throw httpError(404, 'Request not found.');
  res.json({ request: row });
}));

router.get('/documents', ah(async (req, res) => {
  const clientId = req.query.client_id ? uuid.parse(req.query.client_id) : null;
  res.json({ documents: await db.many(
    `SELECT d.id, d.original_name, d.category, d.size_bytes, d.created_at, d.shared_by_firm, c.company_name, c.id AS client_id,
            u.name AS uploaded_by_name
       FROM documents d JOIN clients c ON c.id = d.client_id LEFT JOIN users u ON u.id = d.uploaded_by
      WHERE ($1::uuid IS NULL OR d.client_id = $1)
      ORDER BY d.created_at DESC LIMIT 300`, [clientId]) });
}));

// Upload files to a client (e.g. a filed return, a certificate). The client sees them in Documents.
router.post('/documents', upload.array('files', 10), ah(async (req, res) => {
  const files = req.files || [];
  try {
    if (!files.length) throw httpError(400, 'Please choose at least one file.');
    const clientId = uuid.parse(req.body.client_id);
    const category = z.string().trim().max(60).default('From your consultant').parse(req.body.category || undefined);
    const filingId = req.body.filing_id ? uuid.parse(req.body.filing_id) : null;
    const saved = [];
    for (const f of files) {
      saved.push(await db.one(
        `INSERT INTO documents (client_id, filing_id, category, original_name, stored_name, mime_type, size_bytes, uploaded_by, shared_by_firm)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true) RETURNING id, original_name`,
        [clientId, filingId, category, cleanName(f.originalname), f.filename, f.mimetype, f.size, req.user.id]));
    }
    await audit(req, 'documents_shared', 'client', clientId, { count: saved.length });
    res.status(201).json({ documents: saved });
  } catch (e) {
    files.forEach((f) => removeQuietly(f.filename));
    throw e;
  }
}));

router.delete('/documents/:id', ah(async (req, res) => {
  const row = await db.one('DELETE FROM documents WHERE id = $1 RETURNING stored_name, client_id', [uuid.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Document not found.');
  removeQuietly(row.stored_name);
  await audit(req, 'document_deleted', 'document', req.params.id, { client_id: row.client_id });
  res.json({ ok: true });
}));

// =====================================================================
// Invoices (amounts in AED; UAE VAT at 5% added per invoice unless vat_rate given)
// =====================================================================
router.get('/invoices', ah(async (req, res) => {
  const status = String(req.query.status || '');
  res.json({ invoices: await db.many(
    `SELECT ${INVOICE_COLS}, c.company_name FROM invoices i JOIN clients c ON c.id = i.client_id
      WHERE ($1 = '' OR i.status = $1 OR ($1 = 'overdue' AND i.status = 'sent' AND i.due_date < (now() AT TIME ZONE 'Asia/Dubai')::date))
      ORDER BY i.issue_date DESC, i.number DESC LIMIT 1000`, [status]) });
}));

router.get('/invoices/:id', ah(async (req, res) => {
  const inv = await db.one(`SELECT ${INVOICE_COLS}, c.company_name, c.vat_trn FROM invoices i JOIN clients c ON c.id = i.client_id WHERE i.id = $1`,
    [uuid.parse(req.params.id)]);
  if (!inv) throw httpError(404, 'Invoice not found.');
  const items = await db.many('SELECT description, quantity, unit_price, line_total FROM invoice_items WHERE invoice_id = $1', [inv.id]);
  res.json({ invoice: inv, items });
}));

const invoiceSchema = z.object({
  client_id: uuid,
  issue_date: isoDate.optional(),
  due_date: isoDate.optional(),
  status: z.enum(['draft', 'sent']).default('sent'),
  vat_rate: z.coerce.number().min(0).max(100).default(5),
  apply_credits: z.boolean().optional(),
  notes: optStr(2000),
  items: z.array(z.object({
    description: z.string().trim().min(1).max(300),
    quantity: z.coerce.number().positive().max(100000).default(1),
    unit_price: z.coerce.number().min(0).max(100000000),
  })).min(1, 'Add at least one line.'),
});
const round2 = (n) => Math.round(n * 100) / 100;

router.post('/invoices', ah(async (req, res) => {
  const b = invoiceSchema.parse(req.body);
  const issue = b.issue_date || todayISO();
  const due = b.due_date || addDays(issue, 14);
  const lines = b.items.map((it) => ({ ...it, line_total: round2(it.quantity * it.unit_price) }));
  const gross = round2(lines.reduce((s, l) => s + l.line_total, 0));
  // Referral credits and welcome discounts come off before VAT
  const credit = b.apply_credits === false ? { lines: [], used: [] } : await creditsFor(b.client_id, gross);
  lines.push(...credit.lines);
  const subtotal = round2(lines.reduce((s, l) => s + l.line_total, 0));
  const vat = round2(subtotal * (b.vat_rate / 100));
  const invoice = await db.tx(async (c) => {
    const { rows: [n] } = await c.query(`SELECT 'TVC-' || nextval('invoice_number_seq') AS number`);
    const { rows: [inv] } = await c.query(
      `INSERT INTO invoices (number, client_id, issue_date, due_date, status, subtotal, vat_amount, total, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, number, total`,
      [n.number, b.client_id, issue, due, b.status, subtotal, vat, round2(subtotal + vat), b.notes]);
    for (const l of lines) {
      await c.query('INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total) VALUES ($1,$2,$3,$4,$5)',
        [inv.id, l.description, l.quantity, l.unit_price, l.line_total]);
    }
    for (const u of credit.used) {
      if (u.full) {
        await c.query(`UPDATE client_credits SET status = 'applied', applied_invoice_id = $2 WHERE id = $1`, [u.id, inv.id]);
      } else { // part used: keep the rest available, record the part applied
        const { rows: [cc] } = await c.query(`UPDATE client_credits SET amount_aed = amount_aed - $2 WHERE id = $1 RETURNING *`, [u.id, u.take]);
        await c.query(`INSERT INTO client_credits (client_id, amount_aed, kind, description, status, applied_invoice_id)
                       VALUES ($1,$2,'manual',$3,'applied',$4)`, [cc.client_id, u.take, `${cc.description} (part)`, inv.id]);
      }
    }
    return inv;
  });
  await audit(req, 'invoice_created', 'invoice', invoice.id, { total: invoice.total });
  res.status(201).json({ invoice });
}));

const invPatch = z.object({
  status: z.enum(['draft', 'sent', 'paid', 'void']),
  payment_ref: optStr(120),
});
router.patch('/invoices/:id', ah(async (req, res) => {
  const b = invPatch.parse(req.body);
  const row = await db.one(
    `UPDATE invoices SET status = $2, payment_ref = coalesce($3, payment_ref),
            paid_at = CASE WHEN $2 = 'paid' THEN coalesce(paid_at, now()) ELSE NULL END
      WHERE id = $1 RETURNING id, number, status`,
    [uuid.parse(req.params.id), b.status, b.payment_ref ?? null]);
  if (!row) throw httpError(404, 'Invoice not found.');
  let reward = null;
  if (b.status === 'paid') reward = await onInvoicePaid(row.id);       // partner fee / referral credit on first payment
  if (b.status === 'void') {                                           // give back any credits used on a voided invoice
    await db.query(`UPDATE client_credits SET status = 'available', applied_invoice_id = NULL WHERE applied_invoice_id = $1 AND kind <> 'manual'`, [row.id]);
    await db.query(`UPDATE client_credits SET status = 'void' WHERE applied_invoice_id = $1 AND kind = 'manual'`, [row.id]);
  }
  await audit(req, 'invoice_updated', 'invoice', row.id, { status: b.status, reward });
  res.json({ invoice: row, reward });
}));

// =====================================================================
// Messages
// =====================================================================
router.get('/messages', ah(async (req, res) => {
  res.json({ threads: await db.many(
    `SELECT c.id AS client_id, c.company_name, m.body AS last_body, m.created_at AS last_at, m.from_firm AS last_from_firm,
            (SELECT count(*) FROM messages x WHERE x.client_id = c.id AND NOT x.from_firm AND x.read_at IS NULL) AS unread
       FROM clients c
       JOIN LATERAL (SELECT body, created_at, from_firm FROM messages WHERE client_id = c.id ORDER BY created_at DESC LIMIT 1) m ON true
      ORDER BY m.created_at DESC LIMIT 300`) });
}));

router.get('/clients/:id/messages', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const rows = await db.many(
    `SELECT m.id, m.body, m.from_firm, m.created_at, u.name AS sender_name
       FROM messages m LEFT JOIN users u ON u.id = m.sender_id WHERE m.client_id = $1 ORDER BY m.created_at`, [id]);
  await db.query('UPDATE messages SET read_at = now() WHERE client_id = $1 AND NOT from_firm AND read_at IS NULL', [id]);
  res.json({ messages: rows });
}));

const msgSchema = z.object({ body: z.string().trim().min(1, 'Please type a message.').max(4000) });
router.post('/clients/:id/messages', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const { body } = msgSchema.parse(req.body);
  const row = await db.one(
    `INSERT INTO messages (client_id, sender_id, from_firm, body) VALUES ($1,$2,true,$3) RETURNING id, body, from_firm, created_at`,
    [id, req.user.id, body]);
  res.status(201).json({ message: { ...row, sender_name: req.user.name } });
}));

// =====================================================================
// Partner programme
// =====================================================================
router.get('/partners', ah(async (req, res) => {
  const status = String(req.query.status || '');
  res.json({ partners: await db.many(
    `SELECT p.id, p.company_name, p.contact_name, p.email, p.phone, p.emirate, p.partner_type, p.status, p.referral_code,
            p.commission_aed, p.created_at, p.approved_at,
            (SELECT count(*) FROM referrals r WHERE r.partner_id = p.id) AS referrals,
            (SELECT count(*) FROM referrals r WHERE r.partner_id = p.id AND r.status = 'converted') AS converted,
            (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions pc WHERE pc.partner_id = p.id AND pc.status IN ('earned','approved')) AS owed,
            (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions pc WHERE pc.partner_id = p.id AND pc.status = 'paid') AS paid
       FROM partners p WHERE ($1 = '' OR p.status = $1)
      ORDER BY (p.status = 'pending') DESC, p.created_at DESC`, [status]) });
}));

router.get('/partners/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const partner = await db.one('SELECT * FROM partners WHERE id = $1', [id]);
  if (!partner) throw httpError(404, 'Partner not found.');
  const [users, referrals, commissions] = await Promise.all([
    db.many('SELECT id, name, email, is_active, last_login_at FROM users WHERE partner_id = $1', [id]),
    db.many(`SELECT r.*, c.company_name AS client_name FROM referrals r LEFT JOIN clients c ON c.id = r.client_id
              WHERE r.partner_id = $1 ORDER BY r.created_at DESC`, [id]),
    db.many(`SELECT pc.*, c.company_name FROM partner_commissions pc JOIN clients c ON c.id = pc.client_id
              WHERE pc.partner_id = $1 ORDER BY pc.earned_at DESC`, [id]),
  ]);
  res.json({ partner, users, referrals, commissions });
}));

// Approve: gives the partner a referral code and a login with a temporary password
router.post('/partners/:id/approve', adminOnly, ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const p = await db.one('SELECT * FROM partners WHERE id = $1', [id]);
  if (!p) throw httpError(404, 'Partner not found.');
  if (p.status === 'approved') throw httpError(400, 'This partner is already approved.');
  const pw = tempPassword();
  const result = await db.tx(async (c) => {
    const code = p.referral_code || await uniqueCode('PTR', c);
    await c.query(`UPDATE partners SET status = 'approved', referral_code = $2, approved_at = coalesce(approved_at, now()) WHERE id = $1`, [id, code]);
    const { rows: [u] } = await c.query('SELECT id FROM users WHERE partner_id = $1 LIMIT 1', [id]);
    if (u) {
      await c.query(`UPDATE users SET is_active = true, password_hash = $2, must_change_pw = true, token_version = token_version + 1 WHERE id = $1`,
        [u.id, await bcrypt.hash(pw, 12)]);
    } else {
      await c.query(`INSERT INTO users (email, password_hash, name, role, partner_id, must_change_pw) VALUES ($1,$2,$3,'partner',$4,true)`,
        [p.email, await bcrypt.hash(pw, 12), p.contact_name, id]);
    }
    return { code };
  });
  await audit(req, 'partner_approved', 'partner', id);
  res.json({ ok: true, referral_code: result.code, login_email: p.email, temporary_password: pw });
}));

router.post('/partners/:id/reject', adminOnly, ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const row = await db.one(`UPDATE partners SET status = 'rejected' WHERE id = $1 AND status = 'pending' RETURNING id`, [id]);
  if (!row) throw httpError(400, 'Only pending applications can be rejected.');
  await audit(req, 'partner_rejected', 'partner', id);
  res.json({ ok: true });
}));

const partnerPatch = z.object({
  status: z.enum(['approved', 'suspended']).optional(),
  commission_aed: z.coerce.number().min(0).max(1000000).nullable().optional(),
  notes: z.string().trim().max(4000).optional(),
  phone: z.string().trim().max(40).optional(),
});
router.patch('/partners/:id', adminOnly, ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = partnerPatch.parse(req.body);
  const keys = Object.keys(b);
  if (!keys.length) throw httpError(400, 'Nothing to update.');
  const row = await db.one(`UPDATE partners SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')} WHERE id = $1 AND status IN ('approved','suspended') RETURNING id, status`,
    [id, ...keys.map((k) => b[k])]);
  if (!row) throw httpError(400, 'Approve the partner first.');
  if (b.status === 'suspended') await db.query('UPDATE users SET token_version = token_version + 1 WHERE partner_id = $1', [id]); // sign them out
  await audit(req, 'partner_updated', 'partner', id, b);
  res.json({ partner: row });
}));

// Add an approved partner directly (no application)
const partnerCreate = z.object({
  company_name: z.string().trim().min(2).max(200),
  contact_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  partner_type: z.enum(['agent', 'business_setup', 'accountant', 'bank', 'other']).default('agent'),
  commission_aed: z.coerce.number().min(0).nullable().optional(),
});
router.post('/partners', adminOnly, ah(async (req, res) => {
  const b = partnerCreate.parse(req.body);
  const p = await db.one(
    `INSERT INTO partners (company_name, contact_name, email, phone, partner_type, commission_aed) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [b.company_name, b.contact_name, b.email, b.phone, b.partner_type, b.commission_aed ?? null]);
  res.status(201).json({ partner: p });
}));

// ---------- referrals (from partners and clients) ----------
router.get('/referrals', ah(async (req, res) => {
  const status = String(req.query.status || '');
  res.json({ referrals: await db.many(
    `SELECT r.id, r.code, r.business_name, r.contact_name, r.phone, r.email, r.service, r.notes, r.status, r.source, r.created_at,
            r.client_id, cl.company_name AS client_name,
            coalesce(p.company_name, rc.company_name) AS referrer_name,
            CASE WHEN r.partner_id IS NOT NULL THEN 'partner' ELSE 'client' END AS referrer_type,
            coalesce(r.partner_id, r.referrer_client_id) AS referrer_id
       FROM referrals r LEFT JOIN partners p ON p.id = r.partner_id LEFT JOIN clients rc ON rc.id = r.referrer_client_id
       LEFT JOIN clients cl ON cl.id = r.client_id
      WHERE ($1 = '' OR r.status = $1) ORDER BY (r.status IN ('new','contacted')) DESC, r.created_at DESC LIMIT 1000`, [status]) });
}));

const refPatch = z.object({
  status: z.enum(['new', 'contacted', 'converted', 'lost']).optional(),
  client_id: uuid.optional(),            // link to an EXISTING client (converted)
});
router.patch('/referrals/:id', ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = refPatch.parse(req.body);
  const r = await db.one('SELECT id, status, client_id FROM referrals WHERE id = $1', [id]);
  if (!r) throw httpError(404, 'Referral not found.');
  if (b.client_id) {
    const c = await db.one('SELECT id, referred_by_partner_id, referred_by_client_id FROM clients WHERE id = $1', [b.client_id]);
    if (!c) throw httpError(404, 'Client not found.');
    if (c.referred_by_partner_id || c.referred_by_client_id) throw httpError(409, 'That client is already linked to a referral.');
    await linkClientToReferral(c.id, id);
  } else if (b.status) {
    if (b.status === 'converted' && !r.client_id) throw httpError(400, 'Link the referral to a client to mark it converted.');
    await db.query('UPDATE referrals SET status = $2, updated_at = now() WHERE id = $1', [id, b.status]);
  }
  await audit(req, 'referral_updated', 'referral', id, b);
  res.json({ ok: true });
}));

// ---------- partner commissions and payouts ----------
router.get('/commissions', ah(async (req, res) => {
  const status = String(req.query.status || '');
  res.json({ commissions: await db.many(
    `SELECT pc.id, pc.amount_aed, pc.status, pc.payout_ref, pc.earned_at, pc.paid_at, c.company_name AS client_name, c.id AS client_id,
            p.company_name AS partner_name, p.id AS partner_id, p.bank_name, p.account_name, p.iban
       FROM partner_commissions pc JOIN partners p ON p.id = pc.partner_id JOIN clients c ON c.id = pc.client_id
      WHERE ($1 = '' OR pc.status = $1) ORDER BY (pc.status IN ('earned','approved')) DESC, pc.earned_at DESC`, [status]) });
}));

const comPatch = z.object({ status: z.enum(['approved', 'paid', 'cancelled']), payout_ref: z.string().trim().max(120).optional() });
router.patch('/commissions/:id', adminOnly, ah(async (req, res) => {
  const b = comPatch.parse(req.body);
  const row = await db.one(
    `UPDATE partner_commissions SET status = $2, payout_ref = coalesce($3, payout_ref),
            paid_at = CASE WHEN $2 = 'paid' THEN now() ELSE paid_at END
      WHERE id = $1 AND status <> 'paid' RETURNING id, status`, [uuid.parse(req.params.id), b.status, b.payout_ref || null]);
  if (!row) throw httpError(400, 'This commission is already paid or was not found.');
  await audit(req, 'commission_updated', 'commission', row.id, b);
  res.json({ commission: row });
}));

// ---------- programme settings ----------
router.get('/settings', ah(async (req, res) => { res.json({ settings: await getSettings() }); }));

const settingsSchema = z.object({
  partner_commission_aed: z.coerce.number().min(0).max(1000000).optional(),
  referrer_credit_aed: z.coerce.number().min(0).max(1000000).optional(),
  referee_discount_aed: z.coerce.number().min(0).max(1000000).optional(),
});
router.put('/settings', adminOnly, ah(async (req, res) => {
  const b = settingsSchema.parse(req.body);
  for (const [k, v] of Object.entries(b)) {
    await db.query(`INSERT INTO settings (key, value, updated_at) VALUES ($1,$2,now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [k, String(v)]);
  }
  await audit(req, 'settings_updated', 'settings', null, b);
  res.json({ settings: await getSettings() });
}));

// Give or remove a manual credit for a client (goodwill, correction)
const creditSchema = z.object({ amount_aed: z.coerce.number().positive().max(1000000), description: z.string().trim().min(2).max(200) });
router.post('/clients/:id/credits', adminOnly, ah(async (req, res) => {
  const b = creditSchema.parse(req.body);
  const row = await db.one(`INSERT INTO client_credits (client_id, amount_aed, kind, description) VALUES ($1,$2,'manual',$3) RETURNING id`,
    [uuid.parse(req.params.id), b.amount_aed, b.description]);
  await audit(req, 'credit_added', 'client', req.params.id, b);
  res.status(201).json({ credit: row });
}));
router.delete('/credits/:id', adminOnly, ah(async (req, res) => {
  const row = await db.one(`UPDATE client_credits SET status = 'void' WHERE id = $1 AND status = 'available' RETURNING id`, [uuid.parse(req.params.id)]);
  if (!row) throw httpError(400, 'Only unused credits can be removed.');
  res.json({ ok: true });
}));

// =====================================================================
// Website leads and audit log
// =====================================================================
router.get('/leads', ah(async (req, res) => {
  res.json({ leads: await db.many(
    'SELECT id, name, phone, email, company, service, message, source, status, referral_code, created_at FROM leads ORDER BY created_at DESC LIMIT 500') });
}));

router.patch('/leads/:id', ah(async (req, res) => {
  const { status } = z.object({ status: z.enum(['new', 'contacted', 'converted', 'closed']) }).parse(req.body);
  const row = await db.one('UPDATE leads SET status = $2 WHERE id = $1 RETURNING id, status', [uuid.parse(req.params.id), status]);
  if (!row) throw httpError(404, 'Lead not found.');
  res.json({ lead: row });
}));

router.get('/audit', adminOnly, ah(async (req, res) => {
  res.json({ entries: await db.many(
    `SELECT a.id, a.action, a.entity, a.entity_id, a.meta, a.created_at, u.name AS user_name
       FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT 300`) });
}));

module.exports = router;
