// My profile (like "Profile" in the old admin): my name, and my password.
import { useState } from 'react';
import { api, fmtDateTime } from '../api.js';
import { Btn, Card, Field, PageHead, useToast } from '../ui.jsx';

export default function Profile({ user, onSaved }) {
  const [name, setName] = useState(user.name || '');
  const [pw, setPw] = useState({ current_password: '', new_password: '', again: '' });
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState({});
  const toast = useToast();
  const saveName = async () => {
    setErr({}); setBusy('name');
    try { await api.put('/api/cms/profile', { name }); onSaved({ ...user, name: name.trim() }); toast('Name saved.'); }
    catch (e) { setErr({ name: e.message }); }
    setBusy('');
  };
  const savePw = async () => {
    setErr({});
    if (pw.new_password !== pw.again) return setErr({ pw: 'The two new passwords are not the same.' });
    setBusy('pw');
    try {
      await api.post('/api/auth/change-password', { current_password: pw.current_password, new_password: pw.new_password });
      setPw({ current_password: '', new_password: '', again: '' }); toast('Password changed.');
    } catch (e) { setErr({ pw: e.message }); }
    setBusy('');
  };
  return (
    <>
      <PageHead title="My profile" sub={`${user.email} · ${user.role === 'admin' ? 'Administrator' : 'Staff'}${user.last_login_at ? ' · last sign-in ' + fmtDateTime(user.last_login_at) : ''}`} />
      <div className="a-grid-2">
        <Card title="Your details">
          <Field label="Name"><input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email" hint="Ask an administrator to change your email."><input value={user.email} disabled /></Field>
          {err.name && <div className="a-alert" role="alert">{err.name}</div>}
          <div><Btn kind="dark" busy={busy === 'name'} disabled={!name.trim() || name.trim() === user.name} onClick={saveName}>Save name</Btn></div>
        </Card>
        <Card title="Change password">
          <Field label="Current password"><input type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></Field>
          <Field label="New password" hint="At least 10 characters."><input type="password" autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></Field>
          <Field label="New password again"><input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
          {err.pw && <div className="a-alert" role="alert">{err.pw}</div>}
          <div><Btn kind="dark" busy={busy === 'pw'} disabled={!pw.current_password || !pw.new_password} onClick={savePw}>Change password</Btn></div>
        </Card>
      </div>
    </>
  );
}
