// Uji Claude.gs: Claude dulu, batas belanja, lalu Gemini. Skrip server asli di atas tiruan (tests/gas-mock.mjs); Claude dan Gemini di sini palsu.
import assert from 'node:assert/strict';
import { buatServer } from './gas-mock.mjs';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log(' ok ', name); };
const chat = { mode: 'bersama', text: 'Halo', turns: [{ role: 'berta', text: 'tadi' }, { role: 'cegu', text: 'iya' }], hour: 10, ingat: true, rumah: {} };
const pakai = s => JSON.parse(s.props.CL_PAKAI || '{"usd":0,"n":0}'), keClaude = s => s.urls.filter(u => /anthropic/.test(u)).length, dekat = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≈ ${b}`);

ok('tanpa kunci: Gemini seperti biasa, Claude tidak pernah dipanggil', () => {
  const s = buatServer(), r = s.minta('ngobrol', chat); assert.equal(r.model, 'Gemini Helium'); assert.equal(r.bukanClaude, undefined); assert.equal(keClaude(s), 0);
  { const { model, ...c } = s.minta('ngobrol.versi').claude; assert.equal(model.length, 3); assert.deepEqual(c, { ada: false, habis: false, bagian: null }); };
});
ok('tanpa Claude.gs: Code.gs v7 tetap jalan', () => { const s = buatServer({ tanpaClaude: true, claude: 'k' }), r = s.minta('ngobrol', chat); assert.equal(r.model, 'Gemini 4 Hydrogen'); assert.equal(s.minta('ngobrol.versi').claude, undefined); });
ok('dengan kunci: Claude menjawab, tercatat, dan biayanya dihitung dari usage', () => {
  const s = buatServer({ claude: ' kunci\n' }); let o; s.st.claude = (b, x) => { o = x; return {}; };
  const r = s.minta('ngobrol', chat); assert.equal(r.model, 'Claude Opus 5.6'); assert.equal(r.balasan[0].teks, 'Ini dari Claude.'); assert.equal(s.urls.length, 1);
  assert.equal(o.headers['x-api-key'], 'kunci'); assert.equal(s.tab('Obrolan')[1].Model, 'Claude Opus 5.6');
  dekat(pakai(s).usd, (1000 * 4 + 500 * 20) / 1e6); assert.equal(pakai(s).n, 1); { const { model, ...c } = s.minta('ngobrol.versi').claude; assert.equal(model.length, 3); assert.deepEqual(c, { ada: true, habis: false, bagian: 0 }); };
});
ok('bentuk permintaannya: giliran bergantian, jiwa di cache, skema ketat, tanpa temperature', () => {
  const s = buatServer({ claude: 'k' }); let b; s.st.claude = x => { b = x; return {}; }; s.minta('ngobrol', chat);
  assert.deepEqual(b.messages.map(m => m.role), ['user', 'assistant', 'user']); assert.equal(b.system.length, 2); assert.deepEqual(b.system[0].cache_control, { type: 'ephemeral' });
  assert.match(b.system[1].text, /^## Sekarang/); assert.match(b.system[1].text, /## Format/); assert.doesNotMatch(b.system[0].text, /## Sekarang/);
  assert.equal(b.temperature, undefined); assert.equal(b.output_config.effort, 'low');
  const k = b.output_config.format.schema, i = k.properties.balasan.items; assert.equal(k.type, 'object'); assert.equal(k.additionalProperties, false); assert.equal(i.additionalProperties, false); assert.deepEqual(i.required, ['siapa', 'teks', 'gerak', 'rasa']);
});
ok('batas: Claude berhenti sebelum melewatinya, Gemini meneruskan, dan aplikasinya diberi tahu', () => {
  const s = buatServer({ claude: 'k' }); s.props.CLAUDE_BATAS = '1'; s.props.NG_GUARD = ''; s.st.claude = () => ({ usage: { input_tokens: 0, output_tokens: 4096 } });
  let r, i = 0; for (; i < 40; i++) { s.st.jam = Date.UTC(2026, 11, 29, 3, i); r = s.minta('ngobrol', chat); assert.ok(pakai(s).usd <= 1, 'lewat batas'); if (r.bukanClaude) break; }
  assert.equal(r.bukanClaude, 'habis'); assert.equal(r.model, 'Gemini Helium'); assert.ok(i > 5); const k = keClaude(s); s.minta('ngobrol', chat); assert.equal(keClaude(s), k);
  assert.equal(s.minta('belajar.tanggap', { q: 'Q', jawab: 'J', judul: 'L', turns: [] }).bukanClaude, 'habis');
  s.st.jam = Date.UTC(2027, 0, 1, 0, 1); assert.equal(s.minta('ngobrol', chat).model, 'Claude Opus 5.6', 'bulan baru');
});
ok('batas 50 bawaan; 0 atau tidak terbaca = tidak belanja sama sekali', () => {
  const s = buatServer({ claude: 'k' }); assert.equal(s.ctx.clBatas_(), 50); s.props.CLAUDE_BATAS = '$12,5'; assert.equal(s.ctx.clBatas_(), 12.5);
  for (const x of ['0', 'lima puluh']) { s.props.CLAUDE_BATAS = x; assert.match(s.minta('ngobrol', chat).model, /Gemini/); } assert.equal(keClaude(s), 0);
});
ok('kredit habis / kunci salah (4xx): pesan yang sama dijawab Gemini, tidak ditagih, tidak diketuk lagi selama jeda', () => {
  const s = buatServer({ claude: 'k' }); s.st.jam = Date.UTC(2026, 11, 29, 3); s.st.claude = () => ({ kode: 400, badan: '{"error":{"type":"invalid_request_error","message":"credit balance is too low"}}' });
  const r = s.minta('ngobrol', chat); assert.match(r.model, /Gemini/); assert.equal(r.bukanClaude, 'gagal'); dekat(pakai(s).usd, 0);
  s.minta('ngobrol', chat); assert.equal(keClaude(s), 1); s.st.claude = null; s.st.jam += 31 * 60000; assert.match(s.minta('ngobrol', chat).model, /Claude/);
});
ok('putus di tengah jalan: pesanan biayanya dibiarkan (mungkin ditagih), Gemini menjawab', () => {
  const s = buatServer({ claude: 'k' }); s.st.claude = () => ({ putus: true }); assert.match(s.minta('ngobrol', chat).model, /Gemini/); assert.ok(pakai(s).usd > .05);
});
ok('ditolak, terpotong, atau kosong: biayanya tetap dihitung, Gemini menjawab', () => {
  for (const c of [{ henti: 'refusal', isi: '' }, { henti: 'max_tokens', isi: '{"balasan":[' }, { henti: 'schema_enforcement_failed' }, { isi: { balasan: [], ingat: [] } }]) {
    const s = buatServer({ claude: 'k' }); s.st.claude = () => c; const r = s.minta('ngobrol', chat); assert.match(r.model, /Gemini/, JSON.stringify(c)); dekat(pakai(s).usd, .014);
  }
});
ok('memilih Gemini di aplikasi: Claude tidak dipanggil, dan tidak ada keterangan', () => { const s = buatServer({ claude: 'k' }), r = s.minta('ngobrol', { ...chat, mesin: 'gemini' }); assert.match(r.model, /Gemini/); assert.equal(r.bukanClaude, undefined); assert.equal(keClaude(s), 0); });
ok('tanggapan esai lewat Claude; merapikan ingatan tetap Gemini', () => {
  const s = buatServer({ claude: 'k' }); assert.match(s.minta('belajar.tanggap', { q: 'Q', jawab: 'J', judul: 'L', turns: [] }).model, /Claude/); const k = keClaude(s);
  s.ctx.ngWrite_('', 'antrian.json', JSON.stringify([{ at: 'x', jenis: 'kita', who: 'cegu', isi: 'hujan' }])); s.minta('ngobrol.rapikan', { paksa: true }); assert.equal(keClaude(s), k); assert.ok(s.urls.length > k);
});
ok('AI_MODELS yang diisi sendiri dihormati', () => { const s = buatServer(); s.props.AI_MODELS = JSON.stringify([{ nama: 'X', id: 'x', jalur: 'rest', rpm: 5, rpd: 5 }]); assert.equal(s.minta('ngobrol', chat).model, 'X'); });
ok('pemakaian: nama, token, dan jatah sampai ke aplikasi dan tab Pemakaian AI, tanpa isi pesan (juga yang rahasia)', () => {
  const s = buatServer({ claude: 'k' }); s.props.CLAUDE_BATAS = '1'; s.st.claude = () => ({ usage: { input_tokens: 1000, cache_read_input_tokens: 2000, output_tokens: 300 } });
  assert.deepEqual(s.minta('ngobrol', chat).pakai, { nama: 'Claude Opus 5.6', masuk: 3000, keluar: 300, total: 3300, bagian: 1 });
  s.minta('ngobrol', { ...chat, text: 'RHS', ingat: false }); s.minta('belajar.tanggap', { q: 'Q', jawab: 'J', judul: 'L', turns: [] });
  const t = s.tab('Pemakaian AI'); assert.deepEqual(t.map(x => x.Tempat), ['Ngobrol', 'Ngobrol', 'Belajar']); assert.equal(t[0]['Biaya (USD)'], '0.0104'); assert.equal(t[2]['Terpakai bulan ini (USD)'], '0.03'); assert.doesNotMatch(JSON.stringify(t), /RHS|Halo/);
});
ok('pemakaian: Gemini memberi jumlah token dan alasannya; Claude yang gagal tapi ditagih tetap tercatat biayanya', () => {
  const s = buatServer({ claude: 'k' }); s.st.claude = () => ({ henti: 'refusal', isi: '' }); const p = s.minta('ngobrol', chat).pakai; assert.equal(p.nama, 'Gemini Helium'); assert.equal(p.masuk, 0); assert.equal(p.total, 900);
  const t = s.tab('Pemakaian AI')[0]; assert.equal(t.Penjawab, 'Gemini Helium'); assert.equal(t['Biaya (USD)'], '0.0140'); assert.match(t.Keterangan, /900 token.*Claude gagal/);
  assert.equal(buatServer().minta('ngobrol', chat).pakai.bagian, null);
});
ok('kunci tidak bocor ke jawaban; cekClaude jalan', () => {
  const s = buatServer({ claude: 'RAHASIAKUNCI' }); assert.doesNotMatch(JSON.stringify([s.minta('ngobrol', chat), s.minta('ngobrol.versi')]) + s.prompts.join(), /RAHASIAKUNCI/);
  const log = []; s.ctx.Logger.log = x => log.push(x); s.ctx.cekClaude(); assert.match(log[0], /Claude menjawab/); assert.match(log[1], /dari \$50, 2 jawaban/);
});
ok('masa uji: harga, lama, dan kegagalan Claude di samping Gemini; di luar tanggalnya tidak ikut', () => {
  const s = buatServer({ claude: 'k' }), t0 = Date.UTC(2026, 11, 29, 3); s.st.jam = t0; let lama = 4000; s.st.claude = () => { s.st.jam += lama; return {}; };
  s.minta('ngobrol', chat); lama = 8000; s.minta('ngobrol', chat); s.minta('ngobrol', { ...chat, mesin: 'gemini' }); s.st.claude = () => ({ henti: 'refusal', isi: '' }); s.st.jam = t0 + 86400000; s.minta('ngobrol', chat);
  s.st.claude = null; s.st.jam = Date.UTC(2027, 0, 30); s.minta('ngobrol', chat);
  const u = s.minta('ngobrol.versi', { rinci: true }).meter.uji; assert.deepEqual(u.claude, { n: 2, usd: .042, gagal: 1, detik: 6, keluar: 500 }); assert.equal(u.gemini.n, 2); assert.equal(u.hari, 2); assert.equal(u.sampai, '2027-01-28');
});
ok('kunci berakhir (401): Gemini menjawab, dan Claude tidak diketuk lagi selama enam jam', () => {
  const s = buatServer({ claude: 'k' }); s.st.jam = Date.UTC(2027, 0, 29, 3); s.st.claude = () => ({ kode: 401, badan: '{"error":{"type":"authentication_error","message":"invalid x-api-key"}}' });
  assert.match(s.minta('ngobrol', chat).model, /Gemini/); s.st.jam += 5 * 3600000; s.minta('ngobrol', chat); assert.equal(keClaude(s), 1); dekat(pakai(s).usd, 0);
});
ok('tab dari versi sebelumnya mendapat kolom Lama', () => {
  const s = buatServer({ claude: 'k' }); s.minta('ngobrol', chat); const l = s.lembar('Pemakaian AI'), i = l.baris[0].indexOf('Lama (detik)'); l.baris.forEach(r => r && r.splice(i, 1));
  s.minta('ngobrol', chat); const t = s.tab('Pemakaian AI'); assert.equal(t[1]['Lama (detik)'], '0.0'); assert.equal(Object.keys(t[1]).length, l.baris[0].length);
});
console.log(`claude-server: ${n} uji lulus`);
