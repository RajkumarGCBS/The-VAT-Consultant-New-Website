// /api/cms – the website side of /superadmin: dashboard, blog, prices, site
// settings, WhatsApp numbers, customer data, users, calendar and visitors.
// Client work (clients, filings, invoices...) stays in /api/admin.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const sharp = require('sharp');
const { z } = require('zod');
const db = require('../db');
const { ah, httpError } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
const { SECTIONS, KEYS, ADMIN_ONLY, permissionsOf, requireSection } = require('../lib/permissions');
const { cleanArticle, plainText } = require('../lib/sanitize');
const { parseSchemaCode } = require('../lib/schema-code');
const siteRender = require('../lib/site-render');
const { audit } = require('../lib/audit');

const router = express.Router();
router.use(requireRole('admin', 'staff'));

const optStr = (max) => z.string().trim().max(max).optional().nullable().transform((v) => (v === '' || v == null ? null : v));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-28');
const intId = z.coerce.number().int().positive();
const uuid = z.string().uuid();
const TOPICS = ['VAT', 'Corporate Tax', 'E-invoicing', 'Accounting & Audit', 'Tax guides'];
const slugify = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
const pageArgs = (q, size = 25) => {
  const page = Math.max(1, Math.min(10000, Number(q.page) || 1));
  return { page, size, offset: (page - 1) * size };
};

// Which sections this user may open (the app builds its menu from this).
router.get('/me', ah(async (req, res) => {
  const perms = permissionsOf(req.user);
  res.json({ permissions: perms, sections: SECTIONS });
}));

// My profile: change my own name (the password is changed through /api/auth/change-password).
router.put('/profile', ah(async (req, res) => {
  const { name } = z.object({ name: z.string().trim().min(2, 'Please enter your name.').max(120) }).parse(req.body);
  await db.query('UPDATE users SET name = $2 WHERE id = $1', [req.user.id, name]);
  await audit(req, 'profile_updated', 'user', req.user.id);
  res.json({ ok: true, name });
}));

// Search box in the top bar: enquiries, articles and products the user can open.
router.get('/search', ah(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q.length < 2) return res.json({ leads: [], posts: [], products: [] });
  const like = '%' + q + '%';
  const perms = permissionsOf(req.user);
  const [leads, posts, products] = await Promise.all([
    perms.includes('leads') ? db.many(`SELECT id, name, phone, coalesce(nullif(page, ''), service) AS page, created_at FROM leads
      WHERE name ILIKE $1 OR phone ILIKE $1 OR email ILIKE $1 OR company ILIKE $1 OR legacy_id LIKE '%-' || $2 ORDER BY created_at DESC LIMIT 6`, [like, q]) : [],
    perms.includes('blog') ? db.many('SELECT id, title, status FROM blog_posts WHERE title ILIKE $1 OR slug ILIKE $1 ORDER BY published_on DESC NULLS LAST LIMIT 6', [like]) : [],
    perms.includes('products') ? db.many('SELECT id, title, price_aed FROM products WHERE title ILIKE $1 ORDER BY sort_order LIMIT 4', [like]) : [],
  ]);
  res.json({ leads, posts, products });
}));

// =====================================================================
// Dashboard
// =====================================================================
router.get('/dashboard', requireSection('dashboard'), ah(async (req, res) => {
  const perms = permissionsOf(req.user);
  const [leads, blog, visits, series, latest, notes] = await Promise.all([
    db.one(`SELECT count(*) FILTER (WHERE created_at >= date_trunc('day', now())) AS today,
                   count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS week,
                   count(*) FILTER (WHERE created_at >= now() - interval '30 days') AS month,
                   count(*) FILTER (WHERE status = 'new') AS open, count(*) AS total FROM leads`),
    db.one(`SELECT count(*) FILTER (WHERE status = 'published') AS published, count(*) FILTER (WHERE status = 'draft') AS drafts,
                   coalesce(sum(views), 0) AS views FROM blog_posts`),
    db.one(`SELECT count(DISTINCT visitor) FILTER (WHERE at >= date_trunc('day', now())) AS today,
                   count(*) FILTER (WHERE at >= date_trunc('day', now())) AS views_today,
                   count(DISTINCT visitor) FILTER (WHERE at >= now() - interval '7 days') AS week,
                   count(*) FILTER (WHERE at >= now() - interval '7 days') AS views_week FROM page_views`),
    db.many(`SELECT d::date::text AS day,
                    (SELECT count(DISTINCT visitor) FROM page_views WHERE at >= d AND at < d + interval '1 day') AS visitors,
                    (SELECT count(*) FROM leads WHERE created_at >= d AND created_at < d + interval '1 day') AS leads
               FROM generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d`),
    perms.includes('leads') ? db.many('SELECT id, name, phone, service, page, source, status, created_at FROM leads ORDER BY created_at DESC LIMIT 6') : [],
    db.many(`SELECT id, title, kind, on_date::text AS on_date, time_from::text AS time_from, done FROM calendar_notes
              WHERE on_date >= current_date AND NOT done ORDER BY on_date, time_from NULLS FIRST LIMIT 5`),
  ]);
  res.json({ leads, blog, visits, series, latest, notes });
}));

