// Email alerts to the team when someone sends an enquiry or a partner application.
// Uses the SMTP mailbox set in .env (SMTP_HOST etc.). Without SMTP_HOST nothing is sent,
// and enquiries are still saved; the alert is only a heads-up.
const nodemailer = require('nodemailer');
const config = require('../config');

let transport = null;
function getTransport() {
  const m = config.mail;
  if (!m.host || !m.to.length) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: m.host,
      port: m.port,
      secure: m.secure,
      auth: m.user ? { user: m.user, pass: m.pass } : undefined,
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });
  }
  return transport;
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Header-safe single line (no CR/LF), so a visitor cannot inject extra headers via the subject.
const line = (s, max = 80) => String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const dubaiTime = (d = new Date()) => d.toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' (Dubai)';
const waLink = (phone) => { const n = String(phone || '').replace(/\D/g, '').replace(/^00/, ''); return n.length >= 8 ? 'https://wa.me/' + (n.startsWith('0') ? '971' + n.slice(1) : n) : ''; };

// rows: [label, value, href?, multiline?]; empty values are left out. Only multiline rows keep line breaks.
function render(title, rows, adminPath) {
  const shown = rows.filter((r) => r[1] != null && String(r[1]).trim() !== '').map(([k, v, href, multi]) => [k, multi ? String(v).trim() : line(v, 300), href]);
  // Plain-text version: a link whose label is not the address itself (e.g. WhatsApp) shows the address.
  const text = [title, '', ...shown.map(([k, v, href]) => `${k}: ${href && /^https?:/.test(href) && href !== v ? href : v}`)];
  const admin = config.siteUrl ? config.siteUrl + adminPath : '';
  if (admin) text.push('', 'Open in the dashboard: ' + admin);
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#F6F5F2;font-family:Arial,Helvetica,sans-serif;color:#1C1C1A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden">
<tr><td style="background:#1C1C1A;padding:18px 24px;color:#F6DF4A;font-weight:bold;font-size:16px">The VAT Consultant</td></tr>
<tr><td style="padding:22px 24px 6px;font-size:19px;font-weight:bold">${esc(title)}</td></tr>
<tr><td style="padding:8px 24px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14.5px;line-height:1.5">
${shown.map(([k, v, href]) => `<tr><td style="padding:7px 12px 7px 0;color:#6B6763;white-space:nowrap;vertical-align:top;width:120px">${esc(k)}</td><td style="padding:7px 0;vertical-align:top;white-space:pre-wrap">${href ? `<a href="${esc(href)}" style="color:#1C1C1A">${esc(v)}</a>` : esc(v)}</td></tr>`).join('\n')}
</table></td></tr>
${admin ? `<tr><td style="padding:0 24px 24px"><a href="${esc(admin)}" style="display:inline-block;background:#F6DF4A;color:#1C1C1A;text-decoration:none;font-weight:bold;padding:11px 20px;border-radius:999px">Open in the dashboard</a></td></tr>` : ''}
</table></body></html>`;
  return { text: text.join('\n'), html };
}

async function send(subject, body, replyTo) {
  const t = getTransport();
  if (!t) return false;
  await t.sendMail({ from: config.mail.from, to: config.mail.to, replyTo: replyTo || undefined, subject: line(subject, 150), text: body.text, html: body.html });
  return true;
}

// Never throws and never delays the visitor's response: failures are only logged.
function fireAndForget(p) {
  p.catch((e) => console.error('[mail] alert not sent:', e && e.message ? e.message : e));
}

function leadAlert(lead) {
  const rows = [
    ['Name', lead.name],
    ['Phone', lead.phone, 'tel:' + String(lead.phone || '').replace(/[^\d+]/g, '')],
    ['WhatsApp', waLink(lead.phone) ? 'Chat on WhatsApp' : '', waLink(lead.phone)],
    ['Email', lead.email, lead.email ? 'mailto:' + lead.email : ''],
    ['Company', lead.company],
    ['Service', lead.service],
    ['Message', lead.message, '', true],
    ['Sent from', lead.page_url ? (config.siteUrl || '') + lead.page_url : ''],
    ['Referral code', lead.referral_code],
    ['Received', dubaiTime()],
  ];
  const subject = `New enquiry: ${line(lead.name, 60)}${lead.service ? ' – ' + line(lead.service, 60) : ''}`;
  fireAndForget(send(subject, render('New website enquiry', rows, '/superadmin/customer-data'), lead.email));
}

function partnerAlert(p) {
  const rows = [
    ['Company', p.company_name],
    ['Contact', p.contact_name],
    ['Phone', p.phone, 'tel:' + String(p.phone || '').replace(/[^\d+]/g, '')],
    ['Email', p.email, 'mailto:' + p.email],
    ['Partner type', p.partner_type],
    ['Emirate', p.emirate],
    ['Website', p.website],
    ['How they refer', p.how_they_refer, '', true],
    ['Received', dubaiTime()],
  ];
  fireAndForget(send(`New partner application: ${line(p.company_name, 80)}`, render('New partner application', rows, '/portal/'), p.email));
}

module.exports = { leadAlert, partnerAlert, _render: render };
