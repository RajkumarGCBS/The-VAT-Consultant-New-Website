// /api/documents/:id/download – shared by clients (own files only) and the firm (any file).
const express = require('express');
const fs = require('fs');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { requireAuth } = require('../middleware/auth');
const { filePath } = require('../lib/uploads');
const { audit } = require('../lib/audit');

const router = express.Router();

router.get('/:id/download', requireAuth, ah(async (req, res) => {
  const doc = await db.one('SELECT id, client_id, original_name, stored_name, mime_type FROM documents WHERE id = $1', [req.params.id]);
  if (!doc) throw httpError(404, 'File not found.');
  if (req.user.role === 'client' && doc.client_id !== req.user.client_id) throw httpError(404, 'File not found.');
  const p = filePath(doc.stored_name);
  if (!fs.existsSync(p)) throw httpError(404, 'File is no longer available.');
  await audit(req, 'document_downloaded', 'document', doc.id);
  res.setHeader('Content-Type', doc.mime_type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`);
  fs.createReadStream(p).pipe(res);
}));

module.exports = router;