// =====================================================================
// Blog
// =====================================================================
const postSchema = z.object({
  title: z.string().trim().min(3, 'Please enter a title.').max(250),
  slug: z.string().trim().max(100).optional().nullable(),
  seo_title: optStr(250),
  description: optStr(400),
  excerpt: optStr(400),
  html: z.string().max(400000),
  image: optStr(300),
  topic: z.enum(TOPICS),
  status: z.enum(['draft', 'published']),
  published_on: isoDate,
  categories: z.array(intId).max(20).default([]),
  schema_code: optStr(50000),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
});

router.get('/blog', requireSection('blog'), ah(async (req, res) => {
  const { page, size, offset } = pageArgs(req.query, 20);
  const where = [], args = [];
  if (req.query.q) { args.push('%' + String(req.query.q).slice(0, 100) + '%'); where.push(`(p.title ILIKE $${args.length} OR p.slug ILIKE $${args.length})`); }
  if (['draft', 'published'].includes(req.query.status)) { args.push(req.query.status); where.push(`p.status = $${args.length}`); }
  if (TOPICS.includes(req.query.topic)) { args.push(req.query.topic); where.push(`p.topic = $${args.length}`); }
  if (req.query.category) { args.push(Number(req.query.category) || 0); where.push(`EXISTS (SELECT 1 FROM blog_post_categories x WHERE x.post_id = p.id AND x.category_id = $${args.length})`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = (await db.one(`SELECT count(*) AS n FROM blog_posts p ${w}`, args)).n;
  args.push(size, offset);
  const posts = await db.many(
    `SELECT p.id, p.slug, p.title, p.image, p.topic, p.status, p.published_on::text AS published_on, p.views, p.updated_at,
            u.name AS updated_by_name
       FROM blog_posts p LEFT JOIN users u ON u.id = coalesce(p.updated_by, p.created_by)
       ${w} ORDER BY p.published_on DESC, p.id DESC LIMIT $${args.length - 1} OFFSET $${args.length}`, args);
  res.json({ posts, total, page, pages: Math.max(1, Math.ceil(total / size)) });
}));

router.get('/blog/:id', requireSection('blog'), ah(async (req, res) => {
  const post = await db.one(
    `SELECT id, slug, title, seo_title, description, excerpt, html, image, topic, status, published_on::text AS published_on, views, schema_code, tags,
            created_at, updated_at, (SELECT coalesce(array_agg(category_id), '{}') FROM blog_post_categories WHERE post_id = p.id) AS categories
       FROM blog_posts p WHERE id = $1`, [intId.parse(req.params.id)]);
  if (!post) throw httpError(404, 'Article not found.');
  res.json({ post });
}));

async function savePost(req, id) {
  const b = postSchema.parse(req.body);
  const slug = slugify(b.slug || b.title);
  if (!slug) throw httpError(400, 'Please enter an address for the article.');
  const clash = await db.one('SELECT id FROM blog_posts WHERE slug = $1 AND id <> $2', [slug, id || 0]);
  if (clash) throw httpError(409, 'Another article already uses this address. Please change it.');
  const { html } = cleanArticle(b.html);
  if (b.status === 'published' && plainText(html).length < 50) throw httpError(400, 'The article text is too short to publish.');
  try { parseSchemaCode(b.schema_code); } catch (e) { throw httpError(400, e.message); }
  const tags = b.tags.filter((t, i) => b.tags.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i);
  const excerpt = b.excerpt || plainText(html).slice(0, 167).replace(/\s+\S*$/, '') + '…';
  return db.tx(async (c) => {
    const vals = [b.title, slug, b.seo_title, b.description, excerpt, html, b.image, b.topic, b.status, b.published_on, req.user.id, b.schema_code, tags];
    const row = id
      ? (await c.query(`UPDATE blog_posts SET title=$1, slug=$2, seo_title=$3, description=$4, excerpt=$5, html=$6, image=$7, topic=$8,
                          status=$9, published_on=$10, updated_by=$11, schema_code=$12, tags=$13, updated_at=now() WHERE id=$14 RETURNING id, slug`, [...vals, id])).rows[0]
      : (await c.query(`INSERT INTO blog_posts (title, slug, seo_title, description, excerpt, html, image, topic, status, published_on, created_by, updated_by, schema_code, tags)
                        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12,$13) RETURNING id, slug`, vals)).rows[0];
    if (!row) throw httpError(404, 'Article not found.');
    await c.query('DELETE FROM blog_post_categories WHERE post_id = $1', [row.id]);
    for (const cat of b.categories) await c.query('INSERT INTO blog_post_categories VALUES ($1,$2) ON CONFLICT DO NOTHING', [row.id, cat]);
    return row;
  });
}

router.post('/blog', requireSection('blog'), ah(async (req, res) => {
  const row = await savePost(req, null);
  siteRender.invalidate();
  await audit(req, 'blog_created', 'blog_post', row.id, { slug: row.slug });
  res.status(201).json({ post: row });
}));

router.put('/blog/:id', requireSection('blog'), ah(async (req, res) => {
  const row = await savePost(req, intId.parse(req.params.id));
  siteRender.invalidate();
  await audit(req, 'blog_updated', 'blog_post', row.id, { slug: row.slug });
  res.json({ post: row });
}));

router.delete('/blog/:id', requireSection('blog'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM blog_posts WHERE id = $1 RETURNING id, slug', [intId.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Article not found.');
  siteRender.invalidate();
  await audit(req, 'blog_deleted', 'blog_post', row.id, { slug: row.slug });
  res.json({ ok: true });
}));

