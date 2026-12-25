// Calls to the server's API. Every request carries the X-Requested-With header
// the server requires for changes; errors come back as Error(message).
async function call(method, url, body, isForm) {
  const opt = { method, headers: { 'X-Requested-With': 'tvc' }, credentials: 'same-origin' };
  if (body !== undefined) {
    if (isForm) opt.body = body;
    else { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  }
  let res;
  try { res = await fetch(url, opt); } catch (e) { throw new Error('Could not reach the server. Please check your connection.'); }
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || (data.issues && data.issues[0] && data.issues[0].message) || `Something went wrong (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (u) => call('GET', u),
  post: (u, b) => call('POST', u, b ?? {}),
  put: (u, b) => call('PUT', u, b ?? {}),
  patch: (u, b) => call('PATCH', u, b ?? {}),
  del: (u) => call('DELETE', u),
  upload: (u, file) => { const f = new FormData(); f.append('file', file); return call('POST', u, f, true); },
};

// "?a=1&b=2" from an object, leaving out empty values
export const qs = (o) => {
  const p = Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false);
  return p.length ? '?' + p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
};

const DUBAI = { timeZone: 'Asia/Dubai' };
export const fmtDate = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00:00+04:00' : d).toLocaleDateString('en-GB', { ...DUBAI, day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { ...DUBAI, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtAed = (n) => (n == null || n === '' ? '—' : 'AED ' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }));
export const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
export const todayISO = () => new Date().toLocaleDateString('en-CA', DUBAI);
