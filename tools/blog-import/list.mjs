import fs from 'node:fs';
import { parse } from 'node-html-parser';
const dir = process.argv[2];
const seen = new Map();
for (let i = 1; i <= 12; i++) {
  const doc = parse(fs.readFileSync(`${dir}/p${i}.html`, 'utf8'));
  for (const card of doc.querySelectorAll('.card.w-100')) {
    const a = card.querySelector('h4 a'); if (!a) continue;
    const slug = a.getAttribute('href').replace('https://thevatconsultant.com/blog/', '');
    if (seen.has(slug)) continue;
    seen.set(slug, { slug, title: a.text.trim().replace(/\s+/g, ' '), date: card.querySelector('.tag').text.trim(), image: card.querySelector('img')?.getAttribute('src') });
  }
}
fs.writeFileSync(`${dir}/list.json`, JSON.stringify([...seen.values()], null, 1));
console.log(seen.size, 'unique posts');
