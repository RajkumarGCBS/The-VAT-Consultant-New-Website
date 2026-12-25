// /api/client – everything a signed-in client sees. Every query is limited to the
// client's own company (req.user.client_id), so one client can never see another's data.
const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
const { upload, cleanName, removeQuietly } = require('../lib/uploads');
const { FILING_COLS, INVOICE_COLS, clientFilings, complianceScore } = require('../lib/queries');
const { audit } = require('../lib/audit');
const config = require('../config');
const { getSettings, ensureClientCode, createReferral } = require('../lib/referrals');

const router = express.Router();
router.use(requireRole('client'));

const cid = (req) => req.user.client_id;

// ---------- Overview ----------
router.get('/overview', ah(async (req, res) => {
  const id = cid(req);
  const [client, upcoming, score, openRequests, unpaid, unread, activity] = await Promise.all([
    db.one(`SELECT id, company_name, vat_trn, ct_trn, emirate, free_zone, vat_period, fy_end_month, status
              FROM clients WHERE id = $1`, [id]),
    db.many(`SELECT ${FILING_COLS} FROM filings f
              WHERE f.client_id = $1 AND f.status NOT IN ('filed','cancelled')
              ORDER BY f.due_date LIMIT 6`, [id]),
    complianceScore(id),
    db.many(`SELECT id, title, description, due_date, status, created_at FROM document_requests
              WHERE client_id = $1 AND status = 'open' ORDER BY due_date NULLS LAST, created_at`, [id]),
    db.many(`SELECT ${INVOICE_COLS} FROM invoices i WHERE i.client_id = $1 AND i.status = 'sent' ORDER BY i.due_date`, [id]),
    db.one(`SELECT count(*) AS n FROM messages WHERE client_id = $1 AND from_firm AND read_at IS NULL`, [id]),
    db.many(`(SELECT 'filing' AS kind, period_label || ' ' || tax_type || ' return filed' AS text, filed_at AS at
                FROM filings WHERE client_id = $1 AND status = 'filed' AND filed_at IS NOT NULL)
             UNION ALL
             (SELECT 'document', 'Uploaded ' || original_name, created_at FROM documents WHERE client_id = $1)
             UNION ALL
             (SELECT 'invoice', 'Invoice ' || number || ' paid', paid_at FROM invoices WHERE client_id = $1 AND status = 'paid')
             ORDER BY at DESC LIMIT 8`, [id]),
  ]);
  if (!client) throw httpError(404, 'Your company record was not found.');

  // Tax paid per month for the last 12 months (from filed returns with an amount)
  const taxByMonth = await db.many(
    `SELECT to_char(date_trunc('month', filed_at), 'YYYY-MM') AS month, tax_type, sum(amount_aed) AS amount
       FROM filings WHERE client_id = $1 AND status = 'filed' AND amount_aed IS NOT NULL
        AND filed_at >= date_trunc('month', now()) - interval '11 months'
      GROUP BY 1, 2 ORDER BY 1`, [id]);

  res.json({
    client, upcoming, compliance: score, open_requests: openRequests,
    unpaid_invoices: unpaid, unpaid_total: unpaid.reduce((s, i) => s + i.total, 0),
    unread_messages: unread.n, activity, tax_by_month: taxByMonth,
  });
}));

// ---------- Filings ----------
router.get('/filings', ah(async (req, res) => {
  res.json({ filings: await clientFilings(cid(req)) });
}));

router.get('/filings/:id', ah(async (req, res) => {
  const f = await db.one(`SELECT ${FILING_COLS} FROM filings f WHERE f.id = $1 AND f.client_id = $2`, [req.params.id, cid(req)]);
  if (!f) throw httpError(404, 'Filing not found.');
  const docs = await db.many(
    'SELECT id, original_name, size_bytes, created_at FROM documents WHERE filing_id = $1 AND client_id = $2 ORDER BY created_at DESC',
    [f.id, cid(req)]);
  res.json({ filing: f, documents: docs });
}));

// ---------- Services ----------
router.get('/services', ah(async (req, res) => {
  const [catalog, mine, requests] = await Promise.all([
    db.many('SELECT code, category, name, description FROM services WHERE is_active ORDER BY sort_order'),
    db.many(`SELECT s.code, s.category, s.name, cs.started_on FROM client_services cs
               JOIN services s ON s.code = cs.service_code WHERE cs.client_id = $1 ORDER BY s.sort_order`, [cid(req)]),
    db.many(`SELECT r.id, r.status, r.details, r.created_at, r.updated_at, s.name AS service_name, s.category
               FROM service_requests r JOIN services s ON s.code = r.service_code
              WHERE r.client_id = $1 ORDER BY r.created_at DESC`, [cid(req)]),
  ]);
  res.json({ catalog, mine, requests });
}));

