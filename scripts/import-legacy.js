// One-off import from the old website admin (thevatconsultant.com/admin) into
// the new database. Safe to run again: rows that are already there are skipped.
//
//   node scripts/import-legacy.js <folder>
//
// <folder> holds what was read from the old admin:
//   export.json         products, site_settings, whatsapp_numbers, categories, users
//   leads-landing.csv   Customer Data export, "landing" tab
//   leads-smartend.csv  Customer Data export, "smartend" tab
// Blog articles come from client/content/blog/posts.json (see tools/blog-import).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db');

const dir = process.argv[2];
if (!dir) { console.error('Usage: node scripts/import-legacy.js <folder>'); process.exit(1); }
const root = path.join(__dirname, '..');
const slugify = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Old-site addresses -> pages of the new site
const PAGE_MAP = {
  '/register-for-vat-uae': '/vat-services-vat-registration-services-uae',
  '/vat-registration': '/vat-services-vat-registration-services-uae',
  '/best-vat-services-in-dubai': '/vat-services',
  '/corporate-tax-registration-services-in-uae': '/corporate-tax-registration',
  '/custom-registration-uae': '/custom-registration',
  '/corporate-tax-filing-in-uae': '/corporate-tax-filing-uae',
};
const pageOf = (url) => {
  if (!url) return null;
  const p = url.replace(/^https?:\/\/(www\.)?thevatconsultant\.com/i, '').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return PAGE_MAP[p] || p;
};

