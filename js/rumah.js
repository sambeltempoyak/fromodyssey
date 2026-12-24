// Rumah Ngunguk & Cegu di dalam lukisan Rimba (sejak 1.19). Dipasang js/asisten.js saat boneka pojok masuk ke lukisan:
// yang satunya ikut datang, ada keranjang berisi buah yang memantul dan bisa disuapkan, temuan dari unit yang tuntas,
// kabut pagi, kunang-kunang malam, dan satu obrolan pendek tiap kali aplikasi dibuka.
import { buildGraph } from '../lib/ngunguk-cegu/geo.js';
import { CHARACTERS } from '../lib/ngunguk-cegu/characters.js';
import { PlushView } from '../lib/ngunguk-cegu/gl.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';
import { say, WHO } from '../lib/ngunguk-cegu/lines.js';
import { S, esc } from './util.js';
import { units, allLessons } from './tema.js';
import { kurangiGerak } from './badan.js';
import { pilihDuet, TEMUAN } from './duet.js';

const BUAH = [
  { id: 'pisang', e: '🍌', fav: 'ngunguk' }, { id: 'bakso', e: '🍲', fav: 'cegu' }, { id: 'mangga', e: '🥭' }, { id: 'semangka', e: '🍉' },
  { id: 'bayam', e: '🥬' }, { id: 'roti', e: '🍞' }, { id: 'busa', e: '🫧' },
];
const TITIK = [[7, 47], [92, 40], [8, 30], [92, 24], [9, 14], [91, 9], [30, 7], [70, 6], [6, 58], [93, 54]];   // letak temuan, % dari lukisan (di tepi)
const MAKS_BUAH = 6, KENYANG = 7;
const KEY_NGOBROL = 'fromodyssey.ngobrol';
const pilih = a => a[Math.floor(Math.random() * a.length)];
const lain = w => w === 'ngunguk' ? 'cegu' : 'ngunguk';
let reaksi = null;
const muatReaksi = () => reaksi || (reaksi = fetch(new URL('../lib/ngunguk-cegu/soul/reaksi.json', import.meta.url)).then(r => r.json()).catch(() => ({})));

/** Yang disuapkan di sini ikut terasa di halaman Ngobrol (keadaan badan mereka tersimpan di sana). */
function catatBadan(w, k, tambah) {
  try { const s = JSON.parse(localStorage.getItem(KEY_NGOBROL) || 'null'), r = s && s.rumah && s.rumah[w]; if (!r || typeof r[k] !== 'number') return;
    r[k] = Math.max(0, Math.min(100, r[k] + tambah)); localStorage.setItem(KEY_NGOBROL, JSON.stringify(s)); } catch (_) {}
}

export class Rumah {
  constructor(asisten) { this.a = asisten; this.teman = {}; this.buah = new Set(); this.makan = { ngunguk: 0, cegu: 0 }; this.no = 0; this.loop = this.loop.bind(this); muatReaksi(); }

