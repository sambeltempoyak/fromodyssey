// Siapa yang menjawab di kotak obrolan (1.46): Otomatis (bawaan), model Claude yang mana, model Gemini yang mana, atau Bot. Dipakai js/obrol.js dan js/ngobrol.js.
// Daftar modelnya dari server (ngobrol.versi, apps-script/Claude.gs), jadi model baru di sana muncul sendiri di sini. Modul ini murni; diuji tests/pilih-model.test.mjs.
import { niat } from './obrol-bot.js';
import { cariMirip } from './hafalan.js';

export const AUTO = { mesin: 'auto', model: '' }, MESIN = ['auto', 'claude', 'gemini', 'bot'];
const SIFAT = { 'claude-opus-5-6': 'Paling peka', 'claude-sonnet-5-6': 'Setengah harga Opus', 'claude-haiku-5-5': 'Cepat dan paling hemat' };
/** Yang tersimpan → pilihan. Sebelum 1.46 Gemini dan Claude terpasang sendiri, jadi keduanya menjadi Otomatis; Bot selalu pilihan sadar, jadi tetap. */
export function dariSimpanan(s) {
  if (!s || !MESIN.includes(s.mesin)) return { ...AUTO }; if (s.v !== 2) return s.mesin === 'bot' ? { mesin: 'bot', model: '' } : { ...AUTO };
  return { mesin: s.mesin, model: s.mesin === 'claude' || s.mesin === 'gemini' ? String(s.model || '') : '' };
}
/** Nama pendek untuk tombolnya. daftar = kelompok(…). */
export function namaPilihan(p, daftar = []) {
  if (p.mesin === 'auto') return 'Otomatis'; if (p.mesin === 'bot') return 'Bot';
  if (p.mesin === 'gemini') return p.model || 'Gemini';
  for (const k of daftar) for (const x of k.isi) if (x.mesin === p.mesin && x.model === p.model && p.model) return x.nama; return 'Claude';
}
/** Isi menunya. v = jawaban ngobrol.versi (atau null: belum tahu); masuk = Drive tersambung. */
export function kelompok(v, masuk, jatah = '') {
  const c = v && v.claude, model = (c && c.model) || [], g = (c && c.model && v.meter && v.meter.gemini) || [], mati = !masuk, claudeMati = mati || (v ? !(c && c.ada) : false);
  const isiC = model.length ? model.map(m => ({ mesin: 'claude', model: m.id, nama: m.nama.replace(/^Claude /, ''), ket: SIFAT[m.id] || '' })) : [{ mesin: 'claude', model: '', nama: 'Claude', ket: claudeMati && !mati ? 'Menyusul nanti' : '' }];
  return [
    { judul: '', isi: [{ mesin: 'auto', model: '', nama: 'Otomatis', ket: 'Dipilihkan tiap pesan' }, { mesin: 'bot', model: '', nama: 'Bot', ket: 'Hafalan, tanpa internet' }] },
    { judul: 'Claude', sisi: c && c.habis ? 'jatah habis' : jatah, isi: isiC.map(x => ({ ...x, mati: claudeMati })) },
    { judul: 'Gemini', sisi: 'gratis', isi: [{ mesin: 'gemini', model: '', nama: g.length ? 'Gemini terbaik' : 'Gemini', ket: g.length ? 'Yang terbaru dan masih ada jatahnya' : '' },
      ...g.map(m => ({ mesin: 'gemini', model: m.nama, nama: m.nama.replace(/^Gemini /, ''), ket: m.habis ? 'Habis hari ini' : `Sisa ${Math.max(0, m.batas - m.n).toLocaleString('id-ID')} hari ini` }))].map(x => ({ ...x, mati })) },
  ];
}
const RINGAN = new Set(['sapa', 'makasih', 'lelucon', 'main', 'tenggat', 'peluang']), PERSIS = .85, bersih = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/**
 * Otomatis: 'bot' atau 'ai'. Bot hanya untuk yang pasti ia bisa: pesan pendek yang niatnya jelas (sapaan, terima kasih, lelucon, main, dan tenggat atau peluang yang datanya ada di aplikasi),
 * atau pertanyaan yang nyaris sama dengan yang dulu pernah dijawab AI. Yang baru saja ditanyakan (baru: pesan Berta belakangan) selalu ke AI, supaya jawabannya tidak berulang.
 */
export function pilihOtomatis(teks, { hafalan = null, baru = [] } = {}) {
  const t = bersih(teks); if (!t) return 'ai'; const batas = { sapa: 3, makasih: 4, lelucon: 5, main: 4 };
  const n = niat(teks); if (baru.some(x => bersih(x) === t)) return 'ai';
  if (RINGAN.has(n) && t.split(' ').length <= (batas[n] || 6)) return 'bot';
  const m = !['lelah', 'malam', 'sayang', 'kabar', 'siapa'].includes(n) && cariMirip(hafalan, teks); return m && m.nilai >= PERSIS ? 'bot' : 'ai';
}
/** Yang dikirim ke server bersama pesannya. */
export const untukServer = p => p.mesin === 'gemini' || p.mesin === 'claude' ? { mesin: p.mesin, ...(p.model ? { model: p.model } : {}) } : { mesin: 'auto' };
