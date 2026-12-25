// Calendar: notes, events and tasks for the team, by month.
import { useState } from 'react';
import { api, todayISO } from '../api.js';
import { useOpenNew, Btn, Card, Field, Icon, Loading, Modal, PageHead, Switch, useConfirm, useLoad, useQueryState, useToast } from '../ui.jsx';

const KINDS = [['note', 'Note'], ['event', 'Event'], ['task', 'Task']];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Calendar() {
  const [f, setF] = useQueryState({ month: todayISO().slice(0, 7) });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/calendar?month=' + f.month), [f.month]);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const toast = useToast();
  const confirm = useConfirm();
  const [y, m] = f.month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const shift = (n) => { const d = new Date(y, m - 1 + n, 1); setF({ month: iso(d).slice(0, 7) }); };
  const today = todayISO();
  useOpenNew(true, () => { setErr(''); setEdit(blank(today)); });
  const save = async () => {
    setErr('');
    try {
      if (edit.id) await api.put('/api/cms/calendar/' + edit.id, edit); else await api.post('/api/cms/calendar', edit);
      toast('Saved.'); setEdit(null); reload();
    } catch (e) { setErr(e.message); }
  };
  const remove = async () => {
    if (!(await confirm(`Delete "${edit.title}"?`))) return;
    try { await api.del('/api/cms/calendar/' + edit.id); toast('Deleted.'); setEdit(null); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const toggle = async (n) => { try { await api.put('/api/cms/calendar/' + n.id, { ...n, done: !n.done }); reload(); } catch (e) { toast(e.message, 'error'); } };
  const blank = (d) => ({ title: '', details: '', kind: 'note', on_date: d, time_from: '', time_to: '', done: false });
  const title = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const notes = data?.notes || [];
  const monthNotes = notes.filter((n) => n.on_date.startsWith(f.month));
  return (
    <>
      <PageHead title="Calendar" sub="Notes, events and tasks for the team.">
        <Btn kind="dark" icon="plus" onClick={() => { setErr(''); setEdit(blank(today)); }}>New note</Btn>
      </PageHead>
      <div className="a-cal-w">
        <Card className="a-cal-card">
          <div className="a-cal-nav">
            <Btn icon="left" onClick={() => shift(-1)} aria-label="Previous month" />
            <h2>{title}</h2>
            <Btn icon="right" onClick={() => shift(1)} aria-label="Next month" />
            <Btn onClick={() => setF({ month: today.slice(0, 7) })}>Today</Btn>
          </div>
          {!data ? <Loading error={error} retry={reload} /> : (
            <div className="a-cal" role="grid" aria-label={title}>
              {WEEK.map((w) => <div key={w} className="a-cal-wd" role="columnheader">{w}</div>)}
              {days.map((d) => {
                const k = iso(d);
                const list = notes.filter((n) => n.on_date === k);
                return (
                  <div key={k} role="gridcell" className={'a-cal-day' + (d.getMonth() !== m - 1 ? ' out' : '') + (k === today ? ' today' : '')}
                    onClick={(e) => { if (!e.target.closest('button')) { setErr(''); setEdit(blank(k)); } }}>
                    <span className="a-cal-n">{d.getDate()}</span>
                    {list.slice(0, 3).map((n) => (
                      <button key={n.id} type="button" className={'a-cal-item ' + n.kind + (n.done ? ' done' : '')} onClick={() => { setErr(''); setEdit({ ...n, time_from: n.time_from || '', time_to: n.time_to || '', details: n.details || '' }); }}>
                        {n.time_from && <b>{n.time_from}</b>}{n.title}
                      </button>
                    ))}
                    {list.length > 3 && <small>+{list.length - 3} more</small>}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
        <Card title={'In ' + first.toLocaleDateString('en-GB', { month: 'long' })} className="a-cal-list">
          {monthNotes.length === 0 ? <p className="a-hint">Nothing this month. Click a day to add a note.</p> : (
            <ul className="a-list">
              {monthNotes.map((n) => (
                <li key={n.id} className={n.done ? 'done' : ''}>
                  <button type="button" className={'a-tick' + (n.done ? ' on' : '')} onClick={() => toggle(n)} aria-label={n.done ? 'Mark as not done' : 'Mark as done'}><Icon name="check" size={14} /></button>
                  <button type="button" className="a-linkbtn" onClick={() => { setErr(''); setEdit({ ...n, time_from: n.time_from || '', time_to: n.time_to || '', details: n.details || '' }); }}>{n.title}</button>
                  <small>{Number(n.on_date.slice(8))} {first.toLocaleDateString('en-GB', { month: 'short' })}{n.time_from ? ' · ' + n.time_from : ''}</small>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {edit && (
        <Modal title={edit.id ? 'Edit' : 'New note'} onClose={() => setEdit(null)} footer={<>
          {edit.id && <Btn kind="danger-light" icon="trash" onClick={remove}>Delete</Btn>}
          <span className="a-grow" /><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="dark" onClick={save}>Save</Btn></>}>
          <Field label="Title"><input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <Field label="Type"><div className="a-seg">{KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={edit.kind === k} onClick={() => setEdit({ ...edit, kind: k })}>{l}</button>)}</div></Field>
          <div className="a-form-grid three">
            <Field label="Date"><input type="date" value={edit.on_date} onChange={(e) => setEdit({ ...edit, on_date: e.target.value })} /></Field>
            <Field label="From"><input type="time" value={edit.time_from} onChange={(e) => setEdit({ ...edit, time_from: e.target.value })} /></Field>
            <Field label="To"><input type="time" value={edit.time_to} onChange={(e) => setEdit({ ...edit, time_to: e.target.value })} /></Field>
          </div>
          <Field label="Details"><textarea rows={3} value={edit.details} onChange={(e) => setEdit({ ...edit, details: e.target.value })} /></Field>
          <Switch checked={edit.done} onChange={(v) => setEdit({ ...edit, done: v })} label="Done" />
          {err && <div className="a-alert" role="alert">{err}</div>}
        </Modal>
      )}
    </>
  );
}
