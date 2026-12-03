// Beranda "Rimba" (v1.5): halaman masuk yang imersif. Hanya lukisan, tanpa gelembung atau ucapan.
// Dua mode:  "cat air"  = lukisan asli Ejak (assets/rimba.webp), bawaan setiap kali dibuka
//            "animasi"  = lukisan yang digambar ulang dengan rumus (js/rimba-geo.js); tombol ↻ menghidupkan semua satwa.
// Dedek Ngunguk / Kakak Cegu keluar dari lukisan: adegan ini menyediakan "panggung" (.rimba-panggung) dan
// mengumumkannya lewat event 'fromodyssey:panggung' (detail.el; null saat dibongkar). js/asisten.js yang menempatinya.
//
// mountScene(el, ctx) -> { destroy() }

import { mountRimba } from './rimba-geo.js';

const IMG = 'assets/rimba.webp';
const ALT = 'Lukisan cat air Ejak, Multispesies: hutan dengan air terjun di tengah, dikelilingi satwa langka Nusantara.';

export function mountScene(el) {
  let alive = true, geo = null, mode = 'cat';
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); return t; };

  el.classList.add('rimba-hero');
  el.innerHTML = `
    <div class="rimba-backdrop" aria-hidden="true" style="background-image:url(${IMG})"></div>
    <div class="rimba" data-mode="cat">
      <img class="rimba-img" src="${IMG}" alt="${ALT}" decoding="async" fetchpriority="high">
      <div class="rimba-geo-host" hidden></div>
      <div class="rimba-panggung" aria-hidden="false"></div>
      <div class="rimba-credit">lukisan: Ejak · Multispesies</div>
    </div>
    <div class="rimba-ctl" role="group" aria-label="Mode lukisan">
      <button type="button" class="rimba-mode" aria-pressed="false"></button>
      <button type="button" class="rimba-refresh" aria-label="Hidupkan semua satwa" title="Hidupkan semua satwa" hidden>↻</button>
    </div>
    <a class="rimba-down" href="#home-isi" aria-label="Gulir ke rangkuman hari ini">⌄</a>`;

  const root = el.querySelector('.rimba'), img = root.querySelector('.rimba-img'), host = root.querySelector('.rimba-geo-host');
  const btn = el.querySelector('.rimba-mode'), ref = el.querySelector('.rimba-refresh'), stage = root.querySelector('.rimba-panggung');
  el.querySelector('.rimba-down').onclick = e => { e.preventDefault(); document.getElementById('home-isi')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  function label() {
    btn.innerHTML = mode === 'cat' ? '<span aria-hidden="true">✨</span> Animasi' : '<span aria-hidden="true">🎨</span> Cat air';
    btn.title = mode === 'cat' ? 'Ganti ke lukisan animasi (digambar ulang dengan rumus)' : 'Kembali ke lukisan cat air Ejak';
    btn.setAttribute('aria-pressed', String(mode === 'geo'));
    ref.hidden = mode !== 'geo';
  }
  function setMode(m) {
    mode = m; root.dataset.mode = m;
    if (m === 'geo') {
      if (!geo) {
        try { geo = mountRimba(host, { maxDpr: 2, maxPx: 1600, fps: 40 }); }
        catch (e) { console.error('rimba-geo', e); mode = 'cat'; root.dataset.mode = 'cat'; }
      }
      host.hidden = mode !== 'geo'; img.hidden = mode === 'geo';
      if (geo) later(wakeAll, 250);
    } else {
      host.hidden = true; img.hidden = false;
      if (geo) { try { geo.destroy(); } catch (_) {} geo = null; host.innerHTML = ''; }
    }
    label();
    window.dispatchEvent(new CustomEvent('fromodyssey:panggung-ganti', { detail: { mode } }));
  }
  function wakeAll() {
    if (!geo) return;
    const ids = [...new Set((geo.spots || []).map(s => s.id))];
    ids.forEach((id, i) => later(() => geo && geo.poke(id), i * 90));
  }
  btn.onclick = () => setMode(mode === 'cat' ? 'geo' : 'cat');
  ref.onclick = () => { wakeAll(); window.dispatchEvent(new CustomEvent('fromodyssey:panggung-ganti', { detail: { mode, refresh: true } })); };
  label();
  later(() => window.dispatchEvent(new CustomEvent('fromodyssey:panggung', { detail: { el: stage } })), 60);

  return {
    destroy() {
      alive = false; timers.forEach(clearTimeout); timers.clear();
      window.dispatchEvent(new CustomEvent('fromodyssey:panggung', { detail: { el: null } }));
      if (geo) { try { geo.destroy(); } catch (_) {} geo = null; }
      el.classList.remove('rimba-hero'); el.innerHTML = '';
    },
  };
}
