/* The VAT Consultant – client portal and team dashboard.
 * Plain JavaScript, no build step. Talks to the Express API under /api.
 * All text from the server is escaped with esc() before it goes into the page. */
(function () {
  'use strict';

  // ------------------------------------------------------------------ helpers
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = (iso) => { if (!iso) return '—'; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${+d} ${MONTHS[+m - 1]} ${y}`; };
  const fmtDateTime = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }) : '—';
  const aed = (n) => n == null ? '—' : 'AED ' + Number(n).toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const aed0 = (n) => 'AED ' + Math.round(Number(n || 0)).toLocaleString('en-AE');
  const size = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const initials = (n) => String(n || '?').split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());
  const TAX = { VAT: 'VAT', CT: 'Corporate Tax', EXCISE: 'Excise', ESR: 'ESR', EINVOICING: 'E-invoicing', OTHER: 'Other' };
  const FSTATUS = { not_started: 'Not started', awaiting_docs: 'Awaiting documents', in_progress: 'In progress', review: 'In review', filed: 'Filed', cancelled: 'Cancelled' };
  const RSTATUS = { new: 'New', in_progress: 'In progress', waiting_client: 'Waiting for client', done: 'Done', cancelled: 'Cancelled' };

  let ME = null;

  async function api(method, url, body) {
    const opts = { method, headers: { 'X-Requested-With': 'tvc' }, credentials: 'same-origin' };
    if (body instanceof FormData) opts.body = body;
    else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    const res = await fetch('/api' + url, opts);
    let data = {};
    try { data = await res.json(); } catch (_) { /* empty body */ }
    if (res.status === 401 && !url.startsWith('/auth/')) { ME = null; showLogin(); throw new Error('Please sign in again.'); }
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hide');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hide'), 3200);
  }

  function filingTag(f) {
    if (f.status === 'filed') return '<span class="tag t-ok">Filed</span>';
    if (f.overdue) return '<span class="tag t-bad">Overdue</span>';
    if (f.days_left != null && f.days_left <= 14) return `<span class="tag t-warn">${esc(FSTATUS[f.status])} · ${f.days_left}d left</span>`;
    return `<span class="tag t-mute">${esc(FSTATUS[f.status])}</span>`;
  }
  function invTag(i) {
    if (i.status === 'paid') return '<span class="tag t-ok">Paid</span>';
    if (i.status === 'void') return '<span class="tag t-mute">Void</span>';
    if (i.status === 'draft') return '<span class="tag t-mute">Draft</span>';
    return i.overdue ? '<span class="tag t-bad">Overdue</span>' : '<span class="tag t-warn">Unpaid</span>';
  }
  const reqTag = (s) => `<span class="tag ${s === 'done' ? 't-ok' : s === 'new' ? 't-info' : s === 'cancelled' ? 't-mute' : 't-warn'}">${esc(RSTATUS[s] || s)}</span>`;
  const empty = (msg) => `<div class="empty">${esc(msg)}</div>`;

  function header(title, sub, right = '') {
    const role = ME.role === 'client' ? (ME.company_name || 'Client') : ME.role === 'partner' ? `Partner · ${ME.company_name || ''}` : (ME.role === 'admin' ? 'Admin' : 'Tax team');
    return `<div class="top"><div style="display:flex;gap:12px;align-items:flex-start">
        <button class="btn o sm burger" type="button" data-action="menu" aria-label="Open menu">☰</button>
        <div><h1 style="font-size:clamp(26px,3vw,34px);font-weight:700">${esc(title)}</h1>${sub ? `<p style="margin:4px 0 0;color:var(--muted)">${esc(sub)}</p>` : ''}</div></div>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">${right}
        <div class="who"><div class="av">${esc(initials(ME.name))}</div><div><div style="font-weight:600;font-size:14px">${esc(ME.name)}</div><div style="font-size:12px;color:var(--muted)">${esc(role)}</div></div></div></div></div>`;
  }

  // ------------------------------------------------------------------ modal
  function modal(title, bodyHtml, { submit = 'Save', wide = false, onSubmit } = {}) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdT">
      <form class="card form" style="${wide ? 'max-width:760px' : ''}" novalidate>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 id="mdT" style="font-size:22px">${esc(title)}</h2>
        <button type="button" class="btn o sm" data-close aria-label="Close">✕</button></div>
        ${bodyHtml}
        <p class="err" hidden></p>
        ${onSubmit ? `<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn o" data-close>Cancel</button><button class="btn y" type="submit">${esc(submit)}</button></div>` : ''}
      </form></div>`;
    const form = $('form', root), err = $('.err', root);
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    $$('[data-close]', root).forEach((b) => b.addEventListener('click', close));
    $('.modal', root).addEventListener('click', (e) => { if (e.target.classList.contains('modal')) close(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!onSubmit) return;
      const btn = $('button[type=submit]', form); btn.disabled = true; err.hidden = true;
      try { await onSubmit(form, close); } catch (x) { err.textContent = x.message; err.hidden = false; } finally { btn.disabled = false; }
    });
    const first = $('input,select,textarea', form); if (first) first.focus();
    return { form, close };
  }
  const val = (form, name) => { const el = form.elements[name]; return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : undefined; };
  function showResult(title, html) { modal(title, html); }

  // ------------------------------------------------------------------ navigation
  const ICON = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6 6 0 0 0-3-5.2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a2 2 0 0 1-2.8-2.8L12 5"/><path d="M21 12 17 8l-5 1M3 12l4-4 5 1M3 12l6 6"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14" r="1.3"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

  const NAV = {
    client: [['overview', 'Overview', 'home'], ['filings', 'Filings & deadlines', 'file'], ['services', 'Services', 'grid'],
      ['documents', 'Documents', 'folder'], ['invoices', 'Invoices', 'receipt'], ['messages', 'Messages', 'chat'], ['refer', 'Refer & earn', 'gift']],
    partner: [['overview', 'Overview', 'home'], ['referrals', 'My referrals', 'users'], ['earnings', 'Earnings & payouts', 'wallet'], ['kit', 'Share & promote', 'gift'], ['profile', 'Bank & profile', 'cog']],
    team: [['dashboard', 'Dashboard', 'home'], ['clients', 'Clients', 'users'], ['filings', 'Filings', 'file'],
      ['requests', 'Requests', 'inbox'], ['documents', 'Documents', 'folder'], ['billing', 'Billing', 'receipt'],
      ['messages', 'Messages', 'chat'], ['leads', 'Website leads', 'star'], ['referrals', 'Referrals', 'gift'], ['partners', 'Partners', 'handshake'], ['payouts', 'Partner payouts', 'wallet'], ['team', 'Team', 'shield']],
  };
  const navFor = () => {
    const items = ME.role === 'client' ? NAV.client : ME.role === 'partner' ? NAV.partner : NAV.team.slice();
    if (ME.role === 'admin') items.push(['audit', 'Audit log', 'list']);
    return items;
  };

  function renderNav(active) {
    $('#nav').innerHTML = navFor().map(([k, label, icon]) =>
      `<a href="#${k}" ${k === active ? 'aria-current="page"' : ''}>${ic(icon)}<span>${esc(label)}</span><span class="cnt hide" data-cnt="${k}"></span></a>`).join('');
  }
  function setCount(key, n) { const el = $(`[data-cnt="${key}"]`); if (el) { el.textContent = n; el.classList.toggle('hide', !n); } }

  function showLogin() {
    $('#boot').classList.add('hide'); $('#app').classList.add('hide'); $('#login').classList.remove('hide');
    $('#modalRoot').innerHTML = '';
  }

  async function route() {
    if (!ME) return showLogin();
    $('#login').classList.add('hide'); $('#boot').classList.add('hide'); $('#app').classList.remove('hide');
    $('#side').classList.remove('open');
    let [page, param] = location.hash.replace(/^#/, '').split('/');
    const pages = ME.role === 'client' ? CLIENT : ME.role === 'partner' ? PARTNER : TEAM;
    if (ME.must_change_pw && page !== 'account') { location.hash = '#account'; return; }
    if (page !== 'account' && !pages[page]) page = ME.role === 'team' || ME.role === 'admin' || ME.role === 'staff' ? 'dashboard' : 'overview';
    renderNav(page);
    const main = $('#main');
    main.innerHTML = '<div class="empty">Loading…</div>';
    try {
      await (page === 'account' ? accountPage(main) : pages[page](main, param));
    } catch (e) {
      main.innerHTML = header('Something went wrong', '') + `<div class="card"><p class="err">${esc(e.message)}</p><button class="btn o sm" data-action="reload" style="margin-top:12px">Try again</button></div>`;
    }
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ sign in / out
  let portal = 'client';
  if (/partner/.test(location.hash + location.search)) { portal = 'partner'; $$('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.portal === 'partner'))); }
  $$('.seg button').forEach((b) => b.addEventListener('click', () => {
    portal = b.dataset.portal;
    $$('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $('#lgForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#lgErr'); err.hidden = true;
    const btn = $('button[type=submit]', e.target); btn.disabled = true;
    try {
      const { user } = await api('POST', '/auth/login', { email: $('#lgEmail').value.trim(), password: $('#lgPass').value, portal });
      ME = user; $('#lgPass').value = '';
      location.hash = ['admin', 'staff'].includes(ME.role) ? '#dashboard' : '#overview';
      route();
    } catch (x) { err.textContent = x.message; err.hidden = false; } finally { btn.disabled = false; }
  });

  document.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'logout') { await api('POST', '/auth/logout').catch(() => {}); ME = null; location.hash = ''; showLogin(); }
    if (act === 'menu') $('#side').classList.toggle('open');
    if (act === 'reload') route();
  });
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------------ account (both roles)
  async function accountPage(main) {
    main.innerHTML = header('My account', ME.email) + `
      ${ME.must_change_pw ? '<div class="banner"><b>Please choose a new password</b> before you continue. Your current one was a temporary password.</div>' : ''}
      <div class="card" style="max-width:520px"><form class="form" id="pwForm" novalidate>
        <h2 style="font-size:20px">Change password</h2>
        <label>Current password<input name="current_password" type="password" autocomplete="current-password" required></label>
        <label>New password <small>At least 10 characters</small><input name="new_password" type="password" autocomplete="new-password" minlength="10" required></label>
        <label>Repeat new password<input name="repeat" type="password" autocomplete="new-password" required></label>
        <p class="err" hidden></p>
        <div><button class="btn y" type="submit">Update password</button></div>
      </form></div>`;
    const f = $('#pwForm');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('.err', f); err.hidden = true;
      if (val(f, 'new_password') !== f.elements.repeat.value.trim()) { err.textContent = 'The new passwords do not match.'; err.hidden = false; return; }
      try {
        await api('POST', '/auth/change-password', { current_password: f.elements.current_password.value, new_password: f.elements.new_password.value });
        ME.must_change_pw = false; toast('Password updated.'); f.reset();
        location.hash = ['admin', 'staff'].includes(ME.role) ? '#dashboard' : '#overview';
      } catch (x) { err.textContent = x.message; err.hidden = false; }
    });
  }

  // ==================================================================
  // CLIENT PORTAL
  // ==================================================================
  const CLIENT = {};

  CLIENT.overview = async (main) => {
    const d = await api('GET', '/client/overview');
    setCount('messages', d.unread_messages);
    const next = d.upcoming[0];
    const sc = d.compliance.score;
    const months = [];
    { const now = new Date(); for (let i = 11; i >= 0; i--) { const t = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`); } }
    const byMonth = Object.fromEntries(months.map((m) => [m, 0]));
    d.tax_by_month.forEach((r) => { if (byMonth[r.month] != null) byMonth[r.month] += Number(r.amount); });
    const maxM = Math.max(1, ...Object.values(byMonth));
    main.innerHTML = header(`Welcome, ${ME.name.split(' ')[0]}`, d.client.company_name) + `
      <div class="kpis">
        <div class="card kpi"><span class="lab">Next deadline</span><b>${next ? (next.overdue ? 'Overdue' : `${next.days_left} days`) : '—'}</b><span style="font-size:13px;color:var(--muted)">${next ? `${esc(TAX[next.tax_type])} · ${esc(next.period_label)} · due ${fmtDate(next.due_date)}` : 'Nothing due'}</span></div>
        <div class="card kpi"><span class="lab">Documents we need</span><b>${d.open_requests.length}</b><span style="font-size:13px;color:var(--muted)">${d.open_requests.length ? 'Upload them under Documents' : 'All received, thank you'}</span></div>
        <div class="card kpi"><span class="lab">Unpaid invoices</span><b>${aed0(d.unpaid_total)}</b><span style="font-size:13px;color:var(--muted)">${d.unpaid_invoices.length} invoice${d.unpaid_invoices.length === 1 ? '' : 's'}</span></div>
        <div class="card kpi"><span class="lab">New messages</span><b>${d.unread_messages}</b><a href="#messages" style="font-size:13px">Open messages</a></div>
      </div>
      <div class="grid2">
        <div class="card" style="display:flex;flex-direction:column;gap:14px">
          <div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:20px">Upcoming filings</h2><a href="#filings" style="font-size:14px">See all</a></div>
          ${d.upcoming.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Return</th><th>Period</th><th>Due</th><th>Status</th></tr></thead><tbody>
            ${d.upcoming.map((f) => `<tr><td data-l="Return">${esc(TAX[f.tax_type])}</td><td data-l="Period">${esc(f.period_label)}</td><td data-l="Due">${fmtDate(f.due_date)}</td><td data-l="Status">${filingTag(f)}</td></tr>`).join('')}
          </tbody></table></div>` : empty('No upcoming filings.')}
        </div>
        <div class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
          <div class="ring" style="--p:${sc}" role="img" aria-label="Compliance score ${sc} out of 100"><b>${sc}</b></div>
          <div style="flex:1 1 180px"><h2 style="font-size:20px">Compliance score</h2>
            <p style="margin:6px 0 0;color:var(--muted);font-size:14px">${d.compliance.due_total ? `${d.compliance.on_time} of ${d.compliance.due_total} returns in the last 12 months were filed on time.` : 'Your score builds up as returns are filed.'}${d.compliance.overdue ? ` ${d.compliance.overdue} return${d.compliance.overdue > 1 ? 's are' : ' is'} overdue.` : ''}</p></div>
        </div>
      </div>
      <div class="grid2">
        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h2 style="font-size:20px">To do</h2>
          ${d.open_requests.length || d.unpaid_invoices.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">
            ${d.open_requests.map((r) => `<li style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span><b>Upload:</b> ${esc(r.title)}${r.due_date ? ` <span style="color:var(--muted);font-size:13px">by ${fmtDate(r.due_date)}</span>` : ''}</span><a class="btn y sm" href="#documents">Upload</a></li>`).join('')}
            ${d.unpaid_invoices.map((i) => `<li style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span><b>Pay:</b> invoice ${esc(i.number)} · ${aed(i.total)} ${i.overdue ? '<span class="tag t-bad">Overdue</span>' : ''}</span><a class="btn o sm" href="#invoices">View</a></li>`).join('')}
          </ul>` : empty('Nothing to do right now.')}
        </div>
        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h2 style="font-size:20px">Tax filed, last 12 months</h2>
          <div class="vbars" style="display:grid;grid-template-columns:repeat(12,1fr);gap:6px;align-items:end;height:140px">
            ${months.map((m) => `<div title="${esc(m)}: ${aed0(byMonth[m])}" style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%">
              <span style="width:100%;border-radius:6px 6px 2px 2px;background:${byMonth[m] ? 'var(--y)' : '#EFEDE8'};height:${Math.max(4, (byMonth[m] / maxM) * 110)}px"></span>
              <small style="font-size:10px;color:var(--muted)">${MONTHS[+m.slice(5) - 1][0]}</small></div>`).join('')}
          </div>
          <p class="sample" style="margin:0">From returns marked as filed, by month filed.</p>
        </div>
      </div>
      <div class="card"><h2 style="font-size:20px;margin-bottom:10px">Recent activity</h2>
        ${d.activity.length ? `<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:14px">${d.activity.map((a) => `<li>${esc(a.text)} <span style="color:var(--muted)">· ${fmtDateTime(a.at)}</span></li>`).join('')}</ul>` : empty('No activity yet.')}
      </div>`;
  };

  CLIENT.filings = async (main) => {
    const { filings } = await api('GET', '/client/filings');
    main.innerHTML = header('Filings & deadlines', 'Every return we prepare for you, with its due date and status.') + `
      <div class="card scroll">${filings.length ? `<table class="stack"><thead><tr><th>Return</th><th>Period</th><th>Due date</th><th>Status</th><th class="num">Amount</th><th>FTA reference</th></tr></thead><tbody>
        ${filings.map((f) => `<tr><td data-l="Return"><b>${esc(TAX[f.tax_type])}</b></td><td data-l="Period">${esc(f.period_label)}</td><td data-l="Due date">${fmtDate(f.due_date)}</td>
          <td data-l="Status">${filingTag(f)}</td><td class="num" data-l="Amount">${f.amount_aed != null ? aed(f.amount_aed) : '—'}</td><td data-l="Reference">${esc(f.fta_reference || '—')}</td></tr>`).join('')}
      </tbody></table>` : empty('No filings yet. We will add them once your registration is set up.')}</div>
      <p class="sample">VAT returns are due 28 days after each tax period ends. Corporate Tax returns are due 9 months after your financial year ends. If a date falls on a weekend or public holiday, the FTA moves it to the next working day.</p>`;
  };

  let svcCat = 'All';
  CLIENT.services = async (main) => {
    const d = await api('GET', '/client/services');
    const cats = ['All', ...new Set(d.catalog.map((s) => s.category))];
    const mineCodes = new Set(d.mine.map((m) => m.code));
    const draw = () => {
      const list = d.catalog.filter((s) => svcCat === 'All' || s.category === svcCat);
      main.innerHTML = header('Services', 'Your active services, your requests, and everything else we can do for you.') + `
        <div class="grid2">
          <div class="card"><h2 style="font-size:20px;margin-bottom:12px">Your active services</h2>
            ${d.mine.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">${d.mine.map((m) => `<li style="display:flex;justify-content:space-between;gap:10px"><span><b>${esc(m.name)}</b><br><small style="color:var(--muted)">${esc(m.category)}</small></span><span class="tag t-ok">Active</span></li>`).join('')}</ul>` : empty('No active services yet.')}
          </div>
          <div class="card"><h2 style="font-size:20px;margin-bottom:12px">Your requests</h2>
            ${d.requests.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">${d.requests.map((r) => `<li style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span><b>${esc(r.service_name)}</b><br><small style="color:var(--muted)">Requested ${fmtDate(r.created_at)}</small></span><span style="display:flex;gap:6px;align-items:center">${reqTag(r.status)}${r.status === 'new' ? `<button class="linkbtn" data-cancel="${esc(r.id)}">Cancel</button>` : ''}</span></li>`).join('')}</ul>` : empty('You have not requested anything yet.')}
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2 style="font-size:20px">Request a service</h2>
          <div class="pill-s" role="group" aria-label="Category">${cats.map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === svcCat}">${esc(c)}</button>`).join('')}</div></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:14px">
          ${list.map((s) => `<div class="card" style="display:flex;flex-direction:column;gap:8px"><span class="lab">${esc(s.category)}</span><h3 style="font-size:17px">${esc(s.name)}</h3>
            <p style="margin:0;font-size:14px;color:var(--muted);flex:1">${esc(s.description)}</p>
            ${mineCodes.has(s.code) ? '<span class="tag t-ok" style="align-self:flex-start">Active</span>' : `<button class="btn o sm" style="align-self:flex-start" data-req="${esc(s.code)}" data-name="${esc(s.name)}">Request</button>`}</div>`).join('')}
        </div>`;
      $$('[data-cat]', main).forEach((b) => b.addEventListener('click', () => { svcCat = b.dataset.cat; draw(); }));
      $$('[data-req]', main).forEach((b) => b.addEventListener('click', () => modal(`Request ${b.dataset.name}`,
        `<label>Anything we should know? <small>Optional</small><textarea name="details" maxlength="2000" placeholder="For example: deadline, number of entities, current software"></textarea></label>`,
        { submit: 'Send request', onSubmit: async (f, close) => { await api('POST', '/client/service-requests', { service_code: b.dataset.req, details: val(f, 'details') }); close(); toast('Request sent. Your consultant will be in touch.'); route(); } })));
      $$('[data-cancel]', main).forEach((b) => b.addEventListener('click', async () => {
        try { await api('POST', `/client/service-requests/${b.dataset.cancel}/cancel`); toast('Request cancelled.'); route(); } catch (x) { toast(x.message); }
      }));
    };
    draw();
  };

  function uploader(onFiles) {
    return `<div class="drop-zone" tabindex="0" role="button" aria-label="Choose files to upload">
      <b>Drop files here or click to choose</b><br><small>PDF, images, Excel, CSV or Word · up to 15 MB each</small>
      <input type="file" multiple hidden accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx,.doc,.docx"></div>`;
  }
  function wireUploader(root, send) {
    const zone = $('.drop-zone', root), input = $('input[type=file]', zone);
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files.length) send(e.dataTransfer.files); });
    input.addEventListener('change', () => { if (input.files.length) send(input.files); input.value = ''; });
  }

  CLIENT.documents = async (main) => {
    const d = await api('GET', '/client/documents');
    const open = d.requests.filter((r) => r.status === 'open');
    main.innerHTML = header('Documents', 'Upload what we ask for, and download files we share with you.') + `
      ${open.length ? `<div class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="font-size:20px">We need from you</h2>
        ${open.map((r) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:12px">
          <div><b>${esc(r.title)}</b>${r.due_date ? ` <span class="tag ${r.due_date < todayISO() ? 't-bad' : 't-warn'}">by ${fmtDate(r.due_date)}</span>` : ''}<br><small style="color:var(--muted)">${esc(r.description)}</small></div>
          <button class="btn y sm" data-upload-for="${esc(r.id)}" data-title="${esc(r.title)}">Upload</button></div>`).join('')}</div>` : ''}
      <div class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="font-size:20px">Upload other files</h2>
        <div id="upGeneral">${uploader()}</div></div>
      <div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">All files</h2>
        ${d.documents.length ? `<table class="stack"><thead><tr><th>File</th><th>Category</th><th>From</th><th>Date</th><th class="num">Size</th><th></th></tr></thead><tbody>
          ${d.documents.map((x) => `<tr><td data-l="File">${esc(x.original_name)}</td><td data-l="Category">${esc(x.category)}${x.period_label ? ` · ${esc(x.period_label)}` : ''}</td>
          <td data-l="From">${x.shared_by_firm ? '<span class="tag t-info">Your consultant</span>' : 'You'}</td><td data-l="Date">${fmtDate(x.created_at)}</td><td class="num" data-l="Size">${size(x.size_bytes)}</td>
          <td><a class="btn o sm" href="/api/documents/${esc(x.id)}/download">Download</a></td></tr>`).join('')}
        </tbody></table>` : empty('No files yet.')}</div>`;
    const send = async (files, requestId) => {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      if (requestId) fd.append('request_id', requestId);
      toast('Uploading…');
      try { const r = await api('POST', '/client/documents', fd); toast(`${r.documents.length} file${r.documents.length > 1 ? 's' : ''} uploaded. Thank you.`); route(); } catch (x) { toast(x.message); }
    };
    wireUploader($('#upGeneral'), (files) => send(files));
    $$('[data-upload-for]', main).forEach((b) => b.addEventListener('click', () => {
      const m = modal(`Upload: ${b.dataset.title}`, `<div id="upReq">${uploader()}</div>`);
      wireUploader($('#upReq', m.form), (files) => { m.close(); send(files, b.dataset.uploadFor); });
    }));
  };

  CLIENT.invoices = async (main, id) => {
    if (id) return invoiceView(main, `/client/invoices/${encodeURIComponent(id)}`, '#invoices');
    const { invoices } = await api('GET', '/client/invoices');
    main.innerHTML = header('Invoices', 'Fees for our services. Contact us for bank transfer details or a payment link.') + `
      <div class="card scroll">${invoices.length ? `<table class="stack"><thead><tr><th>Invoice</th><th>Issued</th><th>Due</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>
        ${invoices.map((i) => `<tr><td data-l="Invoice"><b>${esc(i.number)}</b></td><td data-l="Issued">${fmtDate(i.issue_date)}</td><td data-l="Due">${fmtDate(i.due_date)}</td><td class="num" data-l="Total">${aed(i.total)}</td><td data-l="Status">${invTag(i)}</td><td><a class="btn o sm" href="#invoices/${esc(i.id)}">View</a></td></tr>`).join('')}
      </tbody></table>` : empty('No invoices yet.')}</div>`;
  };

  async function invoiceView(main, url, back) {
    const { invoice: i, items } = await api('GET', url);
    main.innerHTML = header(`Invoice ${i.number}`, i.company_name || '', `<a class="btn o sm noprint" href="${back}">Back</a><button class="btn y sm noprint" data-action="print">Print / save PDF</button>`) + `
      <div class="card inv-sheet" style="display:flex;flex-direction:column;gap:18px">
        <div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap">
          <div><img src="/assets/img/logo.svg?v=2" alt="The VAT Consultant" style="height:64px"><p style="margin:8px 0 0;font-size:13px;color:var(--muted)">Office 413, Hamsah-A Building, Al Karama, Dubai<br>info@thevatconsultant.com · +971 4 393 1773</p></div>
          <div style="text-align:right"><div class="lab">Tax invoice</div><b style="font-size:20px">${esc(i.number)}</b><br><small>Issued ${fmtDate(i.issue_date)} · Due ${fmtDate(i.due_date)}</small><br>${invTag(i)}</div>
        </div>
        <table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead><tbody>
          ${items.map((l) => `<tr><td>${esc(l.description)}</td><td class="num">${l.quantity}</td><td class="num">${aed(l.unit_price)}</td><td class="num">${aed(l.line_total)}</td></tr>`).join('')}
          <tr><td colspan="3" class="num">Subtotal</td><td class="num">${aed(i.subtotal)}</td></tr>
          <tr><td colspan="3" class="num">VAT</td><td class="num">${aed(i.vat_amount)}</td></tr>
          <tr><td colspan="3" class="num"><b>Total</b></td><td class="num"><b>${aed(i.total)}</b></td></tr>
        </tbody></table>
        ${i.status === 'paid' ? `<p style="margin:0">Paid on ${fmtDate(i.paid_at)}${i.payment_ref ? ` · ref ${esc(i.payment_ref)}` : ''}. Thank you.</p>` : '<p style="margin:0;font-size:14px;color:var(--muted)">To pay, message us for bank transfer details or a card payment link.</p>'}
        ${i.notes ? `<p style="margin:0;font-size:14px">${esc(i.notes)}</p>` : ''}
      </div>`;
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-action="print"]')) window.print(); });

  function chat(main, messages, sendUrl, title, sub, mine) {
    main.innerHTML = header(title, sub) + `
      <div class="card" style="display:flex;flex-direction:column;gap:14px;max-width:820px">
        <div class="msgs" id="msgs">${messages.length ? messages.map((m) => `<div class="msg ${mine(m) ? 'me' : 'them'}">${esc(m.body).replace(/\n/g, '<br>')}<small>${esc(m.sender_name || (m.from_firm ? 'The VAT Consultant' : 'Client'))} · ${fmtDateTime(m.created_at)}</small></div>`).join('') : empty('No messages yet. Say hello!')}</div>
        <form id="msgForm" style="display:flex;gap:10px;align-items:flex-end" novalidate>
          <label style="flex:1"><span class="hide">Message</span><textarea name="body" rows="2" maxlength="4000" placeholder="Type your message" style="min-height:52px"></textarea></label>
          <button class="btn y" type="submit">Send</button></form>
      </div>`;
    const box = $('#msgs'); box.scrollTop = box.scrollHeight;
    $('#msgForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = val(e.target, 'body'); if (!body) return;
      try { await api('POST', sendUrl, { body }); route(); } catch (x) { toast(x.message); }
    });
    $('#msgForm textarea').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#msgForm').requestSubmit(); });
  }

  CLIENT.messages = async (main) => {
    const { messages } = await api('GET', '/client/messages');
    setCount('messages', 0);
    chat(main, messages, '/client/messages', 'Messages', 'Your direct line to your tax consultant. We usually reply within one working day.', (m) => !m.from_firm);
  };

  // ==================================================================
  // TEAM DASHBOARD
  // ==================================================================
  const TEAM = {};
  let STAFF = null;
  const staffList = async () => (STAFF = STAFF || (await api('GET', '/admin/staff')).staff);
  const staffOptions = (sel) => `<option value="">Unassigned</option>` + STAFF.filter((s) => s.is_active).map((s) => `<option value="${esc(s.id)}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');

  TEAM.dashboard = async (main) => {
    const d = await api('GET', '/admin/dashboard');
    const k = d.kpi;
    setCount('messages', k.unread_messages); setCount('leads', k.new_leads); setCount('requests', k.open_requests); setCount('referrals', k.open_referrals); setCount('partners', k.partner_applications);
    const maxRev = Math.max(1, ...d.revenue.map((r) => r.amount));
    const fRow = (f) => `<tr><td data-l="Client"><a href="#clients/${esc(f.client_id)}">${esc(f.company_name)}</a></td><td data-l="Return">${esc(TAX[f.tax_type])} · ${esc(f.period_label)}</td><td data-l="Due">${fmtDate(f.due_date)}</td><td data-l="Status">${filingTag(f)}</td></tr>`;
    main.innerHTML = header('Dashboard', `Today is ${fmtDate(todayISO())}`, `<button class="btn y sm" data-new-client>+ New client</button>`) + `
      <div class="kpis">
        <div class="card kpi"><span class="lab">Active clients</span><b>${k.active_clients}</b></div>
        <div class="card kpi"><span class="lab">Due in 30 days</span><b>${k.due_30}</b><a href="#filings" style="font-size:13px">View filings</a></div>
        <div class="card kpi" style="${k.overdue ? 'border-color:#FDBA74' : ''}"><span class="lab">Overdue filings</span><b style="${k.overdue ? 'color:var(--red)' : ''}">${k.overdue}</b></div>
        <div class="card kpi"><span class="lab">Filed this month</span><b>${k.filed_this_month}</b></div>
        <div class="card kpi"><span class="lab">Unpaid invoices</span><b>${aed0(k.unpaid_total)}</b><span style="font-size:13px;color:var(--muted)">${aed0(k.overdue_total)} overdue</span></div>
        <div class="card kpi"><span class="lab">Open requests</span><b>${k.open_requests + k.open_doc_requests}</b><span style="font-size:13px;color:var(--muted)">${k.open_requests} service · ${k.open_doc_requests} documents</span></div>
        <div class="card kpi"><span class="lab">Open referrals</span><b>${k.open_referrals}</b><a href="#referrals" style="font-size:13px">View referrals</a></div>
        <div class="card kpi" style="${k.partner_applications ? 'border-color:#F1D96A' : ''}"><span class="lab">Partner applications</span><b>${k.partner_applications}</b><a href="#partners" style="font-size:13px">Review</a></div>
        <div class="card kpi"><span class="lab">Owed to partners</span><b>${aed0(k.commissions_owed)}</b><a href="#payouts" style="font-size:13px">Payouts</a></div>
      </div>
      ${d.overdue.length ? `<div class="card scroll" style="border-color:#FDBA74"><h2 style="font-size:20px;margin-bottom:8px">Overdue filings</h2><table class="stack"><thead><tr><th>Client</th><th>Return</th><th>Due</th><th>Status</th></tr></thead><tbody>${d.overdue.map(fRow).join('')}</tbody></table></div>` : ''}
      <div class="grid2">
        <div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">Next deadlines</h2>${d.upcoming.length ? `<table class="stack"><thead><tr><th>Client</th><th>Return</th><th>Due</th><th>Status</th></tr></thead><tbody>${d.upcoming.map(fRow).join('')}</tbody></table>` : empty('Nothing due.')}</div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card"><h2 style="font-size:20px;margin-bottom:8px">Open service requests</h2>${d.requests.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14px">${d.requests.map((r) => `<li style="display:flex;justify-content:space-between;gap:8px"><span><a href="#clients/${esc(r.client_id)}">${esc(r.company_name)}</a> · ${esc(r.service_name)}</span>${reqTag(r.status)}</li>`).join('')}</ul>` : empty('No open requests.')}</div>
          <div class="card"><h2 style="font-size:20px;margin-bottom:8px">Fees collected</h2>${d.revenue.length ? `<div class="bars">${d.revenue.map((r) => `<div style="display:grid;grid-template-columns:70px 1fr 110px;gap:10px;align-items:center;font-size:13px"><span>${MONTHS[+r.month.slice(5) - 1]} ${r.month.slice(0, 4)}</span><span style="height:10px;border-radius:99px;background:var(--y);width:${(r.amount / maxRev) * 100}%"></span><span style="text-align:right">${aed0(r.amount)}</span></div>`).join('')}</div>` : empty('No payments recorded in the last 6 months.')}</div>
        </div>
      </div>
      <div class="grid2">
        <div class="card"><h2 style="font-size:20px;margin-bottom:8px">Latest client uploads</h2>${d.uploads.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14px">${d.uploads.map((u) => `<li><a href="/api/documents/${esc(u.id)}/download">${esc(u.original_name)}</a> · <a href="#clients/${esc(u.client_id)}">${esc(u.company_name)}</a> <span style="color:var(--muted)">· ${fmtDateTime(u.created_at)}</span></li>`).join('')}</ul>` : empty('No uploads yet.')}</div>
        <div class="card"><h2 style="font-size:20px;margin-bottom:8px">New website leads</h2>${d.leads.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14px">${d.leads.map((l) => `<li><b>${esc(l.name)}</b> · <a href="tel:${esc(l.phone)}">${esc(l.phone)}</a>${l.service ? ` · ${esc(l.service)}` : ''} <span style="color:var(--muted)">· ${fmtDateTime(l.created_at)}</span></li>`).join('')}</ul><a href="#leads" style="font-size:14px">All leads</a>` : empty('No new leads.')}</div>
      </div>`;
    const nb = $('[data-new-client]', main); if (nb) nb.addEventListener('click', () => clientForm());
  };

  // ---------- clients ----------
  const EMIRATES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'];
  async function clientForm(c, pre) {
    await staffList();
    const src = c || pre || null;
    const v = (k, d = '') => esc(src ? (src[k] ?? d) : d);
    const opt = (list, sel) => list.map((x) => { const [val2, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val2)}" ${String(val2) === String(sel) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('');
    modal(c ? 'Edit client' : 'New client', `
      <label>Company name<input name="company_name" required maxlength="200" value="${v('company_name')}"></label>
      <div class="row"><label>Emirate<select name="emirate">${opt(EMIRATES, c ? c.emirate : 'Dubai')}</select></label>
        <label>Status<select name="status">${opt([['active', 'Active'], ['onboarding', 'Onboarding'], ['paused', 'Paused'], ['closed', 'Closed']], c ? c.status : 'active')}</select></label></div>
      <label class="chk"><input type="checkbox" name="free_zone" ${c && c.free_zone ? 'checked' : ''}> Free zone company</label>
      <div class="row"><label>VAT TRN <small>15 digits</small><input name="vat_trn" inputmode="numeric" maxlength="15" value="${v('vat_trn')}"></label>
        <label>Corporate Tax TRN<input name="ct_trn" inputmode="numeric" maxlength="15" value="${v('ct_trn')}"></label></div>
      <div class="row"><label>VAT returns<select name="vat_period">${opt([['quarterly', 'Quarterly'], ['monthly', 'Monthly'], ['none', 'Not VAT registered']], c ? c.vat_period : 'quarterly')}</select></label>
        <label>A VAT period end date <small>e.g. 2026-11-30</small><input name="vat_first_period_end" type="date" value="${v('vat_first_period_end')}"></label></div>
      <div class="row"><label>Financial year ends<select name="fy_end_month">${opt(MONTHS.map((m, i) => [i + 1, m]), c ? c.fy_end_month : 12)}</select></label>
        <label>Annual revenue (AED)<input name="annual_revenue_aed" type="number" min="0" step="1" value="${v('annual_revenue_aed')}"></label></div>
      <div class="row"><label>Contact name<input name="contact_name" maxlength="120" value="${v('contact_name')}"></label>
        <label>Contact email<input name="contact_email" type="email" value="${v('contact_email')}"></label></div>
      <div class="row"><label>Contact phone<input name="contact_phone" maxlength="40" value="${v('contact_phone')}"></label>
        <label>Trade licence no.<input name="trade_license" maxlength="60" value="${v('trade_license')}"></label></div>
      <label>Assigned consultant<select name="assigned_staff_id">${staffOptions(c && c.assigned_staff_id)}</select></label>
      ${c ? '' : pre && pre.referral_id ? '<div class="banner">This client will be linked to the referral, so the partner or referring client gets their reward when the first invoice is paid.</div>' : '<label>Referral code <small>Optional – if a partner or client referred them</small><input name="referral_code" maxlength="20" placeholder="e.g. PTR-GG24D" style="text-transform:uppercase"></label>'}
      <label>Notes<textarea name="notes" maxlength="4000">${v('notes')}</textarea></label>`,
    { wide: true, submit: c ? 'Save changes' : 'Create client', onSubmit: async (f, close) => {
      const body = {};
      ['company_name', 'emirate', 'status', 'vat_trn', 'ct_trn', 'vat_period', 'vat_first_period_end', 'contact_name', 'contact_email', 'contact_phone', 'trade_license', 'assigned_staff_id', 'notes'].forEach((k) => { body[k] = val(f, k); });
      body.free_zone = val(f, 'free_zone'); body.fy_end_month = Number(val(f, 'fy_end_month'));
      body.annual_revenue_aed = val(f, 'annual_revenue_aed') === '' ? null : Number(val(f, 'annual_revenue_aed'));
      if (c) { await api('PATCH', `/admin/clients/${c.id}`, body); close(); toast('Client updated.'); route(); }
      else { if (pre && pre.referral_id) body.referral_id = pre.referral_id; else if (val(f, 'referral_code')) body.referral_code = val(f, 'referral_code'); const r = await api('POST', '/admin/clients', body); close(); toast(`Client created with ${r.filings_created} upcoming filings.`); location.hash = `#clients/${r.client.id}`; }
    } });
  }

  let clientQ = '';
  TEAM.clients = async (main, id) => {
    if (id) return clientDetail(main, id);
    const { clients } = await api('GET', `/admin/clients?q=${encodeURIComponent(clientQ)}`);
    main.innerHTML = header('Clients', `${clients.length} client${clients.length === 1 ? '' : 's'}`, '<button class="btn y sm" data-new-client>+ New client</button>') + `
      <form class="toolbar" id="cq" style="display:flex;gap:10px;max-width:520px"><input name="q" placeholder="Search by company, TRN or contact" value="${esc(clientQ)}" aria-label="Search clients"><button class="btn o">Search</button></form>
      <div class="card scroll">${clients.length ? `<table class="stack"><thead><tr><th>Company</th><th>Emirate</th><th>Consultant</th><th>Next due</th><th>Overdue</th><th class="num">Unpaid</th><th>Status</th></tr></thead><tbody>
        ${clients.map((c) => `<tr><td data-l="Company"><a href="#clients/${esc(c.id)}"><b>${esc(c.company_name)}</b></a>${c.free_zone ? ' <span class="tag t-info">Free zone</span>' : ''}<br><small style="color:var(--muted)">${esc(c.contact_name || '')}</small></td>
          <td data-l="Emirate">${esc(c.emirate)}</td><td data-l="Consultant">${esc(c.staff_name || '—')}</td><td data-l="Next due">${fmtDate(c.next_due)}</td>
          <td data-l="Overdue">${c.overdue ? `<span class="tag t-bad">${c.overdue}</span>` : '—'}</td><td class="num" data-l="Unpaid">${c.unpaid ? aed0(c.unpaid) : '—'}</td>
          <td data-l="Status"><span class="tag ${c.status === 'active' ? 't-ok' : 't-mute'}">${esc(c.status)}</span></td></tr>`).join('')}
      </tbody></table>` : empty('No clients found.')}</div>`;
    $('#cq').addEventListener('submit', (e) => { e.preventDefault(); clientQ = val(e.target, 'q'); route(); });
    $('[data-new-client]', main).addEventListener('click', () => clientForm());
  };

  let clientTab = 'filings';
  async function clientDetail(main, id) {
    const [d] = await Promise.all([api('GET', `/admin/clients/${encodeURIComponent(id)}`), staffList()]);
    const c = d.client;
    const tabs = [['filings', `Filings (${d.filings.length})`], ['documents', `Documents (${d.documents.length})`], ['requests', 'Requests'], ['invoices', `Invoices (${d.invoices.length})`], ['logins', `Portal logins (${d.users.length})`], ['rewards', 'Referrals & credits'], ['messages', 'Messages']];
    const body = {
      filings: () => `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn y sm" data-add-filing>+ Add filing</button><button class="btn o sm" data-gen>Generate upcoming VAT & CT filings</button></div>
        ${d.filings.length ? `<table class="stack"><thead><tr><th>Return</th><th>Period</th><th>Due</th><th>Status</th><th class="num">Amount</th><th></th></tr></thead><tbody>${d.filings.map((f) => `<tr><td data-l="Return">${esc(TAX[f.tax_type])}</td><td data-l="Period">${esc(f.period_label)}</td><td data-l="Due">${fmtDate(f.due_date)}</td><td data-l="Status">${filingTag(f)}</td><td class="num" data-l="Amount">${f.amount_aed != null ? aed(f.amount_aed) : '—'}</td><td><button class="btn o sm" data-edit-filing="${esc(f.id)}">Update</button></td></tr>`).join('')}</tbody></table>` : empty('No filings yet.')}`,
      documents: () => `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn y sm" data-ask-docs>Request documents</button><button class="btn o sm" data-share>Share a file with client</button></div>
        ${d.doc_requests.length ? `<h3 style="font-size:16px;margin:8px 0">Document requests</h3><ul style="list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px">${d.doc_requests.map((r) => `<li style="display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:14px"><span><b>${esc(r.title)}</b>${r.due_date ? ` · by ${fmtDate(r.due_date)}` : ''}</span><span style="display:flex;gap:6px;align-items:center"><span class="tag ${r.status === 'open' ? 't-warn' : 't-ok'}">${esc(r.status)}</span>${r.status !== 'closed' ? `<button class="linkbtn" data-close-req="${esc(r.id)}">Close</button>` : ''}</span></li>`).join('')}</ul>` : ''}
        ${d.documents.length ? `<table class="stack"><thead><tr><th>File</th><th>Category</th><th>From</th><th>Date</th><th></th></tr></thead><tbody>${d.documents.map((x) => `<tr><td data-l="File"><a href="/api/documents/${esc(x.id)}/download">${esc(x.original_name)}</a></td><td data-l="Category">${esc(x.category)}</td><td data-l="From">${x.shared_by_firm ? 'Us' : 'Client'}</td><td data-l="Date">${fmtDate(x.created_at)}</td><td><button class="linkbtn" data-del-doc="${esc(x.id)}">Delete</button></td></tr>`).join('')}</tbody></table>` : empty('No files yet.')}`,
      requests: () => `${d.requests.length ? `<ul style="list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px">${d.requests.map((r) => `<li style="display:flex;justify-content:space-between;gap:10px;font-size:14px"><span><b>${esc(r.service_name)}</b> · ${fmtDate(r.created_at)}${r.details ? `<br><small style="color:var(--muted)">${esc(r.details)}</small>` : ''}</span>${reqTag(r.status)}</li>`).join('')}</ul>` : empty('No service requests.')}
        <h3 style="font-size:16px;margin:14px 0 8px">Active services</h3>${d.services.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${d.services.map((s) => `<span class="tag t-ok">${esc(s.name)}</span>`).join('')}</div>` : empty('None yet. Services become active when a request is marked done.')}`,
      invoices: () => `<div style="margin-bottom:10px"><button class="btn y sm" data-new-invoice>+ New invoice</button></div>${d.invoices.length ? `<table class="stack"><thead><tr><th>Invoice</th><th>Issued</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${d.invoices.map((i) => `<tr><td data-l="Invoice">${esc(i.number)}</td><td data-l="Issued">${fmtDate(i.issue_date)}</td><td class="num" data-l="Total">${aed(i.total)}</td><td data-l="Status">${invTag(i)}</td><td><a class="btn o sm" href="#billing/${esc(i.id)}">Open</a></td></tr>`).join('')}</tbody></table>` : empty('No invoices.')}`,
      logins: () => `<div style="margin-bottom:10px"><button class="btn y sm" data-add-login>+ Create portal login</button></div>${d.users.length ? `<table class="stack"><thead><tr><th>Name</th><th>Email</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>${d.users.map((u) => `<tr><td data-l="Name">${esc(u.name)}</td><td data-l="Email">${esc(u.email)}</td><td data-l="Last sign-in">${u.last_login_at ? fmtDateTime(u.last_login_at) : 'Never'}</td><td data-l="Status">${u.is_active ? '<span class="tag t-ok">Active</span>' : '<span class="tag t-mute">Disabled</span>'}</td><td style="white-space:nowrap"><button class="linkbtn" data-reset="${esc(u.id)}">Reset password</button> · <button class="linkbtn" data-toggle-user="${esc(u.id)}" data-active="${u.is_active}">${u.is_active ? 'Disable' : 'Enable'}</button></td></tr>`).join('')}</tbody></table>` : empty('This client has no portal login yet.')}`,
      messages: () => `<p style="margin:0"><a class="btn o sm" href="#messages/${esc(c.id)}">Open conversation</a></p>`,
      rewards: () => `<p style="margin:0 0 12px">Referral code: <span class="code-chip" style="font-size:15px">${esc(c.referral_code || '—')}</span>
          ${d.referred_by ? ` · Referred by ${d.referred_by.type === 'partner' ? `<a href="#partners/${esc(d.referred_by.id)}">${esc(d.referred_by.name)}</a> (partner)` : `<a href="#clients/${esc(d.referred_by.id)}">${esc(d.referred_by.name)}</a> (client)`}` : ''}</p>
        <div style="margin-bottom:10px">${ME.role === 'admin' ? '<button class="btn o sm" data-add-credit>+ Add credit</button>' : ''}</div>
        <h3 style="font-size:16px;margin:8px 0">Credits</h3>${d.credits.length ? `<table class="stack"><thead><tr><th>Credit</th><th>Date</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>${d.credits.map((x) => `<tr><td data-l="Credit">${esc(x.description)}</td><td data-l="Date">${fmtDate(x.created_at)}</td><td class="num" data-l="Amount">${aed(x.amount_aed)}</td><td data-l="Status"><span class="tag ${x.status === 'available' ? 't-ok' : 't-mute'}">${x.status === 'available' ? 'Available' : esc(x.status)}</span></td><td>${x.status === 'available' && ME.role === 'admin' ? `<button class="linkbtn" data-void-credit="${esc(x.id)}">Remove</button>` : ''}</td></tr>`).join('')}</tbody></table><p class="sample">Available credits are taken off the next invoice automatically, before VAT.</p>` : empty('No credits.')}
        <h3 style="font-size:16px;margin:14px 0 8px">Businesses this client referred</h3>${d.referred.length ? `<ul style="margin:0;padding-left:18px">${d.referred.map((r) => `<li>${esc(r.business_name)} · ${refTag(r.status)}</li>`).join('')}</ul>` : empty('None yet.')}`,
    };
    main.innerHTML = header(c.company_name, `${c.emirate}${c.free_zone ? ' · Free zone' : ''} · ${c.vat_trn ? `VAT TRN ${c.vat_trn}` : 'No VAT TRN'}`, `<a class="btn o sm" href="#clients">All clients</a><button class="btn y sm" data-edit-client>Edit</button>`) + `
      <div class="kpis">
        <div class="card kpi"><span class="lab">Compliance score</span><b>${d.compliance.score}</b></div>
        <div class="card kpi"><span class="lab">Consultant</span><b style="font-size:20px">${esc(c.staff_name || 'Unassigned')}</b></div>
        <div class="card kpi"><span class="lab">VAT returns</span><b style="font-size:20px">${esc(c.vat_period === 'none' ? 'Not registered' : c.vat_period)}</b><span style="font-size:13px;color:var(--muted)">Financial year ends ${MONTHS[c.fy_end_month - 1]}</span></div>
        <div class="card kpi"><span class="lab">Contact</span><b style="font-size:16px">${esc(c.contact_name || '—')}</b><span style="font-size:13px">${c.contact_phone ? `<a href="tel:${esc(c.contact_phone)}">${esc(c.contact_phone)}</a>` : ''} ${c.contact_email ? `<a href="mailto:${esc(c.contact_email)}">${esc(c.contact_email)}</a>` : ''}</span></div>
      </div>
      <div class="pill-s" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-pressed="${k === clientTab}">${esc(l)}</button>`).join('')}</div>
      <div class="card scroll" id="tabBody">${body[clientTab]()}</div>
      ${c.notes ? `<div class="card"><span class="lab">Notes</span><p style="margin:6px 0 0;white-space:pre-wrap">${esc(c.notes)}</p></div>` : ''}`;

    $$('[data-tab]', main).forEach((b) => b.addEventListener('click', () => { clientTab = b.dataset.tab; clientDetail(main, id); }));
    $('[data-edit-client]', main).addEventListener('click', () => clientForm(c));
    const on = (sel, fn) => $$(sel, main).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-add-filing]', () => filingForm(null, c.id));
    on('[data-edit-filing]', (b) => filingForm(d.filings.find((f) => f.id === b.dataset.editFiling), c.id));
    on('[data-gen]', async () => { try { const r = await api('POST', `/admin/clients/${c.id}/generate-filings`); toast(r.created.length ? `${r.created.length} filing(s) added.` : 'All upcoming filings already exist.'); route(); } catch (x) { toast(x.message); } });
    on('[data-ask-docs]', () => docRequestForm(c.id, d.filings));
    on('[data-share]', () => shareForm(c.id));
    on('[data-close-req]', async (b) => { await api('PATCH', `/admin/document-requests/${b.dataset.closeReq}`, { status: 'closed' }); route(); });
    on('[data-del-doc]', async (b) => { if (!confirm('Delete this file permanently?')) return; await api('DELETE', `/admin/documents/${b.dataset.delDoc}`); toast('File deleted.'); route(); });
    on('[data-new-invoice]', () => invoiceForm(c.id));
    on('[data-add-credit]', () => modal('Add credit', '<label>Amount (AED)<input name="amount" type="number" min="1" step="1" required></label><label>Reason<input name="desc" maxlength="200" required placeholder="e.g. Goodwill credit"></label>',
      { onSubmit: async (f, close) => { await api('POST', `/admin/clients/${c.id}/credits`, { amount_aed: Number(val(f, 'amount')), description: val(f, 'desc') }); close(); toast('Credit added.'); route(); } }));
    on('[data-void-credit]', async (b) => { if (!confirm('Remove this credit?')) return; await api('DELETE', `/admin/credits/${b.dataset.voidCredit}`); route(); });
    on('[data-add-login]', () => modal('Create portal login', `<label>Name<input name="name" required maxlength="120" value="${esc(c.contact_name || '')}"></label><label>Email<input name="email" type="email" required value="${esc(c.contact_email || '')}"></label>`,
      { submit: 'Create login', onSubmit: async (f, close) => { const r = await api('POST', `/admin/clients/${c.id}/users`, { name: val(f, 'name'), email: val(f, 'email') }); close(); showResult('Login created', tempPwHtml(r.user.email, r.temporary_password)); clientTab = 'logins'; route(); } }));
    on('[data-reset]', async (b) => { if (!confirm('Reset this password? The user will be signed out.')) return; const r = await api('PATCH', `/admin/users/${b.dataset.reset}`, { reset_password: true }); showResult('Password reset', tempPwHtml('', r.temporary_password)); });
    on('[data-toggle-user]', async (b) => { await api('PATCH', `/admin/users/${b.dataset.toggleUser}`, { is_active: b.dataset.active !== 'true' }); route(); });
  }

  const tempPwHtml = (email, pw) => `<p style="margin:0">Give this temporary password to ${email ? `<b>${esc(email)}</b>` : 'the user'} in person or by phone. It is shown only once. They will be asked to choose a new one when they sign in at <b>${esc(location.origin)}/portal</b>.</p><div class="temp-pw">${esc(pw)}</div>`;

  async function filingForm(f, clientId) {
    await staffList();
    const st = Object.entries(FSTATUS).map(([k, l]) => `<option value="${k}" ${f && f.status === k ? 'selected' : ''}>${l}</option>`).join('');
    modal(f ? `${TAX[f.tax_type]} · ${f.period_label}` : 'Add filing', `
      ${f ? '' : `<div class="row"><label>Tax<select name="tax_type">${Object.entries(TAX).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><label>Period label<input name="period_label" placeholder="e.g. Sep – Nov 2026" required></label></div>
        <div class="row"><label>Period start<input type="date" name="period_start"></label><label>Period end<input type="date" name="period_end"></label></div>`}
      <div class="row"><label>Due date<input type="date" name="due_date" required value="${esc(f ? f.due_date : '')}"></label><label>Status<select name="status">${st}</select></label></div>
      <div class="row"><label>Amount (AED) <small>payable, or negative for a refund</small><input type="number" step="0.01" name="amount_aed" value="${esc(f && f.amount_aed != null ? f.amount_aed : '')}"></label>
        <label>FTA reference<input name="fta_reference" maxlength="80" value="${esc(f ? f.fta_reference || '' : '')}"></label></div>
      <label>Assigned to<select name="assigned_to">${staffOptions(f && f.assigned_to)}</select></label>
      <label>Notes<textarea name="notes" maxlength="4000">${esc(f ? f.notes || '' : '')}</textarea></label>`,
    { wide: true, onSubmit: async (form, close) => {
      const b = { due_date: val(form, 'due_date'), status: val(form, 'status'), fta_reference: val(form, 'fta_reference'), assigned_to: val(form, 'assigned_to'), notes: val(form, 'notes') };
      b.amount_aed = val(form, 'amount_aed') === '' ? null : Number(val(form, 'amount_aed'));
      if (f) await api('PATCH', `/admin/filings/${f.id}`, b);
      else await api('POST', '/admin/filings', { ...b, client_id: clientId, tax_type: val(form, 'tax_type'), period_label: val(form, 'period_label'), period_start: val(form, 'period_start') || null, period_end: val(form, 'period_end') || null });
      close(); toast('Filing saved.'); route();
    } });
  }

  function docRequestForm(clientId, filings) {
    const open = (filings || []).filter((f) => f.status !== 'filed');
    modal('Request documents', `
      <label>What do you need?<input name="title" required maxlength="200" placeholder="e.g. Purchase invoices Sep – Nov 2026"></label>
      <label>Details <small>Optional</small><textarea name="description" maxlength="2000"></textarea></label>
      <div class="row"><label>Needed by<input type="date" name="due_date"></label>
        <label>For filing <small>Optional</small><select name="filing_id"><option value="">—</option>${open.map((f) => `<option value="${esc(f.id)}">${esc(TAX[f.tax_type])} · ${esc(f.period_label)}</option>`).join('')}</select></label></div>
      <p class="sample" style="margin:0">The client also gets a message about this request.</p>`,
    { submit: 'Send request', onSubmit: async (f, close) => {
      await api('POST', '/admin/document-requests', { client_id: clientId, title: val(f, 'title'), description: val(f, 'description'), due_date: val(f, 'due_date'), filing_id: val(f, 'filing_id') });
      close(); toast('Request sent to the client.'); route();
    } });
  }

  function shareForm(clientId) {
    const m = modal('Share a file with the client', `<label>Category<input name="category" value="From your consultant" maxlength="60"></label><div id="upShare">${uploader()}</div>`);
    wireUploader($('#upShare', m.form), async (files) => {
      const fd = new FormData(); Array.from(files).forEach((f) => fd.append('files', f));
      fd.append('client_id', clientId); fd.append('category', val(m.form, 'category') || 'From your consultant');
      try { await api('POST', '/admin/documents', fd); m.close(); toast('File shared.'); route(); } catch (x) { toast(x.message); }
    });
  }

  // ---------- filings ----------
  let fFilter = { window: '', status: '', type: '' };
  TEAM.filings = async (main) => {
    const qs = new URLSearchParams(fFilter).toString();
    const { filings } = await api('GET', `/admin/filings?${qs}`);
    const sel = (name, opts) => `<select name="${name}" aria-label="${name}">${opts.map(([v, l]) => `<option value="${v}" ${fFilter[name] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    main.innerHTML = header('Filings', 'Every return across all clients.') + `
      <form class="toolbar" id="ff" style="display:flex;gap:10px;flex-wrap:wrap;max-width:780px">
        ${sel('window', [['', 'Any date'], ['overdue', 'Overdue'], ['30', 'Due in 30 days'], ['90', 'Due in 90 days']])}
        ${sel('type', [['', 'All taxes'], ...Object.entries(TAX)])}
        ${sel('status', [['', 'Any status'], ...Object.entries(FSTATUS)])}</form>
      <div class="card scroll">${filings.length ? `<table class="stack"><thead><tr><th>Client</th><th>Return</th><th>Due</th><th>Status</th><th>Assigned</th><th></th></tr></thead><tbody>
        ${filings.map((f) => `<tr><td data-l="Client"><a href="#clients/${esc(f.client_id)}">${esc(f.company_name)}</a></td><td data-l="Return">${esc(TAX[f.tax_type])} · ${esc(f.period_label)}</td><td data-l="Due">${fmtDate(f.due_date)}</td><td data-l="Status">${filingTag(f)}</td><td data-l="Assigned">${esc(f.assignee_name || '—')}</td><td><button class="btn o sm" data-edit="${esc(f.id)}">Update</button></td></tr>`).join('')}
      </tbody></table>` : empty('No filings match.')}</div>`;
    $('#ff').addEventListener('change', (e) => { fFilter[e.target.name] = e.target.value; route(); });
    $$('[data-edit]', main).forEach((b) => b.addEventListener('click', () => filingForm(filings.find((f) => f.id === b.dataset.edit))));
  };

  // ---------- requests ----------
  TEAM.requests = async (main) => {
    const [{ requests }, { requests: docReqs }] = await Promise.all([api('GET', '/admin/service-requests'), api('GET', '/admin/document-requests'), staffList()]);
    const cols = [['new', 'New'], ['in_progress', 'In progress'], ['waiting_client', 'Waiting for client'], ['done', 'Done']];
    main.innerHTML = header('Requests', 'Service requests from clients, and documents you have asked clients for.') + `
      <h2 style="font-size:20px">Service requests</h2>
      <div class="board">${cols.map(([k, l]) => { const items = requests.filter((r) => r.status === k); return `<div class="col"><b style="font-size:14px;padding:2px 4px">${l} (${items.length})</b>
        ${items.map((r) => `<div class="item"><a href="#clients/${esc(r.client_id)}"><b>${esc(r.company_name)}</b></a><span>${esc(r.service_name)}</span>${r.details ? `<small style="color:var(--muted)">${esc(r.details)}</small>` : ''}
          <small style="color:var(--muted)">${fmtDate(r.created_at)}</small>
          <select data-assign="${esc(r.id)}" aria-label="Assign">${staffOptions(r.assigned_to)}</select>
          <select data-status="${esc(r.id)}" aria-label="Status">${Object.entries(RSTATUS).map(([s, sl]) => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${sl}</option>`).join('')}</select></div>`).join('')}</div>`; }).join('')}</div>
      <h2 style="font-size:20px">Document requests</h2>
      <div class="card scroll">${docReqs.length ? `<table class="stack"><thead><tr><th>Client</th><th>Request</th><th>Needed by</th><th>Files</th><th>Status</th></tr></thead><tbody>
        ${docReqs.map((r) => `<tr><td data-l="Client"><a href="#clients/${esc(r.client_id)}">${esc(r.company_name)}</a></td><td data-l="Request">${esc(r.title)}</td><td data-l="Needed by">${fmtDate(r.due_date)}</td><td data-l="Files">${r.files}</td>
          <td data-l="Status"><select data-docreq="${esc(r.id)}" aria-label="Status">${['open', 'received', 'closed'].map((s) => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}
      </tbody></table>` : empty('No document requests.')}</div>`;
    $$('[data-status]', main).forEach((s) => s.addEventListener('change', async () => { await api('PATCH', `/admin/service-requests/${s.dataset.status}`, { status: s.value }); toast('Request updated.'); route(); }));
    $$('[data-assign]', main).forEach((s) => s.addEventListener('change', async () => { await api('PATCH', `/admin/service-requests/${s.dataset.assign}`, { assigned_to: s.value || null }); toast('Assigned.'); }));
    $$('[data-docreq]', main).forEach((s) => s.addEventListener('change', async () => { await api('PATCH', `/admin/document-requests/${s.dataset.docreq}`, { status: s.value }); toast('Updated.'); }));
  };

  // ---------- documents ----------
  TEAM.documents = async (main) => {
    const { documents } = await api('GET', '/admin/documents');
    main.innerHTML = header('Documents', 'The latest files across all clients.') + `
      <div class="card scroll">${documents.length ? `<table class="stack"><thead><tr><th>File</th><th>Client</th><th>Category</th><th>From</th><th>Date</th><th class="num">Size</th></tr></thead><tbody>
        ${documents.map((x) => `<tr><td data-l="File"><a href="/api/documents/${esc(x.id)}/download">${esc(x.original_name)}</a></td><td data-l="Client"><a href="#clients/${esc(x.client_id)}">${esc(x.company_name)}</a></td><td data-l="Category">${esc(x.category)}</td><td data-l="From">${x.shared_by_firm ? 'Us' : esc(x.uploaded_by_name || 'Client')}</td><td data-l="Date">${fmtDateTime(x.created_at)}</td><td class="num" data-l="Size">${size(x.size_bytes)}</td></tr>`).join('')}
      </tbody></table>` : empty('No documents yet.')}</div>`;
  };

  // ---------- billing ----------
  let invFilter = '';
  async function invoiceForm(clientId) {
    const { clients } = clientId ? { clients: [] } : await api('GET', '/admin/clients');
    const line = () => `<div class="row inv-line" style="grid-template-columns:2fr 0.6fr 1fr auto;align-items:end"><label>Description<input name="d" maxlength="300" required></label><label>Qty<input name="q" type="number" min="0.01" step="0.01" value="1"></label><label>Unit price (AED)<input name="p" type="number" min="0" step="0.01"></label><button type="button" class="btn o sm" data-rm aria-label="Remove line">✕</button></div>`;
    const m = modal('New invoice', `
      ${clientId ? '' : `<label>Client<select name="client_id" required><option value="">Choose a client</option>${clients.map((c) => `<option value="${esc(c.id)}">${esc(c.company_name)}</option>`).join('')}</select></label>`}
      <div class="row"><label>Issue date<input type="date" name="issue_date" value="${todayISO()}"></label><label>Due date <small>Default 14 days</small><input type="date" name="due_date"></label><label>VAT %<input type="number" name="vat_rate" value="5" min="0" max="100" step="0.01"></label></div>
      <div id="lines">${line()}</div><div><button type="button" class="btn o sm" data-add-line>+ Add line</button></div>
      <label>Notes <small>Shown on the invoice</small><textarea name="notes" maxlength="2000"></textarea></label>
      <label class="chk"><input type="checkbox" name="draft"> Save as draft (client will not see it yet)</label>
      <p class="sample" style="margin:0">Any referral credit or welcome discount the client has is taken off automatically, before VAT.</p>`,
    { wide: true, submit: 'Create invoice', onSubmit: async (f, close) => {
      const items = $$('.inv-line', f).map((r) => ({ description: $('[name=d]', r).value.trim(), quantity: Number($('[name=q]', r).value || 1), unit_price: Number($('[name=p]', r).value || 0) })).filter((i) => i.description);
      const r = await api('POST', '/admin/invoices', { client_id: clientId || val(f, 'client_id'), issue_date: val(f, 'issue_date') || undefined, due_date: val(f, 'due_date') || undefined, vat_rate: Number(val(f, 'vat_rate')), notes: val(f, 'notes'), status: val(f, 'draft') ? 'draft' : 'sent', items });
      close(); toast(`Invoice ${r.invoice.number} created.`); location.hash = `#billing/${r.invoice.id}`;
    } });
    $('[data-add-line]', m.form).addEventListener('click', () => $('#lines', m.form).insertAdjacentHTML('beforeend', line()));
    $('#lines', m.form).addEventListener('click', (e) => { if (e.target.closest('[data-rm]') && $$('.inv-line', m.form).length > 1) e.target.closest('.inv-line').remove(); });
  }

  TEAM.billing = async (main, id) => {
    if (id) {
      await invoiceView(main, `/admin/invoices/${encodeURIComponent(id)}`, '#billing');
      const { invoice: i } = await api('GET', `/admin/invoices/${encodeURIComponent(id)}`);
      const actions = document.createElement('div');
      actions.className = 'card noprint'; actions.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;max-width:720px';
      actions.innerHTML = `<span class="lab" style="margin-right:auto">Update status</span>
        ${i.status === 'draft' ? '<button class="btn o sm" data-st="sent">Send to client</button>' : ''}
        ${['sent', 'draft'].includes(i.status) ? '<button class="btn y sm" data-st="paid">Mark as paid</button>' : ''}
        ${i.status !== 'void' ? '<button class="btn o sm" data-st="void">Void</button>' : ''}`;
      main.appendChild(actions);
      $$('[data-st]', actions).forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.st === 'paid') {
          modal('Mark as paid', '<label>Payment reference <small>Optional</small><input name="payment_ref" maxlength="120" placeholder="Bank transfer ref, card receipt…"></label>',
            { submit: 'Mark as paid', onSubmit: async (f, close) => { const r = await api('PATCH', `/admin/invoices/${i.id}`, { status: 'paid', payment_ref: val(f, 'payment_ref') }); close(); const rw = r.reward || {}; toast(rw.commission ? `Invoice paid. Partner fee of ${aed0(rw.commission.amount_aed)} earned.` : rw.credit ? `Invoice paid. Referring client got ${aed0(rw.credit.amount_aed)} credit.` : 'Invoice marked as paid.'); route(); } });
        } else {
          if (b.dataset.st === 'void' && !confirm('Void this invoice?')) return;
          api('PATCH', `/admin/invoices/${i.id}`, { status: b.dataset.st }).then(() => { toast('Invoice updated.'); route(); }).catch((x) => toast(x.message));
        }
      }));
      return;
    }
    const { invoices } = await api('GET', `/admin/invoices?status=${encodeURIComponent(invFilter)}`);
    const unpaid = invoices.filter((i) => i.status === 'sent').reduce((s, i) => s + i.total, 0);
    main.innerHTML = header('Billing', invFilter ? '' : `${aed0(unpaid)} unpaid`, '<button class="btn y sm" data-new-inv>+ New invoice</button>') + `
      <div class="pill-s" role="group" aria-label="Filter">${[['', 'All'], ['sent', 'Unpaid'], ['overdue', 'Overdue'], ['paid', 'Paid'], ['draft', 'Drafts'], ['void', 'Void']].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === invFilter}">${l}</button>`).join('')}</div>
      <div class="card scroll">${invoices.length ? `<table class="stack"><thead><tr><th>Invoice</th><th>Client</th><th>Issued</th><th>Due</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>
        ${invoices.map((i) => `<tr><td data-l="Invoice"><b>${esc(i.number)}</b></td><td data-l="Client"><a href="#clients/${esc(i.client_id)}">${esc(i.company_name)}</a></td><td data-l="Issued">${fmtDate(i.issue_date)}</td><td data-l="Due">${fmtDate(i.due_date)}</td><td class="num" data-l="Total">${aed(i.total)}</td><td data-l="Status">${invTag(i)}</td><td><a class="btn o sm" href="#billing/${esc(i.id)}">Open</a></td></tr>`).join('')}
      </tbody></table>` : empty('No invoices.')}</div>`;
    $$('[data-f]', main).forEach((b) => b.addEventListener('click', () => { invFilter = b.dataset.f; route(); }));
    $('[data-new-inv]', main).addEventListener('click', () => invoiceForm());
  };

  // ---------- messages ----------
  TEAM.messages = async (main, clientId) => {
    if (clientId) {
      const [{ messages }, { client }] = await Promise.all([api('GET', `/admin/clients/${encodeURIComponent(clientId)}/messages`), api('GET', `/admin/clients/${encodeURIComponent(clientId)}`)]);
      chat(main, messages, `/admin/clients/${clientId}/messages`, client.company_name, 'Conversation with the client', (m) => m.from_firm);
      $('.top > div:last-child', main).insertAdjacentHTML('afterbegin', '<a class="btn o sm" href="#messages">All conversations</a>');
      return;
    }
    const { threads } = await api('GET', '/admin/messages');
    setCount('messages', threads.reduce((s, t) => s + t.unread, 0));
    main.innerHTML = header('Messages', 'Conversations with clients, newest first.') + `
      <div class="card">${threads.length ? `<ul style="list-style:none;margin:0;padding:0">${threads.map((t) => `<li style="border-bottom:1px solid var(--line)"><a href="#messages/${esc(t.client_id)}" style="display:flex;justify-content:space-between;gap:12px;padding:14px 4px;text-decoration:none">
        <span><b>${esc(t.company_name)}</b>${t.unread ? ` <span class="tag t-warn">${t.unread} new</span>` : ''}<br><small style="color:var(--muted)">${t.last_from_firm ? 'You: ' : ''}${esc(t.last_body.slice(0, 110))}</small></span>
        <small style="color:var(--muted);white-space:nowrap">${fmtDateTime(t.last_at)}</small></a></li>`).join('')}</ul>` : empty('No conversations yet.')}</div>`;
  };

  // ---------- leads ----------
  TEAM.leads = async (main) => {
    const { leads } = await api('GET', '/admin/leads');
    main.innerHTML = header('Website leads', 'Callback requests from the homepage form.') + `
      <div class="card scroll">${leads.length ? `<table class="stack"><thead><tr><th>Name</th><th>Phone</th><th>Service</th><th>Message</th><th>Received</th><th>Status</th></tr></thead><tbody>
        ${leads.map((l) => `<tr><td data-l="Name"><b>${esc(l.name)}</b>${l.company ? `<br><small>${esc(l.company)}</small>` : ''}${l.email ? `<br><small><a href="mailto:${esc(l.email)}">${esc(l.email)}</a></small>` : ''}</td>
          <td data-l="Phone"><a href="tel:${esc(l.phone)}">${esc(l.phone)}</a><br><small><a href="https://wa.me/${esc(l.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a></small></td>
          <td data-l="Service">${esc(l.service || '—')}</td><td data-l="Message" style="max-width:280px">${esc(l.message || '—')}</td><td data-l="Received">${fmtDateTime(l.created_at)}</td>
          <td data-l="Status"><select data-lead="${esc(l.id)}" aria-label="Status">${['new', 'contacted', 'converted', 'closed'].map((s) => `<option ${s === l.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}
      </tbody></table>` : empty('No leads yet.')}</div>`;
    $$('[data-lead]', main).forEach((s) => s.addEventListener('change', async () => { await api('PATCH', `/admin/leads/${s.dataset.lead}`, { status: s.value }); toast('Lead updated.'); }));
  };

  // ---------- team ----------
  TEAM.team = async (main) => {
    STAFF = null; await staffList();
    const isAdmin = ME.role === 'admin';
    main.innerHTML = header('Team', 'Admins and consultants who can sign in to this dashboard.', isAdmin ? '<button class="btn y sm" data-add-staff>+ Add team member</button>' : '') + `
      <div class="card scroll"><table class="stack"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Clients</th><th>Last sign-in</th><th>Status</th>${isAdmin ? '<th></th>' : ''}</tr></thead><tbody>
        ${STAFF.map((s) => `<tr><td data-l="Name"><b>${esc(s.name)}</b></td><td data-l="Email">${esc(s.email)}</td><td data-l="Role">${s.role === 'admin' ? '<span class="tag t-warn">Admin</span>' : 'Consultant'}</td><td data-l="Clients">${s.clients}</td>
          <td data-l="Last sign-in">${s.last_login_at ? fmtDateTime(s.last_login_at) : 'Never'}</td><td data-l="Status">${s.is_active ? '<span class="tag t-ok">Active</span>' : '<span class="tag t-mute">Disabled</span>'}</td>
          ${isAdmin ? `<td style="white-space:nowrap">${s.id === ME.id ? '' : `<button class="linkbtn" data-reset="${esc(s.id)}">Reset password</button> · <button class="linkbtn" data-toggle="${esc(s.id)}" data-active="${s.is_active}">${s.is_active ? 'Disable' : 'Enable'}</button>`}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>`;
    const add = $('[data-add-staff]', main);
    if (add) add.addEventListener('click', () => modal('Add team member', `<label>Name<input name="name" required maxlength="120"></label><label>Email<input name="email" type="email" required></label><label>Role<select name="role"><option value="staff">Consultant</option><option value="admin">Admin</option></select></label>`,
      { submit: 'Add', onSubmit: async (f, close) => { const r = await api('POST', '/admin/staff', { name: val(f, 'name'), email: val(f, 'email'), role: val(f, 'role') }); close(); showResult('Team member added', tempPwHtml(r.user.email, r.temporary_password)); STAFF = null; route(); } }));
    $$('[data-reset]', main).forEach((b) => b.addEventListener('click', async () => { if (!confirm('Reset this password?')) return; const r = await api('PATCH', `/admin/users/${b.dataset.reset}`, { reset_password: true }); showResult('Password reset', tempPwHtml('', r.temporary_password)); }));
    $$('[data-toggle]', main).forEach((b) => b.addEventListener('click', async () => { await api('PATCH', `/admin/users/${b.dataset.toggle}`, { is_active: b.dataset.active !== 'true' }); STAFF = null; route(); }));
  };

  // ---------- audit log (admins) ----------
  TEAM.audit = async (main) => {
    const { entries } = await api('GET', '/admin/audit');
    main.innerHTML = header('Audit log', 'The last 300 important actions.') + `
      <div class="card scroll"><table class="stack"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Item</th></tr></thead><tbody>
        ${entries.map((a) => `<tr><td data-l="When">${fmtDateTime(a.created_at)}</td><td data-l="Who">${esc(a.user_name || '—')}</td><td data-l="Action">${esc(a.action.replace(/_/g, ' '))}</td><td data-l="Item">${esc(a.entity)}${a.meta && a.meta.email ? ` · ${esc(a.meta.email)}` : ''}</td></tr>`).join('')}
      </tbody></table></div>`;
  };

  // ==================================================================
  // SHARED: referral helpers
  // ==================================================================
  const REF_STATUS = { new: 'New', contacted: 'Contacted', converted: 'Became a client', lost: 'Did not proceed' };
  const refTag = (s) => `<span class="tag ${s === 'converted' ? 't-ok' : s === 'lost' ? 't-mute' : s === 'contacted' ? 't-warn' : 't-info'}">${esc(REF_STATUS[s] || s)}</span>`;
  const COM_STATUS = { earned: 'Earned', approved: 'Approved for payout', paid: 'Paid', cancelled: 'Cancelled' };
  const comTag = (s) => `<span class="tag ${s === 'paid' ? 't-ok' : s === 'cancelled' ? 't-mute' : 't-warn'}">${esc(COM_STATUS[s] || s)}</span>`;
  const SERVICES_SHORT = ['VAT', 'Corporate Tax', 'E-invoicing', 'Accounting & Audit', 'Excise Tax', 'ESR', 'Business Setup', 'Other'];

  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg || 'Copied.'); }
    catch (_) { // older browsers: select the text so it can be copied by hand
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); toast(okMsg || 'Copied.'); } catch (e) { toast('Press and hold to copy.'); } t.remove();
    }
  }
  function shareBlock(link, code, waText) {
    return `<div style="display:flex;flex-direction:column;gap:10px">
      <span class="lab">Your code</span><div><span class="code-chip">${esc(code)}</span></div>
      <span class="lab" style="margin-top:6px">Your link</span>
      <div class="share-box"><input readonly value="${esc(link)}" aria-label="Your referral link" data-sel>
        <button class="btn o sm" type="button" data-copy="${esc(link)}">Copy link</button>
        <a class="btn y sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(waText)}">Share on WhatsApp</a></div></div>`;
  }
  function wireShare(root) {
    $$('[data-copy]', root).forEach((b) => b.addEventListener('click', () => copyText(b.dataset.copy, 'Link copied.')));
    $$('[data-sel]', root).forEach((i) => i.addEventListener('focus', () => i.select()));
  }
  function referForm(title, url, intro) {
    modal(title, `${intro ? `<p style="margin:0;color:var(--muted);font-size:14px">${esc(intro)}</p>` : ''}
      <label>Business name<input name="business_name" required maxlength="200"></label>
      <div class="row"><label>Contact person<input name="contact_name" required maxlength="120"></label>
        <label>Phone / WhatsApp<input name="phone" type="tel" required maxlength="24" placeholder="+971 5x xxx xxxx"></label></div>
      <div class="row"><label>Email <small>Optional</small><input name="email" type="email" maxlength="200"></label>
        <label>They need help with<select name="service"><option value="">Not sure</option>${SERVICES_SHORT.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label></div>
      <label>Anything we should know? <small>Optional</small><textarea name="notes" maxlength="2000"></textarea></label>
      <p class="sample" style="margin:0">Please make sure they are happy for us to contact them.</p>`,
    { submit: 'Send referral', wide: true, onSubmit: async (f, close) => {
      await api('POST', url, { business_name: val(f, 'business_name'), contact_name: val(f, 'contact_name'), phone: val(f, 'phone'), email: val(f, 'email'), service: val(f, 'service'), notes: val(f, 'notes') });
      close(); toast('Thank you! We will contact them within one working day.'); route();
    } });
  }

  // ==================================================================
  // CLIENT: Refer & earn
  // ==================================================================
  CLIENT.refer = async (main) => {
    const d = await api('GET', '/client/referrals');
    const wa = `I use The VAT Consultant for VAT and Corporate Tax and they are great. Use my link to get AED ${d.friend_discount_aed} off your first invoice: ${d.link}`;
    main.innerHTML = header('Refer & earn', 'Know a business that needs help with tax? You both save.', `<button class="btn y sm" data-refer>+ Refer a business</button>`) + `
      <div class="hero-card">
        <div><h2>Give AED ${d.friend_discount_aed}, get AED ${d.reward_aed}</h2>
          <p>Your friend gets AED ${d.friend_discount_aed} off their first invoice. When they pay it, you get AED ${d.reward_aed} off your next invoice. No limit on how many businesses you refer.</p></div>
        <div style="display:flex;gap:24px;flex-wrap:wrap">
          <div><div class="big-num">${aed0(d.available_aed)}</div><p>Credit ready to use</p></div>
          <div><div class="big-num" style="color:#fff">${aed0(d.earned_aed)}</div><p>Earned so far</p></div></div>
      </div>
      <div class="grid2">
        <div class="card">${shareBlock(d.link, d.code, wa)}</div>
        <div class="card"><h2 style="font-size:20px;margin-bottom:12px">How it works</h2>
          <div class="steps3"><div><span class="n">1</span><b>Share</b>Send your link, or refer them here and we will call them.</div>
            <div><span class="n">2</span><b>They save</b>AED ${d.friend_discount_aed} comes off their first invoice.</div>
            <div><span class="n">3</span><b>You earn</b>AED ${d.reward_aed} credit once they pay. It comes off your next invoice automatically.</div></div></div>
      </div>
      <div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">Your referrals</h2>
        ${d.referrals.length ? `<table class="stack"><thead><tr><th>Business</th><th>Service</th><th>Referred</th><th>Status</th><th>Your reward</th></tr></thead><tbody>
          ${d.referrals.map((r) => `<tr><td data-l="Business"><b>${esc(r.business_name)}</b><br><small style="color:var(--muted)">${esc(r.contact_name)}</small></td><td data-l="Service">${esc(r.service || '—')}</td><td data-l="Referred">${fmtDate(r.created_at)}</td><td data-l="Status">${refTag(r.status)}</td>
          <td data-l="Your reward">${r.rewarded ? `<span class="tag t-ok">AED ${d.reward_aed} earned</span>` : r.status === 'converted' ? '<span class="tag t-warn">After their first payment</span>' : '—'}</td></tr>`).join('')}
        </tbody></table>` : empty('No referrals yet. Share your link to get started.')}</div>
      ${d.credits.length ? `<div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">Your credits</h2><table class="stack"><thead><tr><th>Credit</th><th>Date</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>
        ${d.credits.map((c) => `<tr><td data-l="Credit">${esc(c.description)}</td><td data-l="Date">${fmtDate(c.created_at)}</td><td class="num" data-l="Amount">${aed(c.amount_aed)}</td><td data-l="Status">${c.status === 'available' ? '<span class="tag t-ok">Ready to use</span>' : '<span class="tag t-mute">Used on an invoice</span>'}</td></tr>`).join('')}
      </tbody></table></div>` : ''}
      <p class="sample">Credits are taken off your next invoice before VAT. Rewards are given when the referred business pays its first invoice. Credits have no cash value.</p>`;
    wireShare(main);
    $('[data-refer]', main).addEventListener('click', () => referForm('Refer a business', '/client/referrals', `We will call them, mention you, and give them AED ${d.friend_discount_aed} off their first invoice.`));
  };

  // ==================================================================
  // PARTNER PORTAL
  // ==================================================================
  const PARTNER = {};
  PARTNER.overview = async (main) => {
    const d = await api('GET', '/partner/overview');
    const k = d.kpi, p = d.partner;
    const conv = k.referrals ? Math.round((k.converted / k.referrals) * 100) : 0;
    const months = []; { const now = new Date(); for (let i = 5; i >= 0; i--) { const t = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`); } }
    const by = Object.fromEntries(d.monthly.map((m) => [m.month, Number(m.amount)])); const mx = Math.max(1, ...months.map((m) => by[m] || 0));
    const wa = `Need help with VAT or Corporate Tax in the UAE? I recommend The VAT Consultant, an FTA approved tax agency: ${d.link}`;
    main.innerHTML = header(`Welcome, ${ME.name.split(' ')[0]}`, p.company_name, `<button class="btn y sm" data-refer>+ Refer a client</button>`) + `
      <div class="hero-card">
        <div><h2>Earn AED ${aed0(d.fee_aed).replace('AED ', '')} for every client</h2>
          <p>Refer a business to The VAT Consultant. When they pay their first invoice, you earn a fixed fee of ${aed0(d.fee_aed)}, paid by bank transfer.</p></div>
        <div style="display:flex;gap:24px;flex-wrap:wrap"><div><div class="big-num">${aed0(k.to_be_paid)}</div><p>Waiting to be paid</p></div><div><div class="big-num" style="color:#fff">${aed0(k.paid)}</div><p>Paid to you</p></div></div>
      </div>
      <div class="kpis">
        <div class="card kpi"><span class="lab">Referrals</span><b>${k.referrals}</b><span style="font-size:13px;color:var(--muted)">${k.in_progress} in progress</span></div>
        <div class="card kpi"><span class="lab">Became clients</span><b>${k.converted}</b><span style="font-size:13px;color:var(--muted)">${conv}% conversion</span></div>
        <div class="card kpi"><span class="lab">Awaiting first payment</span><b>${k.awaiting_first_payment}</b><span style="font-size:13px;color:var(--muted)">Fee earned once they pay</span></div>
        <div class="card kpi"><span class="lab">Total earned</span><b>${aed0(k.earned)}</b></div>
      </div>
      <div class="grid2">
        <div class="card">${shareBlock(d.link, p.referral_code, wa)}</div>
        <div class="card"><h2 style="font-size:20px;margin-bottom:12px">Earnings, last 6 months</h2>
          <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;align-items:end;height:150px">
            ${months.map((m) => `<div title="${aed0(by[m] || 0)}" style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%"><small style="font-size:11px">${by[m] ? aed0(by[m]).replace('AED ', '') : ''}</small><span style="width:100%;border-radius:8px 8px 2px 2px;background:${by[m] ? 'var(--y)' : '#EFEDE8'};height:${Math.max(4, ((by[m] || 0) / mx) * 110)}px"></span><small style="font-size:11px;color:var(--muted)">${MONTHS[+m.slice(5) - 1]}</small></div>`).join('')}
          </div></div>
      </div>
      <div class="card scroll"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h2 style="font-size:20px">Latest referrals</h2><a href="#referrals" style="font-size:14px">See all</a></div>
        ${d.recent.length ? `<table class="stack"><thead><tr><th>Business</th><th>Service</th><th>Referred</th><th>Status</th></tr></thead><tbody>${d.recent.map((r) => `<tr><td data-l="Business"><b>${esc(r.business_name)}</b></td><td data-l="Service">${esc(r.service || '—')}</td><td data-l="Referred">${fmtDate(r.created_at)}</td><td data-l="Status">${refTag(r.status)}</td></tr>`).join('')}</tbody></table>` : empty('No referrals yet. Share your link or add your first referral.')}</div>
      ${!p.iban ? '<div class="banner">Add your bank details under <a href="#profile">Bank & profile</a> so we can pay your fees.</div>' : ''}`;
    wireShare(main);
    $('[data-refer]', main).addEventListener('click', () => referForm('Refer a client', '/partner/referrals', 'Our team will contact them within one working day and keep you updated here.'));
  };

  PARTNER.referrals = async (main) => {
    const { referrals } = await api('GET', '/partner/referrals');
    main.innerHTML = header('My referrals', 'Every business you have introduced, and where it stands.', '<button class="btn y sm" data-refer>+ Refer a client</button>') + `
      <div class="funnel"><div><b>${referrals.length}</b>Referred</div><div><b>${referrals.filter((r) => r.status === 'converted').length}</b>Became clients</div><div><b>${referrals.filter((r) => r.commission_status).length}</b>Fees earned</div></div>
      <div class="card scroll">${referrals.length ? `<table class="stack"><thead><tr><th>Business</th><th>Contact</th><th>Service</th><th>How</th><th>Referred</th><th>Status</th><th>Your fee</th></tr></thead><tbody>
        ${referrals.map((r) => `<tr><td data-l="Business"><b>${esc(r.business_name)}</b></td><td data-l="Contact">${esc(r.contact_name)}<br><small>${esc(r.phone)}</small></td><td data-l="Service">${esc(r.service || '—')}</td>
          <td data-l="How">${r.source === 'link' ? 'Your link' : 'Added by you'}</td><td data-l="Referred">${fmtDate(r.created_at)}</td><td data-l="Status">${refTag(r.status)}</td>
          <td data-l="Your fee">${r.commission_status ? comTag(r.commission_status) : r.awaiting_payment ? '<span class="tag t-warn">After first payment</span>' : '—'}</td></tr>`).join('')}
      </tbody></table>` : empty('No referrals yet.')}</div>`;
    $('[data-refer]', main).addEventListener('click', () => referForm('Refer a client', '/partner/referrals', 'Our team will contact them within one working day.'));
  };

  PARTNER.earnings = async (main) => {
    const [{ commissions }, o] = await Promise.all([api('GET', '/partner/commissions'), api('GET', '/partner/overview')]);
    main.innerHTML = header('Earnings & payouts', `${aed0(o.fee_aed)} for every referred client who pays their first invoice.`) + `
      <div class="kpis"><div class="card kpi"><span class="lab">Total earned</span><b>${aed0(o.kpi.earned)}</b></div>
        <div class="card kpi"><span class="lab">Waiting to be paid</span><b>${aed0(o.kpi.to_be_paid)}</b></div>
        <div class="card kpi"><span class="lab">Paid to you</span><b>${aed0(o.kpi.paid)}</b></div></div>
      <div class="card scroll">${commissions.length ? `<table class="stack"><thead><tr><th>Client</th><th>Earned</th><th class="num">Fee</th><th>Status</th><th>Paid</th><th>Payment ref</th></tr></thead><tbody>
        ${commissions.map((c) => `<tr><td data-l="Client"><b>${esc(c.company_name)}</b></td><td data-l="Earned">${fmtDate(c.earned_at)}</td><td class="num" data-l="Fee">${aed(c.amount_aed)}</td><td data-l="Status">${comTag(c.status)}</td><td data-l="Paid">${c.paid_at ? fmtDate(c.paid_at) : '—'}</td><td data-l="Ref">${esc(c.payout_ref || '—')}</td></tr>`).join('')}
      </tbody></table>` : empty('No fees yet. You earn a fee when a business you referred pays its first invoice.')}</div>
      <p class="sample">Fees are paid by bank transfer to the account under Bank & profile, usually within 30 days of being earned.</p>`;
  };

  PARTNER.kit = async (main) => {
    const d = await api('GET', '/partner/overview');
    const msgs = [
      ['WhatsApp message', `Hi! If you need help with VAT, Corporate Tax or e-invoicing in the UAE, I recommend The VAT Consultant. They are an FTA approved tax agency in Dubai. Free first consultation: ${d.link}`],
      ['Email signature line', `Tax partner: The VAT Consultant – FTA approved tax agency. Free consultation: ${d.link}`],
      ['Social media post', `Corporate Tax returns, VAT filings and e-invoicing deadlines are coming up. Get them handled by FTA approved experts at The VAT Consultant. Book a free consultation: ${d.link}`],
    ];
    main.innerHTML = header('Share & promote', 'Ready-made messages with your link already in them.') + `
      <div class="card">${shareBlock(d.link, d.partner.referral_code, msgs[0][1])}</div>
      ${msgs.map(([t, m], i) => `<div class="card" style="display:flex;flex-direction:column;gap:10px"><span class="lab">${esc(t)}</span><p style="margin:0;white-space:pre-wrap">${esc(m)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn o sm" data-copy="${esc(m)}">Copy</button>${i === 0 ? `<a class="btn y sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(m)}">Open WhatsApp</a>` : ''}</div></div>`).join('')}
      <div class="card"><span class="lab">Good to know</span><ul style="margin:8px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:14px">
        <li>Visitors who open your link and request a call back are linked to you automatically.</li>
        <li>You can also add a referral yourself under My referrals.</li>
        <li>Please do not make promises about prices or tax outcomes. Our team will advise each client.</li></ul></div>`;
    wireShare(main);
  };

  PARTNER.profile = async (main) => {
    const { partner: p } = await api('GET', '/partner/overview');
    main.innerHTML = header('Bank & profile', p.company_name) + `
      <div class="card" style="max-width:640px"><form class="form" id="pf" novalidate>
        <h2 style="font-size:20px">Contact</h2>
        <div class="row"><label>Contact name<input name="contact_name" value="${esc(p.contact_name)}" maxlength="120"></label><label>Phone<input name="phone" value="${esc(p.phone)}" maxlength="24"></label></div>
        <label>Email <small>Contact us to change</small><input value="${esc(p.email)}" disabled></label>
        <h2 style="font-size:20px;margin-top:8px">Bank details for payouts</h2>
        <label>Bank name<input name="bank_name" value="${esc(p.bank_name || '')}" maxlength="120"></label>
        <label>Account name<input name="account_name" value="${esc(p.account_name || '')}" maxlength="120"></label>
        <label>IBAN <small>AE followed by 21 digits</small><input name="iban" value="${esc(p.iban || '')}" maxlength="34" autocomplete="off"></label>
        <p class="err" hidden></p><div><button class="btn y" type="submit">Save</button></div></form></div>`;
    $('#pf').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, err = $('.err', f); err.hidden = true;
      try { await api('PATCH', '/partner/profile', { contact_name: val(f, 'contact_name'), phone: val(f, 'phone'), bank_name: val(f, 'bank_name'), account_name: val(f, 'account_name'), iban: val(f, 'iban') }); toast('Saved.'); }
      catch (x) { err.textContent = x.message; err.hidden = false; }
    });
  };

  // ==================================================================
  // TEAM: referrals, partners, payouts, programme settings
  // ==================================================================
  let refFilter = '';
  TEAM.referrals = async (main) => {
    const [{ referrals }, { clients }] = await Promise.all([api('GET', `/admin/referrals?status=${refFilter}`), api('GET', '/admin/clients')]);
    main.innerHTML = header('Referrals', 'Businesses introduced by partners and clients.') + `
      <div class="pill-s" role="group" aria-label="Filter">${[['', 'All'], ['new', 'New'], ['contacted', 'Contacted'], ['converted', 'Became clients'], ['lost', 'Did not proceed']].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === refFilter}">${l}</button>`).join('')}</div>
      <div class="card scroll">${referrals.length ? `<table class="stack"><thead><tr><th>Business</th><th>Referred by</th><th>Service</th><th>Received</th><th>Status</th><th></th></tr></thead><tbody>
        ${referrals.map((r) => `<tr><td data-l="Business"><b>${esc(r.business_name)}</b><br><small>${esc(r.contact_name)} · <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></small>${r.notes ? `<br><small style="color:var(--muted)">${esc(r.notes)}</small>` : ''}</td>
          <td data-l="Referred by">${r.referrer_type === 'partner' ? `<a href="#partners/${esc(r.referrer_id)}">${esc(r.referrer_name)}</a> <span class="tag t-info">Partner</span>` : `<a href="#clients/${esc(r.referrer_id)}">${esc(r.referrer_name)}</a> <span class="tag t-mute">Client</span>`}<br><small style="color:var(--muted)">${r.source === 'link' ? 'Via referral link' : r.source === 'admin' ? 'Added by team' : 'Submitted in dashboard'}</small></td>
          <td data-l="Service">${esc(r.service || '—')}</td><td data-l="Received">${fmtDate(r.created_at)}</td><td data-l="Status">${refTag(r.status)}</td>
          <td style="white-space:nowrap">${r.client_id ? `<a class="btn o sm" href="#clients/${esc(r.client_id)}">Open client</a>` : `<select data-st="${esc(r.id)}" aria-label="Status">${['new', 'contacted', 'lost'].map((s) => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${REF_STATUS[s]}</option>`).join('')}</select> <button class="btn y sm" data-conv="${esc(r.id)}">Convert</button>`}</td></tr>`).join('')}
      </tbody></table>` : empty('No referrals.')}</div>`;
    $$('[data-f]', main).forEach((b) => b.addEventListener('click', () => { refFilter = b.dataset.f; route(); }));
    $$('[data-st]', main).forEach((s) => s.addEventListener('change', async () => { try { await api('PATCH', `/admin/referrals/${s.dataset.st}`, { status: s.value }); toast('Updated.'); } catch (x) { toast(x.message); } }));
    $$('[data-conv]', main).forEach((b) => b.addEventListener('click', () => {
      const r = referrals.find((x) => x.id === b.dataset.conv);
      const free = clients.filter((c) => c.status !== 'closed');
      modal(`Convert ${r.business_name}`, `<p style="margin:0">Create a new client from this referral, or link it to a client you already added.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn y" data-new>Create new client</button></div>
        <label>Or link to an existing client<select name="client_id"><option value="">Choose a client</option>${free.map((c) => `<option value="${esc(c.id)}">${esc(c.company_name)}</option>`).join('')}</select></label>`,
      { submit: 'Link client', onSubmit: async (f, close) => {
        if (!val(f, 'client_id')) throw new Error('Choose a client, or create a new one.');
        await api('PATCH', `/admin/referrals/${r.id}`, { client_id: val(f, 'client_id') }); close(); toast('Referral linked. The reward is given when their first invoice is paid.'); route();
      } });
      $('#modalRoot [data-new]').addEventListener('click', () => { $('#modalRoot').innerHTML = ''; clientForm(null, { referral_id: r.id, company_name: r.business_name, contact_name: r.contact_name, contact_phone: r.phone, contact_email: r.email }); });
    }));
  };

  let ptFilter = '';
  TEAM.partners = async (main, id) => {
    if (id) return partnerDetail(main, id);
    const [{ partners }, { settings: st }] = await Promise.all([api('GET', `/admin/partners?status=${ptFilter}`), api('GET', '/admin/settings')]);
    const isAdmin = ME.role === 'admin';
    main.innerHTML = header('Partners', 'Agents and firms who refer clients for a fixed fee.', isAdmin ? '<button class="btn o sm" data-settings>Programme settings</button><button class="btn y sm" data-add>+ Add partner</button>' : '') + `
      <div class="kpis"><div class="card kpi"><span class="lab">Partner fee per client</span><b>${aed0(st.partner_commission_aed)}</b></div>
        <div class="card kpi"><span class="lab">Client refers: they get</span><b>${aed0(st.referrer_credit_aed)}</b><span style="font-size:13px;color:var(--muted)">credit on next invoice</span></div>
        <div class="card kpi"><span class="lab">New client gets</span><b>${aed0(st.referee_discount_aed)}</b><span style="font-size:13px;color:var(--muted)">off first invoice</span></div></div>
      <div class="pill-s" role="group" aria-label="Filter">${[['', 'All'], ['pending', 'Applications'], ['approved', 'Approved'], ['suspended', 'Suspended'], ['rejected', 'Rejected']].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === ptFilter}">${l}</button>`).join('')}</div>
      <div class="card scroll">${partners.length ? `<table class="stack"><thead><tr><th>Partner</th><th>Type</th><th>Code</th><th>Referrals</th><th class="num">Owed</th><th class="num">Paid</th><th>Status</th><th></th></tr></thead><tbody>
        ${partners.map((p) => `<tr><td data-l="Partner"><a href="#partners/${esc(p.id)}"><b>${esc(p.company_name)}</b></a><br><small>${esc(p.contact_name)} · ${esc(p.phone)}</small></td><td data-l="Type">${esc(p.partner_type.replace('_', ' '))}</td>
          <td data-l="Code">${p.referral_code ? `<code>${esc(p.referral_code)}</code>` : '—'}</td><td data-l="Referrals">${p.referrals} <small style="color:var(--muted)">(${p.converted} clients)</small></td>
          <td class="num" data-l="Owed">${p.owed ? aed0(p.owed) : '—'}</td><td class="num" data-l="Paid">${p.paid ? aed0(p.paid) : '—'}</td>
          <td data-l="Status"><span class="tag ${p.status === 'approved' ? 't-ok' : p.status === 'pending' ? 't-warn' : 't-mute'}">${p.status === 'pending' ? 'New application' : esc(p.status)}</span></td>
          <td style="white-space:nowrap">${p.status === 'pending' && isAdmin ? `<button class="btn y sm" data-approve="${esc(p.id)}">Approve</button> <button class="linkbtn" data-reject="${esc(p.id)}">Reject</button>` : `<a class="btn o sm" href="#partners/${esc(p.id)}">Open</a>`}</td></tr>`).join('')}
      </tbody></table>` : empty('No partners yet. Share the "Become a partner" page from your website.')}</div>`;
    $$('[data-f]', main).forEach((b) => b.addEventListener('click', () => { ptFilter = b.dataset.f; route(); }));
    $$('[data-approve]', main).forEach((b) => b.addEventListener('click', () => approvePartner(b.dataset.approve)));
    $$('[data-reject]', main).forEach((b) => b.addEventListener('click', async () => { if (!confirm('Reject this application?')) return; await api('POST', `/admin/partners/${b.dataset.reject}/reject`); toast('Application rejected.'); route(); }));
    const sb = $('[data-settings]', main); if (sb) sb.addEventListener('click', () => settingsForm(st));
    const ab = $('[data-add]', main); if (ab) ab.addEventListener('click', () => modal('Add partner', `
      <label>Company name<input name="company_name" required maxlength="200"></label>
      <div class="row"><label>Contact name<input name="contact_name" required maxlength="120"></label><label>Phone<input name="phone" required maxlength="24"></label></div>
      <div class="row"><label>Email (their login)<input name="email" type="email" required></label><label>Type<select name="partner_type"><option value="agent">Agent</option><option value="business_setup">Business setup firm</option><option value="accountant">Accountant</option><option value="bank">Bank</option><option value="other">Other</option></select></label></div>
      <label>Fee per client (AED) <small>Leave empty to use the standard ${aed0(st.partner_commission_aed)}</small><input name="commission_aed" type="number" min="0" step="1"></label>`,
    { wide: true, submit: 'Add and approve', onSubmit: async (f, close) => {
      const r = await api('POST', '/admin/partners', { company_name: val(f, 'company_name'), contact_name: val(f, 'contact_name'), phone: val(f, 'phone'), email: val(f, 'email'), partner_type: val(f, 'partner_type'), commission_aed: val(f, 'commission_aed') === '' ? null : Number(val(f, 'commission_aed')) });
      close(); await approvePartner(r.partner.id, true);
    } }));
  };

  async function approvePartner(id, skipConfirm) {
    if (!skipConfirm && !confirm('Approve this partner? They will get a login and a referral code.')) return;
    try {
      const r = await api('POST', `/admin/partners/${id}/approve`);
      showResult('Partner approved', `<p style="margin:0">Referral code: <span class="code-chip" style="font-size:16px">${esc(r.referral_code)}</span></p>${tempPwHtml(r.login_email, r.temporary_password).replace('/portal</b>.', '/portal</b> using the <b>Partner</b> tab.')}`);
      route();
    } catch (x) { toast(x.message); }
  }

  function settingsForm(st) {
    modal('Programme settings', `
      <label>Partner fee per client (AED) <small>Earned when the referred client pays their first invoice</small><input name="partner_commission_aed" type="number" min="0" step="1" value="${st.partner_commission_aed}"></label>
      <label>Client reward (AED) <small>Credit for the client who referred, after the new client pays</small><input name="referrer_credit_aed" type="number" min="0" step="1" value="${st.referrer_credit_aed}"></label>
      <label>New client discount (AED) <small>Off the first invoice of a business referred by a client</small><input name="referee_discount_aed" type="number" min="0" step="1" value="${st.referee_discount_aed}"></label>
      <p class="sample" style="margin:0">Changes apply to rewards earned from now on.</p>`,
    { onSubmit: async (f, close) => { await api('PUT', '/admin/settings', { partner_commission_aed: Number(val(f, 'partner_commission_aed')), referrer_credit_aed: Number(val(f, 'referrer_credit_aed')), referee_discount_aed: Number(val(f, 'referee_discount_aed')) }); close(); toast('Settings saved.'); route(); } });
  }

  async function partnerDetail(main, id) {
    const d = await api('GET', `/admin/partners/${encodeURIComponent(id)}`);
    const p = d.partner, isAdmin = ME.role === 'admin';
    main.innerHTML = header(p.company_name, `${p.contact_name} · ${p.email} · ${p.phone}`, `<a class="btn o sm" href="#partners">All partners</a>${isAdmin && p.status === 'pending' ? '<button class="btn y sm" data-approve>Approve</button>' : ''}${isAdmin && p.status === 'approved' ? '<button class="btn o sm" data-suspend>Suspend</button>' : ''}${isAdmin && p.status === 'suspended' ? '<button class="btn y sm" data-reactivate>Reactivate</button>' : ''}${isAdmin && ['approved', 'suspended'].includes(p.status) ? '<button class="btn o sm" data-fee>Set fee</button>' : ''}`) + `
      <div class="kpis"><div class="card kpi"><span class="lab">Status</span><b style="font-size:20px">${esc(p.status)}</b></div>
        <div class="card kpi"><span class="lab">Code</span><b style="font-size:20px">${esc(p.referral_code || '—')}</b></div>
        <div class="card kpi"><span class="lab">Fee per client</span><b style="font-size:20px">${p.commission_aed != null ? aed0(p.commission_aed) : 'Standard'}</b></div>
        <div class="card kpi"><span class="lab">Bank</span><b style="font-size:14px">${esc(p.bank_name || '—')}<br>${esc(p.iban || 'No IBAN yet')}</b></div></div>
      ${p.how_they_refer ? `<div class="card"><span class="lab">From their application</span><p style="margin:6px 0 0">${esc(p.how_they_refer)}</p></div>` : ''}
      <div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">Referrals (${d.referrals.length})</h2>${d.referrals.length ? `<table class="stack"><thead><tr><th>Business</th><th>Received</th><th>Status</th><th>Client</th></tr></thead><tbody>${d.referrals.map((r) => `<tr><td data-l="Business"><b>${esc(r.business_name)}</b><br><small>${esc(r.contact_name)} · ${esc(r.phone)}</small></td><td data-l="Received">${fmtDate(r.created_at)}</td><td data-l="Status">${refTag(r.status)}</td><td data-l="Client">${r.client_id ? `<a href="#clients/${esc(r.client_id)}">${esc(r.client_name)}</a>` : '—'}</td></tr>`).join('')}</tbody></table>` : empty('No referrals yet.')}</div>
      <div class="card scroll"><h2 style="font-size:20px;margin-bottom:8px">Fees</h2>${d.commissions.length ? `<table class="stack"><thead><tr><th>Client</th><th>Earned</th><th class="num">Fee</th><th>Status</th><th>Ref</th></tr></thead><tbody>${d.commissions.map((c) => `<tr><td data-l="Client">${esc(c.company_name)}</td><td data-l="Earned">${fmtDate(c.earned_at)}</td><td class="num" data-l="Fee">${aed(c.amount_aed)}</td><td data-l="Status">${comTag(c.status)}</td><td data-l="Ref">${esc(c.payout_ref || '—')}</td></tr>`).join('')}</tbody></table>` : empty('No fees yet.')}</div>`;
    const on = (sel, fn) => { const b = $(sel, main); if (b) b.addEventListener('click', fn); };
    on('[data-approve]', () => approvePartner(p.id));
    on('[data-suspend]', async () => { if (!confirm('Suspend this partner? They will be signed out and their link will stop working.')) return; await api('PATCH', `/admin/partners/${p.id}`, { status: 'suspended' }); route(); });
    on('[data-reactivate]', async () => { await api('PATCH', `/admin/partners/${p.id}`, { status: 'approved' }); route(); });
    on('[data-fee]', () => modal('Fee for this partner', `<label>Fee per client (AED) <small>Leave empty for the standard fee</small><input name="fee" type="number" min="0" step="1" value="${p.commission_aed ?? ''}"></label>`,
      { onSubmit: async (f, close) => { await api('PATCH', `/admin/partners/${p.id}`, { commission_aed: val(f, 'fee') === '' ? null : Number(val(f, 'fee')) }); close(); toast('Fee updated.'); route(); } }));
  }

  let payFilter = '';
  TEAM.payouts = async (main) => {
    const { commissions } = await api('GET', `/admin/commissions?status=${payFilter}`);
    const owed = commissions.filter((c) => ['earned', 'approved'].includes(c.status)).reduce((t, c) => t + Number(c.amount_aed), 0);
    const isAdmin = ME.role === 'admin';
    main.innerHTML = header('Partner payouts', payFilter ? '' : `${aed0(owed)} owed to partners`) + `
      <div class="pill-s" role="group" aria-label="Filter">${[['', 'All'], ['earned', 'Earned'], ['approved', 'Approved'], ['paid', 'Paid'], ['cancelled', 'Cancelled']].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === payFilter}">${l}</button>`).join('')}</div>
      <div class="card scroll">${commissions.length ? `<table class="stack"><thead><tr><th>Partner</th><th>For client</th><th>Earned</th><th class="num">Fee</th><th>Bank</th><th>Status</th>${isAdmin ? '<th></th>' : ''}</tr></thead><tbody>
        ${commissions.map((c) => `<tr><td data-l="Partner"><a href="#partners/${esc(c.partner_id)}"><b>${esc(c.partner_name)}</b></a></td><td data-l="Client"><a href="#clients/${esc(c.client_id)}">${esc(c.client_name)}</a></td><td data-l="Earned">${fmtDate(c.earned_at)}</td>
          <td class="num" data-l="Fee">${aed(c.amount_aed)}</td><td data-l="Bank"><small>${esc(c.account_name || '')}<br>${esc(c.iban || 'No IBAN on file')}</small></td><td data-l="Status">${comTag(c.status)}${c.payout_ref ? `<br><small>${esc(c.payout_ref)}</small>` : ''}</td>
          ${isAdmin ? `<td style="white-space:nowrap">${c.status === 'earned' ? `<button class="btn o sm" data-ok="${esc(c.id)}">Approve</button> ` : ''}${['earned', 'approved'].includes(c.status) ? `<button class="btn y sm" data-pay="${esc(c.id)}">Mark paid</button> <button class="linkbtn" data-cancel="${esc(c.id)}">Cancel</button>` : ''}</td>` : ''}</tr>`).join('')}
      </tbody></table>` : empty('No partner fees.')}</div>`;
    $$('[data-f]', main).forEach((b) => b.addEventListener('click', () => { payFilter = b.dataset.f; route(); }));
    $$('[data-ok]', main).forEach((b) => b.addEventListener('click', async () => { await api('PATCH', `/admin/commissions/${b.dataset.ok}`, { status: 'approved' }); toast('Approved for payout.'); route(); }));
    $$('[data-cancel]', main).forEach((b) => b.addEventListener('click', async () => { if (!confirm('Cancel this fee?')) return; await api('PATCH', `/admin/commissions/${b.dataset.cancel}`, { status: 'cancelled' }); route(); }));
    $$('[data-pay]', main).forEach((b) => b.addEventListener('click', () => modal('Mark fee as paid', '<label>Bank transfer reference<input name="ref" required maxlength="120"></label>',
      { submit: 'Mark paid', onSubmit: async (f, close) => { if (!val(f, 'ref')) throw new Error('Please enter the transfer reference.'); await api('PATCH', `/admin/commissions/${b.dataset.pay}`, { status: 'paid', payout_ref: val(f, 'ref') }); close(); toast('Marked as paid.'); route(); } })));
  };

  // ------------------------------------------------------------------ start
  (async () => {
    try { ME = (await api('GET', '/auth/me')).user; } catch (_) { ME = null; }
    route();
  })();
})();
