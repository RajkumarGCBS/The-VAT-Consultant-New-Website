// Partner programme and customer refer-and-earn: codes, settings, rewards.
//
// Rules (amounts are editable under Admin → Partners → Programme settings):
//  • Partner refers a business  → partner earns a fixed fee (partner_commission_aed, or the
//    partner's own override) once that business pays its FIRST invoice.
//  • Client refers a business   → the new business gets referee_discount_aed off its first
//    invoice, and the referring client gets referrer_credit_aed off their next invoice once the
//    new business pays its first invoice.
//  • Credits are applied automatically to the next invoice created for the client.
const crypto = require('crypto');
const db = require('../db');

const DEFAULTS = { partner_commission_aed: 500, referrer_credit_aed: 250, referee_discount_aed: 250 };

async function getSettings(q = db) {
  const { rows } = await q.query('SELECT key, value FROM settings');
  const s = { ...DEFAULTS };
  rows.forEach((r) => { if (r.key in s) s[r.key] = Number(r.value); });
  return s;
}

// Short, readable, unambiguous codes such as TVC-7KQ4M or PTR-H2X9C
function randomCode(prefix) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `${prefix}-${Array.from(crypto.randomBytes(5), (b) => abc[b % abc.length]).join('')}`;
}

async function uniqueCode(prefix, q = db) {
  for (let i = 0; i < 20; i++) {
    const code = randomCode(prefix);
    const { rows } = await q.query(
      'SELECT 1 FROM clients WHERE referral_code = $1 UNION ALL SELECT 1 FROM partners WHERE referral_code = $1', [code]);
    if (!rows.length) return code;
  }
  throw new Error('Could not create a unique referral code');
}

async function ensureClientCode(clientId, q = db) {
  const { rows: [c] } = await q.query('SELECT referral_code FROM clients WHERE id = $1', [clientId]);
  if (!c) return null;
  if (c.referral_code) return c.referral_code;
  const code = await uniqueCode('TVC', q);
  await q.query('UPDATE clients SET referral_code = $2 WHERE id = $1 AND referral_code IS NULL', [clientId, code]);
  return code;
}

const normalise = (code) => String(code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);

/** Who owns this code? Returns { type:'partner', partner } | { type:'client', client } | null */
async function findReferrer(code, q = db) {
  const c = normalise(code);
  if (!c) return null;
  const { rows: [p] } = await q.query(
    `SELECT id, company_name, contact_name FROM partners WHERE referral_code = $1 AND status = 'approved'`, [c]);
  if (p) return { type: 'partner', partner: p, code: c };
  const { rows: [cl] } = await q.query(
    `SELECT id, company_name FROM clients WHERE referral_code = $1 AND status IN ('active','onboarding')`, [c]);
  if (cl) return { type: 'client', client: cl, code: c };
  return null;
}

