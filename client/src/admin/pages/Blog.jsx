// Blog: list of articles, the article editor, and categories.
import { useEffect, useRef, useState } from 'react';
import { api, fmtDate, fmtNum, qs, todayISO } from '../api.js';
import { BASE, Badge, Btn, Card, Empty, Field, Icon, Link, Loading, Modal, PageHead, Pager, SearchBox, Switch, Tabs, navigate, useConfirm, useLoad, useQueryState, useToast } from '../ui.jsx';

const TOPICS = ['VAT', 'Corporate Tax', 'E-invoicing', 'Accounting & Audit', 'Tax guides'];
const slugify = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
const thumb = (img) => (img ? img.replace(/\.webp$/, '-sm.webp') : null);

export function BlogList() {
  const [f, setF] = useQueryState({ q: '', status: '', topic: '', category: '', page: '1' });
  const { data, error, reload } = useLoad(() => api.get('/api/cms/blog' + qs(f)), [f.q, f.status, f.topic, f.category, f.page]);
  const cats = useLoad(() => api.get('/api/cms/categories'), []);
  const confirm = useConfirm();
  const toast = useToast();
  const remove = async (p) => {
    if (!(await confirm(`Delete "${p.title}"? It will disappear from the website straight away.`))) return;
    try { await api.del('/api/cms/blog/' + p.id); toast('Article deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <>
      <PageHead title="Blog" sub="Articles on thevatconsultant.com/blog. Changes show on the website as soon as you save.">
        <Link className="a-btn light" to={BASE + '/blog/categories'}><Icon name="settings" size={17} /><span>Categories</span></Link>
        <Link className="a-btn dark" to={BASE + '/blog/new'}><Icon name="plus" size={17} /><span>New article</span></Link>
      </PageHead>
      <Card>
        <div className="a-filters">
          <Tabs value={f.status} onChange={(v) => setF({ status: v })} tabs={[['', 'All'], ['published', 'Published'], ['draft', 'Drafts']]} />
          <SearchBox value={f.q} onChange={(v) => setF({ q: v })} placeholder="Search titles" />
          <select value={f.topic} onChange={(e) => setF({ topic: e.target.value })} aria-label="Topic">
            <option value="">All topics</option>{TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={f.category} onChange={(e) => setF({ category: e.target.value })} aria-label="Category">
            <option value="">All categories</option>{(cats.data?.categories || []).map((c) => <option key={c.id} value={c.id}>{c.name} ({c.posts})</option>)}
          </select>
        </div>
        {!data ? <Loading error={error} retry={reload} /> : data.posts.length === 0 ? <Empty>No articles match.</Empty> : (
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Article</th><th>Topic</th><th>Status</th><th>Date</th><th className="num">Views</th><th><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {data.posts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link className="a-post" to={`${BASE}/blog/${p.id}`}>
                        {p.image ? <img src={thumb(p.image)} alt="" loading="lazy" /> : <span className="a-post-noimg"><Icon name="image" /></span>}
                        <span><b>{p.title}</b><small>/blog/{p.slug}</small></span>
                      </Link>
                    </td>
                    <td className="nowrap">{p.topic}</td>
                    <td><Badge tone={p.status === 'published' ? 'green' : 'grey'}>{p.status === 'published' ? 'Published' : 'Draft'}</Badge></td>
                    <td className="nowrap">{fmtDate(p.published_on)}</td>
                    <td className="num">{fmtNum(p.views)}</td>
                    <td className="a-row-act">
                      {p.status === 'published' && <a className="a-btn light icon" href={'/blog/' + p.slug} target="_blank" rel="noopener" aria-label="View on website" title="View on website"><Icon name="eye" size={17} /></a>}
                      <Link className="a-btn light icon" to={`${BASE}/blog/${p.id}`} aria-label="Edit" title="Edit"><Icon name="edit" size={17} /></Link>
                      <Btn icon="trash" kind="light" onClick={() => remove(p)} aria-label="Delete" title="Delete" />
                    </td>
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

// ---------- The text editor ----------
function Editor({ value, onChange, onUpload }) {
  const ref = useRef(null);
  const [raw, setRaw] = useState(false);
  const [linkBox, setLinkBox] = useState(null);
  const saved = useRef(null);
  const file = useRef(null);
  const toast = useToast();
  useEffect(() => { if (ref.current && !raw && ref.current.innerHTML !== value) ref.current.innerHTML = value || ''; }, [value, raw]);
  const sync = () => onChange(ref.current.innerHTML);
  const cmd = (c, v) => { ref.current.focus(); document.execCommand(c, false, v); sync(); };
  const keepSel = () => { const s = window.getSelection(); saved.current = s.rangeCount ? s.getRangeAt(0).cloneRange() : null; };
  const restoreSel = () => { ref.current.focus(); const s = window.getSelection(); if (saved.current) { s.removeAllRanges(); s.addRange(saved.current); } };
  const addLink = (href) => {
    restoreSel();
    if (href) document.execCommand('createLink', false, href); else document.execCommand('unlink');
    sync(); setLinkBox(null);
  };
  const addImage = async (f) => {
    if (!f) return;
    keepSel();
    try { const r = await onUpload(f); restoreSel(); document.execCommand('insertHTML', false, `<img src="${r.url}" alt="">`); sync(); }
    catch (e) { toast(e.message, 'error'); }
  };
  // Paste as plain text keeps Word and web formatting out of articles.
  const paste = (e) => {
    const html = e.clipboardData.getData('text/html');
    if (!html) return;
    e.preventDefault();
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    tmp.querySelectorAll('style,script,meta,link').forEach((n) => n.remove());
    tmp.querySelectorAll('*').forEach((n) => { [...n.attributes].forEach((a) => { if (!['href', 'src', 'alt'].includes(a.name)) n.removeAttribute(a.name); }); });
    document.execCommand('insertHTML', false, tmp.innerHTML); sync();
  };
  const B = ({ icon, label, on, children }) => (
    <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={on} disabled={raw}>{icon ? <Icon name={icon} size={17} /> : children}</button>
  );
  return (
    <div className="a-editor">
      <div className="a-tools" role="toolbar" aria-label="Formatting">
        <select aria-label="Text style" disabled={raw} onMouseDown={keepSel} onChange={(e) => { restoreSel(); cmd('formatBlock', e.target.value); e.target.value = ''; }} defaultValue="">
          <option value="" disabled>Text style</option>
          <option value="P">Paragraph</option><option value="H2">Heading</option><option value="H3">Sub-heading</option><option value="H4">Small heading</option><option value="BLOCKQUOTE">Quote</option>
        </select>
        <B label="Bold" on={() => cmd('bold')}><b>B</b></B>
        <B label="Italic" on={() => cmd('italic')}><i>I</i></B>
        <B label="Underline" on={() => cmd('underline')}><u>U</u></B>
        <span className="a-tool-sep" />
        <B label="Bulleted list" on={() => cmd('insertUnorderedList')}>• ≡</B>
        <B label="Numbered list" on={() => cmd('insertOrderedList')}>1.≡</B>
        <span className="a-tool-sep" />
        <B label="Link" on={() => { keepSel(); const a = window.getSelection().anchorNode?.parentElement?.closest('a'); setLinkBox({ href: a ? a.getAttribute('href') : '' }); }}>🔗</B>
        <B label="Picture" icon="image" on={() => { keepSel(); file.current.click(); }} />
        <B label="Line" on={() => cmd('insertHorizontalRule')}>―</B>
        <B label="Clear formatting" on={() => cmd('removeFormat')}>T̸</B>
        <span className="a-tool-sep" />
        <B label="Undo" on={() => cmd('undo')}>↶</B>
        <B label="Redo" on={() => cmd('redo')}>↷</B>
        <button type="button" className={'a-raw' + (raw ? ' on' : '')} onClick={() => setRaw(!raw)}>{raw ? 'Back to editor' : 'HTML'}</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { addImage(e.target.files[0]); e.target.value = ''; }} />
      </div>
      {raw
        ? <textarea className="a-raw-box" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Article HTML" spellCheck={false} />
        : <div ref={ref} className="a-doc bl-prose" contentEditable suppressContentEditableWarning onInput={sync} onBlur={sync} onPaste={paste} aria-label="Article text" role="textbox" aria-multiline="true" />}
      {linkBox && (
        <Modal title="Link" onClose={() => setLinkBox(null)} footer={<>
          {linkBox.href && <Btn onClick={() => addLink('')}>Remove link</Btn>}
          <Btn kind="dark" onClick={() => addLink(linkBox.href.trim())}>Save link</Btn></>}>
          <Field label="Address" hint="A page on this site like /vat-audit, or a full address like https://tax.gov.ae">
            <input value={linkBox.href} onChange={(e) => setLinkBox({ href: e.target.value })} placeholder="/contact-us" onKeyDown={(e) => e.key === 'Enter' && addLink(linkBox.href.trim())} />
          </Field>
        </Modal>
      )}
    </div>
  );
}

const EMPTY = { title: '', slug: '', seo_title: '', description: '', excerpt: '', html: '', image: '', topic: 'VAT', status: 'published', published_on: todayISO(), categories: [], schema_code: '', tags: [] };

// One line of the form: label on the left, the field on the right (like the old admin).
function Row({ label, htmlFor, hint, children }) {
  return (
    <div className="a-hrow">
      {htmlFor ? <label className="a-hlabel" htmlFor={htmlFor}>{label}</label> : <span className="a-hlabel">{label}</span>}
      <div className="a-hctl">{children}{hint && <small className="a-hint">{hint}</small>}</div>
    </div>
  );
}

// Categories: chosen ones as chips, type to find more.
function CatPicker({ all, value, onChange }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const byId = new Map(all.map((c) => [c.id, c]));
  const list = all.filter((c) => !value.includes(c.id) && c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const add = (id) => { onChange([...value, id]); setQ(''); };
  return (
    <div className="a-chips-w" ref={box}>
      <div className="a-chips" onClick={() => box.current.querySelector('input').focus()}>
        {value.map((id) => (
          <span key={id} className="a-chip">{byId.get(id)?.name || '…'}
            <button type="button" aria-label={'Remove ' + (byId.get(id)?.name || '')} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== id)); }}>×</button>
          </span>
        ))}
        <input id="bf-cats" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); if (list[0]) add(list[0].id); }
            else if (e.key === 'Backspace' && !q && value.length) onChange(value.slice(0, -1));
            else if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={value.length ? '' : 'Choose categories'} autoComplete="off" />
      </div>
      {open && (
        <div className="a-pop a-chips-pop">
          {list.length ? list.slice(0, 60).map((c) => (
            <button type="button" key={c.id} onMouseDown={(e) => e.preventDefault()} onClick={() => add(c.id)}>{c.name}{!c.is_active && <small className="a-sub"> (switched off)</small>}</button>
          )) : <p className="a-pop-none">{all.length ? 'No more categories match.' : 'No categories yet.'}</p>}
        </div>
      )}
    </div>
  );
}

// Tags: type a tag and press Enter (or a comma).
function TagInput({ value, onChange }) {
  const [t, setT] = useState('');
  const add = () => {
    const v = t.trim().replace(/,+$/, '').trim();
    if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase()) && value.length < 30) onChange([...value, v.slice(0, 60)]);
    setT('');
  };
  return (
    <div className="a-chips" onClick={(e) => e.currentTarget.querySelector('input').focus()}>
      {value.map((x) => (
        <span key={x} className="a-chip">{x}<button type="button" aria-label={'Remove ' + x} onClick={() => onChange(value.filter((y) => y !== x))}>×</button></span>
      ))}
      <input id="bf-tags" value={t} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
          else if (e.key === 'Backspace' && !t && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add} placeholder={value.length ? '' : 'Type a tag and press Enter'} autoComplete="off" />
    </div>
  );
}

