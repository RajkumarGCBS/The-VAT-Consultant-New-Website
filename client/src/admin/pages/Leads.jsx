// Customer data: every enquiry from the website and landing pages.
import { useEffect, useState } from 'react';
import { api, fmtDateTime, qs } from '../api.js';
import { Btn, Card, Empty, Field, Icon, Loading, Modal, PageHead, Pager, SearchBox, Tabs, useConfirm, useLoad, useQueryState, useToast } from '../ui.jsx';
import { LEAD_TONE } from './Dashboard.jsx';

const STATUSES = [['new', 'New'], ['contacted', 'Contacted'], ['converted', 'Became a client'], ['closed', 'Closed']];
const waLink = (phone) => 'https://wa.me/' + String(phone).replace(/\D/g, '');

function Detail({ lead, onClose, onChanged }) {
  const [notes, setNotes] = useState(lead.notes || '');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const save = async (patch) => {
    setBusy(true);
    try { const r = await api.patch('/api/cms/leads/' + lead.id, patch); onChanged(r.lead); toast('Saved.'); } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const remove = async () => {
    if (!(await confirm(`Delete the enquiry from ${lead.name}? This cannot be undone.`))) return;
    try { await api.del('/api/cms/leads/' + lead.id); toast('Enquiry deleted.'); onChanged(null); onClose(); } catch (e) { toast(e.message, 'error'); }
  };
  const rows = [['Lead no', leadNo(lead)], ['Received', fmtDateTime(lead.created_at)], ['Phone', lead.phone], ['Email', lead.email], ['Company', lead.company], ['Service', lead.service],
    ['Page', lead.page], ['Page address', lead.page_url], ['Source', lead.source], ['Referral code', lead.referral_code], ['Message', lead.message]];
  return (
    <Modal wide title={lead.name} onClose={onClose} footer={<>
      <Btn kind="danger-light" icon="trash" onClick={remove}>Delete</Btn>
      <span className="a-grow" />
      <Btn onClick={onClose}>Close</Btn>
      <Btn kind="dark" busy={busy} disabled={notes === (lead.notes || '')} onClick={() => save({ notes })}>Save notes</Btn></>}>
      <div className="a-contact-btns">
        <a className="a-btn wa" href={waLink(lead.phone)} target="_blank" rel="noopener"><Icon name="whatsapp" size={17} /><span>WhatsApp</span></a>
        <a className="a-btn light" href={'tel:+' + lead.phone.replace(/\D/g, '')}><Icon name="phone" size={17} /><span>Call</span></a>
        {lead.email && <a className="a-btn light" href={'mailto:' + lead.email}><Icon name="inbox" size={17} /><span>Email</span></a>}
      </div>
      <dl className="a-dl">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{k === 'Page address' ? <a href={v} target="_blank" rel="noopener">{v}</a> : v}</dd></div>)}</dl>
      <Field label="Status">
        <div className="a-seg">{STATUSES.map(([k, l]) => <button key={k} type="button" aria-pressed={lead.status === k} onClick={() => save({ status: k })}>{l}</button>)}</div>
      </Field>
      <Field label="Notes" hint="Only the team sees these."><textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Called on 24 Dec, sending a quote for VAT registration" /></Field>
    </Modal>
  );
}

// Tabs by where the enquiry came from, like the old admin.
const SOURCE_LABEL = { 'landing page': 'Landing page leads', 'old website': 'Smartend landing page leads', website: 'Website', referral: 'Referral' };
const leadNo = (l) => (l.legacy_id ? l.legacy_id.split('-').pop() : '—');

