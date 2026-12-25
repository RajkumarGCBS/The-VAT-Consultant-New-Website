// Records important actions (logins, filings changed, invoices paid…) in audit_log.
const db = require('../db');

async function audit(req, action, entity, entityId, meta = {}) {
  try {
    await db.query(
      'INSERT INTO audit_log (user_id, action, entity, entity_id, meta, ip) VALUES ($1,$2,$3,$4,$5,$6)',
      [req.user ? req.user.id : null, action, entity, entityId ? String(entityId) : null, meta, req.ip || null]
    );
  } catch (e) {
    console.error('[audit] failed', e.message); // never break the request because of logging
  }
}

module.exports = { audit };