const requestSchema = z.object({
  service_code: z.string().min(1).max(60),
  details: z.string().trim().max(2000).default(''),
});

router.post('/service-requests', ah(async (req, res) => {
  const body = requestSchema.parse(req.body);
  const svc = await db.one('SELECT code, name FROM services WHERE code = $1 AND is_active', [body.service_code]);
  if (!svc) throw httpError(400, 'Please choose a service.');
  const dup = await db.one(
    `SELECT id FROM service_requests WHERE client_id = $1 AND service_code = $2 AND status IN ('new','in_progress','waiting_client')`,
    [cid(req), svc.code]);
  if (dup) throw httpError(409, `You already have an open request for ${svc.name}.`);
  const row = await db.one(
    `INSERT INTO service_requests (client_id, service_code, details, created_by) VALUES ($1,$2,$3,$4)
     RETURNING id, status, created_at`, [cid(req), svc.code, body.details, req.user.id]);
  await db.query(
    `INSERT INTO messages (client_id, sender_id, from_firm, body) VALUES ($1,$2,false,$3)`,
    [cid(req), req.user.id, `New service request: ${svc.name}${body.details ? ` – ${body.details}` : ''}`]);
  await audit(req, 'service_requested', 'service_request', row.id, { service: svc.code });
  res.status(201).json({ request: { ...row, service_name: svc.name } });
}));

router.post('/service-requests/:id/cancel', ah(async (req, res) => {
  const row = await db.one(
    `UPDATE service_requests SET status = 'cancelled', updated_at = now()
      WHERE id = $1 AND client_id = $2 AND status = 'new' RETURNING id`, [req.params.id, cid(req)]);
  if (!row) throw httpError(400, 'Only new requests can be cancelled.');
  res.json({ ok: true });
}));

// ---------- Documents ----------
router.get('/documents', ah(async (req, res) => {
  const [documents, requests] = await Promise.all([
    db.many(`SELECT d.id, d.original_name, d.category, d.mime_type, d.size_bytes, d.created_at, d.shared_by_firm,
                    d.request_id, d.filing_id, f.period_label, f.tax_type
               FROM documents d LEFT JOIN filings f ON f.id = d.filing_id
              WHERE d.client_id = $1 ORDER BY d.created_at DESC`, [cid(req)]),
    db.many(`SELECT id, title, description, due_date, status, filing_id, created_at
               FROM document_requests WHERE client_id = $1 ORDER BY (status <> 'open'), due_date NULLS LAST`, [cid(req)]),
  ]);
  res.json({ documents, requests });
}));

const uploadMeta = z.object({
  category: z.string().trim().max(60).default('General'),
  request_id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
  filing_id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)),
});

router.post('/documents', upload.array('files', 10), ah(async (req, res) => {
  const files = req.files || [];
  try {
    if (!files.length) throw httpError(400, 'Please choose at least one file.');
    const meta = uploadMeta.parse(req.body);
    if (meta.request_id) {
      const r = await db.one('SELECT id FROM document_requests WHERE id = $1 AND client_id = $2', [meta.request_id, cid(req)]);
      if (!r) throw httpError(400, 'That document request was not found.');
    }
    if (meta.filing_id) {
      const f = await db.one('SELECT id FROM filings WHERE id = $1 AND client_id = $2', [meta.filing_id, cid(req)]);
      if (!f) throw httpError(400, 'That filing was not found.');
    }
    const saved = await db.tx(async (c) => {
      const out = [];
      for (const f of files) {
        const { rows } = await c.query(
          `INSERT INTO documents (client_id, request_id, filing_id, category, original_name, stored_name, mime_type, size_bytes, uploaded_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, original_name, size_bytes, created_at`,
          [cid(req), meta.request_id || null, meta.filing_id || null, meta.category, cleanName(f.originalname),
           f.filename, f.mimetype, f.size, req.user.id]);
        out.push(rows[0]);
      }
      if (meta.request_id) await c.query(`UPDATE document_requests SET status = 'received' WHERE id = $1`, [meta.request_id]);
      if (meta.filing_id) {
        await c.query(`UPDATE filings SET status = 'in_progress', updated_at = now() WHERE id = $1 AND status IN ('not_started','awaiting_docs')`, [meta.filing_id]);
      }
      return out;
    });
    await audit(req, 'documents_uploaded', 'documents', null, { count: saved.length });
    res.status(201).json({ documents: saved });
  } catch (e) {
    files.forEach((f) => removeQuietly(f.filename)); // don't leave orphan files on disk
    throw e;
  }
}));

