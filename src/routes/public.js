// /api/public – endpoints the public homepage uses (no sign-in needed).
const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { findReferrer, createReferral, getSettings, normalise } = require('../lib/referrals');
const { audit } = require('../lib/audit');
const crypto = require('crypto');
const config = require('../config');
const siteRender = require('../lib/site-render');
const mailer = require('../lib/mailer');

const router = express.Router();

router.get('/health', ah(async (_req, res) => {
  await db.query('SELECT 1');
  res.json({ ok: true });
}));

// 5 enquiries per hour per IP
const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Thanks – we already have your request. We will call you shortly.' },
});

const leadSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  email: z.string().trim().email().max(200).optional().or(z.literal('').transform(() => undefined)),
  company: z.string().trim().max(200).optional(),
  service: z.string().trim().max(120).optional(),
  message: z.string().trim().max(2000).optional(),
  website: z.string().max(0).optional(), // honeypot: real people never fill this hidden field
  ref: z.string().max(40).optional(),     // referral code from a ?ref= link
  page_url: z.string().trim().max(300).regex(/^\/[^\s]*$/).optional().catch(undefined), // page the form was sent from
});

router.post('/leads', leadLimiter, ah(async (req, res) => {
  const b = leadSchema.parse(req.body);
  const ref = b.ref ? await findReferrer(b.ref) : null;
  const lead = await db.one(
    `INSERT INTO leads (name, phone, email, company, service, message, source, ip, referral_code, page_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [b.name, b.phone, b.email || null, b.company || null, b.service || null, b.message || null,
     ref ? 'referral' : 'website', req.ip || null, ref ? ref.code : null, b.page_url || null]);
  // A visitor who arrived through a partner's or client's link becomes a tracked referral
  if (ref) {
    await createReferral(ref, { business_name: b.company || b.name, contact_name: b.name, phone: b.phone, email: b.email,
      service: b.service, notes: b.message, source: 'link', lead_id: lead.id });
  }
  mailer.leadAlert({ ...b, referral_code: ref ? ref.code : null });
  res.status(201).json({ ok: true });
}));

// Lets the homepage show "You were referred – AED 250 off your first invoice".
// Never reveals who the referrer is.
router.get('/referral/:code', ah(async (req, res) => {
  const ref = await findReferrer(req.params.code);
  if (!ref) return res.json({ valid: false });
  const s = await getSettings();
  res.json({ valid: true, code: ref.code, type: ref.type, discount_aed: ref.type === 'client' ? s.referee_discount_aed : 0 });
}));

// Current programme amounts for the public pages
router.get('/programme', ah(async (_req, res) => { res.json(await getSettings()); }));

// Partner programme application (homepage → Become a partner)
const applySchema = z.object({
  company_name: z.string().trim().min(2, 'Please enter your company name.').max(200),
  contact_name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email.').max(200),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  emirate: z.enum(['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah']).optional(),
  partner_type: z.enum(['agent', 'business_setup', 'accountant', 'bank', 'other']).default('agent'),
  website: z.string().trim().max(200).optional(),
  how_they_refer: z.string().trim().max(2000).optional(),
  hp: z.string().max(0).optional(), // honeypot
});

router.post('/partner-applications', leadLimiter, ah(async (req, res) => {
  const b = applySchema.parse(req.body);
  const exists = await db.one('SELECT status FROM partners WHERE lower(email) = lower($1)', [b.email]);
  if (exists) throw httpError(409, exists.status === 'approved' ? 'You are already a partner. Please sign in.' : 'We already have your application and will be in touch soon.');
  const p = await db.one(
    `INSERT INTO partners (company_name, contact_name, email, phone, emirate, partner_type, website, how_they_refer)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [b.company_name, b.contact_name, b.email, b.phone, b.emirate || null, b.partner_type, b.website || null, b.how_they_refer || null]);
  await audit(req, 'partner_applied', 'partner', p.id, { email: b.email });
  mailer.partnerAlert(b);
  res.status(201).json({ ok: true });
}));

// Every published blog article as a card, for search on /blog.
router.get('/blog-index', ah(async (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.type('json').send(await siteRender.blogIndexJson());
}));

// ---------- Visitor statistics ----------
// The site sends one request per page view. No cookies are used: the visitor id
// is a hash of the day, IP and browser, so visitors cannot be followed across days.
const pvLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { ok: false } });
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;
function agentInfo(ua) {
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /samsungbrowser/i.test(ua) ? 'Samsung Internet'
    : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /windows/i.test(ua) ? 'Windows' : /iphone|ipad|ipod/i.test(ua) ? 'iOS' : /mac os/i.test(ua) ? 'macOS'
    : /android/i.test(ua) ? 'Android' : /linux/i.test(ua) ? 'Linux' : 'Other';
  const device = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Mobile' : 'Desktop';
  return { browser, os, device };
}
const pvSchema = z.object({ path: z.string().max(300).regex(/^\//), ref: z.string().max(500).optional() });

router.post('/pv', pvLimiter, ah(async (req, res) => {
  const ua = String(req.get('user-agent') || '');
  const b = pvSchema.safeParse(req.body);
  if (!b.success || !ua || BOTS.test(ua)) return res.status(204).end();
  const p = b.data.path.split(/[?#]/)[0].slice(0, 200);
  let referrer = null;
  try { const h = new URL(b.data.ref).hostname.replace(/^www\./, ''); if (h && !/thevatconsultant\.com$|^localhost$/.test(h)) referrer = h; } catch (_) { /* none */ }
  const day = new Date().toISOString().slice(0, 10);
  const visitor = crypto.createHash('sha256').update(`${day}|${req.ip}|${ua}|${config.jwtSecret}`).digest('hex').slice(0, 20);
  const country = (req.get('cf-ipcountry') || '').toUpperCase().slice(0, 2) || null;
  const a = agentInfo(ua);
  await db.query('INSERT INTO page_views (path, referrer, country, browser, os, device, visitor) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [p, referrer, country, a.browser, a.os, a.device, visitor]);
  const slug = (p.match(/^\/blog\/([a-z0-9-]+)$/) || [])[1];
  if (slug) await db.query('UPDATE blog_posts SET views = views + 1 WHERE slug = $1', [slug]);
  res.status(204).end();
}));

module.exports = router;