// ---------- Categories ----------
router.get('/categories', requireSection('blog'), ah(async (_req, res) => {
  res.json({ categories: await db.many(
    `SELECT c.id, c.name, c.slug, c.is_active, count(x.post_id) AS posts
       FROM blog_categories c LEFT JOIN blog_post_categories x ON x.category_id = c.id GROUP BY c.id ORDER BY c.name`) });
}));
const catSchema = z.object({ name: z.string().trim().min(2, 'Please enter a name.').max(120), is_active: z.boolean().default(true) });
router.post('/categories', requireSection('blog'), ah(async (req, res) => {
  const b = catSchema.parse(req.body);
  const row = await db.one('INSERT INTO blog_categories (name, slug, is_active) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING RETURNING id',
    [b.name, slugify(b.name), b.is_active]);
  if (!row) throw httpError(409, 'A category with this name already exists.');
  res.status(201).json({ category: row });
}));
router.put('/categories/:id', requireSection('blog'), ah(async (req, res) => {
  const b = catSchema.parse(req.body);
  const id = intId.parse(req.params.id);
  if (await db.one('SELECT 1 FROM blog_categories WHERE slug = $1 AND id <> $2', [slugify(b.name), id])) throw httpError(409, 'A category with this name already exists.');
  const row = await db.one('UPDATE blog_categories SET name=$1, slug=$2, is_active=$3 WHERE id=$4 RETURNING id', [b.name, slugify(b.name), b.is_active, id]);
  if (!row) throw httpError(404, 'Category not found.');
  res.json({ category: row });
}));
router.delete('/categories/:id', requireSection('blog'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM blog_categories WHERE id = $1 RETURNING id', [intId.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Category not found.');
  res.json({ ok: true });
}));

