// Products: the service prices shown on the website.
import { useState } from 'react';
import { api, fmtAed } from '../api.js';
import { useOpenNew, Badge, Btn, Card, Empty, Field, Icon, Loading, Modal, PageHead, Switch, useConfirm, useLoad, useToast } from '../ui.jsx';

const EMPTY = { title: '', description: '', price_aed: '', old_price_aed: '', page: '', image: '', is_active: true, sort_order: 0 };

export default function Products() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/products'), []);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  useOpenNew(!!data, () => { setErr(''); setEdit({ ...EMPTY, sort_order: data.products.length }); });
  const save = async () => {
    setErr(''); setBusy(true);
    const body = { ...edit, price_aed: edit.price_aed === '' ? null : edit.price_aed, old_price_aed: edit.old_price_aed === '' ? null : edit.old_price_aed };
    try {
      if (edit.id) await api.put('/api/cms/products/' + edit.id, body); else await api.post('/api/cms/products', body);
      toast('Product saved.'); setEdit(null); reload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const remove = async (p) => {
    if (!(await confirm(`Delete "${p.title}"?`))) return;
    try { await api.del('/api/cms/products/' + p.id); toast('Product deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const off = (p) => (p.old_price_aed && p.price_aed && p.old_price_aed > p.price_aed ? Math.round((1 - p.price_aed / p.old_price_aed) * 100) : 0);
  return (
    <>
      <PageHead title="Products & prices" sub="Service prices for the website. A crossed-out old price shows the saving.">
        <Btn kind="dark" icon="plus" onClick={() => { setErr(''); setEdit({ ...EMPTY, sort_order: (data?.products.length || 0) }); }}>New product</Btn>
      </PageHead>
      {!data ? <Loading error={error} retry={reload} /> : data.products.length === 0 ? <Empty>No products yet.</Empty> : (
        <div className="a-prod-grid">
          {data.products.map((p) => (
            <Card key={p.id} className="a-prod">
              <div className="a-prod-pic">{p.image ? <img src={p.image} alt="" /> : <Icon name="products" size={28} />}</div>
              <div className="a-prod-txt">
                <div className="a-prod-top"><b>{p.title}</b><Badge tone={p.is_active ? 'green' : 'grey'}>{p.is_active ? 'Active' : 'Hidden'}</Badge></div>
                <div className="a-price"><strong>{fmtAed(p.price_aed)}</strong>{p.old_price_aed ? <s>{fmtAed(p.old_price_aed)}</s> : null}{off(p) > 0 && <Badge tone="yellow">{off(p)}% off</Badge>}</div>
                {p.page && <a className="a-prod-page" href={p.page} target="_blank" rel="noopener">{p.page}<Icon name="ext" size={13} /></a>}
              </div>
              <div className="a-row-act">
                <Btn icon="edit" onClick={() => { setErr(''); setEdit({ ...EMPTY, ...p, price_aed: p.price_aed ?? '', old_price_aed: p.old_price_aed ?? '', description: p.description || '', page: p.page || '', image: p.image || '' }); }}>Edit</Btn>
                <Btn icon="trash" onClick={() => remove(p)} aria-label="Delete" title="Delete" />
              </div>
            </Card>
          ))}
        </div>
      )}
      {edit && (
        <Modal wide title={edit.id ? 'Edit product' : 'New product'} onClose={() => setEdit(null)}
          footer={<><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="dark" busy={busy} onClick={save}>Save</Btn></>}>
          <div className="a-form-grid">
            <Field label="Title" wide><input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Price (AED)"><input type="number" min="0" step="1" value={edit.price_aed} onChange={(e) => setEdit({ ...edit, price_aed: e.target.value })} /></Field>
            <Field label="Old price (AED)" hint="Shown crossed out. Leave empty for none."><input type="number" min="0" step="1" value={edit.old_price_aed} onChange={(e) => setEdit({ ...edit, old_price_aed: e.target.value })} /></Field>
            <Field label="Website page" hint="e.g. /vat-services-vat-registration-services-uae" wide><input value={edit.page} onChange={(e) => setEdit({ ...edit, page: e.target.value.trim() })} placeholder="/vat-audit" /></Field>
            <Field label="Description" wide><textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Field label="Order" hint="Lower numbers come first."><input type="number" min="0" value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: e.target.value })} /></Field>
            <Field label="Shown on the website"><Switch checked={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label={edit.is_active ? 'Active' : 'Hidden'} /></Field>
            <Field label="Picture" wide>
              <div className="a-pic-row">
                {edit.image && <img src={edit.image} alt="" />}
                <label className="a-btn light a-upload"><Icon name="image" size={17} /><span>{edit.image ? 'Change' : 'Upload'}</span>
                  <input type="file" accept="image/*" hidden onChange={async (e) => {
                    const f = e.target.files[0]; e.target.value = '';
                    if (!f) return;
                    try { const r = await api.upload('/api/cms/uploads?folder=products', f); setEdit((o) => ({ ...o, image: r.url })); } catch (x) { setErr(x.message); }
                  }} />
                </label>
                {edit.image && <Btn onClick={() => setEdit({ ...edit, image: '' })}>Remove</Btn>}
              </div>
            </Field>
          </div>
          {err && <div className="a-alert" role="alert">{err}</div>}
        </Modal>
      )}
    </>
  );
}
