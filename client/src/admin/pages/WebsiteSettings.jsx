// Website settings (like "Website Settings" in the old admin): website info,
// contacts, logo & icon, notifications and website status, in tabs.
import { useEffect, useState } from 'react';
import { api, fmtDateTime } from '../api.js';
import { Btn, Card, Field, Icon, Link, Loading, PageHead, Switch, Tabs, BASE, useLoad, useQueryState, useToast } from '../ui.jsx';

const TABS = ['Logo & icon', 'Website info', 'Contacts', 'Notifications', 'Website status'];
const LONG = ['site_title', 'site_description', 'site_keywords', 'contact_address', 'site_close_message'];

export default function WebsiteSettings() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/website'), []);
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState('');
  const [q, setQ] = useQueryState({ tab: 'Website info' });
  const toast = useToast();
  useEffect(() => { if (data) setVals(Object.fromEntries(data.settings.map((s) => [s.key, s.value]))); }, [data]);
  if (!data) return <><PageHead title="Website settings" /><Loading error={error} retry={reload} /></>;
  const tab = TABS.includes(q.tab) ? q.tab : 'Website info';
  const v = (k) => vals[k] ?? '';
  const set = (k, x) => setVals((o) => ({ ...o, [k]: x }));
  const changed = data.settings.filter((s) => (vals[s.key] ?? s.value) !== s.value);
  const save = async () => {
    setBusy(true);
    try {
      const r = await api.put('/api/cms/website', { values: Object.fromEntries(changed.map((s) => [s.key, vals[s.key]])) });
      toast(r.changed.length ? `Saved ${r.changed.length} change${r.changed.length > 1 ? 's' : ''}.` : 'Nothing changed.'); reload();
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const upload = async (key, file) => {
    setUpErr('');
    try { const r = await api.upload('/api/cms/uploads?folder=site', file); set(key, r.url); } catch (e) { setUpErr(e.message); }
  };
  const count = (t) => changed.filter((s) => s.grp === t).length || null;
  const rows = data.settings.filter((s) => s.grp === tab);
  const field = (s) => {
    const cls = 'a-set' + (LONG.includes(s.key) ? ' wide' : '') + (v(s.key) !== s.value ? ' changed' : '');
    const hint = `Updated ${fmtDateTime(s.updated_at)}`;
    if (s.key === 'site_logo' || s.key === 'site_favicon') {
      return (
        <div key={s.key} className={cls}>
          <Field label={s.label} hint={s.key === 'site_logo' ? 'PNG or SVG with a clear background works best.' : 'A square picture, at least 64 × 64 px.'}>
            <div className="a-pic-row">
              {v(s.key) ? <img src={v(s.key)} alt="" className={s.key === 'site_favicon' ? 'a-fav' : ''} /> : <span className="a-post-noimg"><Icon name="image" /></span>}
              <label className="a-btn light a-upload"><Icon name="image" size={17} /><span>Change</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr" onChange={(e) => e.target.files[0] && upload(s.key, e.target.files[0])} /></label>
            </div>
          </Field>
        </div>
      );
    }
    if (s.key === 'notify_new_enquiries') {
      return <div key={s.key} className={cls}><Field label={s.label} hint={hint}><Switch checked={v(s.key) === 'yes'} onChange={(x) => set(s.key, x ? 'yes' : 'no')} label={v(s.key) === 'yes' ? 'On' : 'Off'} /></Field></div>;
    }
    if (s.key === 'site_status') {
      return (
        <div key={s.key} className={cls}>
          <Field label={s.label} hint={hint}>
            <div className="a-seg">
              <button type="button" aria-pressed={v(s.key) === 'open'} onClick={() => set(s.key, 'open')}>Open</button>
              <button type="button" aria-pressed={v(s.key) === 'closed'} onClick={() => set(s.key, 'closed')}>Closed</button>
            </div>
          </Field>
        </div>
      );
    }
    return (
      <div key={s.key} className={cls}>
        <Field label={s.label} hint={hint}>
          {LONG.includes(s.key)
            ? <textarea rows={s.key === 'site_description' || s.key === 'site_close_message' ? 3 : 2} value={v(s.key)} onChange={(e) => set(s.key, e.target.value)} />
            : <input type={s.key.includes('email') ? 'email' : 'text'} value={v(s.key)} onChange={(e) => set(s.key, e.target.value)} />}
        </Field>
      </div>
    );
  };
  return (
    <>
      <PageHead title="Website settings" sub="The website's name, search engine text, contacts, logo, notifications and status.">
        <Btn kind="dark" icon="check" busy={busy} disabled={!changed.length} onClick={save}>{changed.length ? `Save ${changed.length} change${changed.length > 1 ? 's' : ''}` : 'Saved'}</Btn>
      </PageHead>
      <Card>
        <Tabs tabs={TABS.map((t) => [t, t, count(t)])} value={tab} onChange={(t) => setQ({ tab: t })} />
        {tab === 'Website info' && <p className="a-hint">Shown in Google results and when the website is shared. Each page also has its own title.</p>}
        {tab === 'Notifications' && <p className="a-hint">Where new enquiries should be emailed. Sending email needs a mail account on the server, which is not set up yet, so this is only stored for now.</p>}
        {tab === 'Website status' && <p className="a-hint">“Closed” is for maintenance: visitors would see the close message instead of the website. It is only stored for now and does not close the website yet.</p>}
        <div className="a-set-grid">{rows.map(field)}</div>
        {upErr && <div className="a-alert" role="alert">{upErr}</div>}
        {tab === 'Contacts' && <p className="a-hint">Social links are in <Link to={BASE + '/site-settings'}>Site settings</Link>.</p>}
      </Card>
    </>
  );
}
