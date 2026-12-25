// Loads SAMPLE data so you can try the portal: `npm run seed`
// Refuses to run when NODE_ENV=production unless you pass --force.
// Sample logins (change or delete before going live):
//   Team / Admin:  admin@example.com   /  Demo-Admin-2026!
//   Team / Staff:  staff@example.com   /  Demo-Staff-2026!
//   Client:        client@example.com  /  Demo-Client-2026!
//   Partner:       partner@example.com /  Demo-Partner-2026!
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const db = require('../src/db');
const { generateFilings } = require('../src/lib/queries');
const { todayISO, addDays } = require('../src/lib/deadlines');
const { ensureClientCode, createReferral, linkClientToReferral, onInvoicePaid } = require('../src/lib/referrals');

if (config.isProd && !process.argv.includes('--force')) {
  console.error('Refusing to load sample data in production. Use --force if you really mean it.');
  process.exit(1);
}

async function user(email, pw, name, role, clientId = null) {
  return db.one(
    `INSERT INTO users (email, password_hash, name, role, client_id) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (lower(email)) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [email, await bcrypt.hash(pw, 12), name, role, clientId]);
}

(async () => {
  const today = todayISO();
  const admin = await user('admin@example.com', 'Demo-Admin-2026!', 'Sara Mathew', 'admin');
  const staff = await user('staff@example.com', 'Demo-Staff-2026!', 'Ravi Menon', 'staff');

  const clients = [
    ['Al Noor Trading LLC', 'Dubai', false, 'quarterly', '2026-11-30', 12, 'Omar Al Noor', 'client@example.com', '+971 50 000 0001', '100000000000003'],
    ['Marina Tech Solutions LLC', 'Dubai', false, 'monthly', '2026-11-30', 12, 'Priya Shah', 'priya@example.com', '+971 50 000 0002', '100000000000011'],
    ['Gulf Horizon Logistics FZE', 'Sharjah', true, 'quarterly', '2026-10-31', 3, 'Daniel Pinto', 'daniel@example.com', '+971 50 000 0003', '100000000000029'],
    ['Desert Bloom Cafe', 'Abu Dhabi', false, 'quarterly', '2026-12-31', 12, 'Layla Hassan', 'layla@example.com', '+971 50 000 0004', null],
  ];
  const ids = [];
  for (const [name, emirate, fz, period, anchor, fy, contact, email, phone, trn] of clients) {
    let c = await db.one('SELECT id FROM clients WHERE company_name = $1', [name]);
    if (!c) {
      c = await db.one(
        `INSERT INTO clients (company_name, emirate, free_zone, vat_period, vat_first_period_end, fy_end_month,
           contact_name, contact_email, contact_phone, vat_trn, assigned_staff_id, annual_revenue_aed)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        [name, emirate, fz, period, anchor, fy, contact, email, phone, trn, staff.id, 2500000 + ids.length * 4000000]);
    }
    ids.push(c.id);
    await generateFilings(c.id, { vatCount: 4, ctCount: 1 });
  }
  const [alNoor, marina] = ids;
  await user('client@example.com', 'Demo-Client-2026!', 'Omar Al Noor', 'client', alNoor);

  // A filed return in the past, so the compliance score and history have something to show
  await db.query(
    `INSERT INTO filings (client_id, tax_type, period_label, period_start, period_end, due_date, status, amount_aed, fta_reference, filed_at)
     VALUES ($1,'VAT','Jun – Aug 2026','2026-06-01','2026-08-31','2026-09-28','filed',18450,'VAT201-SAMPLE-0001','2026-09-21'),
            ($1,'VAT','Mar – May 2026','2026-03-01','2026-05-31','2026-06-28','filed',16320,'VAT201-SAMPLE-0002','2026-06-24')
     ON CONFLICT DO NOTHING`, [alNoor]);

  for (const code of ['vat-return-filing', 'bookkeeping', 'einvoicing-readiness']) {
    await db.query('INSERT INTO client_services (client_id, service_code) VALUES ($1,$2) ON CONFLICT DO NOTHING', [alNoor, code]);
  }
  const hasReq = await db.one('SELECT id FROM document_requests WHERE client_id = $1', [alNoor]);
  if (!hasReq) {
    await db.query(
      `INSERT INTO document_requests (client_id, title, description, due_date, created_by)
       VALUES ($1,'Sales invoices Sep – Nov 2026','All tax invoices issued in the quarter (PDF or Excel).',$2,$3),
              ($1,'Bank statements Sep – Nov 2026','Statements for every business bank account.',$2,$3)`,
      [alNoor, addDays(today, 7), staff.id]);
    await db.query(
      `INSERT INTO service_requests (client_id, service_code, details, status, created_by, assigned_to)
       VALUES ($1,'inventory-audit','Year-end stock count for the Deira warehouse.','in_progress',$2,$3),
              ($4,'ct-registration','Need CT registration for our new branch.','new',NULL,NULL)`,
      [alNoor, admin.id, staff.id, marina]);
    await db.query(
      `INSERT INTO messages (client_id, sender_id, from_firm, body, created_at) VALUES
        ($1,$2,true,'Hello Omar, your VAT return for Sep – Nov 2026 is due on 28 December. Please upload your sales invoices and bank statements.', now() - interval '2 days'),
        ($1,$3,false,'Thanks Ravi, I will upload them this week.', now() - interval '1 day')`,
      [alNoor, staff.id, (await db.one("SELECT id FROM users WHERE email = 'client@example.com'")).id]);
    // Invoices: one paid, one open
    for (const [num, issue, due, status, sub] of [['TVC-SAMPLE-1', '2026-09-01', '2026-09-15', 'paid', 2500], ['TVC-SAMPLE-2', '2026-12-01', '2026-12-15', 'sent', 2500]]) {
      const inv = await db.one(
        `INSERT INTO invoices (number, client_id, issue_date, due_date, status, subtotal, vat_amount, total, paid_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8, CASE WHEN $5 = 'paid' THEN $4::date END) RETURNING id`,
        [num, alNoor, issue, due, status, sub, sub * 0.05, sub * 1.05]);
      await db.query(`INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total) VALUES ($1,'VAT return filing – quarterly',1,$2,$2)`, [inv.id, sub]);
    }
    await db.query(`INSERT INTO leads (name, phone, email, service, message) VALUES ('Khalid Rahman','+971 55 000 0009','khalid@example.com','Corporate Tax','Need help registering for Corporate Tax.')`);
  }
  // ---------- Partner programme sample ----------
  for (const id of ids) await ensureClientCode(id);
  let partner = await db.one(`SELECT id, referral_code FROM partners WHERE lower(email) = 'partner@example.com'`);
  if (!partner) {
    partner = await db.one(
      `INSERT INTO partners (company_name, contact_name, email, phone, emirate, partner_type, status, referral_code, approved_at, bank_name, account_name, iban)
       VALUES ('Gulf Gateway Business Setup','Hana Yusuf','partner@example.com','+971 50 000 0021','Dubai','business_setup','approved','PTR-GG24D', now() - interval '60 days',
               'Emirates NBD','Gulf Gateway Business Setup','AE070331234567890123456') RETURNING id, referral_code`);
    await user('partner@example.com', 'Demo-Partner-2026!', 'Hana Yusuf', 'partner');
    await db.query(`UPDATE users SET partner_id = $1 WHERE lower(email) = 'partner@example.com'`, [partner.id]);
    await db.query(`INSERT INTO partners (company_name, contact_name, email, phone, emirate, partner_type, how_they_refer)
                    VALUES ('Prime Corporate Services','Arjun Nair','arjun@example.com','+971 55 000 0031','Sharjah','agent','We help 20+ new companies set up each month and want a trusted tax partner.')
                    ON CONFLICT DO NOTHING`);
    const P = { type: 'partner', partner, code: partner.referral_code };
    // Marina Tech came through the partner and has paid an invoice → fee earned
    const r1 = await createReferral(P, { business_name: 'Marina Tech Solutions LLC', contact_name: 'Priya Shah', phone: '+971 50 000 0002', service: 'VAT', source: 'dashboard' });
    await linkClientToReferral(marina, r1.id);
    const inv = await db.one(
      `INSERT INTO invoices (number, client_id, issue_date, due_date, status, subtotal, vat_amount, total, paid_at)
       VALUES ('TVC-SAMPLE-3',$1,'2026-11-01','2026-11-15','paid',3000,150,3150,'2026-11-10') RETURNING id`, [marina]);
    await db.query(`INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total) VALUES ($1,'VAT registration and first return',1,3000,3000)`, [inv.id]);
    await onInvoicePaid(inv.id);
    await createReferral(P, { business_name: 'Sunrise Foodstuff Trading', contact_name: 'Ali Karim', phone: '+971 52 000 0041', service: 'Corporate Tax', source: 'dashboard' });
    await createReferral(P, { business_name: 'Bluewave Marine LLC', contact_name: 'Sofia Reyes', phone: '+971 56 000 0051', service: 'Accounting', source: 'link' });
    // Al Noor (the sample client) referred Desert Bloom Cafe → both get rewards once it pays
    const alNoorRow = await db.one('SELECT id, company_name, referral_code FROM clients WHERE id = $1', [alNoor]);
    const desert = ids[3];
    const r2 = await createReferral({ type: 'client', client: alNoorRow, code: alNoorRow.referral_code },
      { business_name: 'Desert Bloom Cafe', contact_name: 'Layla Hassan', phone: '+971 50 000 0004', service: 'VAT', source: 'dashboard' });
    await linkClientToReferral(desert, r2.id);
    const inv2 = await db.one(
      `INSERT INTO invoices (number, client_id, issue_date, due_date, status, subtotal, vat_amount, total, paid_at)
       VALUES ('TVC-SAMPLE-4',$1,'2026-11-20','2026-12-04','paid',1750,87.5,1837.5,'2026-11-28') RETURNING id`, [desert]);
    await db.query(`INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total) VALUES ($1,'VAT registration',1,2000,2000),($1,'Welcome discount – referred by an existing client',1,-250,-250)`, [inv2.id]);
    await db.query(`UPDATE client_credits SET status = 'applied', applied_invoice_id = $2 WHERE client_id = $1 AND kind = 'welcome_discount'`, [desert, inv2.id]);
    await onInvoicePaid(inv2.id);
    await createReferral({ type: 'client', client: alNoorRow, code: alNoorRow.referral_code },
      { business_name: 'Oasis Interiors', contact_name: 'Rami Saad', phone: '+971 54 000 0061', service: 'Accounting', source: 'dashboard' });
  }
  console.log('Sample data loaded.\n  Admin:  admin@example.com / Demo-Admin-2026!\n  Staff:  staff@example.com / Demo-Staff-2026!\n  Client: client@example.com / Demo-Client-2026!\n  Partner: partner@example.com / Demo-Partner-2026!');
  await db.pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
