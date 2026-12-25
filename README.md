# The VAT Consultant – website, client portal and team dashboard

One Node.js app that serves:

| Address | What it is |
|---|---|
| `/` | The public homepage, built with **React** (header, services, live deadlines, news, call-back form, footer) |
| `/portal/` | Sign-in page, then the **client portal**, the **partner dashboard** or the **team dashboard**, depending on who signs in |
| `/partners` | "Become a partner" page with the application form |
| `/api/...` | The JSON API used by both |

Built with **Node.js 20+, Express and PostgreSQL**. The homepage is a **React** app in `client/` (Vite), pre-rendered to HTML at build time so search engines see the full page. The portal is still plain HTML, CSS and JavaScript.

---

## What each side can do

**Clients**
- Overview: next deadline, compliance score, documents still needed, unpaid invoices, tax filed per month, recent activity
- Filings and deadlines: every VAT, Corporate Tax and other return with its due date, status, amount and FTA reference
- Services: active services, their own requests, and a catalogue of 27 services to request
- Documents: upload what the firm asks for (drag and drop), upload anything else, download files the firm shares
- Invoices: list, open, print or save as PDF
- Messages: a direct thread with their consultant
- My account: change password

- **Refer & earn:** a personal referral code and link, WhatsApp sharing, a form to refer a business, the status of each referral, and the credits they have earned

**Partners (agents)**
- Apply on `/partners`; an admin approves the application, which creates their login and referral code (e.g. `PTR-H2X9C`)
- Overview: fee per client, earnings waiting and paid, referrals, conversion, earnings per month
- Refer a client from the dashboard, or share their link; visitors who arrive through the link and request a call back are linked to them automatically
- My referrals (status of each one), Earnings & payouts, Share & promote (ready-made WhatsApp, email and social messages), Bank & profile (IBAN for payouts)

**Team (staff and admins)**
- Dashboard: active clients, filings due in 30 days, overdue filings, filed this month, unpaid and overdue fees, open requests, next deadlines, latest uploads, new website leads, fees collected
- Clients: search, add and edit clients; per-client filings, documents, requests, invoices, portal logins and messages
  - Generate upcoming VAT and Corporate Tax filings automatically from the client's VAT cycle and financial year end
  - Request documents from a client (they get a message and see it on their Documents page)
  - Share files with a client
  - Create a portal login (shows a one-time temporary password; the client must change it at first sign-in)
- Filings: every return across all clients, filtered by overdue / due in 30 or 90 days, tax type and status
- Requests: board of service requests (New, In progress, Waiting for client, Done) with assignment, plus all document requests
- Documents, Billing (create invoices with 5% VAT, mark paid, void, print), Messages, Website leads
- Referrals: every business introduced by a partner or client; mark contacted or lost, or **Convert** to a new or existing client
- Partners: review and approve applications, set a fee for a single partner, suspend or reactivate, see each partner's referrals and fees; **Programme settings** for the three amounts below
- Partner payouts: approve fees, mark them paid with the bank transfer reference
- Team: add staff and admins, reset passwords, disable accounts (admins only)
- Audit log of sign-ins and important changes (admins only)

**Reward rules** (change the amounts under Partners → Programme settings)

| Who refers | What happens | Default |
|---|---|---|
| A partner | The partner earns a **fixed fee** when the referred business pays its **first** invoice (once per client) | AED 500 |
| A client | The new business gets a **discount** taken off its first invoice | AED 250 |
| A client | The referring client gets **credit** off their next invoice once the new business pays its first invoice | AED 250 |

Credits and discounts are deducted automatically, before VAT, when the next invoice is created. Voiding an invoice gives the credit back.

**Homepage**
- Login buttons go to `/portal/`
- A **Request a call back** form in the "Talk to our tax experts" section saves leads to the database; they appear on the dashboard and under Website leads
- Referral links (`/?ref=CODE`) are remembered for 30 days, sent with the call-back form, and added to WhatsApp messages; visitors referred by a client see a welcome-discount banner
- "Become a partner" links in the footer and phone menu

---

## Run it on your computer

You need **Node.js 20 or newer** and **PostgreSQL 14 or newer**.

```bash
npm install
npm run client:install        # React homepage dependencies
npm run build                 # builds the homepage into client/dist
cp .env.example .env          # then edit .env: DATABASE_URL and JWT_SECRET
# for local testing over http, also set NODE_ENV=development in .env
npm run migrate               # creates the tables and the service catalogue
npm run seed                  # optional: sample clients and logins to try it out
npm run dev                   # http://localhost:3000
```

Sample logins created by `npm run seed` (delete them before going live):

| Portal tab | Email | Password |
|---|---|---|
| Team / Admin | admin@example.com | Demo-Admin-2026! |
| Team / Admin | staff@example.com | Demo-Staff-2026! |
| Client | client@example.com | Demo-Client-2026! |
| Partner | partner@example.com | Demo-Partner-2026! |

Run the tests (needs the sample data): `npm test`

### Working on the homepage

```bash
npm run dev                   # the API and portal, on the port in .env
npm run client:dev            # the homepage with live reload: http://localhost:5173
```

The dev server sends `/api`, `/assets`, `/portal` and `/partners` to the Express server (`http://127.0.0.1:3100` by default; set `TVC_API` to change it). Run `npm run build` when you are done, because Express serves the built files in `client/dist`.

