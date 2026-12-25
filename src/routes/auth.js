// /api/auth – sign in, sign out, current user, change password.
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { issueSession, clearSession, requireAuth } = require('../middleware/auth');
const { audit } = require('../lib/audit');
const { permissionsOf } = require('../lib/permissions');

const router = express.Router();

// 10 attempts per 15 minutes per IP + email
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}|${String((req.body && req.body.email) || '').toLowerCase()}`,
  message: { error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' },
});

// Used to make a failed lookup take as long as a real password check
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
  portal: z.enum(['client', 'partner', 'team']).optional(),
});

router.post('/login', loginLimiter, ah(async (req, res) => {
  const { email, password, portal } = loginSchema.parse(req.body);
  const user = await db.one(
    `SELECT u.id, u.email, u.name, u.role, u.client_id, u.partner_id, u.password_hash, u.token_version, u.is_active, u.must_change_pw, u.permissions,
            coalesce(c.company_name, p.company_name) AS company_name, p.status AS partner_status
       FROM users u LEFT JOIN clients c ON c.id = u.client_id LEFT JOIN partners p ON p.id = u.partner_id
      WHERE lower(u.email) = lower($1)`,
    [email]
  );
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok || !user.is_active) {
    await audit(req, 'login_failed', 'user', user && user.id, { email });
    throw httpError(401, 'Email or password is incorrect.');
  }
  // Keep the two sign-in tabs honest: clients use the client tab, staff the team tab.
  const tabFor = { client: 'client', partner: 'partner', admin: 'team', staff: 'team' };
  const names = { client: 'Client', partner: 'Partner', team: 'Team / Admin' };
  if (portal && tabFor[user.role] !== portal) throw httpError(403, `Please use the ${names[tabFor[user.role]]} tab to sign in.`);
  if (user.role === 'partner' && user.partner_status !== 'approved') {
    throw httpError(403, user.partner_status === 'pending' ? 'Your partner application is still being reviewed.' : 'Your partner account is not active. Please contact us.');
  }

  await db.query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
  issueSession(res, user);
  req.user = user;
  await audit(req, 'login', 'user', user.id);
  res.json({ user: publicUser(user) });
}));

router.post('/logout', ah(async (req, res) => {
  clearSession(res);
  res.json({ ok: true });
}));

router.get('/me', requireAuth, ah(async (req, res) => {
  res.json({ user: publicUser(req.user) });
}));

const pwSchema = z.object({
  current_password: z.string().min(1).max(200),
  new_password: z.string().min(10, 'Use at least 10 characters.').max(200),
});

router.post('/change-password', requireAuth, ah(async (req, res) => {
  const { current_password, new_password } = pwSchema.parse(req.body);
  const u = await db.one('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!(await bcrypt.compare(current_password, u.password_hash))) throw httpError(400, 'Your current password is incorrect.');
  const hash = await bcrypt.hash(new_password, 12);
  const updated = await db.one(
    `UPDATE users SET password_hash = $1, must_change_pw = false, token_version = token_version + 1
      WHERE id = $2 RETURNING id, token_version`,
    [hash, req.user.id]
  );
  issueSession(res, updated); // keep this browser signed in; every other session ends
  await audit(req, 'password_changed', 'user', req.user.id);
  res.json({ ok: true });
}));

function publicUser(u) {
  return {
    id: u.id, email: u.email, name: u.name, role: u.role,
    client_id: u.client_id || null, partner_id: u.partner_id || null, company_name: u.company_name || null,
    must_change_pw: !!u.must_change_pw,
    permissions: permissionsOf(u),
  };
}

module.exports = router;
