// Sapaan hari istimewa selagi air terjun Mata Jitu dimuat (sejak 1.35). Dipasang js/depan.js; hari-harinya di js/sapaan-data.js, adegannya di js/sapaan/.
// Pada hari biasa berkas ini tidak mengunduh apa pun. Pada harinya: adegannya dihitung dari persamaan (tanpa gambar), jadi tampil jauh sebelum air terjunnya siap.
//
//   const s = sapa(el, { tenang });      null kalau hari ini tidak ada yang disapa
//   s.kemajuan(.4)                        persen muatan air terjunnya
//   await s.siap()                        air terjunnya siap: menunggu ucapannya selesai (atau Berta mengetuk), lalu layarnya memudar
//   s.destroy()
import { sapaanUntuk } from './sapaan-data.js';
import { serukan } from './util.js';

const KUNCI = 'fromodyssey.sapaan', FOV = .42;
const tanggal = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** Sudah pernah tampil hari ini: berikutnya langsung ke bagian kadonya terbuka. */
const pernah = id => { try { const o = JSON.parse(localStorage.getItem(KUNCI) || '{}'); return o.id === id && o.hari === tanggal(); } catch (_) { return false; } }, catat = id => { try { localStorage.setItem(KUNCI, JSON.stringify({ id, hari: tanggal() })); } catch (_) {} };

