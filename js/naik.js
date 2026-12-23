// Naik level (sejak 1.20): kartu kecil dengan Ngunguk & Cegu bersorak di atasnya. Level dihitung dari XP seperti biasa (js/peta.js);
// tidak ada yang disimpan di sini. XP yang datang dari perangkat lain (sinkron) tidak dirayakan lagi.
import { S } from './util.js';
import { level } from './peta.js';
import { sorak } from './pindah.js';

let lalu = level().n, tunggu = 0, tutup = null;
const sibuk = () => document.hidden || document.querySelector('.asisten.stage, .modal-bg') || document.body.matches('.reading, .sedang-pindah, .bawa-boneka');

export function jagaLevel() {
  window.addEventListener('fromodyssey:saved', () => { const n = level().n; if (n > lalu) { clearInterval(tunggu); tunggu = nanti(n); } lalu = n; });
  window.addEventListener('fromodyssey:synced', () => { lalu = level().n; });
  window.addEventListener('fromodyssey:pindah', () => tutup && tutup());
}
// perayaan lain (selesai pelajaran) didahulukan; kartu ini datang sesudahnya
function nanti(n) {
  let tenang = 0;
  return setInterval(() => { tenang = sibuk() ? 0 : tenang + 1; if (tenang < 4) return; clearInterval(tunggu); tampil(n); }, 300);
}
function tampil(n) {
  if (tutup) tutup();
  const { isi, perlu } = level(S().xp), el = document.createElement('div'); el.className = 'naik'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="naik-kartu"><small>Naik level</small><b>Lv ${n}</b><p>Ngunguk dan Cegu ikut bangga. ${perlu - isi} XP lagi ke Lv ${n + 1}, pelan-pelan saja.</p>
    <div class="naik-acts"><a class="btn sm" href="#/peta">Lihat di Peta</a><button class="btn sm ghost" type="button">Tutup</button></div></div>`;
  document.body.append(el);
  const berhenti = sorak(el.firstElementChild), t = setTimeout(() => tutup && tutup(), 9000);
  tutup = () => { tutup = null; clearTimeout(t); if (berhenti) berhenti(); el.remove(); };
  el.addEventListener('click', () => tutup && tutup());
}