// ---------- Picture upload (blog and products) ----------
// Pictures are converted to WebP (at most 1600 px wide) and saved under
// public/assets/uploads/<folder>/ with a random name.
const pictures = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, f, cb) => (/^image\/(jpeg|png|webp|gif)$/.test(f.mimetype) ? cb(null, true) : cb(httpError(400, 'Please choose a JPG, PNG, WebP or GIF picture.'))),
});
router.post('/uploads', (req, res, next) => {
  const p = permissionsOf(req.user);
  const need = { products: 'products', site: 'website' }[req.query.folder] || 'blog';
  if (!p.includes(need)) return res.status(403).json({ error: 'You do not have access to this.' });
  next();
}, pictures.single('file'), ah(async (req, res) => {
  if (!req.file) throw httpError(400, 'Please choose a picture.');
  const folder = ['products', 'site'].includes(req.query.folder) ? req.query.folder : 'blog';
  const dir = path.join(__dirname, '..', '..', 'public', 'assets', 'uploads', folder);
  fs.mkdirSync(dir, { recursive: true });
  const name = crypto.randomBytes(8).toString('hex');
  let img;
  try { img = sharp(req.file.buffer, { animated: false }).rotate(); await img.metadata(); } catch (_) { throw httpError(400, 'This file is not a picture we can read.'); }
  if (folder === 'site') { // logo and favicon: PNG keeps transparency and works everywhere
    await img.clone().resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true }).png().toFile(path.join(dir, name + '.png'));
    return res.status(201).json({ url: `/assets/uploads/site/${name}.png` });
  }
  await img.clone().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dir, name + '.webp'));
  // Blog cards use a smaller copy named <name>-sm.webp
  await img.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(dir, name + '-sm.webp'));
  res.status(201).json({ url: `/assets/uploads/${folder}/${name}.webp` });
}));

// =====================================================================
// Products (service prices)
// =====================================================================
const productSchema = z.object({
  title: z.string().trim().min(2, 'Please enter a title.').max(200),
  description: optStr(1000),
  price_aed: z.coerce.number().min(0).max(10000000).nullable().optional(),
  old_price_aed: z.coerce.number().min(0).max(10000000).nullable().optional(),
  page: z.string().trim().max(200).regex(/^(\/[a-z0-9-/]*)?$/, 'Use a page address like /vat-audit').optional().nullable().transform((v) => v || null),
  image: optStr(300),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});
