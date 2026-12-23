// Isi awal berkas "Ingatan Ngunguk & Cegu": dialog bawaan, fakta, dan aturan balasan sebagai JSON untuk scripts/buat_ingatan_xlsx.py.
//   node scripts/buat_ingatan_xlsx.mjs | python3 scripts/buat_ingatan_xlsx.py ingatan.xlsx rahasia.xlsx
import fs from 'node:fs'; import vm from 'node:vm';
import { LINES, FACTS } from '../lib/ngunguk-cegu/lines.js';
const baca = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const soul = JSON.parse(baca('lib/ngunguk-cegu/soul/soul.json')), ctx = vm.createContext({});
vm.runInContext(baca('apps-script/Ingatan.gs'), ctx);
const dialog = who => { const out = []; const jalan = (o, p) => { for (const k of Object.keys(o)) Array.isArray(o[k]) ? o[k].forEach(s => out.push([p + k, s, 'ya', 'bawaan', ''])) : jalan(o[k], p + k + '.'); }; jalan(LINES[who], ''); return out; };
const aturan = ctx.IG_BAGIAN.flatMap(b => {
  const teks = b.startsWith('persona.') ? soul.persona[b.slice(8)] : soul[b]; let topik = '';
  return teks.split('\n').filter(l => l.trim()).map(l => { if (/^#/.test(l)) topik = l.replace(/^#+\s*/, ''); return [b, topik, l, 'ya', '']; });
});
const rapat = s => s.replace(/\n+/g, '\n').trim();
const jadi = ctx.igGabungJiwa_(soul, aturan.map(([Bagian, , Aturan, Aktif]) => ({ Bagian, Aturan, Aktif })));
for (const b of ctx.IG_BAGIAN) { const g = j => rapat(b.startsWith('persona.') ? j.persona[b.slice(8)] : j[b]).split('\n').map(x => x.trim()).join('\n'); if (g(jadi) !== g(soul)) throw new Error('aturan berubah saat dipecah: ' + b); }
console.log(JSON.stringify({ tab: ctx.IG_TAB, rahasia: ctx.IG_TAB_RAHASIA, isi: { 'Dialog Ngunguk': dialog('ngunguk'), 'Dialog Cegu': dialog('cegu'), 'Fakta': FACTS.map(f => [f, 'ya', 'bawaan', '']), 'Aturan balasan': aturan } }));
