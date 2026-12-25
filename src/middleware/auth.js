// Session handling: a signed JWT in an httpOnly cookie, checked against the database on
// every request so that deactivating a user or changing a password signs them out at once.
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

const COOKIE = 'tvc_session';

function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'strict',
    path: '/',
    maxAge: config.sessionHours * 3600 * 1000,
  };
}

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, v: user.token_version }, config.jwtSecret, {
    expiresIn: `${config.sessionHours}h`,
  });
  res.cookie(COOKIE, token, cookieOptions());
}

function clearSession(res) {
  res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined });
}

// Loads req.user if a valid session cookie is present. Never rejects.
async function loadUser(req, _res, next) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await db.one(
      `SELECT u.id, u.email, u.name, u.role, u.client_id, u.partner_id, u.token_version, u.must_change_pw, u.permissions,
              coalesce(c.company_name, p.company_name) AS company_name, p.status AS partner_status
         FROM users u LEFT JOIN clients c ON c.id = u.client_id LEFT JOIN partners p ON p.id = u.partner_id
        WHERE u.id = $1 AND u.is_active`,
      [payload.sub]
    );
    if (user && user.token_version === payload.v && !(user.role === 'partner' && user.partner_status !== 'approved')) req.user = user;
  } catch (_) {
    /* expired or tampered token: treat as signed out */
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to this.' });
    next();
  };
}

// Cross-site request protection for state-changing requests.
// Browsers cannot add a custom header to a cross-site request without a CORS preflight,
// and this app never enables CORS, so requiring the header blocks CSRF.
function requireAppHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'tvc') {
    return res.status(403).json({ error: 'Request blocked.' });
  }
  next();
}

module.exports = { issueSession, clearSession, loadUser, requireAuth, requireRole, requireAppHeader, COOKIE };
