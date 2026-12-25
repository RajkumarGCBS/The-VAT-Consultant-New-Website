-- The VAT Consultant – database schema (PostgreSQL 14+)
-- Safe to run more than once: every object is created only if missing.

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Clients (the businesses you look after)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clients (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name          text NOT NULL,
  trade_license         text,
  vat_trn               text,                     -- 15-digit VAT TRN
  ct_trn                text,                     -- Corporate Tax TRN
  emirate               text NOT NULL DEFAULT 'Dubai'
                        CHECK (emirate IN ('Dubai','Abu Dhabi','Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah')),
  free_zone             boolean NOT NULL DEFAULT false,
  contact_name          text,
  contact_email         text,
  contact_phone         text,
  vat_period            text NOT NULL DEFAULT 'quarterly' CHECK (vat_period IN ('monthly','quarterly','none')),
  vat_first_period_end  date,                     -- end date of any one VAT period, used to work out the cycle
  fy_end_month          smallint NOT NULL DEFAULT 12 CHECK (fy_end_month BETWEEN 1 AND 12),
  annual_revenue_aed    numeric(16,2),
  assigned_staff_id     uuid,
  status                text NOT NULL DEFAULT 'active' CHECK (status IN ('active','onboarding','paused','closed')),
  notes                 text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Users: admins, staff and client portal logins
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email           text NOT NULL,
  password_hash   text NOT NULL,
  name            text NOT NULL,
  role            text NOT NULL CHECK (role IN ('admin','staff','client','partner')),
  client_id       uuid REFERENCES clients(id) ON DELETE CASCADE,
  is_active       boolean NOT NULL DEFAULT true,
  must_change_pw  boolean NOT NULL DEFAULT false,
  token_version   integer NOT NULL DEFAULT 0,     -- bump to sign the user out everywhere
  last_login_at   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT client_users_have_client CHECK (role <> 'client' OR client_id IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email));

