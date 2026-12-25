// /superadmin: sign-in, then the sidebar and the section that the address names.
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { BASE, Btn, Field, Icon, Link, Loading, navigate, useLocation } from './ui.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { BlogList, BlogEdit, Categories } from './pages/Blog.jsx';
import Products from './pages/Products.jsx';
import Settings from './pages/Settings.jsx';
import { WhatsappNumbers, WhatsappRequests } from './pages/Whatsapp.jsx';
import Leads from './pages/Leads.jsx';
import Users from './pages/Users.jsx';
import Calendar from './pages/Calendar.jsx';
import { Analytics, Visitors } from './pages/Analytics.jsx';
import WebsiteSettings from './pages/WebsiteSettings.jsx';
import Profile from './pages/Profile.jsx';
import { NewMenu, TopSearch } from './topbar.jsx';

// Sidebar, in the order of the old admin: [section permission, address, label, icon, sub-items?]
const NAV = [
  ['Main', [
    ['dashboard', '', 'Dashboard', 'dashboard'],
    ['blog', '/blog', 'Blog', 'blog', [['/blog', 'Blog'], ['/blog/categories', 'Categories of Blog']]],
    ['products', '/products', 'Products & prices', 'products'],
    ['whatsapp', '/whatsapp-numbers', 'WhatsApp numbers', 'phone'],
    ['whatsapp', '/whatsapp-requests', 'WhatsApp requests', 'whatsapp'],
    ['settings', '/site-settings', 'Site settings', 'settings'],
    ['leads', '/customer-data', 'Customer data', 'leads'],
  ]],
  ['Reports', [
    ['analytics', '/visitors', 'Visitors', 'analytics'],
    ['calendar', '/calendar', 'Calendar', 'calendar'],
  ]],
  ['Settings', [
    ['users', '/users', 'Users & permissions', 'users'],
    ['website', '/website-settings', 'Website settings', 'site'],
  ]],
];

function route(path, can, me, setMe) {
  const p = path.slice(BASE.length) || '';
  const m = (re) => p.match(re);
  if (p === '' && can('dashboard')) return <Dashboard />;
  if (p === '/blog' && can('blog')) return <BlogList />;
  if (p === '/blog/categories' && can('blog')) return <Categories />;
  if (p === '/blog/new' && can('blog')) return <BlogEdit id={null} />;
  if (m(/^\/blog\/(\d+)$/) && can('blog')) return <BlogEdit id={Number(m(/^\/blog\/(\d+)$/)[1])} />;
  if (p === '/products' && can('products')) return <Products />;
  if (p === '/site-settings' && can('settings')) return <Settings />;
  if (p === '/whatsapp-numbers' && can('whatsapp')) return <WhatsappNumbers />;
  if (p === '/whatsapp-requests' && can('whatsapp')) return <WhatsappRequests />;
  if (p === '/customer-data' && can('leads')) return <Leads />;
  if (p === '/users' && can('users')) return <Users />;
  if (p === '/calendar' && can('calendar')) return <Calendar />;
  if (p === '/visitors' && can('analytics')) return <Analytics />;
  if (p === '/visitors/history' && can('analytics')) return <Visitors />;
  if (p === '/website-settings' && can('website')) return <WebsiteSettings />;
  if (p === '/profile') return <Profile user={me} onSaved={setMe} />;
  return null;
}

function Login({ onDone }) {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Sign in | Admin | The VAT Consultant'; }, []);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api.post('/api/auth/login', { ...f, portal: 'team' }); onDone(r.user); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="a-login">
      <form className="a-login-card" onSubmit={submit}>
        <img src="/assets/img/logo.svg?v=2" alt="The VAT Consultant" className="a-login-logo" />
        <h1>Admin sign in</h1>
        <p>For The VAT Consultant team.</p>
        <Field label="Email"><input type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        {err && <div className="a-alert" role="alert">{err}</div>}
        <Btn kind="dark" type="submit" busy={busy} className="a-block">Sign in</Btn>
        <a className="a-login-back" href="/">← Back to the website</a>
      </form>
    </div>
  );
}

