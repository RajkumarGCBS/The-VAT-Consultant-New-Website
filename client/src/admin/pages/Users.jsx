// Users & permissions: team accounts, their role and which sections staff can open.
import { useState } from 'react';
import { api, fmtDateTime } from '../api.js';
import { useOpenNew, Badge, Btn, Card, Field, Loading, Modal, PageHead, Switch, useConfirm, useLoad, useToast } from '../ui.jsx';

// Sections staff get when none are chosen (mirrors src/lib/permissions.js).
const DEFAULT_OFF = ['settings', 'website'];

function TempPassword({ info, onClose }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal title="Temporary password" onClose={onClose} footer={<Btn kind="dark" onClick={onClose}>Done</Btn>}>
      <p>Give this password to <b>{info.name}</b> ({info.email}). It is shown only once. They choose their own password when they first sign in at <b>/superadmin</b>.</p>
      <div className="a-temp-pw">
        <code>{info.pw}</code>
        <Btn onClick={() => { navigator.clipboard?.writeText(info.pw).then(() => setCopied(true)); }}>{copied ? 'Copied' : 'Copy'}</Btn>
      </div>
    </Modal>
  );
}

export default function Users() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/users'), []);
  const [edit, setEdit] = useState(null);
  const [pw, setPw] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  useOpenNew(!!data, () => {
    const d = Object.keys(data.sections).filter((k) => !DEFAULT_OFF.includes(k));
    setErr(''); setEdit({ name: '', email: '', role: 'staff', is_active: true, perms: d });
  });
  if (!data) return <><PageHead title="Users & permissions" /><Loading error={error} retry={reload} /></>;
  const sections = Object.entries(data.sections);
  const defaults = sections.map(([k]) => k).filter((k) => !DEFAULT_OFF.includes(k));
  const permsOf = (u) => { const own = (u.permissions || []).filter((k) => data.sections[k]); return own.length ? own : defaults; };

  const save = async () => {
    setErr(''); setBusy(true);
    try {
      if (edit.id) {
        await api.patch('/api/cms/users/' + edit.id, { name: edit.name, role: edit.role, is_active: edit.is_active, permissions: edit.role === 'staff' ? edit.perms : null });
        toast('User saved.');
      } else {
        const r = await api.post('/api/cms/users', { name: edit.name, email: edit.email, role: edit.role, permissions: edit.role === 'staff' ? edit.perms : null });
        setPw({ name: edit.name, email: edit.email, pw: r.temp_password });
      }
      setEdit(null); reload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const reset = async (u) => {
    if (!(await confirm(`Give ${u.name} a new temporary password? Their current password stops working and they are signed out.`, 'Reset password'))) return;
    try {
      const r = await api.post(`/api/cms/users/${u.id}/password`);
      if (!u.is_active) await api.patch('/api/cms/users/' + u.id, { is_active: true });
      setPw({ name: u.name, email: u.email, pw: r.temp_password }); reload();
    } catch (e) { toast(e.message, 'error'); }
  };
  const toggleActive = async (u) => {
    try { await api.patch('/api/cms/users/' + u.id, { is_active: !u.is_active }); toast(u.is_active ? `${u.name} switched off.` : `${u.name} switched on.`); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <>
      <PageHead title="Users & permissions" sub="Team accounts for /superadmin. Administrators can open everything; staff only the sections ticked for them.">
        <Btn kind="dark" icon="plus" onClick={() => { setErr(''); setEdit({ name: '', email: '', role: 'staff', is_active: true, perms: defaults }); }}>New user</Btn>
      </PageHead>
      <Card>
        <div className="a-table-w">
          <table className="a-table">
            <thead><tr><th>Name</th><th>Role</th><th>Can open</th><th>Last sign-in</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id} className={u.is_active ? '' : 'a-off'}>
                  <td><b>{u.name}</b><small className="a-sub">{u.email}</small></td>
                  <td><Badge tone={u.role === 'admin' ? 'dark' : 'grey'}>{u.role === 'admin' ? 'Administrator' : 'Staff'}</Badge></td>
                  <td className="a-perms">{u.role === 'admin' ? 'Everything' : permsOf(u).map((k) => data.sections[k]).filter(Boolean).join(', ')}</td>
                  <td className="nowrap">{u.last_login_at ? fmtDateTime(u.last_login_at) : 'Never'}</td>
                  <td>{u.is_active ? (u.must_change_pw ? <Badge tone="yellow">Waiting for first sign-in</Badge> : <Badge tone="green">Active</Badge>) : <Badge>Off</Badge>}</td>
                  <td className="a-row-act">
                    <Btn icon="edit" onClick={() => { setErr(''); setEdit({ ...u, perms: permsOf(u) }); }} aria-label="Edit" title="Edit" />
                    <Btn icon="key" onClick={() => reset(u)} aria-label="Set a temporary password" title="Set a temporary password" />
                    <Btn onClick={() => toggleActive(u)}>{u.is_active ? 'Switch off' : 'Switch on'}</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="a-hint pad">Accounts copied from the old admin start switched off: use the key button to give them a temporary password.</p>
      </Card>
      {edit && (
        <Modal wide title={edit.id ? 'Edit user' : 'New user'} onClose={() => setEdit(null)} footer={<><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="dark" busy={busy} onClick={save}>{edit.id ? 'Save' : 'Create user'}</Btn></>}>
          <div className="a-form-grid">
            <Field label="Name"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Email"><input type="email" value={edit.email} disabled={!!edit.id} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
            <Field label="Role" wide>
              <div className="a-seg">
                <button type="button" aria-pressed={edit.role === 'staff'} onClick={() => setEdit({ ...edit, role: 'staff' })}>Staff</button>
                <button type="button" aria-pressed={edit.role === 'admin'} onClick={() => setEdit({ ...edit, role: 'admin' })}>Administrator</button>
              </div>
            </Field>
            {edit.id && <Field label="Account" wide><Switch checked={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label={edit.is_active ? 'Can sign in' : 'Switched off'} /></Field>}
          </div>
          {edit.role === 'staff' ? (
            <Field label="Sections this user can open">
              <div className="a-checks cols">
                {sections.map(([k, label]) => (
                  <label key={k}><input type="checkbox" checked={edit.perms.includes(k)} onChange={(e) => setEdit({ ...edit, perms: e.target.checked ? [...edit.perms, k] : edit.perms.filter((x) => x !== k) })} />{label}</label>
                ))}
              </div>
            </Field>
          ) : <p className="a-hint">Administrators can open every section, including Users & permissions.</p>}
          {err && <div className="a-alert" role="alert">{err}</div>}
        </Modal>
      )}
      {pw && <TempPassword info={pw} onClose={() => setPw(null)} />}
    </>
  );
}