export function BlogEdit({ id }) {
  const isNew = id == null;
  const { data, error, reload } = useLoad(() => (isNew ? Promise.resolve({ post: EMPTY }) : api.get('/api/cms/blog/' + id)), [id]);
  const cats = useLoad(() => api.get('/api/cms/categories'), []);
  const [p, setP] = useState(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  useEffect(() => { if (data) { setP({ ...EMPTY, ...data.post, image: data.post.image || '', schema_code: data.post.schema_code || '', tags: data.post.tags || [] }); setDirty(false); } }, [data]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const head = (
    <>
      <PageHead title={isNew ? 'New blog' : 'Edit blog'} sub={<span className="a-crumbs"><Link to={BASE}>Home</Link> / <Link to={BASE + '/blog'}>Blog</Link></span>}>
        {!isNew && p?.status === 'published' && data?.post.status === 'published' && <a className="a-btn light" href={'/blog/' + data.post.slug} target="_blank" rel="noopener"><Icon name="eye" size={17} /><span>View on website</span></a>}
        <Link className="a-btn light icon a-close-btn" to={BASE + '/blog'} aria-label="Close" title="Close"><Icon name="x" size={18} /></Link>
      </PageHead>
    </>
  );
  if (!p) return <>{head}<Loading error={error} retry={reload} /></>;
  const set = (patch) => { setP((o) => ({ ...o, ...patch })); setDirty(true); };
  const upload = (f) => api.upload('/api/cms/uploads?folder=blog', f);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...p, slug: p.slug || slugify(p.title) };
      const r = isNew ? await api.post('/api/cms/blog', body) : await api.put('/api/cms/blog/' + id, body);
      setDirty(false);
      toast(body.status === 'published' ? (isNew ? 'Added. The article is live on the website.' : 'Saved. The article is live on the website.') : (isNew ? 'Added as not active (hidden from the website).' : 'Saved. The article is hidden from the website.'));
      if (isNew) navigate(`${BASE}/blog/${r.post.id}`, true); else reload();
    } catch (x) { toast(x.message, 'error'); }
    setBusy(false);
  };
  const cancel = async () => {
    if (dirty && !(await confirm('Leave without saving your changes?'))) return;
    setDirty(false); navigate(BASE + '/blog');
  };
  const remove = async () => {
    if (!(await confirm(`Delete "${p.title}"?`))) return;
    try { await api.del('/api/cms/blog/' + id); setDirty(false); toast('Article deleted.'); navigate(BASE + '/blog'); } catch (x) { toast(x.message, 'error'); }
  };
  const count = (s, max) => <span className={(s || '').length > max ? 'a-over' : ''}>{(s || '').length}/{max}</span>;
  return (
    <>
      {head}
      <form className="a-card a-hform" onSubmit={save} noValidate>
        <Row label="Date" htmlFor="bf-date" hint="Articles with a future date appear on that day.">
          <input id="bf-date" type="date" value={p.published_on} onChange={(e) => set({ published_on: e.target.value })} />
        </Row>
        <Row label="Categories" htmlFor="bf-cats">
          <CatPicker all={cats.data?.categories || []} value={p.categories} onChange={(categories) => set({ categories })} />
        </Row>
        <Row label="Title" htmlFor="bf-title">
          <input id="bf-title" value={p.title} onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} placeholder="e.g. UAE VAT Filing Deadlines 2027" />
        </Row>
        <Row label="Details" hint="Use “Heading” for the main sections: they make the “In this article” list on the website.">
          <Editor value={p.html} onChange={(html) => set({ html })} onUpload={upload} />
        </Row>
        <Row label="Photo" hint="Extensions: .png, .jpg, .jpeg, .gif, .webp. Wide pictures work best (16:9, at least 1200 px wide).">
          <div className="a-photo">
            {p.image && <img src={p.image} alt="" />}
            <label className="a-btn light a-upload">
              <Icon name="image" size={17} /><span>{p.image ? 'Change file' : 'Choose file'}</span>
              <input type="file" accept=".png,.jpg,.jpeg,.gif,.webp,image/png,image/jpeg,image/gif,image/webp" hidden onChange={async (e) => {
                const f = e.target.files[0]; e.target.value = '';
                if (!f) return;
                try { const r = await upload(f); set({ image: r.url }); } catch (x) { toast(x.message, 'error'); }
              }} />
            </label>
            {p.image ? <Btn icon="trash" kind="light" onClick={() => set({ image: '' })}>Remove</Btn> : <span className="a-hint">No file chosen</span>}
          </div>
        </Row>
        <Row label="Schema code" htmlFor="bf-schema" hint={'Example: <script type="application/ld+json">…</script>. Only JSON-LD is kept; the website already adds basic article schema by itself.'}>
          <textarea id="bf-schema" className="a-code" rows={8} value={p.schema_code} onChange={(e) => set({ schema_code: e.target.value })} placeholder="Paste full schema script code here" spellCheck={false} />
        </Row>
        <Row label="Tags" htmlFor="bf-tags" hint="Used as search keywords for the article.">
          <TagInput value={p.tags} onChange={(tags) => set({ tags })} />
        </Row>
        <Row label="Status" hint={!isNew && data?.post.views ? fmtNum(data.post.views) + ' views' : null}>
          <div className="a-radios" role="radiogroup" aria-label="Status">
            <label><input type="radio" name="bf-status" checked={p.status === 'published'} onChange={() => set({ status: 'published' })} />Active</label>
            <label><input type="radio" name="bf-status" checked={p.status === 'draft'} onChange={() => set({ status: 'draft' })} />Not active</label>
          </div>
        </Row>
        <Row label="More settings">
          <details className="a-more" open={!isNew && !!(p.seo_title || p.description) ? true : undefined}>
            <summary>Address, topic and Google text</summary>
            <div className="a-more-body">
              <Field label="Address" hint={'thevatconsultant.com/blog/' + (p.slug || slugify(p.title) || '…')}>
                <input value={p.slug} onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }} placeholder="vat-filing-deadlines" />
              </Field>
              <Field label="Topic" hint="The filter buttons on the blog page."><select value={p.topic} onChange={(e) => set({ topic: e.target.value })}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label={<>Summary on the blog cards {count(p.excerpt, 170)}</>} hint="Left empty, the start of the article is used.">
                <textarea rows={3} value={p.excerpt || ''} onChange={(e) => set({ excerpt: e.target.value })} />
              </Field>
              <Field label={<>Google title {count(p.seo_title, 60)}</>} hint="Left empty, the article title is used.">
                <input value={p.seo_title || ''} onChange={(e) => set({ seo_title: e.target.value })} />
              </Field>
              <Field label={<>Google description {count(p.description, 160)}</>}>
                <textarea rows={3} value={p.description || ''} onChange={(e) => set({ description: e.target.value })} />
              </Field>
            </div>
          </details>
        </Row>
        <div className="a-hrow a-hbtns">
          <span className="a-hlabel" />
          <div className="a-hctl a-row-btns">
            <Btn type="submit" kind="dark" icon={isNew ? 'plus' : 'check'} busy={busy}>{isNew ? 'Add' : 'Save changes'}</Btn>
            <Btn icon="x" onClick={cancel}>Cancel</Btn>
            {!isNew && <><span className="a-grow" /><Btn kind="danger-light" icon="trash" onClick={remove}>Delete</Btn></>}
          </div>
        </div>
      </form>
    </>
  );
}