router.get('/products', requireSection('products'), ah(async (_req, res) => {
  res.json({ products: await db.many('SELECT * FROM products ORDER BY sort_order, id') });
}));
router.post('/products', requireSection('products'), ah(async (req, res) => {
  const b = productSchema.parse(req.body);
  const row = await db.one(`INSERT INTO products (title, description, price_aed, old_price_aed, page, image, is_active, sort_order)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [b.title, b.description, b.price_aed ?? null, b.old_price_aed ?? null, b.page, b.image, b.is_active, b.sort_order]);
  await audit(req, 'product_created', 'product', row.id, { title: b.title });
  res.status(201).json({ product: row });
}));
router.put('/products/:id', requireSection('products'), ah(async (req, res) => {
  const b = productSchema.parse(req.body);
  const row = await db.one(`UPDATE products SET title=$1, description=$2, price_aed=$3, old_price_aed=$4, page=$5, image=$6, is_active=$7, sort_order=$8,
    updated_at=now() WHERE id=$9 RETURNING id`, [b.title, b.description, b.price_aed ?? null, b.old_price_aed ?? null, b.page, b.image, b.is_active, b.sort_order, intId.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Product not found.');
  await audit(req, 'product_updated', 'product', row.id, { title: b.title, price_aed: b.price_aed });
  res.json({ product: row });
}));
router.delete('/products/:id', requireSection('products'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM products WHERE id = $1 RETURNING id, title', [intId.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Product not found.');
  await audit(req, 'product_deleted', 'product', row.id, { title: row.title });
  res.json({ ok: true });
}));

// =====================================================================
// Site settings
// =====================================================================
router.get('/settings', requireSection('settings'), ah(async (_req, res) => {
  res.json({ settings: await db.many(`SELECT key, label, value, grp, updated_at FROM site_settings WHERE grp NOT LIKE 'Website:%' ORDER BY grp, sort_order, label`) });
}));
// Save changed values. `website` true: the Website settings group, else the rest.
async function saveSettings(req, website) {
  const values = z.record(z.string().regex(/^[a-z0-9_]+$/), z.string().max(4000)).parse(req.body.values || {});
  const changed = [];
  for (const [key, value] of Object.entries(values)) {
    const r = await db.query(`UPDATE site_settings SET value = $2, updated_at = now()
      WHERE key = $1 AND value <> $2 AND (grp LIKE 'Website:%') = $3`, [key, value.trim(), website]);
    if (r.rowCount) changed.push(key);
  }
  if (changed.length) await audit(req, website ? 'website_settings_updated' : 'settings_updated', 'site_settings', null, { keys: changed });
  return { changed };
}
router.put('/settings', requireSection('settings'), ah(async (req, res) => { res.json(await saveSettings(req, false)); }));

// Website settings: website info, contacts, logo & icon, notifications, website status.
router.get('/website', requireSection('website'), ah(async (_req, res) => {
  res.json({ settings: await db.many(`SELECT key, label, value, substr(grp, 10) AS grp, updated_at FROM site_settings WHERE grp LIKE 'Website:%' ORDER BY sort_order`) });
}));
router.put('/website', requireSection('website'), ah(async (req, res) => {
  const v = req.body.values || {};
  if (v.site_status && !['open', 'closed'].includes(v.site_status)) throw httpError(400, 'Website status must be open or closed.');
  if (v.notify_email && !z.string().email().safeParse(v.notify_email.trim()).success) throw httpError(400, 'Please enter a valid notification email.');
  if (v.site_url && !/^https?:\/\/\S+$/.test(v.site_url.trim())) throw httpError(400, 'The website URL must start with https://');
  res.json(await saveSettings(req, true));
}));
const settingSchema = z.object({
  label: z.string().trim().min(2, 'Please enter a name.').max(120),
  key: z.string().trim().max(60).optional(),
  value: z.string().max(2000).default(''),
  grp: z.string().trim().min(2).max(60).default('General'),
});
router.post('/settings', requireSection('settings'), ah(async (req, res) => {
  const b = settingSchema.parse(req.body);
  const key = (b.key || b.label).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (!key) throw httpError(400, 'Please enter a key.');
  const row = await db.one(`INSERT INTO site_settings (key, label, value, grp, sort_order)
    VALUES ($1,$2,$3,$4,(SELECT coalesce(max(sort_order), 0) + 1 FROM site_settings)) ON CONFLICT (key) DO NOTHING RETURNING key`, [key, b.label, b.value, b.grp]);
  if (!row) throw httpError(409, 'A setting with this key already exists.');
  await audit(req, 'setting_created', 'site_settings', key);
  res.status(201).json({ setting: row });
}));
router.delete('/settings/:key', requireSection('settings'), ah(async (req, res) => {
  const row = await db.one(`DELETE FROM site_settings WHERE key = $1 AND grp NOT LIKE 'Website:%' RETURNING key`, [String(req.params.key)]);
  if (!row) throw httpError(404, 'Setting not found.');
  await audit(req, 'setting_deleted', 'site_settings', row.key);
  res.json({ ok: true });
}));

// =====================================================================
// WhatsApp: number per weekday, and requests
// =====================================================================
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
router.get('/whatsapp-numbers', requireSection('whatsapp'), ah(async (_req, res) => {
  const rows = await db.many('SELECT * FROM whatsapp_numbers');
  res.json({ numbers: DAYS.map((d) => rows.find((r) => r.day_of_week === d) || { day_of_week: d, name: '', number: '', message: '', is_active: false }) });
}));
router.put('/whatsapp-numbers/:day', requireSection('whatsapp'), ah(async (req, res) => {
  const day = z.enum(DAYS).parse(req.params.day);
  const b = z.object({
    name: z.string().trim().max(120).default(''),
    number: z.string().trim().transform((v) => v.replace(/[\s+()-]/g, '')).pipe(z.string().regex(/^[0-9]{8,15}$/, 'Enter the number with country code, digits only, e.g. 971567019408')),
    message: z.string().trim().max(500).default(''),
    is_active: z.boolean().default(true),
  }).parse(req.body);
  await db.query(`INSERT INTO whatsapp_numbers (day_of_week, name, number, message, is_active) VALUES ($1,$2,$3,$4,$5)
    ON CONFLICT (day_of_week) DO UPDATE SET name=$2, number=$3, message=$4, is_active=$5, updated_at=now()`, [day, b.name, b.number, b.message, b.is_active]);
  await audit(req, 'whatsapp_number_updated', 'whatsapp_numbers', day, { number: b.number });
  res.json({ ok: true });
}));
router.get('/whatsapp-requests', requireSection('whatsapp'), ah(async (req, res) => {
  const { page, size, offset } = pageArgs(req.query, 30);
  const total = (await db.one('SELECT count(*) AS n FROM whatsapp_requests')).n;
  const rows = await db.many('SELECT * FROM whatsapp_requests ORDER BY created_at DESC LIMIT $1 OFFSET $2', [size, offset]);
  res.json({ requests: rows, total, page, pages: Math.max(1, Math.ceil(total / size)) });
}));
router.patch('/whatsapp-requests/:id', requireSection('whatsapp'), ah(async (req, res) => {
  const { status } = z.object({ status: z.enum(['new', 'contacted', 'closed']) }).parse(req.body);
  const row = await db.one('UPDATE whatsapp_requests SET status = $2 WHERE id = $1 RETURNING id', [uuid.parse(req.params.id), status]);
  if (!row) throw httpError(404, 'Request not found.');
  res.json({ ok: true });
}));
router.delete('/whatsapp-requests/:id', requireSection('whatsapp'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM whatsapp_requests WHERE id = $1 RETURNING id', [uuid.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Request not found.');
  res.json({ ok: true });
}));

// =====================================================================
// Customer data (website enquiries)
// =====================================================================
function leadFilter(q) {
  const where = [], args = [];
  if (q.q) {
    const term = String(q.q).trim().slice(0, 100);
    args.push('%' + term + '%', term); const i = args.length - 1;
    where.push(`(name ILIKE $${i} OR phone ILIKE $${i} OR email ILIKE $${i} OR company ILIKE $${i} OR service ILIKE $${i} OR page ILIKE $${i} OR legacy_id LIKE '%-' || $${i + 1})`);
  }
  if (['new', 'contacted', 'converted', 'closed'].includes(q.status)) { args.push(q.status); where.push(`status = $${args.length}`); }
  if (q.source) { args.push(String(q.source).slice(0, 40)); where.push(`source = $${args.length}`); }
  if (q.lpage) { args.push(String(q.lpage).slice(0, 200)); where.push(`coalesce(nullif(page, ''), service) = $${args.length}`); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.from || '')) { args.push(q.from); where.push(`created_at >= ($${args.length}::date::timestamp AT TIME ZONE 'Asia/Dubai')`); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.to || '')) { args.push(q.to); where.push(`created_at < (($${args.length}::date + 1)::timestamp AT TIME ZONE 'Asia/Dubai')`); }
  return { w: where.length ? 'WHERE ' + where.join(' AND ') : '', args };
}
const LEAD_COLS = 'id, legacy_id, name, phone, email, company, service, message, source, status, page, page_url, notes, referral_code, created_at';

router.get('/leads', requireSection('leads'), ah(async (req, res) => {
  const { page, size, offset } = pageArgs(req.query, 25);
  const { w, args } = leadFilter(req.query);
  const total = (await db.one(`SELECT count(*) AS n FROM leads ${w}`, args)).n;
  const leads = await db.many(`SELECT ${LEAD_COLS} FROM leads ${w} ORDER BY created_at DESC LIMIT $${args.length + 1} OFFSET $${args.length + 2}`, [...args, size, offset]);
  const sources = await db.many('SELECT source, count(*) AS n FROM leads GROUP BY source ORDER BY n DESC');
  const statuses = await db.many('SELECT status, count(*) AS n FROM leads GROUP BY status');
  const lpages = await db.many(`SELECT coalesce(nullif(page, ''), service) AS page, count(*) AS n FROM leads
    WHERE coalesce(nullif(page, ''), service) IS NOT NULL GROUP BY 1 ORDER BY 1`);
  res.json({ leads, total, page, pages: Math.max(1, Math.ceil(total / size)), sources, statuses, lpages });
}));

router.get('/leads/export', requireSection('leads'), ah(async (req, res) => {
  const { w, args } = leadFilter(req.query);
  const rows = await db.many(`SELECT ${LEAD_COLS} FROM leads ${w} ORDER BY created_at DESC LIMIT 50000`, args);
  // Cells that start with = + - @ are prefixed so spreadsheet programs do not run them as formulas.
  const cell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const head = ['Lead no', 'Date (Dubai)', 'Name', 'Phone', 'Email', 'Company', 'Service', 'Page', 'Page URL', 'Source', 'Status', 'Message', 'Notes'];
  const dubai = (d) => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', hour12: false }).replace(',', '');
  const csv = '\uFEFF' + [head.map(cell).join(','), ...rows.map((r) => [r.legacy_id ? r.legacy_id.split('-').pop() : '', dubai(r.created_at), r.name, r.phone, r.email, r.company, r.service, r.page, r.page_url, r.source, r.status, r.message, r.notes].map(cell).join(','))].join('\r\n');
  await audit(req, 'leads_exported', 'leads', null, { rows: rows.length });
  res.setHeader('Content-Disposition', `attachment; filename="customer-data-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.type('text/csv').send(csv);
}));

router.patch('/leads/:id', requireSection('leads'), ah(async (req, res) => {
  const b = z.object({ status: z.enum(['new', 'contacted', 'converted', 'closed']).optional(), notes: optStr(4000) }).parse(req.body);
  const row = await db.one(`UPDATE leads SET status = coalesce($2, status), notes = CASE WHEN $3 THEN $4 ELSE notes END WHERE id = $1 RETURNING ${LEAD_COLS}`,
    [uuid.parse(req.params.id), b.status || null, 'notes' in req.body, b.notes ?? null]);
  if (!row) throw httpError(404, 'Enquiry not found.');
  res.json({ lead: row });
}));

router.delete('/leads/:id', requireSection('leads'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM leads WHERE id = $1 RETURNING id', [uuid.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Enquiry not found.');
  await audit(req, 'lead_deleted', 'lead', row.id);
  res.json({ ok: true });
}));

