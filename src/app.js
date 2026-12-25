// Express application: security headers, API routes and static files.
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { loadUser, requireAppHeader } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');
const siteRender = require('./lib/site-render');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  // ---------- Security headers ----------
  // Every page loads scripts only from this server. The homepage also shows photos and the
  // hero video from your existing website (imgSrc / mediaSrc).
  const base = {
    defaultSrc: ["'self'"],
    imgSrc: ["'self'", 'data:', 'https://thevatconsultant.com'],
    mediaSrc: ["'self'", 'https://thevatconsultant.com'],
    connectSrc: ["'self'"],
    fontSrc: ["'self'", 'data:'],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    // only ask browsers to upgrade to https when the site is served over https
    upgradeInsecureRequests: config.cookieSecure ? [] : null,
  };
  const strictCsp = helmet({
    contentSecurityPolicy: { directives: { ...base, scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"] } },
  });

  app.use(compression());
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  // ---------- API ----------
  const api = express.Router();
  api.use(strictCsp);
  api.use(rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
  api.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  api.use(requireAppHeader);
  api.use(loadUser);
  api.use('/public', require('./routes/public'));
  api.use('/auth', require('./routes/auth'));
  api.use('/client', require('./routes/client'));
  api.use('/admin', require('./routes/admin'));
  api.use('/cms', require('./routes/cms'));
  api.use('/partner', require('./routes/partner'));
  api.use('/documents', require('./routes/documents'));
  app.use('/api', api);

  // ---------- Static files ----------
  const pub = path.join(__dirname, '..', 'public');
  app.use('/assets', express.static(path.join(pub, 'assets'), { maxAge: '30d', immutable: true }));
  app.use('/portal', strictCsp, express.static(path.join(pub, 'portal'), { maxAge: 0 }));
  app.get('/portal/*', strictCsp, (_req, res) => res.sendFile(path.join(pub, 'portal', 'index.html')));

  // Homepage: the React app in client/, built into client/dist by `npm run build`.
  // Its script and style files have a content hash in their names, so they can be cached for a year.
  const homeDist = path.join(__dirname, '..', 'client', 'dist');
  const homeHtml = path.join(homeDist, 'index.html');
  app.use('/app', express.static(path.join(homeDist, 'app'), { maxAge: '1y', immutable: true }));
  app.get(['/', '/index.html'], strictCsp, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(homeHtml, (err) => {
      if (err && !res.headersSent) res.status(503).type('text').send('The homepage has not been built yet. Run: npm run build');
    });
  });
  // The admin app (client/src/admin), one page for every /superadmin address.
  app.get(/^\/superadmin(\/[a-z0-9/-]*)?$/, strictCsp, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(path.join(homeDist, 'superadmin.html'), (err) => {
      if (err && !res.headersSent) res.status(503).type('text').send('The admin has not been built yet. Run: npm run build');
    });
  });
  app.get(['/partners', '/partners.html'], strictCsp, (_req, res) => res.sendFile(path.join(pub, 'partners.html')));
  app.get('/sitemap.xml', (_req, res, next) => {
    siteRender.sitemap()
      .then((xml) => res.type('application/xml').send(xml))
      .catch(() => res.sendFile(path.join(homeDist, 'sitemap.xml'), (err) => err && next()));
  });

  // Addresses from the old blog: "/blog?page=2" is now "/blog/page/2", the
  // "/category/<name>" lists are gone, and article addresses no longer have commas.
  app.get('/blog', (req, res, next) => {
    const n = Number(req.query.page);
    if (Number.isInteger(n) && n > 1 && n < 1000) return res.redirect(301, '/blog/page/' + n);
    next();
  });
  app.get(/^\/category\/[a-z0-9-]+\/?$/i, (_req, res) => res.redirect(301, '/blog'));

  // Blog pages are built from the database (src/lib/site-render.js). If that fails,
  // the copies made by `npm run build` are served instead.
  app.get(/^\/blog(\/page\/\d{1,4}|\/[a-z0-9-]+)?$/, strictCsp, (req, res, next) => {
    siteRender.blogPage(req.path).then((html) => {
      if (!html) return notFound(req, res);
      res.setHeader('Cache-Control', 'no-cache');
      res.type('html').send(html);
    }).catch((e) => { console.error('[blog] render failed', e.message); next(); });
  });
  app.get(/^\/blog\/[a-z0-9-]*(,|%2c)[a-z0-9,%-]*$/i, (req, res) => res.redirect(301, req.path.replace(/,|%2c/gi, '').toLowerCase()));

  // The site's other pages, pre-rendered to client/dist/<path>/index.html (see client/src/routes.js).
  // Only lowercase letters, digits, "-" and "/" are accepted, so a path can never leave client/dist.
  // "/vat-audit/" redirects to "/vat-audit".
  app.get(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*\/?$/, strictCsp, (req, res, next) => {
    const clean = req.path.replace(/\/+$/, '');
    const file = path.join(homeDist, ...clean.split('/').filter(Boolean), 'index.html');
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return next();
      if (clean !== req.path) {
        const q = req.originalUrl.slice(req.path.length);
        return res.redirect(301, clean + q);
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(file);
    });
  });
  app.get('/favicon.ico', (_req, res) => res.sendFile(path.join(pub, 'assets', 'img', 'favicon.png')));

  app.use(strictCsp, notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
