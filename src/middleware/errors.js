// Error helpers: throw `httpError(404, 'Not found')` anywhere in a route; wrap async
// handlers with `ah()` so thrown errors reach the error handler.
const { ZodError } = require('zod');
const multer = require('multer');

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  e.expose = true;
  return e;
}

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFound(req, res) {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found.' });
  res.status(404).sendFile(require('path').join(__dirname, '..', '..', 'public', '404.html'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first && first.path.length ? `${first.path.join('.')}: ` : '';
    return res.status(400).json({ error: `${field}${first ? first.message : 'Invalid input.'}`, issues: err.issues });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large.' : 'Upload failed.';
    return res.status(400).json({ error: msg });
  }
  if (err.code === '23505') return res.status(409).json({ error: 'That already exists.' });     // unique violation
  if (err.code === '23503') return res.status(400).json({ error: 'A linked record was not found.' }); // FK violation
  if (err.code === '22P02') return res.status(400).json({ error: 'Invalid identifier.' });       // bad uuid
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', req.method, req.originalUrl, err);
  res.status(status).json({ error: err.expose ? err.message : 'Something went wrong. Please try again.' });
}

module.exports = { httpError, ah, notFound, errorHandler };
