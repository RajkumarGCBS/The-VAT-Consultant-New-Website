// "Schema code" on a blog article: structured data (JSON-LD) for Google.
// People paste it as <script type="application/ld+json">…</script> blocks or
// as bare JSON. Only JSON is kept: the site writes it back out itself, so the
// box can never be used to put a script on the page.
const BLOCK = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;

// The JSON objects in the pasted text; throws a readable error when it is not JSON.
function parseSchemaCode(text) {
  const src = String(text || '').trim();
  if (!src) return [];
  const parts = [];
  if (src.startsWith('<')) { // <script> blocks; bare JSON starts with { or [
    let m;
    BLOCK.lastIndex = 0;
    while ((m = BLOCK.exec(src))) parts.push(m[1]);
    const rest = src.replace(BLOCK, '').trim();
    if (rest) throw new Error('The schema code has text outside the <script> tags.');
  } else parts.push(src);
  const out = [];
  parts.forEach((p, i) => {
    let v;
    try { v = JSON.parse(p); } catch (e) {
      throw new Error(`The schema code${parts.length > 1 ? ` (block ${i + 1})` : ''} is not valid JSON: ${e.message}`);
    }
    for (const o of Array.isArray(v) ? v : [v]) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('The schema code must be a JSON object, like {"@context": "https://schema.org", ...}.');
      out.push(o);
    }
  });
  return out;
}

// Same, but never throws (for showing pages): bad code is just left out.
function schemaObjects(text) {
  try { return parseSchemaCode(text); } catch { return []; }
}

module.exports = { parseSchemaCode, schemaObjects };