// ---------- Invoices ----------
router.get('/invoices', ah(async (req, res) => {
  res.json({ invoices: await db.many(`SELECT ${INVOICE_COLS} FROM invoices i WHERE i.client_id = $1 AND i.status <> 'draft' ORDER BY i.issue_date DESC`, [cid(req)]) });
}));

router.get('/invoices/:id', ah(async (req, res) => {
  const inv = await db.one(`SELECT ${INVOICE_COLS} FROM invoices i WHERE i.id = $1 AND i.client_id = $2 AND i.status <> 'draft'`, [req.params.id, cid(req)]);
  if (!inv) throw httpError(404, 'Invoice not found.');
  const items = await db.many('SELECT description, quantity, unit_price, line_total FROM invoice_items WHERE invoice_id = $1', [inv.id]);
  res.json({ invoice: inv, items });
}));

// ---------- Messages ----------
router.get('/messages', ah(async (req, res) => {
  const rows = await db.many(
    `SELECT m.id, m.body, m.from_firm, m.created_at, u.name AS sender_name
       FROM messages m LEFT JOIN users u ON u.id = m.sender_id
      WHERE m.client_id = $1 ORDER BY m.created_at`, [cid(req)]);
  await db.query('UPDATE messages SET read_at = now() WHERE client_id = $1 AND from_firm AND read_at IS NULL', [cid(req)]);
  res.json({ messages: rows });
}));

const msgSchema = z.object({ body: z.string().trim().min(1, 'Please type a message.').max(4000) });

router.post('/messages', ah(async (req, res) => {
  const { body } = msgSchema.parse(req.body);
  const row = await db.one(
    `INSERT INTO messages (client_id, sender_id, from_firm, body) VALUES ($1,$2,false,$3)
     RETURNING id, body, from_firm, created_at`, [cid(req), req.user.id, body]);
  res.status(201).json({ message: { ...row, sender_name: req.user.name } });
}));

// ---------- Refer & earn ----------
router.get('/referrals', ah(async (req, res) => {
  const code = await ensureClientCode(cid(req));
  const s = await getSettings();
  const [referrals, credits] = await Promise.all([
    db.many(`SELECT r.id, r.business_name, r.contact_name, r.service, r.status, r.created_at,
                    EXISTS (SELECT 1 FROM client_credits cc WHERE cc.client_id = $1 AND cc.referral_id = r.id AND cc.kind = 'referral_reward') AS rewarded
               FROM referrals r WHERE r.referrer_client_id = $1 ORDER BY r.created_at DESC`, [cid(req)]),
    db.many(`SELECT id, amount_aed, kind, description, status, created_at, applied_invoice_id FROM client_credits
              WHERE client_id = $1 AND status <> 'void' ORDER BY created_at DESC`, [cid(req)]),
  ]);
  const base = config.siteUrl || `${req.protocol}://${req.get('host')}`;
  res.json({
    code, link: `${base}/?ref=${encodeURIComponent(code)}`,
    reward_aed: s.referrer_credit_aed, friend_discount_aed: s.referee_discount_aed,
    referrals, credits,
    available_aed: credits.filter((c) => c.status === 'available').reduce((t, c) => t + Number(c.amount_aed), 0),
    earned_aed: credits.filter((c) => c.kind === 'referral_reward').reduce((t, c) => t + Number(c.amount_aed), 0),
  });
}));

const referSchema = z.object({
  business_name: z.string().trim().min(2, 'Please enter the business name.').max(200),
  contact_name: z.string().trim().min(2, 'Please enter a contact name.').max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  email: z.string().trim().email().max(200).optional().or(z.literal('').transform(() => undefined)),
  service: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
});

router.post('/referrals', ah(async (req, res) => {
  const b = referSchema.parse(req.body);
  const code = await ensureClientCode(cid(req));
  const me = await db.one('SELECT id, company_name FROM clients WHERE id = $1', [cid(req)]);
  const dup = await db.one(
    `SELECT id FROM referrals WHERE referrer_client_id = $1 AND (regexp_replace(phone,'\\D','','g') = regexp_replace($2,'\\D','','g') OR lower(business_name) = lower($3))`,
    [me.id, b.phone, b.business_name]);
  if (dup) throw httpError(409, 'You have already referred this business. Thank you!');
  const row = await createReferral({ type: 'client', client: me, code }, { ...b, source: 'dashboard' });
  await audit(req, 'referral_submitted', 'referral', row.id, { client_id: me.id });
  res.status(201).json({ referral: row });
}));

module.exports = router;