/** Record a referral (from a dashboard form, a website link or the admin). */
async function createReferral(ref, data, q = db) {
  const { rows: [row] } = await q.query(
    `INSERT INTO referrals (code, partner_id, referrer_client_id, business_name, contact_name, phone, email, service, notes, source, lead_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [ref.code, ref.type === 'partner' ? ref.partner.id : null, ref.type === 'client' ? ref.client.id : null,
     data.business_name, data.contact_name, data.phone, data.email || null, data.service || null, data.notes || null,
     data.source || 'dashboard', data.lead_id || null]);
  return row;
}

/**
 * Link a new client to the referral that brought them in.
 * For client-to-client referrals the new client gets the welcome discount straight away.
 */
async function linkClientToReferral(clientId, referralId, q = db) {
  const { rows: [r] } = await q.query('SELECT * FROM referrals WHERE id = $1', [referralId]);
  if (!r) return null;
  if (r.referrer_client_id && r.referrer_client_id === clientId) throw Object.assign(new Error('A client cannot refer themselves.'), { status: 400, expose: true });
  await q.query(
    `UPDATE clients SET referred_by_partner_id = $2, referred_by_client_id = $3 WHERE id = $1`,
    [clientId, r.partner_id, r.referrer_client_id]);
  await q.query(`UPDATE referrals SET status = 'converted', client_id = $2, updated_at = now() WHERE id = $1`, [referralId, clientId]);
  if (r.referrer_client_id) {
    const s = await getSettings(q);
    if (s.referee_discount_aed > 0) {
      await q.query(
        `INSERT INTO client_credits (client_id, amount_aed, kind, description, referral_id)
         VALUES ($1,$2,'welcome_discount','Welcome discount – referred by an existing client',$3)
         ON CONFLICT DO NOTHING`, [clientId, s.referee_discount_aed, referralId]);
    }
  }
  return r;
}

/**
 * Call after an invoice is marked paid. On a client's FIRST paid invoice:
 *  – a partner referral earns the partner their fixed fee
 *  – a client referral gives the referring client their credit
 * Safe to call more than once (unique keys stop duplicates).
 */
async function onInvoicePaid(invoiceId, q = db) {
  const { rows: [inv] } = await q.query('SELECT id, client_id FROM invoices WHERE id = $1 AND status = $2', [invoiceId, 'paid']);
  if (!inv) return null;
  const { rows: [first] } = await q.query(
    `SELECT id FROM invoices WHERE client_id = $1 AND status = 'paid' ORDER BY paid_at, created_at LIMIT 1`, [inv.client_id]);
  if (!first || first.id !== inv.id) return null; // only the first paid invoice counts
  const { rows: [c] } = await q.query(
    `SELECT c.id, c.company_name, c.referred_by_partner_id, c.referred_by_client_id,
            (SELECT id FROM referrals r WHERE r.client_id = c.id ORDER BY created_at LIMIT 1) AS referral_id
       FROM clients c WHERE c.id = $1`, [inv.client_id]);
  const s = await getSettings(q);
  const out = {};
  if (c.referred_by_partner_id) {
    const { rows: [p] } = await q.query(`SELECT id, commission_aed, status FROM partners WHERE id = $1`, [c.referred_by_partner_id]);
    if (p && p.status !== 'rejected') {
      const amount = p.commission_aed != null ? Number(p.commission_aed) : s.partner_commission_aed;
      const { rows: [com] } = await q.query(
        `INSERT INTO partner_commissions (partner_id, client_id, referral_id, invoice_id, amount_aed)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (partner_id, client_id) DO NOTHING RETURNING id, amount_aed`,
        [p.id, c.id, c.referral_id, inv.id, amount]);
      out.commission = com || null;
    }
  }
  if (c.referred_by_client_id && s.referrer_credit_aed > 0) {
    const { rows: [cr] } = await q.query(
      `INSERT INTO client_credits (client_id, amount_aed, kind, description, referral_id)
       VALUES ($1,$2,'referral_reward',$3,$4) ON CONFLICT DO NOTHING RETURNING id, amount_aed`,
      [c.referred_by_client_id, s.referrer_credit_aed, `Referral reward – ${c.company_name} joined`, c.referral_id]);
    out.credit = cr || null;
  }
  return out;
}

/**
 * Work out which available credits to apply to a new invoice (before VAT).
 * Returns the lines to add (negative amounts) and the credit ids used.
 * Credits are used oldest first and never take an invoice below zero.
 */
async function creditsFor(clientId, subtotal, q = db) {
  const { rows } = await q.query(
    `SELECT id, amount_aed, description FROM client_credits WHERE client_id = $1 AND status = 'available' ORDER BY created_at`, [clientId]);
  let room = subtotal; const lines = []; const used = [];
  for (const c of rows) {
    if (room <= 0) break;
    const take = Math.min(Number(c.amount_aed), room);
    lines.push({ description: c.description, quantity: 1, unit_price: -take, line_total: -take });
    used.push({ id: c.id, take, full: take >= Number(c.amount_aed) });
    room = Math.round((room - take) * 100) / 100;
  }
  return { lines, used };
}

module.exports = { getSettings, randomCode, uniqueCode, ensureClientCode, findReferrer, createReferral, linkClientToReferral, onInvoicePaid, creditsFor, normalise, DEFAULTS };