export function Categories() {
  const { data, error, reload } = useLoad(() => api.get('/api/cms/categories'), []);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const toast = useToast();
  const confirm = useConfirm();
  const save = async () => {
    setErr('');
    try {
      if (edit.id) await api.put('/api/cms/categories/' + edit.id, edit); else await api.post('/api/cms/categories', edit);
      toast('Category saved.'); setEdit(null); reload();
    } catch (e) { setErr(e.message); }
  };
  const remove = async (c) => {
    if (!(await confirm(`Delete the category "${c.name}"? Its ${c.posts} articles stay, without this category.`))) return;
    try { await api.del('/api/cms/categories/' + c.id); toast('Category deleted.'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <>
      <PageHead title="Blog categories" sub={<Link to={BASE + '/blog'}>← All articles</Link>}>
        <Btn kind="dark" icon="plus" onClick={() => setEdit({ name: '', is_active: true })}>New category</Btn>
      </PageHead>
      <Card>
        {!data ? <Loading error={error} retry={reload} /> : (
          <div className="a-table-w">
            <table className="a-table">
              <thead><tr><th>Category</th><th className="num">Articles</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {data.categories.map((c) => (
                  <tr key={c.id}>
                    <td><b>{c.name}</b></td>
                    <td className="num"><Link to={`${BASE}/blog?category=${c.id}`}>{c.posts}</Link></td>
                    <td><Badge tone={c.is_active ? 'green' : 'grey'}>{c.is_active ? 'Active' : 'Hidden'}</Badge></td>
                    <td className="a-row-act">
                      <Btn icon="edit" onClick={() => setEdit(c)} aria-label="Edit" title="Edit" />
                      <Btn icon="trash" onClick={() => remove(c)} aria-label="Delete" title="Delete" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit && (
        <Modal title={edit.id ? 'Edit category' : 'New category'} onClose={() => setEdit(null)} footer={<><Btn onClick={() => setEdit(null)}>Cancel</Btn><Btn kind="dark" onClick={save}>Save</Btn></>}>
          <Field label="Name" error={err}><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
          <Switch checked={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="Active" />
        </Modal>
      )}
    </>
  );
}