- Each homepage section is a component in `client/src/sections/` (Header, Hero, Services, Deadlines, News, Faq, Footer, …).
- Arabic: wrap new English text in `t("…")` and add the translation to `client/src/ar-dictionary.js`.
- Shared state (open service tab, consultation pop-up, referral code): `client/src/site.jsx`.
- Styles: `client/src/styles/`.

---

## Go live

### Option A – Docker (simplest on a VPS)

1. Create a file called `.env` next to `docker-compose.yml`:
   ```
   DB_PASSWORD=a-long-random-database-password
   JWT_SECRET=a-long-random-secret-of-at-least-32-characters
   ```
2. Start it:
   ```bash
   docker compose up -d --build
   docker compose exec app npm run create-admin -- you@thevatconsultant.com "Your Name"
   ```
   The second command prints a temporary password. Sign in at `/portal/` with the **Team / Admin** tab and choose a new password.
3. Put it behind HTTPS. Sign-in cookies only work over HTTPS in production. With Caddy, one line does it:
   ```
   thevatconsultant.com {
       reverse_proxy localhost:3000
   }
   ```
   With Nginx, proxy to `http://127.0.0.1:3000` and add a Let's Encrypt certificate.

### Option B – a Node host (Render, Railway, a cPanel Node app, etc.)

1. Create a PostgreSQL database and copy its connection string.
2. Set these environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `TRUST_PROXY=true`, `SITE_URL=https://thevatconsultant.com` (used in referral links), and `DATABASE_SSL=true` if the host requires SSL.
3. Build command `npm ci && npm run client:install && npm run build`, start command `npm run migrate && npm start`.
4. Run `npm run create-admin -- you@thevatconsultant.com "Your Name"` once from the host's shell.
5. Uploaded files are saved in `UPLOAD_DIR`. Use a persistent disk on hosts that wipe the file system on every deploy.

### Before launch checklist
- [ ] Strong `JWT_SECRET` (48+ random characters) and database password
- [ ] HTTPS working; `NODE_ENV=production`
- [ ] Sample data not loaded (or the sample users disabled under **Team** and the sample clients closed)
- [ ] Daily backups of the database **and** the uploads folder
- [ ] Check the homepage photos and hero video load from `https://thevatconsultant.com` (allowed in the security policy in `src/app.js`). If you move them, update `imgSrc` / `mediaSrc` there.

---

## How it is built

```
src/
  server.js            start-up and graceful shutdown
  app.js               security headers, routes, static files
  config.js            settings from environment variables
  db.js                PostgreSQL pool and helpers
  middleware/
    auth.js            sessions (JWT in an httpOnly cookie), roles, CSRF header check
    errors.js          friendly error messages
  lib/
    deadlines.js       UAE deadline rules (VAT 28 days after period end, CT 9 months after year end, Excise 15th)
    catalog.js         the 27 services
    queries.js         shared queries, compliance score, filing generator
    uploads.js         safe file uploads
    audit.js           audit log
    referrals.js       referral codes, reward rules, credits
  routes/
    auth.js            /api/auth      sign in/out, me, change password
    client.js          /api/client    client portal (always limited to the client's own company)
    partner.js         /api/partner   partner dashboard (always limited to the partner's own referrals)
    admin.js           /api/admin     team dashboard
    documents.js       /api/documents/:id/download
    public.js          /api/public    health check, homepage call-back form
db/schema.sql          all tables
scripts/               migrate, seed, create-admin
client/                React homepage (Vite)
  src/sections/        one component per homepage section
  src/components/      count-up numbers, tax calculator, referral banner
  src/hooks/           phone swipe rows, live clock
  src/lib/             deadline countdowns, lead form submit
  src/i18n.jsx         English / Arabic switch; ar-dictionary.js holds the translations
  scripts/prerender.js renders the homepage to HTML after the build
public/
  portal/              portal (index.html, app.css, app.js)
  assets/              fonts, logo, favicon
test/api.test.js       API tests
```

### Security in place
- Passwords hashed with bcrypt (cost 12); temporary passwords must be changed at first sign-in
- Sessions in an httpOnly, SameSite=Strict, HTTPS-only cookie; changing or resetting a password signs out every other session
- Every state-changing request must carry an `X-Requested-With: tvc` header, which blocks cross-site request forgery
- Sign-in limited to 10 attempts per 15 minutes; the call-back form to 5 per hour, plus a hidden honeypot field
- Every client query is filtered by the signed-in client's company; downloads are checked the same way
- Uploads: PDF, images, Excel, CSV and Word only, 15 MB each, stored under random names outside the public folder, always downloaded as attachments
- Content Security Policy, HSTS and other headers through Helmet; no page allows inline scripts
- All SQL uses parameters; all input is validated with Zod
- Audit log of sign-ins, failed sign-ins, uploads, downloads and changes to clients, filings and invoices

### Not included yet (good next steps)
- **Email notifications** (new message, document request, deadline reminders). Add an email provider such as Amazon SES, Postmark or Microsoft 365 SMTP and send from the routes that create messages and requests.
- **Online card payments** for invoices (for example Stripe, Network International or Telr payment links)
- **Password reset by email** (today the team resets passwords from the dashboard)
- **Editing the news section from the dashboard** (the homepage news is still written in `client/src/sections/News.jsx`)
- **AI features** (left out on purpose; can be added later with an Anthropic API key)
- **WhatsApp Business API** messages

Due dates follow the FTA's general rules. When a date falls on a weekend or a UAE public holiday, change it by hand in the filing's **Update** window.