  pasang(panggung) {
    if (this.panggung === panggung) { this.kunci(); return; }
    this.lepas(); this.panggung = panggung; this.lukisan = panggung.closest('.rimba'); if (!this.lukisan) { this.panggung = null; return; }
    const jam = new Date().getHours(), L = this.lapis = document.createElement('div'); L.className = 'rm-lapis';
    L.innerHTML = `${jam >= 5 && jam < 9 ? '<div class="rm-kabut" aria-hidden="true"></div>' : ''}
      ${jam >= 19 || jam < 5 ? `<div class="rm-kunang" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + (i * 37) % 84}%;top:${22 + (i * 53) % 62}%;animation-delay:${(-i * 1.3).toFixed(1)}s"></i>`).join('')}</div>` : ''}
      <div class="rm-temuan">${this.temuan()}</div>
      <div class="rm-kata" data-who="ngunguk" role="status" hidden></div><div class="rm-kata" data-who="cegu" role="status" hidden></div>
      <div class="rm-alat"><button type="button" class="rm-keranjang" aria-label="Ambil makanan dari keranjang" title="Ambil makanan">🧺</button><a class="rm-ngobrol" href="#/ngobrol" aria-label="Ngobrol dengan mereka" title="Ngobrol">💬</a></div>`;
    this.lukisan.append(L);
    L.querySelector('.rm-keranjang').onclick = e => this.keluarkan(e.currentTarget);
    L.querySelector('.rm-temuan').onclick = e => { const b = e.target.closest('[data-u]'); if (b) this.bukaTemuan(b.dataset.u); };
    this.kunci();
  }
  /** Pastikan teman yang datang adalah pasangan boneka pojok sekarang. */
  kunci() {
    const w = lain(this.a.who); if (this.kawan && this.kawan.who === w && this.kawan.el.parentNode === this.panggung) { this.kick(); return; }
    if (this.kawan) { this.kawan.badan.rumah(); this.kawan.el.remove(); }
    const k = this.kawan = this.teman[w] || (this.teman[w] = this.buat(w)); if (!k) return;
    this.panggung.append(k.el); k.badan.lanjut(); k.rig.enter(); this.kick();
  }
  buat(who) {
    const el = document.createElement('div'); el.className = 'rm-kawan'; el.dataset.who = who;
    el.innerHTML = '<div class="as-stage"><span class="as-shadow" aria-hidden="true"></span><div class="as-kulit"><canvas aria-hidden="true"></canvas></div><span class="as-seru" aria-hidden="true"></span></div>';
    let view; try { view = new PlushView(el.querySelector('canvas'), { maxDpr: 2 }); } catch (e) { console.warn('rumah', e); return null; }
    view.load(buildGraph(CHARACTERS[who], { quality: innerWidth <= 820 ? 0.5 : 0.7 })); view.view.pitch = who === 'cegu' ? 0.14 : 0.08;
    const rig = new Rig(who, { reducedMotion: kurangiGerak() }), k = { who, el, view, rig, shadow: el.querySelector('.as-shadow') };
    const seru = (j, p) => this.a.seru(j, p, who, el.querySelector('.as-seru'));
    k.badan = this.a.dunia.tambah(el, {
      kulit: el.querySelector('.as-kulit'), pegangan: el.querySelector('.as-stage'), jari: 0.36, pulangSetelah: 7000, massa: who === 'cegu' ? 1.5 : 1, pantul: who === 'cegu' ? 0.48 : 0.62,
      kelompok: 'rimba', dinding: () => this.dinding(),
      onAngkat: () => { this.diam(); rig.setState('happy'); seru('angkat', 1); this.kick(); },
      onLempar: l => { if (l > 500) seru('lempar', 1); },
      onPantul: (s, l) => { if (l > 420 && s !== 'buah') seru(s === 'teman' ? 'teman' : 'pantul', 0.5); if (l > 900) rig.fidget(who === 'cegu' ? 'earflap' : 'wiggle'); this.kick(); },
      onDiam: () => { rig.setState('idle'); this.dekat() || seru('diam', 0.6); },
    });
    k.el.querySelector('.as-stage').addEventListener('click', () => { rig.poke(); if (rig.state === 'sleep') rig.setState('idle'); if (Math.random() < 0.45) this.mulaiDuet(); else this.kata(who, say(who, 'poke', {}).text); this.kick(); });
    return k;
  }
  /** Tepi kiri, kanan, atas = layar adegan; lantainya = tepi bawah lukisan, supaya tidak ada yang tersangkut di balik tombol. */
  dinding() { const h = (this.lukisan && this.lukisan.closest('.rimba-hero')) || document.body, r = h.getBoundingClientRect(), l = this.lukisan && this.lukisan.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: l ? l.bottom : r.bottom, pegang: r.bottom }; }
  rig(w) { return w === this.a.who ? this.a.rig : this.kawan && this.kawan.rig; }
  badan(w) { return w === this.a.who ? this.a.badan : this.kawan && this.kawan.badan; }

  /** Ditaruh berdekatan: mereka berpelukan. */
  dekat() {
    const p = this.a.badan, q = this.kawan && this.kawan.badan; if (!q || !this.a.el.classList.contains('docked') || p.sibuk || q.sibuk) return false;
    if (Math.abs(p.x - q.x) > (p.w + q.w) * 0.42 || Math.abs(p.y - q.y) > p.h * 0.6) return false;
    for (const w of ['ngunguk', 'cegu']) { const r = this.rig(w); r.setState('happy'); setTimeout(() => r.state === 'happy' && r.setState('idle'), 2600); }
    this.hati((p.x + q.x) / 2, Math.min(p.y, q.y) - p.h * 0.7); this.kata('cegu', 'Sini, Dek.'); this.kick(); return true;
  }
  hati(x, y) {
    if (kurangiGerak()) return; const r = this.lapis.getBoundingClientRect(), d = document.createElement('div'); d.className = 'rm-hati'; d.setAttribute('aria-hidden', 'true'); d.style.left = x - r.left + 'px'; d.style.top = y - r.top + 'px';
    d.innerHTML = Array.from({ length: 6 }, (_, i) => `<i style="--x:${(Math.random() * 90 - 45).toFixed(0)}px;animation-delay:${(i * 0.12).toFixed(2)}s">♥</i>`).join(''); this.lapis.append(d); setTimeout(() => d.remove(), 2400);
  }

  /* ---------- keranjang: buah keluar melompat, bisa diseret atau dilempar ke mulut ---------- */
  keluarkan(btn) {
    this.a.close(); while (this.buah.size >= MAKS_BUAH) this.buang([...this.buah][0]);
    const f = this.urut && this.urut.length ? this.urut.pop() : (this.urut = BUAH.slice().sort(() => Math.random() - 0.5)).pop();
    const el = document.createElement('div'); el.className = 'rm-buah'; el.innerHTML = `<span>${f.e}</span>`; el.setAttribute('aria-hidden', 'true');
    this.lapis.append(el); const r = btn.getBoundingClientRect(), L = this.lapis.getBoundingClientRect(); el.style.left = r.left - L.left + 'px'; el.style.top = r.top - L.top - 6 + 'px';
    const x = { f, el, lahir: performance.now(), disuap: kurangiGerak() };
    x.badan = this.a.dunia.tambah(el, { kulit: el.firstElementChild, jari: 0.42, atas: 0.95, massa: 0.2, pantul: 0.68, kelompok: 'rimba', dinding: () => this.dinding(),
      onAngkat: () => { clearTimeout(x.t); x.disuap = true; }, onDiam: () => { clearTimeout(x.t); x.t = setTimeout(() => this.buang(x), 15000); },
      onTemu: b => { const w = b === this.a.badan ? this.a.who : this.kawan && b === this.kawan.badan ? this.kawan.who : null; return w ? this.suap(w, x) : false; } });
    this.buah.add(x);
    if (kurangiGerak()) { x.badan._kabar('onDiam'); return; }
    x.badan.lempar((Math.random() - 0.5) * 700, -950 - Math.random() * 350);
  }
  suap(w, x) {
    if (x.habis) return true;
    if (!x.disuap) return performance.now() - x.lahir < 450;                    // baru keluar keranjang: lewat, lalu memantul di badan mereka; dimakan hanya kalau Berta menyuapkan atau melempar
    const rig = this.rig(w), busa = x.f.id === 'busa'; if (!rig) return false;
    if (!busa && this.makan[w] >= KENYANG) { if (performance.now() - (this.tolak || 0) > 2500) { this.tolak = performance.now(); this.ucap(w, 'kenyang'); } return false; }   // kenyang: buahnya memantul saja
    x.habis = true; if (rig.state === 'sleep') rig.setState('idle');
    const b = this.badan(w); b.remas(busa ? 0.35 : 0.7); this.a.lastInput = performance.now();
    if (busa) { this.busa(b); catatBadan(w, 'bersih', 100); rig.fidget(w === 'cegu' ? 'shake' : 'wiggle'); this.ucap(w, 'mandi'); }
    else {
      this.makan[w]++; const fav = x.f.fav === w; catatBadan(w, 'kenyang', fav ? 35 : 25);
      rig.setState('happy'); rig.fidget(fav ? (w === 'cegu' ? 'earflap' : 'spin') : w === 'cegu' ? 'wag' : 'bounce'); setTimeout(() => rig.state === 'happy' && rig.setState('idle'), 2000);
      if (fav) this.hati(b.x, b.y - b.h * 0.8); this.ucap(w, fav ? 'makan_favorit' : 'makan');
    }
    x.el.classList.add('habis'); setTimeout(() => this.buang(x), 220); this.kick(); this.a.kick(); return true;
  }
  busa(b) {
    if (kurangiGerak()) return; const r = this.lapis.getBoundingClientRect(), d = document.createElement('div'); d.className = 'rm-busa'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = `left:${b.x - r.left - b.w * 0.4}px;top:${b.y - r.top - b.h * 0.8}px;width:${b.w * 0.8}px;height:${b.h * 0.8}px`;
    d.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${(Math.random() * 86).toFixed(0)}%;top:${(30 + Math.random() * 60).toFixed(0)}%;--s:${(0.6 + Math.random()).toFixed(2)};animation-delay:${(i * 0.09).toFixed(2)}s"></i>`).join(''); this.lapis.append(d); setTimeout(() => d.remove(), 2600);
  }
  buang(x) { clearTimeout(x.t); x.badan.hapus(); x.el.remove(); this.buah.delete(x); }
  async ucap(w, jenis) { const R = await muatReaksi(), a = (R[jenis] || {})[w]; if (a && this.panggung) this.kata(w, pilih(a).split('{call}').join(WHO[w].call)); }

  /* ---------- bicara ---------- */
  kata(w, teks, gerak) {
    if (!this.lapis) return 0; const b = this.lapis.querySelector(`.rm-kata[data-who=${w}]`), rig = this.rig(w), ms = 1700 + teks.length * 55;
    const lain = this.lapis.querySelector(`.rm-kata:not([data-who=${w}])`); if (lain) { clearTimeout(lain._t); lain.hidden = true; }      // bergantian: di bingkainya dua balon saling menutupi
    b.textContent = teks; b.hidden = false; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    if (rig) { if (gerak) rig.fidget(gerak); if (!teks.startsWith('(')) rig.say(teks, { speaker: 'big' }); else rig.say(teks, { speaker: 'top' }); }
    clearTimeout(b._t); b._t = setTimeout(() => { b.hidden = true; }, ms + 900); this.kick(); this.a.kick(); return ms;
  }
  diam() { this.no++; if (this.lapis) this.lapis.querySelectorAll('.rm-kata').forEach(b => { clearTimeout(b._t); b.hidden = true; }); }
  async main(baris) {
    this.diam(); const no = this.no;
    for (const [w, t, g] of baris) { const ms = this.kata(w, t, g); await new Promise(r => setTimeout(r, Math.min(ms, 4200))); if (no !== this.no || !this.panggung) return; }
  }
  mulaiDuet() {
    const st = S(), semua = allLessons(), urut = semua.map(x => x.id), [id] = Object.entries(st.lessons || {}).filter(([, l]) => l && l.done).sort((a, b) => String(b[1].at || '').localeCompare(String(a[1].at || '')) || urut.indexOf(b[0]) - urut.indexOf(a[0]))[0] || [];
    const l = id && semua.find(x => x.id === id); return this.main(pilihDuet({ judul: l && l.title, ulang: (st.review || []).length }));
  }

  /* ---------- temuan ---------- */
  temuan() {
    const beres = S().lessons || {}, u = units().filter(x => TEMUAN[x.id] && x.lessons.every(l => beres[l.id] && beres[l.id].done));
    return u.map((x, i) => `<button type="button" data-u="${esc(x.id)}" style="left:${TITIK[i % TITIK.length][0]}%;top:${TITIK[i % TITIK.length][1]}%" aria-label="Temuan dari unit ${esc(x.title)}" title="Temuan: ${esc(x.title)}"><span>${esc(x.icon || '🍃')}</span></button>`).join('');
  }
  bukaTemuan(id) {
    const u = units().find(x => x.id === id), t = TEMUAN[id]; if (!u || !t) return;
    this.a.close(); this.lapis.querySelector('.rm-kertas')?.remove();
    const d = document.createElement('div'); d.className = 'rm-kertas'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Temuan');
    d.innerHTML = `<button type="button" class="rm-x" aria-label="Tutup">×</button><small>${esc(u.icon || '')} ${esc(u.title)}</small><p>${esc(t.catatan)}</p><a href="#/lesson/${encodeURIComponent(u.lessons[0].id)}">Buka pelajarannya lagi</a>`;
    d.querySelector('.rm-x').onclick = () => { d.remove(); this.diam(); }; this.lapis.append(d); this.main(t.duet);
  }

  /* ---------- pasang, lepas, gambar ---------- */
  lepas() {
    if (!this.panggung) return; this.diam(); [...this.buah].forEach(x => this.buang(x)); if (this.kawan) { this.kawan.badan.rumah(); this.kawan.badan.jeda(); this.kawan.el.remove(); }
    this.kawan = null; this.lapis.remove(); this.lapis = this.panggung = this.lukisan = null; cancelAnimationFrame(this.raf); this.raf = 0;
  }
  kick() { if (!this.raf && this.panggung && this.kawan && !document.hidden) { this.t0 = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  loop(now) {
    this.raf = 0; const k = this.kawan; if (!this.panggung || !k || document.hidden) return;
    if (!this.a.stageVisible) { setTimeout(() => this.kick(), 600); return; }
    const dt = (now - this.t0) / 1000, sibuk = k.rig.busy || k.badan.sibuk, fps = sibuk ? 60 : innerWidth <= 820 ? 24 : 30;
    if (dt >= 1 / fps - 0.002) {
      this.t0 = now; if (now - this.a.lastInput > 180e3 && k.rig.state !== 'sleep') k.rig.setState('sleep'); else if (now - this.a.lastInput < 1000 && k.rig.state === 'sleep') k.rig.setState('idle');
      k.rig.update(Math.min(dt, 0.1)); k.view.draw(k.rig.pose); this.a.bayang(k.shadow, k.rig, k.badan, this.dinding());
    }
    this.raf = requestAnimationFrame(this.loop);
  }
}