// =====================================================================
// Users & permissions (admins only)
// =====================================================================
const usersOnly = requireSection('users');
function tempPassword() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const pick = (n) => Array.from(crypto.randomBytes(n), (x) => abc[x % abc.length]).join('');
  return `tvc-${pick(4)}-${pick(4)}-${pick(3)}`;
}
const permList = z.array(z.enum(KEYS.filter((k) => !ADMIN_ONLY.includes(k)))).max(KEYS.length).nullable().optional();

router.get('/users', usersOnly, ah(async (_req, res) => {
  res.json({
    users: await db.many(`SELECT id, name, email, role, is_active, must_change_pw, permissions, last_login_at, created_at
                            FROM users WHERE role IN ('admin','staff') ORDER BY is_active DESC, role, name`),
    sections: Object.fromEntries(Object.entries(SECTIONS).filter(([k]) => !ADMIN_ONLY.includes(k))),
  });
}));

router.post('/users', usersOnly, ah(async (req, res) => {
  const b = z.object({
    name: z.string().trim().min(2, 'Please enter a name.').max(120),
    email: z.string().trim().email('Please enter a valid email.').max(200),
    role: z.enum(['admin', 'staff']),
    permissions: permList,
  }).parse(req.body);
  if (await db.one('SELECT 1 FROM users WHERE lower(email) = lower($1)', [b.email])) throw httpError(409, 'A user with this email already exists.');
  const pw = tempPassword();
  const row = await db.one(`INSERT INTO users (email, password_hash, name, role, must_change_pw, permissions) VALUES ($1,$2,$3,$4,true,$5) RETURNING id`,
    [b.email, await bcrypt.hash(pw, 12), b.name, b.role, b.role === 'staff' ? (b.permissions || null) : null]);
  await audit(req, 'user_created', 'user', row.id, { email: b.email, role: b.role });
  res.status(201).json({ user: row, temp_password: pw });
}));