// Simple CSV reader (handles quotes, commas and new lines inside quotes)
function readCsv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || '').trim()])));
}
// "24-12-2026 11:13 AM" (Dubai time) -> ISO timestamp
function dubaiTime(s) {
  const m = s.match(/^(\d{2})-(\d{2})-(\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[4]) % 12; if (m[6].toUpperCase() === 'PM') h += 12;
  return `${m[3]}-${m[2]}-${m[1]}T${String(h).padStart(2, '0')}:${m[5]}:00+04:00`;
}

const SETTING_GROUPS = [
  [/^(phone|telephone|email|address|offical_website_link)$/, 'Contact details'],
  [/^(facebook|instagram|twitter|linkedin|pinterest|youtube)$/, 'Social links'],
  [/^(google_reviews|years_experience|total_clients|total_clients_happy|total_projects)$/, 'Numbers on the website'],
  [/_(new|old)_price$/, 'Prices'],
  [/(_inner_page|^etrader_license_dubai)$/, 'WhatsApp numbers for pages'],
  [/_message$/, 'WhatsApp numbers for pages'],
];
const groupOf = (k) => (SETTING_GROUPS.find(([re]) => re.test(k)) || [null, 'General'])[1];

(async () => {
  const ex = JSON.parse(fs.readFileSync(path.join(dir, 'export.json'), 'utf8'));
  const c = await pool.connect();
  const n = {};
  try {
    await c.query('BEGIN');

    // ---- Blog categories and articles ----
    for (const cat of ex.categories) {
      const r = await c.query('INSERT INTO blog_categories (name, slug, is_active) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING',
        [cat.title, slugify(cat.title), cat.active !== false]);
      n.categories = (n.categories || 0) + r.rowCount;
    }
    const posts = JSON.parse(fs.readFileSync(path.join(root, 'client', 'content', 'blog', 'posts.json'), 'utf8'));
    for (const p of [...posts].reverse()) {   // oldest first, so ids grow with the date
      const r = await c.query(
        `INSERT INTO blog_posts (slug, title, seo_title, description, excerpt, html, image, topic, status, published_on)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'published',$9) ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [p.slug, p.title, p.seoTitle || null, p.description || null, p.excerpt || null, p.html, p.image || null, p.topic, p.date]);
      if (!r.rows[0]) continue;
      n.posts = (n.posts || 0) + 1;
      for (const name of p.cats || []) {
        const cat = await c.query(
          `INSERT INTO blog_categories (name, slug) VALUES ($1,$2) ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug RETURNING id`,
          [name, slugify(name)]);
        await c.query('INSERT INTO blog_post_categories VALUES ($1,$2) ON CONFLICT DO NOTHING', [r.rows[0].id, cat.rows[0].id]);
      }
    }

    // ---- Products (service prices) ----
    const have = await c.query('SELECT count(*)::int AS n FROM products');
    if (have.rows[0].n === 0) {
      let i = 0;
      for (const p of ex.products) {
        let image = null;
        if (p.image) {   // keep a copy of the picture on this server
          const name = path.basename(p.image.split('?')[0]).toLowerCase().replace(/[^a-z0-9.-]/g, '-');
          const out = path.join(root, 'public', 'assets', 'uploads', 'products', name);
          if (!fs.existsSync(out)) {
            const res = await fetch(p.image, { headers: { 'User-Agent': 'Mozilla/5.0' } });
            if (res.ok) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await res.arrayBuffer())); }
          }
          if (fs.existsSync(out)) image = '/assets/uploads/products/' + name;
        }
        await c.query(
          `INSERT INTO products (title, description, price_aed, old_price_aed, page, image, is_active, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [p.title, p.description || null, Number(p.price) || null, Number(p.old_price) || null, pageOf(p.readmore), image, String(p.status) === '1', i++]);
        n.products = (n.products || 0) + 1;
      }
    }

    // ---- Site settings ----
    let order = 0;
    for (const s of ex.site_settings) {
      const r = await c.query(
        `INSERT INTO site_settings (key, label, value, grp, sort_order) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (key) DO NOTHING`,
        [s.key, s.label.replace(/\s+/g, ' ').trim(), s.value, groupOf(s.key), order++]);
      n.settings = (n.settings || 0) + r.rowCount;
    }

    // ---- WhatsApp number for each weekday ----
    for (const w of ex.whatsapp_numbers) {
      const r = await c.query(
        `INSERT INTO whatsapp_numbers (day_of_week, name, number, message, is_active) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
        [w.day.toLowerCase(), w.name, w.number.replace(/\D/g, ''), w.message, w.active]);
      n.whatsapp = (n.whatsapp || 0) + r.rowCount;
    }

    // ---- Customer Data (website enquiries) ----
    for (const [file, prefix, source] of [['leads-landing.csv', 'landing', 'landing page'], ['leads-smartend.csv', 'site', 'old website']]) {
      const f = path.join(dir, file);
      if (!fs.existsSync(f)) continue;
      for (const row of readCsv(f)) {
        const no = row['Lead No'] || row.ID;
        const at = dubaiTime(row['Date (Dubai)']);
        const r = await c.query(
          `INSERT INTO leads (name, phone, email, company, service, source, page, page_url, legacy_id, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, coalesce($10::timestamptz, now())) ON CONFLICT (legacy_id) DO NOTHING`,
          [row.Name || '(no name)', row.Phone || '-', row.Email || null, row['Company Name'] || null, row.Service || null,
           source, row.Page || null, row['Page URL'] || null, `${prefix}-${no}`, at]);
        n.leads = (n.leads || 0) + r.rowCount;
      }
    }

    // ---- Team users. Passwords cannot be copied, so each account starts switched
    // off; an admin sets a password for it in /superadmin > Users.
    for (const u of ex.users) {
      const email = [u.email, u.group, u.name, u.status].find((x) => /@/.test(x || ''));
      const name = [u.name, u.email].find((x) => x && !/@/.test(x)) || email.split('@')[0];
      const groupName = [u.status, u.group].find((x) => x && !/@/.test(x)) || '';
      const isAdmin = /webmaster|website manager/i.test(groupName);
      const hash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      const r = await c.query(
        `INSERT INTO users (email, password_hash, name, role, is_active, must_change_pw, permissions)
         VALUES ($1,$2,$3,$4,false,true,$5) ON CONFLICT ((lower(email))) DO NOTHING`,
        [email, hash, name, isAdmin ? 'admin' : 'staff', isAdmin ? null : ['dashboard', 'leads', 'whatsapp']]);
      n.users = (n.users || 0) + r.rowCount;
    }

    await c.query('COMMIT');
    console.log('Imported:', n);
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
})().catch((e) => { console.error(e); process.exit(1); });
