// Tiruan Apps Script dalam memori: DriveApp, SpreadsheetApp, cache, kunci, dan Gemini palsu, untuk menjalankan
// Code.gs + Ngobrol.gs + Ingatan.gs yang asli di Node. Bukan pengganti uji di Apps Script asli.
//   node tests/gas-mock.mjs 8787   -> server HTTP (kunci 'test') untuk uji di peramban
import fs from 'node:fs'; import vm from 'node:vm'; import crypto from 'node:crypto'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const baca = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

export function buatServer({ tanpaSheets = false, tanpaIngatan = false, tanpaClaude = false, claude = '' } = {}) {
  const props = { ROOT_ID: 'ROOT'.padEnd(20, '0'), GEMINI_API_KEY: 'x', NGOBROL_AKTIF: 'ya', PASSCODE_UJI: 'test' }, cache = {}, urls = [], nodes = new Map(), sheets = new Map(), prompts = [];
  if (claude) props.CLAUDE_API_KEY = claude;
  let seq = 0, terkunci = 0; const st = { jam: null, tanpaSheets, balas: null };
  const kini = () => new Date(st.jam ?? Date.now());
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const anak = (id, folder) => [...nodes.values()].filter(n => n.parent === id && n.folder === folder && !n.trash);
  const nid = () => 'ID' + String(++seq).padStart(24, '0');
  const F = n => n && ({
    getId: () => n.id, getName: () => n.name, setName(s) { n.name = s; return this; }, isTrashed: () => !!n.trash, setTrashed(b) { n.trash = b; return this; },
    getParents: () => iter(n.parent ? [F(nodes.get(n.parent))] : []), moveTo(f) { n.parent = f.getId(); return this; },
    getMimeType: () => n.mime, getBlob: () => ({ getDataAsString: () => n.isi, getBytes: () => [...Buffer.from(n.isi)] }), setContent(s) { n.versi.push(n.isi); n.isi = s; n.upd = kini(); return this; },
    getSize: () => Buffer.byteLength(n.isi || ''), getLastUpdated: () => n.upd, getUrl: () => 'https://drive.tiruan/' + n.id, getDescription: () => '',
    getFiles: () => iter(anak(n.id, false).map(F)), getFolders: () => iter(anak(n.id, true).map(F)),
    getFilesByName: s => iter(anak(n.id, false).filter(x => x.name === s).map(F)), getFoldersByName: s => iter(anak(n.id, true).filter(x => x.name === s).map(F)),
    createFolder: s => F(taruh({ name: s, parent: n.id, folder: true })), createFile: (s, isi, mime) => F(taruh({ name: s, parent: n.id, folder: false, isi, mime })),
  });
  const taruh = o => { const n = { id: nid(), versi: [], upd: kini(), ...o }; nodes.set(n.id, n); return n; };
  nodes.set(props.ROOT_ID, { id: props.ROOT_ID, name: 'Fromodyssey', folder: true, parent: null, upd: kini() });

  const Sheet = (nama) => {
    const s = { nama, baris: [], maks: 1000 };
    s.api = {
      getName: () => nama, getMaxRows: () => s.maks, setFrozenRows() {}, insertRowsAfter: (_, k) => { s.maks += k; },
      getLastRow: () => { let i = s.baris.length; while (i && !(s.baris[i - 1] || []).some(c => c !== '' && c != null)) i--; return i; },
      getLastColumn: () => Math.max(0, ...s.baris.map(r => (r || []).length)),
      getRange(r, c, nr = 1, nc = 1) {
        if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > s.maks) throw new Error(`Range di luar sheet: ${nama} ${r},${c},${nr},${nc}`);
        const set = (i, j, v) => { (s.baris[r - 1 + i] = s.baris[r - 1 + i] || [])[c - 1 + j] = typeof v === 'string' && v[0] === "'" ? v.slice(1) : v; };
        const o = {
          setNumberFormat: () => o, setFontWeight: () => o,
          setValues(v) { if (v.length !== nr || v.some(x => x.length !== nc)) throw new Error('Ukuran setValues salah'); v.forEach((x, i) => x.forEach((y, j) => { if (/^[=+]/.test(y)) throw new Error('jadi rumus: ' + y); set(i, j, y); })); return o; },
          setValue(v) { set(0, 0, v); return o; }, clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) set(i, j, ''); return o; },
          getDisplayValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => String((s.baris[r - 1 + i] || [])[c - 1 + j] ?? ''))),
        };
        return o;
      },
    };
    return s;
  };
  const SS = id => { const b = sheets.get(id); if (!b) throw new Error('Tidak ada'); return { getId: () => id, getUrl: () => 'https://sheet.tiruan/' + id, getSheetByName: n => b.get(n)?.api || null, insertSheet: n => { const s = Sheet(n); b.set(n, s); return s.api; } }; };
  const izin = () => { if (st.tanpaSheets) throw new Error('Izin spreadsheets belum ada'); };
  const soul = JSON.parse(baca('lib/ngunguk-cegu/soul/soul.json'));
  const fmt = (d, tz, p) => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return p.replace('yyyy', o.year).replace('MM', o.month).replace('dd', o.day).replace('HH', o.hour).replace('mm', o.minute).replace('ss', o.second).replace(/^H$/, String(+o.hour)); };
  class Waktu extends Date { constructor(...a) { if (a.length) super(...a); else super(st.jam ?? Date.now()); } static now() { return st.jam ?? Date.now(); } }
  const ctx = vm.createContext({
    console: { ...console, warn: () => {} }, Date: Waktu,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { if (v.length > 100000) throw new Error('terlalu besar'); cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { if (terkunci) throw new Error('kunci bersarang'); terkunci++; }, releaseLock() { terkunci = 0; } }) },
    Utilities: { formatDate: fmt, sleep() {}, getUuid: () => crypto.randomUUID(), newBlob: s => ({ getBytes: () => [...Buffer.from(s)] }), computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', Buffer.from(k)).update(Buffer.from(v)).digest()], base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') },
    Logger: { log() {} },
    DriveApp: { getFolderById: id => { const n = nodes.get(id); if (!n || !n.folder) throw new Error('Tidak ada'); return F(n); }, getFileById: id => { const n = nodes.get(id); if (!n || n.folder) throw new Error('Tidak ada'); return F(n); } },
    SpreadsheetApp: { openById: id => { izin(); return SS(id); }, create: nama => { izin(); const n = taruh({ name: nama, parent: props.ROOT_ID, folder: false, mime: 'application/vnd.google-apps.spreadsheet', isi: '' }); sheets.set(n.id, new Map()); return SS(n.id); } },
    ContentService: { createTextOutput: t => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
    UrlFetchApp: { fetch(url, o) {
      if (/soul\.json/.test(url)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify(soul) };
      const body = JSON.parse(o.payload); prompts.push(JSON.stringify(body)); urls.push(url);
      if (/api\.anthropic\.com/.test(url)) {
        const c = (st.claude || (() => ({})))(body, o); if (c.putus) throw new Error('Timeout');
        const isi = c.isi ?? { balasan: [{ siapa: 'cegu', teks: 'Ini dari Claude.', gerak: 'nod', rasa: 'tenang' }], ingat: [] };
        return { getResponseCode: () => c.kode || 200, getContentText: () => c.badan ?? JSON.stringify({ stop_reason: c.henti || 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: typeof isi === 'string' ? isi : JSON.stringify(isi) }], usage: c.usage || { input_tokens: 1000, output_tokens: 500 } }) };
      }
      const r = st.balas || { balasan: [{ siapa: 'ngunguk', teks: 'Hehe, aku dengerin!', gerak: 'bounce', rasa: 'senang' }, { siapa: 'cegu', teks: 'Aku di sini.', gerak: 'nod', rasa: 'tenang' }], ingat: [{ jenis: 'tentang-berta', isi: 'Berta suka hujan' }] };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }], usageMetadata: { totalTokenCount: 900 } }) };
    } },
  });
  const src = baca('apps-script/Code.gs').replace("var PASSCODE = '';", "var PASSCODE = 'test';");
  vm.runInContext(src + '\n' + baca('lib/ngunguk-cegu/server/Ngobrol.gs') + '\n' + (tanpaIngatan ? '' : baca('apps-script/Ingatan.gs')) + '\n' + (tanpaClaude ? '' : baca('apps-script/Claude.gs')), ctx);
  const jalur = p => { let id = props.ROOT_ID; const s = p.split('/').filter(Boolean); for (const x of s) { const n = [...nodes.values()].find(n => n.parent === id && n.name === x && !n.trash); if (!n) return null; id = n.id; } return nodes.get(id); };
  return {
    ctx, props, cache, st, prompts, urls, nodes, jalur, anak: p => { const n = jalur(p); return n ? [...nodes.values()].filter(x => x.parent === n.id && !x.trash) : []; },
    minta: (action, p = {}) => JSON.parse(ctx.handle_({ action, key: 'test', ...JSON.parse(JSON.stringify(p)) }).t),
    tab(nama) { for (const b of sheets.values()) if (b.has(nama)) { const [k, ...r] = b.get(nama).baris; return r.filter(x => x && x.some(c => c)).map(x => Object.fromEntries(k.map((c, i) => [c, x[i] ?? '']))); } return null; },
    lembar(nama) { for (const b of sheets.values()) if (b.has(nama)) return b.get(nama); return null; },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = buatServer({ claude: process.argv[3] || '' }); s.ctx.pasangIngatan();      // node tests/gas-mock.mjs 8787 kunci -> dengan Claude palsu
  http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
    r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Content-Type', 'application/json');
    if (q.url === '/isi') return r.end(JSON.stringify(Object.fromEntries(['Obrolan', 'Rahasia', 'Esai Berta', 'Pelajaran', 'Cadangan harian'].map(t => [t, s.tab(t)]))));
    if (q.url === '/dialog') { const { who, kapan, teks } = JSON.parse(b); s.ctx.igTambah_(who, [{ Kapan: kapan, Kalimat: teks, Aktif: 'ya' }]); delete s.cache['ig.dialog']; return r.end('{}'); }
    try { r.end(JSON.stringify(s.minta(JSON.parse(b).action, JSON.parse(b)))); } catch (e) { r.end(JSON.stringify({ ok: false, error: String(e) })); }
  }); }).listen(+process.argv[2] || 8787);
}
