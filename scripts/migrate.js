// Creates or updates the database tables: `npm run migrate`
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/db');
const { catalogRows } = require('../src/lib/catalog');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(sql);
  // Keep the service catalogue in step with src/lib/catalog.js
  for (const s of catalogRows()) {
    await pool.query(
      `INSERT INTO services (code, category, name, description, sort_order) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (code) DO UPDATE SET category = EXCLUDED.category, name = EXCLUDED.name,
         description = EXCLUDED.description, sort_order = EXCLUDED.sort_order`,
      [s.code, s.category, s.name, s.description, s.sort_order]);
  }
  console.log('Database is up to date.');
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
