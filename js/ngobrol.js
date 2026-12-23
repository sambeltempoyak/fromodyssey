// Ngobrol bareng Dedek Ngunguk & Kakak Cegu — halaman #/ngobrol.
// Semua isinya dari pustaka (lib/ngunguk-cegu/ngobrol/, salinan dari Pawon; jangan diedit di sini).
// File ini menyambungkan layar itu ke server Drive (Apps Script + Ngobrol.gs + Ingatan.gs) dan menambah laci Rahasia.
// Ingatan mereka tinggal di Drive aplikasi ini.
import { mountNgobrol } from '../lib/ngunguk-cegu/ngobrol/ui.js';
import { call } from './drive.js';
import { S, esc, toast } from './util.js';
import { adaIngatan, tandaiRahasia, saringTurns, daftarRahasia, izinkanRahasia } from './ingatan.js';

const api = async (action, payload) => {
  const chat = action === 'ngobrol' || action === 'ngobrol.catat', rahasia = chat && payload.ingat === false;
  if (rahasia) tandaiRahasia([payload.text]);
  else if (chat) saringTurns(payload.turns);
  try {
    const r = await call(action, payload);
    if (rahasia && r && r.balasan) tandaiRahasia(r.balasan.map(b => b.teks));
    return r;
  } catch (e) { return { ok: false, error: e.message }; }
};

/** Laci di bawah obrolan: isi rahasia hanya diambil saat dibuka. */
function pasangRahasia(app, el) {
  const kotak = el.querySelector('.ngb-noremember');
  if (kotak && kotak.nextSibling) kotak.nextSibling.textContent = ' 🔒 rahasia';
  const d = document.createElement('details');
  d.className = 'card rahasia';
  d.innerHTML = `<summary>🔒 Rahasia</summary>
    <p class="muted">Pesan yang kamu centang "rahasia" disimpan di berkas terpisah. Ngunguk dan Cegu tetap menjawab saat itu juga (lewat Gemini, seperti biasa), tapi tidak mengingatnya dan tidak membawanya ke obrolan biasa, kecuali kamu izinkan satu per satu di sini. Terpisah, tapi tidak terkunci: Ejak dan siapa pun yang punya akses ke folder Drive aplikasi ini bisa membukanya.</p>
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
    .then(u => { if (gone) u.destroy(); else { ui = u; if (adaIngatan()) pasangRahasia(app, el); } })
    .catch(e => { console.error(e); el.innerHTML = `<div class="card"><h2>Ngobrol belum bisa dibuka</h2><p class="muted">${String(e.message || e)}</p></div>`; });
  return { destroy() { gone = true; if (ui) ui.destroy(); } };
}
