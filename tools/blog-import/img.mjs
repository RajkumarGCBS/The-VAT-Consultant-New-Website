// node img.mjs <blogdir> <public/assets/img/blog>
import fs from 'node:fs';
import sharp from 'sharp';
const [dir, out] = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync(`${dir}/images.json`, 'utf8'));
fs.mkdirSync(`${dir}/img`, { recursive: true }); fs.mkdirSync(out, { recursive: true });
let ok = 0, bad = [];
for (const [url, local] of list) {
  const name = local.split('/').pop();
  const raw = `${dir}/img/${name}.src`;
  try {
    if (!fs.existsSync(raw)) {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
      await new Promise((res) => setTimeout(res, 300));
    }
    const full = `${out}/${name}`, sm = full.replace(/\.webp$/, '-sm.webp');
    if (!fs.existsSync(full)) await sharp(raw).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toFile(full);
    if (!fs.existsSync(sm)) await sharp(raw).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(sm);
    ok++;
  } catch (e) { bad.push(url + ' ' + e.message); }
}
console.log(ok, 'images ok;', bad.length, 'failed'); bad.forEach((b) => console.log(' ', b));
