// Bingkai aplikasi (sejak 1.29): dok kayu di bawah dan tiga benda kecil di atas (air terjun, level, gir). Menggantikan menu samping.
// Dok hanya menampilkan ruang di dunia yang sedang dibuka, Main atau Kerja, dan satu tombol ke dunia satunya. Isinya ditulis di index.html,
// susunannya di js/ruang.js.
import { S, $$, esc } from './util.js';
import * as drive from './drive.js';
import { SISI, sisiDari } from './ruang.js';
import { level, hariAktif, questAktif } from './peta.js';

let dunia = 'main';      // Aku bukan milik keduanya: dok tetap di dunia terakhir

/** Tandai ruang yang sedang dibuka dan pilih isi doknya. */
export function tandai(ruang) {
  const sisi = sisiDari(ruang) || SISI[0]; if (sisi.id !== 'aku') dunia = sisi.id;
  document.body.dataset.dunia = dunia;
  $$('#hud [data-nav],#tabbar [data-nav]').forEach(a => {
    const on = a.dataset.nav === ruang; a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/** Level, XP, hari aktif, quest: dibaca dari catatan yang sudah ada, tidak menyimpan apa pun. */
export function hud() {
  const s = S(), el = document.getElementById('hudStats'), aku = document.querySelector('.hud-aku'); if (!el) return;
  const l = level(s.xp), hari = hariAktif(), q = questAktif().length;
  el.setAttribute('aria-label', `Level ${l.n}, ${s.xp} XP. ${hari} dari 7 hari aktif minggu ini.${q ? ` ${q} quest berjalan.` : ''} Buka Peta`);
  el.title = `${l.isi} dari ${l.perlu} XP ke level ${l.n + 1}`;
  el.innerHTML = `<span class="hl-cincin" style="--isi:${Math.max(0, Math.min(1, l.isi / l.perlu)).toFixed(3)}"><b>${l.n}</b></span>
    <span class="hl-isi"><b>${esc(String(s.xp))} XP</b><span title="Hari aktif minggu ini">🌱 ${hari}/7</span>${q ? `<span title="Quest berjalan">⚔ ${q}</span>` : ''}</span>`;
  const putus = !(drive.connected && drive.connected());
  if (aku) { const t = 'Aku: profil dan setelan' + (putus ? '. Drive belum tersambung' : ''); aku.classList.toggle('ada-kabar', putus); aku.title = t; aku.setAttribute('aria-label', t); }
}