export default function Leads() {
  const [f, setF] = useQueryState({ q: '', status: '', source: '', lpage: '', from: '', to: '', page: '1' });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/leads' + qs(f)), [f.q, f.status, f.source, f.lpage, f.from, f.to, f.page]);
  const [open, setOpen] = useState(null);
  const [rows, setRows] = useState(null);
  const toast = useToast();
  useEffect(() => { if (data) setRows(data.leads); }, [data]);
  const all = data ? data.sources.reduce((a, x) => a + x.n, 0) : null;
  const setStatus = async (l, status) => {
    try { const r = await api.patch('/api/cms/leads/' + l.id, { status }); setRows((a) => a.map((x) => (x.id === l.id ? r.lead : x))); } catch (e) { toast(e.message, 'error'); }
  };
  const { page, ...filters } = f;
  return (
    <>
      <PageHead title="Customer data" sub="Every enquiry from the website and landing pages, newest first.">
        <a className="a-btn light" href={'/api/cms/leads/export' + qs(filters)}><Icon name="down" size={17} /><span>Export to Excel (CSV)</span></a>
      </PageHead>
      <Card>
        <Tabs value={f.source} onChange={(v) => setF({ source: v })} tabs={[['', 'All', all], ...(data?.sources || []).map((s) => [s.source, SOURCE_LABEL[s.source] || s.source, s.n])]} />
        <div className="a-filters">
          <SearchBox value={f.q} onChange={(v) => setF({ q: v })} placeholder="Search name, phone, email, lead no" />
          <select value={f.lpage} onChange={(e) => setF({ lpage: e.target.value })} aria-label="Page">
            <option value="">All pages</option>{(data?.lpages || []).map((x) => <option key={x.page} value={x.page}>{x.page} ({x.n})</option>)}
          </select>
          <select value={f.status} onChange={(e) => setF({ status: e.target.value })} aria-label="Status">
            <option value="">Every status</option>{STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <label className="a-date">From <input type="date" value={f.from} onChange={(e) => setF({ from: e.target.value })} /></label>
          <label className="a-date">To <input type="date" value={f.to} onChange={(e) => setF({ to: e.target.value })} /></label>
          {data && <span className="a-hint">{data.total.toLocaleString('en-US')} enquiries</span>}
          {(f.q || f.lpage || f.status || f.from || f.to) && <Btn onClick={() => setF({ q: '', lpage: '', status: '', from: '', to: '' })}>Clear</Btn>}
        </div>
        {!data || !rows ? <Loading error={error} retry={reload} /> : rows.length === 0 ? <Empty>No enquiries match.</Empty> : (
          <div className="a-table-w">
            <table className="a-table a-click">
              <thead><tr><th>Lead no</th><th>Date (Dubai)</th><th>Page</th><th>Name</th><th>Phone</th><th>Email</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} onClick={(e) => { if (!e.target.closest('a,select')) setOpen(l); }}>
                    <td className="num">{leadNo(l)}</td>
                    <td className="nowrap">{fmtDateTime(l.created_at)}</td>
                    <td className="a-clip short" title={l.page || l.service || ''}>{l.page || l.service || '—'}</td>
                    <td><button type="button" className="a-linkbtn strong" onClick={() => setOpen(l)}>{l.name}</button>{l.company && <small className="a-sub">{l.company}</small>}{l.notes && <Icon name="edit" size={13} className="a-note-ic" />}</td>
                    <td className="nowrap"><a href={waLink(l.phone)} target="_blank" rel="noopener" title="Open in WhatsApp">{l.phone}</a></td>
                    <td className="a-clip mid">{l.email ? <a href={'mailto:' + l.email}>{l.email}</a> : '—'}</td>
                    <td><select className={'a-status ' + LEAD_TONE[l.status]} value={l.status} onChange={(e) => setStatus(l, e.target.value)} aria-label={'Status of ' + l.name}>
                      {STATUSES.map(([k, lab]) => <option key={k} value={k}>{lab}</option>)}</select></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(n) => setF({ page: String(n) })} />}
      </Card>
      {open && <Detail lead={open} onClose={() => setOpen(null)} onChanged={(l) => { if (l) { setOpen(l); setRows((a) => a.map((x) => (x.id === l.id ? l : x))); } else reload(); }} />}
    </>
  );
}
