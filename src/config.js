// Central configuration, read once from environment variables (.env in development).
require('dotenv').config();

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return v;
}

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';

const config = {
  env,
  isProd,
  port: Number(process.env.PORT || 3000),
  databaseUrl: required('DATABASE_URL'),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: required('JWT_SECRET'),
  sessionHours: Number(process.env.SESSION_HOURS || 12),
  // Session cookies are HTTPS-only in production. Set COOKIE_SECURE=false only to try the app over plain http.
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
  uploadDir: process.env.UPLOAD_DIR || require('path').join(__dirname, '..', 'storage', 'uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 15),
  // Set to true when the app runs behind a proxy / load balancer (Nginx, Render, Railway…)
  trustProxy: process.env.TRUST_PROXY === 'true',
  // Public address of the website, used in referral links (e.g. https://thevatconsultant.com)
  siteUrl: (process.env.SITE_URL || '').replace(/\/+$/, ''),
  // Email alerts for new enquiries (see .env.example). Nothing is sent while SMTP_HOST is empty.
  mail: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : Number(process.env.SMTP_PORT || 465) === 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
    to: (process.env.LEAD_ALERT_TO || '').split(',').map((s) => s.trim()).filter(Boolean),
  },
  firm: {
    name: 'The VAT Consultant',
    whatsapp: process.env.FIRM_WHATSAPP || '971567019408',
    email: process.env.FIRM_EMAIL || 'info@thevatconsultant.com',
  },
};

if (isProd && config.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

module.exports = config;