function ChangePassword({ user, onDone, onLogout }) {
  const [f, setF] = useState({ current_password: '', new_password: '', again: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.new_password !== f.again) return setErr('The two new passwords are not the same.');
    setBusy(true);
    try { await api.post('/api/auth/change-password', { current_password: f.current_password, new_password: f.new_password }); onDone({ ...user, must_change_pw: false }); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="a-login">
      <form className="a-login-card" onSubmit={submit}>
        <h1>Choose a new password</h1>
        <p>Hi {user.name}, please replace your temporary password before you continue.</p>
        <Field label="Temporary password"><input type="password" autoComplete="current-password" required value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} /></Field>
        <Field label="New password" hint="At least 10 characters."><input type="password" autoComplete="new-password" required minLength={10} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} /></Field>
        <Field label="New password again"><input type="password" autoComplete="new-password" required value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></Field>
        {err && <div className="a-alert" role="alert">{err}</div>}
        <Btn kind="dark" type="submit" busy={busy} className="a-block">Save password</Btn>
        <button type="button" className="a-login-back" onClick={onLogout}>Sign out</button>
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [open, setOpen] = useState(false);
  const { path } = useLocation();
  useEffect(() => { api.get('/api/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  useEffect(() => { setOpen(false); }, [path]);

  const logout = async () => { await api.post('/api/auth/logout').catch(() => {}); setUser(null); navigate(BASE, true); };
  if (user === undefined) return <Loading />;
  if (!user) return <Login onDone={setUser} />;
  if (!['admin', 'staff'].includes(user.role)) {
    return (
      <div className="a-login"><div className="a-login-card">
        <h1>No access</h1><p>This area is for The VAT Consultant team. Your account is a {user.role} account.</p>
        <a className="a-btn dark a-block" href="/portal/">Go to the portal</a>
        <button type="button" className="a-login-back" onClick={logout}>Sign out</button>
      </div></div>
    );
  }
  if (user.must_change_pw) return <ChangePassword user={user} onDone={setUser} onLogout={logout} />;

  const perms = new Set(user.permissions || []);
  const can = (k) => perms.has(k);
  const page = route(path, can, user, setUser);
  const first = NAV.flatMap(([, items]) => items).find(([k]) => can(k));
  const active = (to) => (to === '' ? path === BASE : path === BASE + to || path.startsWith(BASE + to + '/'));
  return (
    <div className={'a-shell' + (open ? ' nav-open' : '')}>
      <aside className="a-side" aria-label="Admin menu">
        <div className="a-brand">
          <img src="/assets/img/logo-dark.svg?v=2" alt="The VAT Consultant" />
          <span>Admin</span>
        </div>
        <nav>
          {NAV.map(([group, items]) => {
            const shown = items.filter(([k]) => can(k));
            if (!shown.length) return null;
            return (
              <div className="a-nav-group" key={group}>
                <span>{group}</span>
                {shown.map(([k, to, label, icon, subs]) => (subs ? (
                  <div key={to} className={'a-nav-sub' + (active(to) ? ' open' : '')}>
                    <Link to={BASE + to} aria-expanded={active(to)}><Icon name={icon} />{label}<Icon name="down-s" size={15} className="a-caret" /></Link>
                    {active(to) && <div className="a-nav-kids">{subs.map(([sto, slabel]) => (
                      <Link key={sto} to={BASE + sto} aria-current={path === BASE + sto || (sto === '/blog' && /^\/superadmin\/blog\/(new|\d+)$/.test(path)) ? 'page' : undefined}>{slabel}</Link>
                    ))}</div>}
                  </div>
                ) : (
                  <Link key={to} to={BASE + to} aria-current={active(to) ? 'page' : undefined}><Icon name={icon} />{label}</Link>
                )))}
              </div>
            );
          })}
        </nav>
        <div className="a-side-foot">
          <a href="/" target="_blank" rel="noopener"><Icon name="site" />View website<Icon name="ext" size={14} /></a>
        </div>
      </aside>
      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-menu-btn" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}><Icon name="menu" /></button>
          <NewMenu can={can} />
          <TopSearch can={can} />
          <a className="a-btn yellow a-web-btn" href="/" target="_blank" rel="noopener"><Icon name="ext" size={16} /><span>Website</span></a>
          <div className="a-user">
            <Link to={BASE + '/profile'} className="a-user-link" title="My profile">
              <span className="a-avatar" aria-hidden="true">{(user.name || '?').trim().charAt(0).toUpperCase()}</span>
              <span className="a-user-txt"><b>{user.name}</b><small>{user.role === 'admin' ? 'Administrator' : 'Staff'}</small></span>
            </Link>
            <Btn icon="out" onClick={logout} aria-label="Sign out" title="Sign out" />
          </div>
        </header>
        <main className="a-content" id="main">
          {page || (first
            ? <div className="a-empty big">This page does not exist or you do not have access to it. <Link className="a-btn dark" to={BASE + first[1]}>Go to {first[2]}</Link></div>
            : <div className="a-empty big">Your account has no sections yet. Please ask an administrator.</div>)}
        </main>
      </div>
      <button type="button" className="a-scrim" aria-label="Close menu" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1} />
    </div>
  );
}
