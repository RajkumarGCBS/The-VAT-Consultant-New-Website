// Creates the first admin account (or resets an existing one's password):
//   npm run create-admin -- you@thevatconsultant.com "Your Name"
// A temporary password is printed once; you will be asked to change it after signing in.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db');

(async () => {
  const [email, ...nameParts] = process.argv.slice(2);
  const name = nameParts.join(' ') || 'Administrator';
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    console.error('Usage: npm run create-admin -- email@example.com "Full Name"');
    process.exit(1);
  }
  const pw = crypto.randomBytes(12).toString('base64url');
  const hash = await bcrypt.hash(pw, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, name, role, must_change_pw) VALUES ($1,$2,$3,'admin',true)
     ON CONFLICT (lower(email)) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin',
       is_active = true, must_change_pw = true, token_version = users.token_version + 1
     RETURNING id`, [email, hash, name]);
  console.log(`Admin ready: ${email}\nTemporary password: ${pw}\n(user id ${rows[0].id})`);
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