export function sapa(induk, { tenang = false } = {}) {
  const paksa = new URLSearchParams(location.search).get('sapaan') || '', acara = sapaanUntuk(new Date(), paksa); if (!acara) return null;
  const el = document.createElement('div'); el.className = 'sapaan'; el.dataset.id = acara.id;
  el.innerHTML = `<canvas class="sp-dunia" aria-hidden="true"></canvas><canvas class="sp-cahaya" aria-hidden="true"></canvas>${['kado', 'cegu'].map(k => `<span class="sp-seru" data-k="${k}" aria-hidden="true"><span class="as-seru"></span></span>`).join('')}
    <div class="sp-ucap" role="status"></div><p class="sp-muat"><span>Menuju Mata Jitu…</span></p>`;
  induk.append(el); induk.classList.add('menyapa');
  const $ = s => el.querySelector(s), ucap = $('.sp-ucap'), muat = $('.sp-muat span'), singkat = !paksa && pernah(acara.id); let hidup = true, raf = 0, layar = null, a = null, t = 0, lalu = 0, terucap = false, boleh = null, ditekan = false, tepat = 0; const seruLalu = new Set();
  const mulai = performance.now();

  const tuliskan = () => { if (terucap || !hidup) return; terucap = true; ucap.innerHTML = '<i class="ekor kiri"></i><i class="ekor kanan"></i>' + acara.ucap.map((b, i) => `<span class="b${i}"></span>`).join(''); acara.ucap.forEach((b, i) => { ucap.querySelector('.b' + i).textContent = b; }); ucap.classList.add('on'); if (a) a.ucap(acara.ucap); tepat = t; };
  (async () => {
    try {
      const [{ PlushScene }, { Rig }, m] = await Promise.all([import('../lib/ngunguk-cegu/gl.js'), import('../lib/ngunguk-cegu/rig.js'), acara.adegan()]); if (!hidup) return;
      // di adegan ini benda-bendanya memang bersinggungan (Ngunguk di dalam kado): tidak ada yang saling menekan
      class Panggung extends PlushScene { _contact() { return {}; } }
      const rig = { ngunguk: new Rig('ngunguk', { reducedMotion: tenang }), cegu: new Rig('cegu', { reducedMotion: tenang }) }; a = m.adegan({ rig, tenang, singkat }); layar = new Panggung($('.sp-dunia'), { maxDpr: 2, frame: a.bingkai.tegak }); layar.view.pitch = a.pitch; for (const [n, md, s] of a.aktor) layar.add(n, md, { scale: s });
      el.classList.add('main'); lalu = performance.now(); gambar(0); raf = requestAnimationFrame(putar);
    } catch (e) { console.warn('sapaan', e); a = null; if (hidup) tuliskan(); }      // tanpa WebGL: ucapannya saja
  })();

  function gambar(dt) {
    const k = $('.sp-cahaya'), W = k.clientWidth, H = k.clientHeight, f = layar.frame = { ...(W / H > .8 ? a.bingkai.lebar : a.bingkai.tegak) }, tg = Math.tan(FOV / 2), jarak = Math.max(f.h * .56 / tg, f.w * .52 / tg / (W / H));
    f.cy = Math.max(.72, Math.min(f.cy, 2 * tg * jarak * (.5 - 190 / H) - .95));      // tepi bawah pulaunya selalu di atas tempat gelembungnya, juga di layar pendek
    const q = a.maju(t, dt); layar.draw(q.pose, q.letak); const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(W * d), h = Math.round(H * d); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; }
    // proyeksi yang sama dengan PlushScene.draw (yaw 0)
    const cp = Math.cos(a.pitch), sp = Math.sin(a.pitch), titik = p => { const y = p[1] - f.cy, z = jarak - (y * sp + p[2] * cp), s = H / 2 / tg / z; return { x: W / 2 + p[0] * s, y: H / 2 - (y * cp - p[2] * sp) * s, s }; };
    const g = k.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); a.hias(g, titik, q.t); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (const s of el.querySelectorAll('.sp-seru')) { const p = titik(a.titikSeru[s.dataset.k]); s.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
    const b = titik(a.dasar), n = titik(a.kepala.ngunguk), c = titik(a.kepala.cegu); el.style.setProperty('--dasar', b.y.toFixed(0) + 'px'); el.style.setProperty('--n', (n.x - W / 2).toFixed(0) + 'px'); el.style.setProperty('--c', (c.x - W / 2).toFixed(0) + 'px');
  }
  function putar(now) {
    raf = 0; if (!hidup || api.jeda) return; raf = requestAnimationFrame(putar); const dt = Math.min(.05, (now - lalu) / 1000); lalu = now; langkah(dt);      // selagi air terjunnya disusun layarnya bisa tersendat: waktunya ikut berhenti, tidak ada adegan yang terlewat
  }
  function langkah(dt, lukis = true) {
    t += dt; if (lukis) gambar(dt); else a.maju(t, dt);
    a.seru.forEach(([w, k, teks], i) => { if (w >= 0 && t >= w && !seruLalu.has(i)) { seruLalu.add(i); serukan($(`.sp-seru[data-k=${k}]`).firstChild, teks); } });
    if (t >= a.ucapPada) tuliskan(); if (terucap && !el.dataset.lama && t - tepat > 1.2) { el.dataset.lama = 1; if (!paksa) catat(acara.id); } if (boleh && (ditekan || t >= a.usai)) boleh();
  }
  const tekan = () => { if (boleh) { ditekan = true; if (!a) boleh(); } else if (a && terucap) for (const w of ['ngunguk', 'cegu']) a.sentuh(w); };
  el.addEventListener('pointerdown', e => { e.stopPropagation(); }); el.addEventListener('click', tekan); const papan = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') tekan(); }; addEventListener('keydown', papan);
  const bersih = () => { if (!hidup) return; hidup = false; cancelAnimationFrame(raf); removeEventListener('keydown', papan); if (layar) try { layar.dispose(); } catch (_) {} el.remove(); induk.classList.remove('menyapa'); };

  const api = {
    acara, jeda: false, langkah, kemajuan(p) { if (p < 1) muat.textContent = `Menuju Mata Jitu ${Math.round(p * 100)}%`; },
    siap() {
      muat.textContent = 'Ketuk untuk masuk'; el.classList.add('siap');
      return new Promise(r => { let sudah = false; boleh = () => { if (sudah) return; sudah = true; el.classList.add('pergi'); induk.classList.remove('menyapa'); setTimeout(bersih, tenang ? 50 : 620); r(); }; if (!a && el.classList.contains('main') === false) setTimeout(() => { if (!a) boleh?.(); }, Math.max(0, 5000 - (performance.now() - mulai))); });
    },
    destroy: bersih,
  };
  el.__sapaan = api; return api;      // jeda dan langkah: untuk memotret adegannya satu per satu saat diuji
}