router.patch('/users/:id', usersOnly, ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const b = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    role: z.enum(['admin', 'staff']).optional(),
    is_active: z.boolean().optional(),
    permissions: permList,
  }).parse(req.body);
  const u = await db.one(`SELECT id, role FROM users WHERE id = $1 AND role IN ('admin','staff')`, [id]);
  if (!u) throw httpError(404, 'User not found.');
  if (id === req.user.id && (b.is_active === false || b.role === 'staff')) throw httpError(400, 'You cannot switch off or demote your own account.');
  const role = b.role || u.role;
  await db.query(`UPDATE users SET name = coalesce($2, name), role = $3, is_active = coalesce($4, is_active),
      permissions = CASE WHEN $3 = 'admin' THEN NULL WHEN $5 THEN $6::text[] ELSE permissions END,
      token_version = token_version + CASE WHEN $4 = false OR $3 <> role THEN 1 ELSE 0 END
    WHERE id = $1`, [id, b.name || null, role, b.is_active ?? null, 'permissions' in req.body, b.permissions || null]);
  await audit(req, 'user_updated', 'user', id, { role, is_active: b.is_active, permissions: b.permissions });
  res.json({ ok: true });
}));

// Sets a new temporary password; the user must change it at the next sign-in.
router.post('/users/:id/password', usersOnly, ah(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const pw = tempPassword();
  const row = await db.one(`UPDATE users SET password_hash = $2, must_change_pw = true, token_version = token_version + 1
    WHERE id = $1 AND role IN ('admin','staff') RETURNING id`, [id, await bcrypt.hash(pw, 12)]);
  if (!row) throw httpError(404, 'User not found.');
  await audit(req, 'user_password_reset', 'user', id);
  res.json({ temp_password: pw });
}));

