// API tests. Needs a database with sample data: `npm run migrate && npm run seed && npm test`
// Runs against the real app on a random port.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { pool } = require('../src/db');

let server, base;
before(async () => {
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server.close(); await pool.end(); });

async function call(method, path, { body, cookie, header = true } = {}) {
  const headers = {};
  if (header) headers['X-Requested-With'] = 'tvc';
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}
const login = async (email, password, portal) => (await call('POST', '/auth/login', { body: { email, password, portal } })).cookie;

test('health check', async () => {
  const r = await call('GET', '/public/health');
  assert.equal(r.status, 200);
});

test('wrong password is rejected', async () => {
  const r = await call('POST', '/auth/login', { body: { email: 'client@example.com', password: 'nope', portal: 'client' } });
  assert.equal(r.status, 401);
});

test('requests without the app header are blocked (CSRF protection)', async () => {
  const r = await call('POST', '/auth/login', { body: { email: 'client@example.com', password: 'x' }, header: false });
  assert.equal(r.status, 403);
});

test('a client cannot use the team tab, and vice versa', async () => {
  assert.equal((await call('POST', '/auth/login', { body: { email: 'client@example.com', password: 'Demo-Client-2026!', portal: 'team' } })).status, 403);
  assert.equal((await call('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'Demo-Admin-2026!', portal: 'client' } })).status, 403);
});

test('client sees only their own data and cannot reach admin routes', async () => {
  const cookie = await login('client@example.com', 'Demo-Client-2026!', 'client');
  const ov = await call('GET', '/client/overview', { cookie });
  assert.equal(ov.status, 200);
  assert.equal(ov.json.client.company_name, 'Al Noor Trading LLC');
  assert.ok(ov.json.upcoming.every((f) => f.client_id === ov.json.client.id));
  assert.equal((await call('GET', '/admin/clients', { cookie })).status, 403);
});

test('client cannot download another client\'s document', async () => {
  const admin = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const { json } = await call('GET', '/admin/documents', { cookie: admin });
  const other = json.documents.find((d) => d.company_name !== 'Al Noor Trading LLC');
  if (!other) return; // nothing to check against in this dataset
  const client = await login('client@example.com', 'Demo-Client-2026!', 'client');
  const res = await fetch(`${base}/documents/${other.id}/download`, { headers: { Cookie: client } });
  assert.equal(res.status, 404);
});

test('admin dashboard and invoice totals', async () => {
  const cookie = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const d = await call('GET', '/admin/dashboard', { cookie });
  assert.equal(d.status, 200);
  assert.ok(d.json.kpi.active_clients >= 1);
  const { json: { clients } } = await call('GET', '/admin/clients', { cookie });
  const inv = await call('POST', '/admin/invoices', { cookie, body: { client_id: clients[0].id, status: 'draft', apply_credits: false, items: [{ description: 'Test', quantity: 2, unit_price: 100 }] } });
  assert.equal(inv.status, 201);
  assert.equal(inv.json.invoice.total, 210); // 200 + 5% VAT
  await call('PATCH', `/admin/invoices/${inv.json.invoice.id}`, { cookie, body: { status: 'void' } });
});

test('validation errors are friendly', async () => {
  const cookie = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const r = await call('POST', '/admin/clients', { cookie, body: { company_name: 'X', vat_trn: '123' } });
  assert.equal(r.status, 400);
  assert.match(r.json.error, /company_name|VAT TRN/);
});

test('website lead form', async () => {
  const ok = await call('POST', '/public/leads', { body: { name: 'Test Lead', phone: '+971 50 111 2222', service: 'VAT' } });
  assert.equal(ok.status, 201);
  const bad = await call('POST', '/public/leads', { body: { name: 'Bot', phone: '+971 50 111 2222', website: 'spam' } });
  assert.equal(bad.status, 400);
});

// ---------------------------------------------------------------- partner programme
test('partner application → approval → login → referral → fee on first paid invoice → payout', async () => {
  const email = `p${Date.now()}@example.com`;
  const apply = await call('POST', '/public/partner-applications', { body: { company_name: 'Test Setup Co', contact_name: 'Pat Partner', email, phone: '+971 50 123 0000', partner_type: 'business_setup' } });
  assert.equal(apply.status, 201);
  assert.equal((await call('POST', '/public/partner-applications', { body: { company_name: 'XY Co', contact_name: 'Pat', email, phone: '+971 50 123 0000' } })).status, 409);

  const admin = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const staff = await login('staff@example.com', 'Demo-Staff-2026!', 'team');
  const { json: { partners } } = await call('GET', '/admin/partners?status=pending', { cookie: admin });
  const p = partners.find((x) => x.email === email);
  assert.ok(p);
  assert.equal((await call('POST', `/admin/partners/${p.id}/approve`, { cookie: staff })).status, 403); // admins only
  const ap = await call('POST', `/admin/partners/${p.id}/approve`, { cookie: admin });
  assert.equal(ap.status, 200);
  assert.match(ap.json.referral_code, /^PTR-[A-Z2-9]{5}$/);

  const partner = await login(email, ap.json.temporary_password, 'partner');
  assert.ok(partner);
  assert.equal((await call('GET', '/client/overview', { cookie: partner })).status, 403);
  assert.equal((await call('GET', '/admin/partners', { cookie: partner })).status, 403);
  const ref = await call('POST', '/partner/referrals', { cookie: partner, body: { business_name: 'Referred Trading LLC', contact_name: 'Rita', phone: '+971 55 222 3333', service: 'VAT' } });
  assert.equal(ref.status, 201);
  assert.equal((await call('POST', '/partner/referrals', { cookie: partner, body: { business_name: 'Referred Trading LLC', contact_name: 'Rita', phone: '+971 55 222 3333' } })).status, 409);

  // the team turns the referral into a client and bills them
  const cl = await call('POST', '/admin/clients', { cookie: admin, body: { company_name: 'Referred Trading LLC', referral_id: ref.json.referral.id } });
  assert.equal(cl.status, 201);
  const inv = await call('POST', '/admin/invoices', { cookie: admin, body: { client_id: cl.json.client.id, items: [{ description: 'VAT registration', unit_price: 1000 }] } });
  assert.equal(inv.json.invoice.total, 1050); // partner referrals give the client no discount
  const paid = await call('PATCH', `/admin/invoices/${inv.json.invoice.id}`, { cookie: admin, body: { status: 'paid' } });
  assert.equal(paid.json.reward.commission.amount_aed, 500);

  const ov = await call('GET', '/partner/overview', { cookie: partner });
  assert.equal(ov.json.kpi.converted, 1);
  assert.equal(ov.json.kpi.to_be_paid, 500);
  // a second paid invoice does not earn a second fee
  const inv2 = await call('POST', '/admin/invoices', { cookie: admin, body: { client_id: cl.json.client.id, items: [{ description: 'Return', unit_price: 500 }] } });
  const paid2 = await call('PATCH', `/admin/invoices/${inv2.json.invoice.id}`, { cookie: admin, body: { status: 'paid' } });
  assert.equal(paid2.json.reward, null);

  const { json: { commissions } } = await call('GET', '/partner/commissions', { cookie: partner });
  assert.equal(commissions.length, 1);
  assert.equal((await call('PATCH', `/admin/commissions/${commissions[0].id}`, { cookie: admin, body: { status: 'paid', payout_ref: 'TT-1' } })).status, 200);
  assert.equal((await call('GET', '/partner/overview', { cookie: partner })).json.kpi.paid, 500);

  // suspended partners are signed out and cannot sign in
  await call('PATCH', `/admin/partners/${p.id}`, { cookie: admin, body: { status: 'suspended' } });
  assert.equal((await call('GET', '/partner/overview', { cookie: partner })).status, 401);
});

test('client refer & earn: friend gets discount, referrer gets credit after first payment', async () => {
  const client = await login('client@example.com', 'Demo-Client-2026!', 'client');
  const before = (await call('GET', '/client/referrals', { cookie: client })).json;
  assert.match(before.code, /^TVC-/);
  const r = await call('POST', '/client/referrals', { cookie: client, body: { business_name: `Friend Biz ${Date.now()}`, contact_name: 'Fred', phone: `+971 58 ${Date.now() % 10000000}` } });
  assert.equal(r.status, 201);

  const admin = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const cl = await call('POST', '/admin/clients', { cookie: admin, body: { company_name: r.json.referral.business_name, referral_id: r.json.referral.id } });
  const inv = await call('POST', '/admin/invoices', { cookie: admin, body: { client_id: cl.json.client.id, items: [{ description: 'Setup', unit_price: 1000 }] } });
  assert.equal(inv.json.invoice.total, 787.5); // (1000 − 250 welcome discount) + 5% VAT
  const paid = await call('PATCH', `/admin/invoices/${inv.json.invoice.id}`, { cookie: admin, body: { status: 'paid' } });
  assert.equal(paid.json.reward.credit.amount_aed, 250);

  const after = (await call('GET', '/client/referrals', { cookie: client })).json;
  assert.equal(after.available_aed, before.available_aed + 250);
});

test('referral links: visitors who use a code become tracked referrals', async () => {
  assert.equal((await call('GET', '/public/referral/PTR-GG24D')).json.valid, true);
  assert.equal((await call('GET', '/public/referral/NOT-REAL')).json.valid, false);
  const admin = await login('admin@example.com', 'Demo-Admin-2026!', 'team');
  const n0 = (await call('GET', '/admin/referrals', { cookie: admin })).json.referrals.length;
  await call('POST', '/public/leads', { body: { name: 'Link Visitor', phone: '+971 50 444 5555', ref: 'PTR-GG24D' } });
  const list = (await call('GET', '/admin/referrals', { cookie: admin })).json.referrals;
  assert.equal(list.length, n0 + 1);
  assert.equal(list.find((x) => x.contact_name === 'Link Visitor').source, 'link');
});
