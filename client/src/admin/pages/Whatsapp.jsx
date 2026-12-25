// WhatsApp: the number the website's buttons use on each weekday, and the
// people who left their details before opening WhatsApp.
import { useState } from 'react';
import { api, fmtDateTime } from '../api.js';
import { Badge, Btn, Card, Empty, Field, Loading, Modal, PageHead, Pager, Switch, useConfirm, useLoad, useQueryState, useToast } from '../ui.jsx';

const DAY = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };
const todayKey = () => new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Dubai', weekday: 'long' }).toLowerCase();
const pretty = (n) => (n ? '+' + n.replace(/^(\d{3})(\d{2})(\d{3})(\d+)$/, '$1 $2 $3 $4') : '—');

export function WhatsappNumbers() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/whatsapp-numbers'), []);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async () => {
    setErr(''); setBusy(true);
    try { await api.put('/api/cms/whatsapp-numbers/' + edit.day_of_week, edit); toast(DAY[edit.day_of_week] + ' saved.'); setEdit(null); reload(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const today = todayKey();
  return (
    <>
      <PageHead title="WhatsApp numbers" sub="The number and first message the website's WhatsApp buttons use on each day of the week." />
      <Card>
        {!data ? <Loading error={error} retry={reload} /> : (
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Day</th><th>Name</th><th>Number</th><th>First message</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {data.numbers.map((n) => (
                  <tr key={n.day_of_week} className={n.day_of_week === today ? 'a-today' : ''}>
                    <td className="nowrap"><b>{DAY[n.day_of_week]}</b>{n.day_of_week === today && <Badge tone="yellow">Today</Badge>}</td>
                    <td>{n.name || '—'}</td>
                    <td className="nowrap"><a href={'https://wa.me/' + n.number} target="_blank" rel="noopener">{pretty(n.number)}</a></td>
                    <td className="a-clip">{n.message || '—'}</td>
                    <td><Badge tone={n.is_active ? 'green' : 'grey'}>{n.is_active ? 'Active' : 'Off'}</Badge></td>
                    <td className="a-row-act"><Btn icon="edit" onClick={() => { setErr(''); setEdit({ ...n }); }}>Edit</Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="a-hint pad">When a day is switched off, the website uses the main number from Site settings.</p>
      </Card>
      {edit && (
        <Modal title={DAY[edit.day_of_week]} onClose={() => setEdit(null)} footer={<><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="dark" busy={busy} onClick={save}>Save</Btn></>}>
          <Field label="Name"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. TVC Monday Lead Number" /></Field>
          <Field label="WhatsApp number" hint="With the country code, e.g. 971567019408"><input inputMode="tel" value={edit.number} onChange={(e) => setEdit({ ...edit, number: e.target.value })} /></Field>
          <Field label="First message" hint="Typed into WhatsApp for the visitor; they can change it."><textarea rows={3} value={edit.message} onChange={(e) => setEdit({ ...edit, message: e.target.value })} /></Field>
          <Switch checked={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="Use this number" />
          {err && <div className="a-alert" role="alert">{err}</div>}
        </Modal>
      )}
    </>
  );
}

const TONE = { new: 'yellow', contacted: 'blue', closed: 'grey' };
export function WhatsappRequests() {
  const [f, setF] = useQueryState({ page: '1' });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/whatsapp-requests?page=' + f.page), [f.page]);
  const toast = useToast();
  const confirm = useConfirm();
  const status = async (r, s) => { try { await api.patch('/api/cms/whatsapp-requests/' + r.id, { status: s }); reload(); } catch (e) { toast(e.message, 'error'); } };
  const remove = async (r) => {
    if (!(await confirm(`Delete the request from ${r.name}?`))) return;
    try { await api.del('/api/cms/whatsapp-requests/' + r.id); toast('Deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <>
      <PageHead title="WhatsApp requests" sub="Visitors who left their name and number before chatting on WhatsApp." />
      <Card>
        {!data ? <Loading error={error} retry={reload} /> : data.requests.length === 0 ? <Empty>No WhatsApp requests yet.</Empty> : (
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Received</th><th>Name</th><th>Mobile</th><th>Page</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {data.requests.map((r) => (
                  <tr key={r.id}>
                    <td className="nowrap">{fmtDateTime(r.created_at)}</td>
                    <td><b>{r.name}</b></td>
                    <td className="nowrap"><a href={'https://wa.me/' + r.phone.replace(/\D/g, '')} target="_blank" rel="noopener">{r.phone}</a></td>
                    <td>{r.page || '—'}</td>
                    <td><select className={'a-status ' + TONE[r.status]} value={r.status} onChange={(e) => status(r, e.target.value)} aria-label="Status">
                      <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></td>
                    <td className="a-row-act"><Btn icon="trash" onClick={() => remove(r)} aria-label="Delete" title="Delete" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(n) => setF({ page: String(n) })} />}
      </Card>
    </>
  );
}