DO $$ BEGIN
  ALTER TABLE clients ADD CONSTRAINT clients_staff_fk
    FOREIGN KEY (assigned_staff_id) REFERENCES users(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- Service catalogue and which services each client has
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
  code         text PRIMARY KEY,
  category     text NOT NULL,
  name         text NOT NULL,
  description  text NOT NULL DEFAULT '',
  sort_order   integer NOT NULL DEFAULT 0,
  is_active    boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS client_services (
  client_id     uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_code  text NOT NULL REFERENCES services(code),
  started_on    date NOT NULL DEFAULT current_date,
  PRIMARY KEY (client_id, service_code)
);

CREATE TABLE IF NOT EXISTS service_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id     uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_code  text NOT NULL REFERENCES services(code),
  details       text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','waiting_client','done','cancelled')),
  created_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_to   uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS service_requests_client_idx ON service_requests (client_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Tax filings (VAT returns, Corporate Tax returns, Excise, ESR, e-invoicing)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS filings (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id       uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  tax_type        text NOT NULL CHECK (tax_type IN ('VAT','CT','EXCISE','ESR','EINVOICING','OTHER')),
  period_label    text NOT NULL,
  period_start    date,
  period_end      date,
  due_date        date NOT NULL,
  status          text NOT NULL DEFAULT 'not_started'
                  CHECK (status IN ('not_started','awaiting_docs','in_progress','review','filed','cancelled')),
  amount_aed      numeric(16,2),                  -- tax payable (+) or refundable (-)
  fta_reference   text,
  filed_at        timestamptz,
  assigned_to     uuid REFERENCES users(id) ON DELETE SET NULL,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, tax_type, period_end)
);
CREATE INDEX IF NOT EXISTS filings_due_idx ON filings (due_date) WHERE status NOT IN ('filed','cancelled');
CREATE INDEX IF NOT EXISTS filings_client_idx ON filings (client_id, due_date);

-- ---------------------------------------------------------------------------
-- Documents and document requests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_requests (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  filing_id    uuid REFERENCES filings(id) ON DELETE SET NULL,
  title        text NOT NULL,
  description  text NOT NULL DEFAULT '',
  due_date     date,
  status       text NOT NULL DEFAULT 'open' CHECK (status IN ('open','received','closed')),
  created_by   uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS document_requests_client_idx ON document_requests (client_id, status);

CREATE TABLE IF NOT EXISTS documents (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id       uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  request_id      uuid REFERENCES document_requests(id) ON DELETE SET NULL,
  filing_id       uuid REFERENCES filings(id) ON DELETE SET NULL,
  category        text NOT NULL DEFAULT 'General',
  original_name   text NOT NULL,
  stored_name     text NOT NULL UNIQUE,
  mime_type       text NOT NULL,
  size_bytes      integer NOT NULL,
  uploaded_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  shared_by_firm  boolean NOT NULL DEFAULT false,  -- true = file your team sent to the client
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documents_client_idx ON documents (client_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 1001;

CREATE TABLE IF NOT EXISTS invoices (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number       text NOT NULL UNIQUE,
  client_id    uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  issue_date   date NOT NULL DEFAULT current_date,
  due_date     date NOT NULL,
  status       text NOT NULL DEFAULT 'sent' CHECK (status IN ('draft','sent','paid','void')),
  subtotal     numeric(16,2) NOT NULL DEFAULT 0,
  vat_amount   numeric(16,2) NOT NULL DEFAULT 0,
  total        numeric(16,2) NOT NULL DEFAULT 0,
  paid_at      timestamptz,
  payment_ref  text,
  notes        text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS invoices_client_idx ON invoices (client_id, issue_date DESC);

CREATE TABLE IF NOT EXISTS invoice_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id   uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description  text NOT NULL,
  quantity     numeric(10,2) NOT NULL DEFAULT 1,
  unit_price   numeric(16,2) NOT NULL,
  line_total   numeric(16,2) NOT NULL
);

-- ---------------------------------------------------------------------------
-- Messages between a client and the firm (one thread per client)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id          uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  sender_id          uuid REFERENCES users(id) ON DELETE SET NULL,
  from_firm          boolean NOT NULL,
  body               text NOT NULL,
  read_at            timestamptz,                -- read by the other side
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_client_idx ON messages (client_id, created_at);

-- ---------------------------------------------------------------------------
-- Website enquiries (homepage callback form)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leads (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  phone       text NOT NULL,
  email       text,
  company     text,
  service     text,
  message     text,
  source      text NOT NULL DEFAULT 'website',
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','converted','closed')),
  ip          inet,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC);

-- ---------------------------------------------------------------------------
-- Audit log: who did what, and when
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id          bigserial PRIMARY KEY,
  user_id     uuid REFERENCES users(id) ON DELETE SET NULL,
  action      text NOT NULL,
  entity      text NOT NULL,
  entity_id   text,
  meta        jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip          inet,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log (created_at DESC);

-- ===========================================================================
-- Partner (agent) programme and customer refer-and-earn
-- ===========================================================================

-- Allow the 'partner' role on users
DO $$ BEGIN
  ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
  ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','staff','client','partner'));
EXCEPTION WHEN others THEN NULL; END $$;

-- Programme settings (amounts in AED). Edit them in the admin dashboard.
CREATE TABLE IF NOT EXISTS settings (
  key         text PRIMARY KEY,
  value       text NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
INSERT INTO settings (key, value) VALUES
  ('partner_commission_aed', '500'),
  ('referrer_credit_aed',    '250'),
  ('referee_discount_aed',   '250')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS partners (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name    text NOT NULL,
  contact_name    text NOT NULL,
  email           text NOT NULL,
  phone           text NOT NULL,
  emirate         text,
  partner_type    text NOT NULL DEFAULT 'agent' CHECK (partner_type IN ('agent','business_setup','accountant','bank','other')),
  trade_license   text,
  website         text,
  how_they_refer  text,                               -- from the application form
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  referral_code   text UNIQUE,                        -- set when approved
  commission_aed  numeric(12,2),                      -- optional override of the standard fee
  bank_name       text,
  account_name    text,
  iban            text,
  notes           text,
  approved_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS partners_email_key ON partners (lower(email));

ALTER TABLE users   ADD COLUMN IF NOT EXISTS partner_id uuid REFERENCES partners(id) ON DELETE CASCADE;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS referral_code text UNIQUE;           -- the client's own code to share
ALTER TABLE clients ADD COLUMN IF NOT EXISTS referred_by_partner_id uuid REFERENCES partners(id) ON DELETE SET NULL;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS referred_by_client_id  uuid REFERENCES clients(id)  ON DELETE SET NULL;
ALTER TABLE leads   ADD COLUMN IF NOT EXISTS referral_code text;

-- A business introduced by a partner or an existing client
CREATE TABLE IF NOT EXISTS referrals (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code                 text NOT NULL,
  partner_id           uuid REFERENCES partners(id) ON DELETE CASCADE,
  referrer_client_id   uuid REFERENCES clients(id)  ON DELETE CASCADE,
  business_name        text NOT NULL,
  contact_name         text NOT NULL,
  phone                text NOT NULL,
  email                text,
  service              text,
  notes                text,
  source               text NOT NULL DEFAULT 'dashboard' CHECK (source IN ('dashboard','link','admin')),
  status               text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','converted','lost')),
  client_id            uuid REFERENCES clients(id) ON DELETE SET NULL,  -- set when the business becomes a client
  lead_id              uuid REFERENCES leads(id)   ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT referral_has_one_referrer CHECK ((partner_id IS NULL) <> (referrer_client_id IS NULL))
);
CREATE INDEX IF NOT EXISTS referrals_partner_idx ON referrals (partner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS referrals_client_idx  ON referrals (referrer_client_id, created_at DESC);

-- Fixed fee owed to a partner for each client who pays a first invoice
CREATE TABLE IF NOT EXISTS partner_commissions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id    uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  client_id     uuid NOT NULL REFERENCES clients(id)  ON DELETE CASCADE,
  referral_id   uuid REFERENCES referrals(id) ON DELETE SET NULL,
  invoice_id    uuid REFERENCES invoices(id)  ON DELETE SET NULL,  -- the first paid invoice
  amount_aed    numeric(12,2) NOT NULL,
  status        text NOT NULL DEFAULT 'earned' CHECK (status IN ('earned','approved','paid','cancelled')),
  payout_ref    text,
  earned_at     timestamptz NOT NULL DEFAULT now(),
  paid_at       timestamptz,
  UNIQUE (partner_id, client_id)                                   -- one fee per client
);

-- Discounts and credits for clients (referral reward, welcome discount)
CREATE TABLE IF NOT EXISTS client_credits (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id           uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  amount_aed          numeric(12,2) NOT NULL CHECK (amount_aed > 0),
  kind                text NOT NULL CHECK (kind IN ('referral_reward','welcome_discount','manual')),
  description         text NOT NULL,
  referral_id         uuid REFERENCES referrals(id) ON DELETE SET NULL,
  status              text NOT NULL DEFAULT 'available' CHECK (status IN ('available','applied','void')),
  applied_invoice_id  uuid REFERENCES invoices(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, kind, referral_id)
);
CREATE INDEX IF NOT EXISTS client_credits_client_idx ON client_credits (client_id, status);

-- ===========================================================================
-- Website admin (/superadmin): blog, prices, site settings, WhatsApp numbers,
-- notes and visitor statistics
-- ===========================================================================

-- Which /superadmin sections a staff user may open (admins open everything).
-- NULL means the default staff set (see src/lib/permissions.js).
ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions text[];

-- Website enquiries: where they came from on the site
ALTER TABLE leads ADD COLUMN IF NOT EXISTS page      text;   -- page name, e.g. "VAT Registration"
ALTER TABLE leads ADD COLUMN IF NOT EXISTS page_url  text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS notes     text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS legacy_id text UNIQUE;  -- id in the old admin, e.g. "landing-999"

CREATE TABLE IF NOT EXISTS blog_categories (
  id          serial PRIMARY KEY,
  name        text NOT NULL,
  slug        text NOT NULL UNIQUE,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id            serial PRIMARY KEY,
  slug          text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text NOT NULL,
  seo_title     text,                 -- browser tab / Google title; the title is used when empty
  description   text,                 -- meta description
  excerpt       text,                 -- the short text on the blog cards
  html          text NOT NULL DEFAULT '',
  image         text,                 -- /assets/... path of the main picture
  topic         text NOT NULL DEFAULT 'VAT' CHECK (topic IN ('VAT','Corporate Tax','E-invoicing','Accounting & Audit','Tax guides')),
  status        text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  published_on  date NOT NULL DEFAULT current_date,
  views         integer NOT NULL DEFAULT 0,
  created_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS blog_posts_pub_idx ON blog_posts (status, published_on DESC, id DESC);
-- Added with the "New blog" form of the old admin: Google structured data and tags.
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS schema_code text;
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS blog_post_categories (
  post_id      integer NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
  category_id  integer NOT NULL REFERENCES blog_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, category_id)
);

-- Service prices shown on the website
CREATE TABLE IF NOT EXISTS products (
  id            serial PRIMARY KEY,
  title         text NOT NULL,
  description   text,
  price_aed     numeric(12,2),
  old_price_aed numeric(12,2),
  page          text,                 -- the website page it belongs to, e.g. /vat-audit
  image         text,
  is_active     boolean NOT NULL DEFAULT true,
  sort_order    integer NOT NULL DEFAULT 0,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Website details: phone numbers, email, address, social links, counters
CREATE TABLE IF NOT EXISTS site_settings (
  key         text PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  label       text NOT NULL,
  value       text NOT NULL DEFAULT '',
  grp         text NOT NULL DEFAULT 'General',
  sort_order  integer NOT NULL DEFAULT 0,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- The WhatsApp number the website's buttons use on each day of the week
CREATE TABLE IF NOT EXISTS whatsapp_numbers (
  day_of_week  text PRIMARY KEY CHECK (day_of_week IN ('monday','tuesday','wednesday','thursday','friday','saturday','sunday')),
  name         text NOT NULL DEFAULT '',
  number       text NOT NULL CHECK (number ~ '^[0-9]{8,15}$'),
  message      text NOT NULL DEFAULT '',
  is_active    boolean NOT NULL DEFAULT true,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- People who left their name and number before opening WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  phone       text NOT NULL,
  page        text,
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','closed')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Notes and events on the admin calendar
CREATE TABLE IF NOT EXISTS calendar_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  details     text,
  kind        text NOT NULL DEFAULT 'note' CHECK (kind IN ('note','event','task')),
  on_date     date NOT NULL,
  time_from   time,
  time_to     time,
  done        boolean NOT NULL DEFAULT false,
  created_by  uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS calendar_notes_date_idx ON calendar_notes (on_date);

-- One row per page view on the public website (no cookies; the visitor id is a
-- daily hash of IP and browser, so it cannot be linked across days)
CREATE TABLE IF NOT EXISTS page_views (
  id         bigserial PRIMARY KEY,
  at         timestamptz NOT NULL DEFAULT now(),
  path       text NOT NULL,
  referrer   text,                    -- host name of the site the visitor came from
  country    text,
  browser    text,
  os         text,
  device     text,
  visitor    text NOT NULL
);
CREATE INDEX IF NOT EXISTS page_views_at_idx ON page_views (at DESC);

-- Website settings in /superadmin (like "Website Settings" in the old admin).
-- Stored with the other settings; their group starts with "Website:" so the
-- Site settings page leaves them out. Contact values start from Site settings.
INSERT INTO site_settings (key, label, value, grp, sort_order) VALUES
  ('site_title', 'Website title', 'VAT Consultants in Dubai, UAE | VAT, Corporate Tax & Accounting | The VAT Consultant', 'Website: Website info', 1001),
  ('site_description', 'Meta description', 'FTA-approved VAT consultants in Dubai. VAT registration, VAT return filing, Corporate Tax, excise, accounting and ESR services across the UAE.', 'Website: Website info', 1002),
  ('site_keywords', 'Meta keywords', 'VAT consultants Dubai, VAT registration UAE, Corporate Tax UAE, VAT return filing, accounting Dubai', 'Website: Website info', 1003),
  ('site_url', 'Website URL', 'https://thevatconsultant.com', 'Website: Website info', 1004),
  ('contact_address', 'Address', coalesce((SELECT value FROM site_settings WHERE key = 'address'), ''), 'Website: Contacts', 1011),
  ('contact_phone', 'Phone', coalesce((SELECT value FROM site_settings WHERE key = 'telephone'), ''), 'Website: Contacts', 1012),
  ('contact_mobile', 'Mobile', coalesce((SELECT value FROM site_settings WHERE key = 'phone'), ''), 'Website: Contacts', 1013),
  ('contact_fax', 'Fax', '', 'Website: Contacts', 1014),
  ('contact_email', 'Email', coalesce((SELECT value FROM site_settings WHERE key = 'email'), ''), 'Website: Contacts', 1015),
  ('contact_hours', 'Working time', '', 'Website: Contacts', 1016),
  ('site_logo', 'Site logo', '/assets/img/logo.svg', 'Website: Logo & icon', 1021),
  ('site_favicon', 'Favicon', '/assets/img/favicon.png', 'Website: Logo & icon', 1022),
  ('notify_email', 'Website notification email', coalesce((SELECT value FROM site_settings WHERE key = 'email'), ''), 'Website: Notifications', 1031),
  ('notify_new_enquiries', 'Email me about new enquiries', 'yes', 'Website: Notifications', 1032),
  ('site_status', 'Website status', 'open', 'Website: Website status', 1041),
  ('site_close_message', 'Close message', 'Our website is being updated. Please call +971 4 393 1773 or WhatsApp us.', 'Website: Website status', 1042)
ON CONFLICT (key) DO NOTHING;

-- Sections that left /superadmin (client work is back in /portal/).
UPDATE users SET permissions = ARRAY(SELECT unnest(permissions) INTERSECT SELECT unnest(ARRAY['dashboard','leads','whatsapp','blog','products','settings','website','analytics','calendar']))
 WHERE permissions && ARRAY['clients','filings','requests','invoices','inbox','partners','audit'];
