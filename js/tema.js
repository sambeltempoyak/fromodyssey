// Tema Belajar buatan Claude: menyimpan, memuat, dan menggabungkannya dengan kurikulum bawaan.
// Tiga jalan masuk, satu format (js/tema-format.js):
//   1. Tempel   — Berta menyalin blok ```json``` dari Claude ke Belajar → Tema → "Tempel tema dari Claude".
//   2. Drive    — Claude-nya membuat berkas baru di Drive "99 Sistem/tema/<id>.json"; aplikasi mengambilnya saat Belajar dibuka.
//   3. Repo     — Claude Code menaruh tema/<id>.json + tema/index.json di repo (publik); dimuat sebagai berkas statis.
// Tema yang dipasang (1, 2) tersimpan di state `S().tema` (ikut cadangan dan sinkron progress.json ke Drive).
import { S, save, getJSON, today, jejak } from './util.js';
import { UNITS } from './lessons.js';
import * as drive from './drive.js';
import { validateTema, TEMA_SPEC, TEMA_FORMAT } from './tema-format.js';

export const DRIVE_DIR = ((drive.DIR && drive.DIR.sys) || '99 Sistem') + '/tema';
const SEEN_KEY = 'fromodyssey.tema.seen';   // id berkas Drive -> tanggal ubah yang sudah dibaca (per perangkat)
const README_KEY = 'fromodyssey.tema.readme';

let repoThemes = [];      // tema dari repo (tidak disimpan di state)
let scanning = null;

const store = () => { const s = S(); s.tema = s.tema || {}; s.temaHidden = s.temaHidden || {}; return s; };

/** Semua tema Claude yang aktif, terbaru dulu. Tiap unit diberi tanda {claude:true, src, made, rev, source}. */
export function claudeThemes() {
  const s = store(), out = new Map();
  for (const r of repoThemes) out.set(r.id, { ...r, src: 'repo' });
  for (const [id, rec] of Object.entries(s.tema)) {
    const t = rec && rec.tema; if (!t) continue;
    const have = out.get(id);
    if (!have || (t.rev || 1) >= (have.rev || 1)) out.set(id, { ...t, src: rec.src || 'tempel', at: rec.at });
  }
  return [...out.values()].filter(t => !(t.id in s.temaHidden) || (t.rev || 1) > s.temaHidden[t.id])
    .map(t => ({ ...t, claude: true }))
    .sort((a, b) => String(b.at || b.made || '').localeCompare(String(a.at || a.made || '')));
}
/** Unit untuk Belajar: tema Claude dulu (dibuat untuk keperluan yang sedang berjalan), lalu kurikulum bawaan. */
export function units() { return [...claudeThemes(), ...UNITS]; }
export function allLessons() { return units().flatMap(u => u.lessons.map(l => ({ ...l, unit: u }))); }
export const findTheme = id => claudeThemes().find(t => t.id === id) || null;

/** Periksa teks/objek tanpa memasang. */
export function checkTema(input) { return validateTema(input, { today: today() }); }

/** Pasang tema yang sudah diperiksa. Mengembalikan 'baru' | 'diperbarui'. */
export function installTema(tema, src = 'tempel') {
  const s = store();
  const had = !!s.tema[tema.id] || repoThemes.some(r => r.id === tema.id);
  s.tema[tema.id] = { tema, src, at: new Date().toISOString() };
  delete s.temaHidden[tema.id];
  jejak('tema', `Tema Belajar dari Claude ${had ? 'diperbarui' : 'dipasang'}: ${tema.title}`);
  save();
  window.dispatchEvent(new CustomEvent('fromodyssey:tema', { detail: { id: tema.id } }));
  return had ? 'diperbarui' : 'baru';
}
/** Sembunyikan (hapus) tema. Kemajuan pelajarannya tidak dihapus, jadi bisa dipasang lagi nanti. */
export function removeTema(id) {
  const s = store(); const t = findTheme(id);
  delete s.tema[id];
  // jangan dipasang ulang otomatis dari Drive/repo; revisi yang lebih baru (Berta minta Claude memperbaikinya) boleh muncul lagi
  s.temaHidden[id] = Math.max(t ? (t.rev || 1) : 1, s.temaHidden[id] || 0);
  save();
  window.dispatchEvent(new CustomEvent('fromodyssey:tema', { detail: { id } }));
}
export function existingRev(id) { const t = findTheme(id); return t ? (t.rev || 1) : 0; }

/* ---------------- memindai repo dan Drive ---------------- */
async function scanRepo() {
  const idx = await getJSON('tema/index.json', null);
  const files = idx && Array.isArray(idx.themes) ? idx.themes.filter(f => /^[a-z0-9-]+\.json$/.test(f)).slice(0, 30) : [];
  const got = await Promise.all(files.map(f => getJSON('tema/' + f, null)));
  repoThemes = got.map(j => j && checkTema(j)).filter(r => r && r.ok).map(r => r.tema);
}
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch (_) { return {}; } };
async function scanDrive() {
  if (!drive.connected()) return [];
  const files = (await drive.list(DRIVE_DIR)).filter(f => /\.json$/i.test(f.name) && f.size < 300000);
  if (!files.length) ensureReadme();
  const seen = readSeen(), added = [];
  for (const f of files.slice(0, 40)) {
    if (seen[f.id] === f.updated) continue;
    try {
      const txt = await drive.getById(f.id);
      const r = txt == null ? null : checkTema(txt);
      seen[f.id] = f.updated;
      if (!r || !r.ok) { console.warn('tema Drive tidak sah', f.name, r && r.errors); continue; }
      const s = store(), cur = s.tema[r.tema.id];
      const hidden = r.tema.id in s.temaHidden && (r.tema.rev || 1) <= s.temaHidden[r.tema.id];
      if (hidden || (cur && (cur.tema.rev || 1) >= (r.tema.rev || 1))) continue;
      installTema(r.tema, 'drive'); added.push(r.tema);
    } catch (e) { console.warn('tema Drive', f.name, e); }
  }
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (_) {}
  return added;
}
function ensureReadme() {
  try { if (localStorage.getItem(README_KEY)) return; } catch (_) {}
  const md = `# Folder tema Belajar fromodyssey\n\nTaruh tema Belajar buatan Claude di sini sebagai berkas baru \`<id>.json\` (format "${TEMA_FORMAT}"). Aplikasi mengambilnya saat halaman Belajar dibuka. Jangan menimpa atau menghapus berkas lain di folder 99 Sistem.\n\n${TEMA_SPEC}\n`;
  drive.putText(DRIVE_DIR + '/BACA-AKU.md', md, 'text/markdown')
    .then(() => { try { localStorage.setItem(README_KEY, today()); } catch (_) {} })
    .catch(() => {});
}
/** Pindai repo + Drive (paling sering sekali per 2 menit). Mengembalikan {added:[tema], changed:bool}. */
let lastScan = 0;
export function scanThemes(force) {
  if (scanning) return scanning;
  if (!force && Date.now() - lastScan < 120000) return Promise.resolve({ added: [], changed: false });
  const before = JSON.stringify(repoThemes.map(t => [t.id, t.rev]));
  scanning = Promise.allSettled([scanRepo(), scanDrive()]).then(([, d]) => {
    lastScan = Date.now(); scanning = null;
    const added = d.status === 'fulfilled' ? d.value : [];
    return { added, changed: added.length > 0 || before !== JSON.stringify(repoThemes.map(t => [t.id, t.rev])) };
  });
  return scanning;
}
