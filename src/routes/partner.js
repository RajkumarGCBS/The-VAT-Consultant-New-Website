// /api/partner – the partner (agent) dashboard. Every query is limited to the signed-in
// partner's own referrals and commissions.
const express = require('express');
const { z } = require('zod');
const db = require('../db');
const config = require('../config');
const { ah, httpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
const { getSettings, createReferral } = require('../lib/referrals');
const { audit } = require('../lib/audit');

const router = express.Router();
router.use(requireRole('partner'));

const pid = (req) => req.user.partner_id;
const siteUrl = (req) => config.siteUrl || `${req.protocol}://${req.get('host')}`;

async function partnerRow(id) {
  return db.one(
    `SELECT id, company_name, contact_name, email, phone, emirate, partner_type, referral_code, commission_aed,
            bank_name, account_name, iban, status, approved_at, created_at FROM partners WHERE id = $1`, [id]);
}

router.get('/overview', ah(async (req, res) => {
  const p = await partnerRow(pid(req));
  if (!p) throw httpError(404, 'Partner account not found.');
  const s = await getSettings();
  const [k, recent, monthly] = await Promise.all([
    db.one(`SELECT
        (SELECT count(*) FROM referrals WHERE partner_id = $1) AS referrals,
        (SELECT count(*) FROM referrals WHERE partner_id = $1 AND status IN ('new','contacted')) AS in_progress,
        (SELECT count(*) FROM referrals WHERE partner_id = $1 AND status = 'converted') AS converted,
        (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions WHERE partner_id = $1 AND status <> 'cancelled') AS earned,
        (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions WHERE partner_id = $1 AND status IN ('earned','approved')) AS to_be_paid,
        (SELECT coalesce(sum(amount_aed),0) FROM partner_commissions WHERE partner_id = $1 AND status = 'paid') AS paid,
        (SELECT count(*) FROM clients c WHERE c.referred_by_partner_id = $1
            AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.client_id = c.id AND i.status = 'paid')) AS awaiting_first_payment`, [p.id]),
    db.many(`SELECT id, business_name, contact_name, service, status, created_at FROM referrals
              WHERE partner_id = $1 ORDER BY created_at DESC LIMIT 6`, [p.id]),
    db.many(`SELECT to_char(date_trunc('month', earned_at), 'YYYY-MM') AS month, sum(amount_aed) AS amount
               FROM partner_commissions WHERE partner_id = $1 AND status <> 'cancelled'
                AND earned_at >= date_trunc('month', now()) - interval '5 months' GROUP BY 1 ORDER BY 1`, [p.id]),
  ]);
  const fee = p.commission_aed != null ? Number(p.commission_aed) : s.partner_commission_aed;
  res.json({
    partner: p, fee_aed: fee, kpi: k, recent, monthly,
    link: `${siteUrl(req)}/?ref=${encodeURIComponent(p.referral_code)}`,
  });
}));

router.get('/referrals', ah(async (req, res) => {
  res.json({ referrals: await db.many(
    `SELECT r.id, r.business_name, r.contact_name, r.phone, r.email, r.service, r.notes, r.status, r.source, r.created_at, r.updated_at,
            (SELECT status FROM partner_commissions pc WHERE pc.partner_id = r.partner_id AND pc.client_id = r.client_id) AS commission_status,
            (r.client_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.client_id = r.client_id AND i.status = 'paid')) AS awaiting_payment
       FROM referrals r WHERE r.partner_id = $1 ORDER BY r.created_at DESC`, [pid(req)]) });
}));

const referralSchema = z.object({
  business_name: z.string().trim().min(2, 'Please enter the business name.').max(200),
  contact_name: z.string().trim().min(2, 'Please enter a contact name.').max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  email: z.string().trim().email().max(200).optional().or(z.literal('').transform(() => undefined)),
  service: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
});

router.post('/referrals', ah(async (req, res) => {
  const b = referralSchema.parse(req.body);
  const p = await partnerRow(pid(req));
  // Stop the same business being submitted twice by the same partner
  const dup = await db.one(
    `SELECT id FROM referrals WHERE partner_id = $1 AND (regexp_replace(phone,'\\D','','g') = regexp_replace($2,'\\D','','g') OR lower(business_name) = lower($3))`,
    [p.id, b.phone, b.business_name]);
  if (dup) throw httpError(409, 'You have already referred this business.');
  const row = await createReferral({ type: 'partner', partner: p, code: p.referral_code }, { ...b, source: 'dashboard' });
  await audit(req, 'referral_submitted', 'referral', row.id, { partner_id: p.id });
  res.status(201).json({ referral: row });
}));

router.get('/commissions', ah(async (req, res) => {
  res.json({ commissions: await db.many(
    `SELECT pc.id, pc.amount_aed, pc.status, pc.payout_ref, pc.earned_at, pc.paid_at, c.company_name
       FROM partner_commissions pc JOIN clients c ON c.id = pc.client_id
      WHERE pc.partner_id = $1 ORDER BY pc.earned_at DESC`, [pid(req)]) });
}));

const profileSchema = z.object({
  contact_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.').optional(),
  bank_name: z.string().trim().max(120).optional(),
  account_name: z.string().trim().max(120).optional(),
  iban: z.string().trim().toUpperCase().transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => v === '' || /^AE\d{21}$/.test(v), 'UAE IBANs start with AE followed by 21 digits.').optional(),
});

router.patch('/profile', ah(async (req, res) => {
  const b = profileSchema.parse(req.body);
  const keys = Object.keys(b);
  if (!keys.length) throw httpError(400, 'Nothing to update.');
  await db.query(`UPDATE partners SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')} WHERE id = $1`, [pid(req), ...keys.map((k) => b[k] || null)]);
  await audit(req, 'partner_profile_updated', 'partner', pid(req), { fields: keys });
  res.json({ partner: await partnerRow(pid(req)) });
}));

module.exports = router;
