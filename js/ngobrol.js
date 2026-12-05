// Ngobrol bareng Dedek Ngunguk & Kakak Cegu — halaman #/ngobrol.
// Semua isinya dari pustaka (lib/ngunguk-cegu/ngobrol/, salinan dari Pawon; jangan diedit di sini).
// File ini hanya menyambungkan layar itu ke server Drive (Apps Script + Ngobrol.gs). Ingatan mereka tinggal di Drive aplikasi ini.
import { mountNgobrol } from '../lib/ngunguk-cegu/ngobrol/ui.js';
import { call } from './drive.js';
import { S } from './util.js';

const api = async (action, payload) => {
  try { return await call(action, payload); } catch (e) { return { ok: false, error: e.message }; }
};

export function renderNgobrol(app) {
  const el = document.createElement('div');
  app.append(el);
  let ui = null, gone = false;
  mountNgobrol(el, { api, call: (S().profile && S().profile.name) || 'Berta', storeKey: 'fromodyssey.ngobrol', signInHref: '#/settings', signInLabel: 'di halaman Aku, Masuk dengan Google' })
    .then(u => { if (gone) u.destroy(); else ui = u; })
    .catch(e => { console.error(e); el.innerHTML = `<div class="card"><h2>Ngobrol belum bisa dibuka</h2><p class="muted">${String(e.message || e)}</p></div>`; });
  return { destroy() { gone = true; if (ui) ui.destroy(); } };
}
