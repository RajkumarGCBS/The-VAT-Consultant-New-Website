// Send a lead (call-back request or free consultation) to the API.
export const PHONE_RE = /^[+\d][\d\s()-]{6,20}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Resolves to { ok: true } or { ok: false, error: 'message' }.
export async function sendLead(data) {
  try {
    const r = await fetch('/api/public/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'tvc' },
      body: JSON.stringify({ ...data, page_url: location.pathname }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true };
    return { ok: false, error: (j && j.error) || 'Something went wrong. Please WhatsApp us instead.' };
  } catch (e) {
    return { ok: false, error: 'Could not send. Please WhatsApp us instead.' };
  }
}
