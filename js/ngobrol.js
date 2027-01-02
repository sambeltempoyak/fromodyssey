// Ngobrol bareng Dedek Ngunguk & Kakak Cegu — halaman #/ngobrol.
// Semua isinya dari pustaka (lib/ngunguk-cegu/ngobrol/, salinan dari Pawon; jangan diedit di sini).
// File ini menyambungkan layar itu ke server Drive (Apps Script + Ngobrol.gs + Ingatan.gs) dan menambah laci Rahasia.
// Ingatan mereka tinggal di Drive aplikasi ini.
import { mountNgobrol } from '../lib/ngunguk-cegu/ngobrol/ui.js';
import { S, esc, toast } from './util.js';
import { connected } from './drive.js';
import { muatPakai } from './pakai.js';
import { dariSimpanan, untukServer } from './pilih-model.js';
import { adaIngatan, apiNgobrol, daftarRahasia, izinkanRahasia, kalimatPakai } from './ingatan.js';

/** Layar pustakanya menulis r.model di bawah kotak tulis: di sini sekalian token dan jatahnya. */
/** Model yang dipilih di kotak obrolan halaman depan berlaku juga di sini (Bot di sana = Otomatis di sini). */
const pilihan = () => { try { return untukServer(dariSimpanan(JSON.parse(localStorage.getItem('fromodyssey.obrol') || 'null'))); } catch (_) { return {}; } };
const api = async (action, payload) => { if (action === 'ngobrol') payload = { ...pilihan(), ...payload }; const r = await apiNgobrol(action, payload); return r && r.pakai ? { ...r, model: kalimatPakai(r.pakai) } : r; };

/** Laci Pemakaian AI: sama dengan panel di kotak obrolan halaman depan. */
function pasangPakai(app) {
  const d = document.createElement('details'); d.className = 'card rahasia'; d.innerHTML = '<summary>Pemakaian AI</summary><div class="pk" aria-live="polite"></div>';
  d.addEventListener('toggle', e => { if (e.target === d && d.open) muatPakai(d.querySelector('.pk')); }); app.append(d);
}

/** Laci di bawah obrolan: isi rahasia hanya diambil saat dibuka. */
function pasangRahasia(app, el) {
  const kotak = el.querySelector('.ngb-noremember');
  if (kotak && kotak.nextSibling) kotak.nextSibling.textContent = ' 🔒 rahasia';
  const d = document.createElement('details');
  d.className = 'card rahasia';
  d.innerHTML = `<summary>🔒 Rahasia</summary>
    <p class="muted">Pesan yang kamu centang "rahasia" disimpan di berkas terpisah. Ngunguk dan Cegu tetap menjawab saat itu juga (lewat Claude atau Gemini, seperti biasa), tapi tidak mengingatnya dan tidak membawanya ke obrolan biasa, kecuali kamu izinkan satu per satu di sini. Terpisah, tapi tidak terkunci: Ejak dan siapa pun yang punya akses ke folder Drive aplikasi ini bisa membukanya.</p>
    <div class="rahasia-isi" aria-live="polite"></div>`;
  const isi = d.querySelector('.rahasia-isi');
  const muat = async () => {
    isi.innerHTML = '<p class="muted">Membuka…</p>';
    try {
      const a = await daftarRahasia();
      isi.innerHTML = a.length ? a.map(r => `<article class="rahasia-item">
        <p class="muted">${esc(r.waktu)} · dengan ${esc(r.dengan)}</p>
        ${r.baris.map(b => `<p><b>${esc(b.siapa)}</b> ${esc(b.teks)}</p>`).join('')}
        ${r.sudah ? '<p class="muted">Sudah kamu izinkan untuk diingat.</p>' : `<button type="button" class="btn small ghost" data-boleh="${esc(r.id)}">Boleh diingat</button>`}
      </article>`).join('') : '<p class="muted">Belum ada yang rahasia.</p>';
    } catch (e) { isi.innerHTML = `<p class="muted">Belum bisa dibuka: ${esc(e.message)}</p>`; }
  };
  d.addEventListener('toggle', () => { if (d.open) muat(); });
  isi.addEventListener('click', async e => {
    const b = e.target.closest('[data-boleh]'); if (!b) return;
    b.disabled = true;
    try { await izinkanRahasia(b.dataset.boleh); toast('Pesanmu yang ini boleh mereka ingat'); muat(); }
    catch (err) { b.disabled = false; toast(err.message); }
  });
  app.append(d);
}

export function renderNgobrol(app) {
  const el = document.createElement('div');
  app.append(el);
  let ui = null, gone = false;
  mountNgobrol(el, { api, call: (S().profile && S().profile.name) || 'Berta', storeKey: 'fromodyssey.ngobrol', signInHref: '#/settings', signInLabel: 'di halaman Aku, Masuk dengan Google' })
    .then(u => { if (gone) u.destroy(); else { ui = u; if (connected()) pasangPakai(app); if (adaIngatan()) pasangRahasia(app, el); } })
    .catch(e => { console.error(e); el.innerHTML = `<div class="card"><h2>Ngobrol belum bisa dibuka</h2><p class="muted">${String(e.message || e)}</p></div>`; });
  return { destroy() { gone = true; if (ui) ui.destroy(); } };
}