// =====================================================================
// Calendar notes
// =====================================================================
const noteSchema = z.object({
  title: z.string().trim().min(2, 'Please enter a title.').max(200),
  details: optStr(4000),
  kind: z.enum(['note', 'event', 'task']).default('note'),
  on_date: isoDate,
  time_from: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable().or(z.literal('').transform(() => null)),
  time_to: z.string().regex(/^\d{2}:\d{2}$/).optional().nullable().or(z.literal('').transform(() => null)),
  done: z.boolean().default(false),
});
const NOTE_COLS = `n.id, n.title, n.details, n.kind, n.on_date::text AS on_date, to_char(n.time_from, 'HH24:MI') AS time_from,
  to_char(n.time_to, 'HH24:MI') AS time_to, n.done, u.name AS created_by_name`;
router.get('/calendar', requireSection('calendar'), ah(async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0, 7);
  res.json({ month, notes: await db.many(
    `SELECT ${NOTE_COLS} FROM calendar_notes n LEFT JOIN users u ON u.id = n.created_by
      WHERE n.on_date >= ($1 || '-01')::date - 7 AND n.on_date < ($1 || '-01')::date + interval '1 month' + interval '7 days'
      ORDER BY n.on_date, n.time_from NULLS FIRST`, [month]) });
}));
router.post('/calendar', requireSection('calendar'), ah(async (req, res) => {
  const b = noteSchema.parse(req.body);
  const row = await db.one(`INSERT INTO calendar_notes (title, details, kind, on_date, time_from, time_to, done, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [b.title, b.details, b.kind, b.on_date, b.time_from || null, b.time_to || null, b.done, req.user.id]);
  res.status(201).json({ note: row });
}));
router.put('/calendar/:id', requireSection('calendar'), ah(async (req, res) => {
  const b = noteSchema.parse(req.body);
  const row = await db.one(`UPDATE calendar_notes SET title=$1, details=$2, kind=$3, on_date=$4, time_from=$5, time_to=$6, done=$7 WHERE id=$8 RETURNING id`,
    [b.title, b.details, b.kind, b.on_date, b.time_from || null, b.time_to || null, b.done, uuid.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Note not found.');
  res.json({ note: row });
}));
router.delete('/calendar/:id', requireSection('calendar'), ah(async (req, res) => {
  const row = await db.one('DELETE FROM calendar_notes WHERE id = $1 RETURNING id', [uuid.parse(req.params.id)]);
  if (!row) throw httpError(404, 'Note not found.');
  res.json({ ok: true });
}));

// =====================================================================
// Visitor statistics
// =====================================================================
router.get('/analytics', requireSection('analytics'), ah(async (req, res) => {
  const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  const since = `now() - interval '${days} days'`;
  const top = (col, n = 10) => db.many(`SELECT coalesce(${col}, 'Unknown') AS name, count(DISTINCT visitor) AS visitors, count(*) AS views
    FROM page_views WHERE at >= ${since} GROUP BY 1 ORDER BY visitors DESC, views DESC LIMIT ${n}`);
  const [totals, series, pagesTop, referrers, browsers, systems, devices, countries] = await Promise.all([
    db.one(`SELECT count(DISTINCT visitor) AS visitors, count(*) AS views,
                   count(*) FILTER (WHERE path LIKE '/blog/%') AS blog_views FROM page_views WHERE at >= ${since}`),
    db.many(`SELECT d::date::text AS day,
                    (SELECT count(DISTINCT visitor) FROM page_views WHERE at >= d AND at < d + interval '1 day') AS visitors,
                    (SELECT count(*) FROM page_views WHERE at >= d AND at < d + interval '1 day') AS views
               FROM generate_series(date_trunc('day', now()) - interval '${days - 1} days', date_trunc('day', now()), interval '1 day') d`),
    top('path', 15), top("coalesce(referrer, 'Direct')"), top('browser'), top('os'), top('device'), top('country'),
  ]);
  res.json({ days, totals, series, pages: pagesTop, referrers, browsers, systems, devices, countries });
}));

router.get('/visitors', requireSection('analytics'), ah(async (req, res) => {
  const { page, size, offset } = pageArgs(req.query, 50);
  const total = (await db.one(`SELECT count(*) AS n FROM page_views WHERE at >= now() - interval '30 days'`)).n;
  const rows = await db.many(`SELECT at, path, referrer, country, browser, os, device, left(visitor, 8) AS visitor
    FROM page_views WHERE at >= now() - interval '30 days' ORDER BY at DESC LIMIT $1 OFFSET $2`, [size, offset]);
  res.json({ views: rows, total, page, pages: Math.max(1, Math.ceil(total / size)) });
}));

module.exports = router;
