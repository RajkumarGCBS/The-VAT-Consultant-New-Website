// Site settings: phone numbers, email, address, social links, numbers and
// prices used on the website, grouped and saved together.
import { useEffect, useState } from 'react';
import { api, fmtDateTime } from '../api.js';
import { Btn, Card, Field, Loading, Modal, PageHead, useConfirm, useLoad, useToast } from '../ui.jsx';

const ORDER = ['Contact details', 'Social links', 'Numbers on the website', 'Prices', 'WhatsApp numbers for pages', 'General'];

export default function Settings() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/settings'), []);
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState(false);
  const [add, setAdd] = useState(null);
  const [err, setErr] = useState('');
  const toast = useToast();
  const confirm = useConfirm();
  useEffect(() => { if (data) setVals(Object.fromEntries(data.settings.map((s) => [s.key, s.value]))); }, [data]);
  if (!data) return <><PageHead title="Site settings" /><Loading error={error} retry={reload} /></>;
  const changed = data.settings.filter((s) => (vals[s.key] ?? s.value) !== s.value);
  const groups = [...new Set([...ORDER, ...data.settings.map((s) => s.grp)])].filter((g) => data.settings.some((s) => s.grp === g));
  const save = async () => {
    setBusy(true);
    try {
      const r = await api.put('/api/cms/settings', { values: Object.fromEntries(changed.map((s) => [s.key, vals[s.key]])) });
      toast(r.changed.length ? `Saved ${r.changed.length} change${r.changed.length > 1 ? 's' : ''}.` : 'Nothing changed.'); reload();
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const create = async () => {
    setErr('');
    try { await api.post('/api/cms/settings', add); toast('Setting added.'); setAdd(null); reload(); } catch (e) { setErr(e.message); }
  };
  const remove = async (s) => {
    if (!(await confirm(`Delete the setting "${s.label}"? Anything on the website that uses it will lose its value.`))) return;
    try { await api.del('/api/cms/settings/' + s.key); toast('Setting deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const isLong = (s) => /message|address/.test(s.key) || (s.value || '').length > 70;
  return (
    <>
      <PageHead title="Site settings" sub="Contact details, links and numbers used on the website.">
        <Btn onClick={() => { setErr(''); setAdd({ label: '', key: '', value: '', grp: 'General' }); }}>Add setting</Btn>
        <Btn kind="dark" icon="check" busy={busy} disabled={!changed.length} onClick={save}>{changed.length ? `Save ${changed.length} change${changed.length > 1 ? 's' : ''}` : 'Saved'}</Btn>
      </PageHead>
      {groups.map((g) => (
        <Card key={g} title={g}>
          <div className="a-set-grid">
            {data.settings.filter((s) => s.grp === g).map((s) => (
              <div key={s.key} className={'a-set' + (isLong(s) ? ' wide' : '') + ((vals[s.key] ?? s.value) !== s.value ? ' changed' : '')}>
                <Field label={s.label} hint={<>{s.key} · updated {fmtDateTime(s.updated_at)} · <button type="button" className="a-linkbtn" onClick={() => remove(s)}>Delete</button></>}>
                  {isLong(s)
                    ? <textarea rows={2} value={vals[s.key] ?? ''} onChange={(e) => setVals({ ...vals, [s.key]: e.target.value })} />
                    : <input value={vals[s.key] ?? ''} onChange={(e) => setVals({ ...vals, [s.key]: e.target.value })} />}
                </Field>
              </div>
            ))}
          </div>
        </Card>
      ))}
      {add && (
        <Modal title="Add setting" onClose={() => setAdd(null)} footer={<><Btn onClick={() => setAdd(null)}>Cancel</Btn><Btn kind="dark" onClick={create}>Add</Btn></>}>
          <Field label="Name"><input value={add.label} onChange={(e) => setAdd({ ...add, label: e.target.value })} placeholder="e.g. Office hours" /></Field>
          <Field label="Key" hint="Used by the website code. Left empty, it is made from the name."><input value={add.key} onChange={(e) => setAdd({ ...add, key: e.target.value })} placeholder="office_hours" /></Field>
          <Field label="Value"><input value={add.value} onChange={(e) => setAdd({ ...add, value: e.target.value })} /></Field>
          <Field label="Group"><select value={add.grp} onChange={(e) => setAdd({ ...add, grp: e.target.value })}>{ORDER.map((g) => <option key={g}>{g}</option>)}</select></Field>
          {err && <div className="a-alert" role="alert">{err}</div>}
        </Modal>
      )}
    </>
  );
}
