// Asisten pojok: Dedek Ngunguk & Kakak Cegu. Model dan gerakannya dari pustaka lib/ngunguk-cegu (dibangun dari
// persamaan di peramban, tanpa berkas 3D). Bergantian tiap kali aplikasi dibuka; Berta bisa memanggil yang satunya.
// Kecil saat diam, membesar saat bicara/bergerak. Hemat: 30 fps saat tenang, berhenti saat tab tersembunyi.
import { buildGraph } from '../lib/ngunguk-cegu/geo.js';
import { CHARACTERS, sizeScale } from '../lib/ngunguk-cegu/characters.js';
import { PlushView, PlushScene } from '../lib/ngunguk-cegu/gl.js';
import { Duo } from '../lib/ngunguk-cegu/duo.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';
import { say, WHO } from '../lib/ngunguk-cegu/lines.js';
import { coachBeat } from '../lib/ngunguk-cegu/coach.js';
import { S, today, daysLeft, esc, serukan } from './util.js';
import { topOpportunities, newCount } from './radar.js';
import { nextLesson } from './learn.js';
import { JOKES } from './jokes.js';
import { buatDunia, tepiLayar } from './badan.js';
import { Rumah } from './rumah.js';
import { Kawan } from './kawan.js';
import { hinggapKini } from './hinggap.js';

const KEY = 'fromodyssey.asisten';
const pref = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { return {}; } };
const setPref = p => { try { localStorage.setItem(KEY, JSON.stringify({ ...pref(), ...p })); } catch (_) {} };
const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const phone = () => !!(window.matchMedia && matchMedia('(max-width: 820px)').matches);
const PAGE_LINES = ['radar', 'files', 'read', 'learn', 'kanvas', 'settings'];
const HIDE_ON = ['ngobrol', 'depan'];   // v1.8: di halaman Ngobrol keduanya sudah tampil besar; v1.24: di halaman depan mereka bermain di air terjun
const COACH_ON = ['lesson'];   // v1.6: di pemutar pelajaran mereka jadi teman belajar (seperti burung hantu Duolingo)

let A = null;     // the single widget instance
// v1.33 tiga tempo ketukan: satu ketukan tenang = usul seperti biasa; dua ketukan cepat = celotehnya sendiri; tiga atau lebih = tingkah dan ekspresi
const TEMPO = 400, TENANG = 300, CELOTEH = ['fact', 'joke', 'cheer', 'poke'];
const TINGKAH = { ngunguk: ['spin', 'raspberry', 'wiggle', 'cheer', 'tailflick', 'peek'], cegu: ['earflap', 'tilt', 'wag', 'paw', 'nod', 'slowblink'] };
const GELI = { ngunguk: ['Hihi, geli!', 'Lagi, lagi!', 'Wkwk!', 'Aduh, Kak!', 'Muter, ah!'], cegu: ['Oh. Geli.', 'Hm. Hm.', 'Oyi, oyi.', 'Pelan, ya.', 'Hehe.'] };

/** Yang mereka tahu tentang hari ini (nama, jam, peluang teratas, tenggat terdekat, pelajaran berikutnya, bacaan hari ini): bahan untuk say() di pustaka.
 *  Dipakai dialog pojok di sini dan jawaban Bot di kotak obrolan halaman depan (js/obrol.js). */
export async function konteksUcapan() {
  const s = S(), c = { name: s.profile?.name || 'Berta', hour: new Date().getHours(), energy: s.energy, jokes: JOKES };
  try { const [o] = await topOpportunities(1); if (o) c.opp = { title: o.title, href: `#/radar/item/${encodeURIComponent(o.id)}`, days: o.an?.daysLeft }; } catch (_) {}
  try { c.newCount = newCount(); } catch (_) {}
  const dl = (s.tracker || []).filter(t => t.stage !== 'Outcome' && t.deadline).map(t => ({ title: t.title, days: daysLeft(t.deadline), href: '#/radar/tracker' }))
    .filter(t => t.days != null && t.days >= 0).sort((a, b) => a.days - b.days)[0];
  if (dl) c.deadline = dl;
  try { const nl = nextLesson(); if (nl) c.lesson = { title: nl.lesson.title, href: `#/lesson/${encodeURIComponent(nl.lesson.id)}` }; } catch (_) {}
  if (s.pod?.date === today() && s.pod.paper) c.paper = { title: s.pod.paper.title, year: s.pod.paper.year, href: '#/read/hari-ini' };
  return c;
}

export function mountAsisten() {
  if (A || !document.body) return A;
  const p = pref(), again = p.lastSeen && Date.now() - p.lastSeen < 3 * 3600e3;
  // bergantian: setiap kali aplikasi dibuka (bukan sekadar pindah halaman) yang datang bergantian
  const who = again && p.who ? p.who : (p.who === 'ngunguk' ? 'cegu' : 'ngunguk');
  setPref({ who, lastSeen: Date.now() });
  A = new Asisten(who, { again, tucked: !!p.tucked });
  return A;
}
export function asistenRoute(page) { if (A) A.route(page); }
/** v1.18: boneka di pojok untuk dipakai modul lain: { who, badan (js/badan.js), rig, kata(teks) }. null kalau disembunyikan, di pelajaran, atau di Ngobrol. */
export function asistenBadan(who) {
  if (!A || A.tucked || A.el.classList.contains('coach') || A.el.classList.contains('away')) return null;
  const isi = o => ({ who: o.who, badan: o.badan, rig: o.rig, kata: t => { serukan(o.el.querySelector('.as-seru'), t); A.kick(); } });
  if (who && who !== A.who) return A.kawan && A.kawan.tampil ? isi(A.kawan) : null;
  return isi(A);
}
// seruan pendek saat diseret dan dilempar (bukan gelembung; hilang sendiri)
const SERU = {
  ngunguk: { angkat: ['Eh eh!', 'Hihi!', 'Diangkat!'], lempar: ['Wiiii!', 'Yuhuuu!', 'Aku terbang!'], pantul: ['Boing!', 'Duk!', 'Wkwk!'], teman: ['Kak Cegu empuk!', 'Tabrak!'], diam: ['Lagi, Kak!', 'Pusing, hehe.', 'Mendarat!'] },
  cegu: { angkat: ['Oh. Naik.', 'Pelan, ya.', 'Hm?'], lempar: ['Waaa.', 'Oyi...', 'Terbang.'], pantul: ['Buk.', 'Empuk.', 'Puk.'], teman: ['Hati-hati, Dek.', 'Oh, kamu.'], diam: ['Sampai juga.', 'Cegu utuh.', 'Oyi, seru juga.'] },
};

class Asisten {
  constructor(who, { again, tucked }) {
    this.who = who; this.showId = 0; this.tapN = 0; this.queue = Promise.resolve(); this.lastInput = performance.now(); this.open = false;
    this.offered = false;   // v1.16: paling banyak satu gelembung tanpa diminta tiap kali aplikasi dibuka
    const el = this.el = document.createElement('div');
    el.className = 'asisten small'; el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Asisten');
    el.innerHTML = `
      <div class="as-bubble" role="status" aria-live="polite" hidden>
        <button type="button" class="as-x" aria-label="Tutup gelembung">×</button>
        <div class="as-name"></div><p class="as-text"></p><p class="as-aside" hidden></p><div class="as-acts"></div>
      </div>
      <div class="as-body">
        <div class="as-stage"><span class="as-shadow" aria-hidden="true"></span><div class="as-kulit"><canvas aria-hidden="true"></canvas><span class="as-emoji" aria-hidden="true" hidden></span></div><span class="as-seru" aria-hidden="true"></span></div>
        <div class="as-tools">
          <button type="button" class="as-swap"></button>
          <button type="button" class="as-tuck" aria-label="Sembunyikan asisten" title="Sembunyikan">‹</button>
        </div>
      </div>`;
    this.peek = document.createElement('button');
    this.peek.type = 'button'; this.peek.className = 'as-peek'; this.peek.hidden = true;
    document.body.append(el, this.peek); document.body.classList.add('has-asisten');
    this.$ = s => el.querySelector(s);
    this.canvas = this.$('canvas'); this.shadow = this.$('.as-shadow');
    try { this.view = new PlushView(this.canvas, { maxDpr: 2 }); } catch (e) { console.warn('asisten: WebGL', e); this.view = null; }

    this.dunia = buatDunia({ dinding: () => this.dinding() });
    this.badan = this.dunia.tambah(el, {
      kulit: this.$('.as-kulit'), pegangan: this.$('.as-stage'), jari: 0.36, pulangSetelah: 7000, kelompok: 'pojok',
      bisa: () => !this.tucked && !el.classList.contains('stage'),
      onSeret: (x, y) => this.siar('seret', x, y), onLepas: (x, y, batal) => this.siar(batal ? 'batal' : 'lepas', x, y),
      onAngkat: (x, y) => { this.siar('angkat', x, y); if (this.rumah) this.rumah.diam(); this.lastInput = performance.now(); if (this.open) this.close(); this.el.classList.add('melayang'); this.rig.setState('happy'); this.seru('angkat', 1); this.kick(); },
      onLempar: l => { if (l > 500) this.seru('lempar', 1); },
      onPantul: (sisi, l) => { this.lastInput = performance.now(); if (l > 420 && sisi !== 'buah') this.seru(sisi === 'teman' ? 'teman' : 'pantul', 0.5); if (l > 900) this.rig.fidget(this.who === 'cegu' ? 'earflap' : 'wiggle'); },
      onDiam: () => { this.el.classList.remove('melayang'); this.rig.setState('idle'); if (this.rumah && this.rumah.panggung && this.rumah.dekat()) return; this.seru('diam', 0.6); this.rig.fidget(this.who === 'cegu' ? 'nod' : 'cheer'); },
      onPulang: () => this.el.classList.remove('melayang'),
    });
    this.$('.as-stage').addEventListener('click', () => this.ketuk(this));
    this.$('.as-x').addEventListener('click', () => this.close());
    this.$('.as-swap').addEventListener('click', () => this.swap());
    this.$('.as-tuck').addEventListener('click', () => this.tuck(true));
    this.peek.addEventListener('click', () => this.tuck(false));
    this.$('.as-acts').addEventListener('click', e => {
      const b = e.target.closest('[data-act],[data-href]'); if (!b) return;
      if (b.dataset.href) { this.close(); location.hash = b.dataset.href; } else this.speak(b.dataset.act);
    });
    const wake = () => { this.lastInput = performance.now(); if (this.rig && this.rig.state === 'sleep') this.rig.setState('idle'); };
    // gelembung yang tidak diminta mengalah begitu Berta mengetuk tempat lain atau menggulir
    const yieldTo = e => { if (this.open && this.unasked && !this.el.contains(e.target)) this.close(); };
    for (const ev of ['pointerdown', 'wheel', 'touchmove']) window.addEventListener(ev, yieldTo, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true }); window.addEventListener('keydown', wake);
    // HP: menahan boneka atau buah berarti memegangnya, bukan membuka menu ✦ Claude (di laptop klik kanan tetap bisa)
    const mainan = e => e.target.closest && e.target.closest('.as-stage,.rm-buah'); let sentuh = false;
    window.addEventListener('pointerdown', e => { sentuh = e.pointerType !== 'mouse'; const m = mainan(e); if (m) m.toggleAttribute('data-claude-off', sentuh); }, { capture: true, passive: true });
    window.addEventListener('contextmenu', e => { if (sentuh && mainan(e)) e.preventDefault(); }, true);
    window.addEventListener('pointermove', e => { wake(); this.lookAt(e); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.kick(); });
    new ResizeObserver(() => this.kick()).observe(this.canvas);

    this.loop = this.loop.bind(this); this.last = performance.now();
    this.load(who);
    if (this.view) this.kawan = new Kawan(this);      // v1.24: yang satunya berdiri di pojok seberang
    this.again = again; this.greeted = false;
    window.addEventListener('fromodyssey:panggung', e => this.stageFor(e.detail && e.detail.el));
    window.addEventListener('fromodyssey:panggung-ganti', e => this.emerge(e.detail && e.detail.refresh));
    window.addEventListener('fromodyssey:pelajaran', e => this.coachSay(e.detail || {}));
    window.addEventListener('fromodyssey:hinggap', e => this.hinggap(e.detail || {}));
    // di pulau: begitu halamannya digulir, yang sedang tergeletak jauh dari pulaunya langsung melompat pulang
    window.addEventListener('scroll', () => { if (document.body.classList.contains('hinggap')) this.kePulau(); }, { passive: true });
    this.io = new IntersectionObserver(es => es.forEach(en => { this.stageVisible = en.intersectionRatio > 0.35; this.place(); }), { threshold: [0, 0.35, 0.7] });
    if (tucked) this.tuck(true, true);
    const st = document.querySelector('.rimba-panggung');
    if (st) this.stageFor(st);
    if (hinggapKini()) this.hinggap({ t: hinggapKini(), cara: 'diam' });      // asisten dimuat sesudah halamannya: tempat berdirinya sudah diumumkan
    this.greetSoon();   // greet from the very start, also when they first appear in the home painting
    this.kick();
  }

  load(who, rig) {
    this.who = who; const w = WHO[who], other = who === 'ngunguk' ? 'cegu' : 'ngunguk';
    this.el.dataset.who = who;
    this.$('.as-name').textContent = `${w.emoji} ${w.name}`;
    const sw = this.$('.as-swap'); sw.textContent = WHO[other].emoji; sw.title = `Panggil ${WHO[other].name}`; sw.setAttribute('aria-label', `Panggil ${WHO[other].name}`);
    this.peek.textContent = w.emoji; this.peek.setAttribute('aria-label', `Panggil ${w.name} lagi`);
    this.rig = rig || new Rig(who, { reducedMotion: reduced() });
    Object.assign(this.badan.o, who === 'cegu' ? { massa: 1.5, pantul: 0.48 } : { massa: 1, pantul: 0.62 });   // Cegu lebih berat, Ngunguk lebih membal
    if (this.view) {
      const t0 = performance.now();
      this.model = this.bangun(who);
      this.view.load(this.model); this.view.view.pitch = who === 'cegu' ? 0.14 : 0.08;
      this.buildMs = Math.round(performance.now() - t0);
    } else { const e = this.$('.as-emoji'); e.hidden = false; e.textContent = w.emoji; }
    if (!rig) this.rig.enter();
    if (this.kawan && !rig) this.kawan.ganti(other);
  }
  bangun(who) { const m = this.models = this.models || {}; return m[who] || (m[who] = buildGraph(CHARACTERS[who], { quality: phone() ? 0.5 : 0.7 })); }
  /** Yang di pojok seberang diketuk: sekarang ia yang bicara. Tempat berdiri mereka tidak berubah, jadi yang terlihat hanya gelembungnya pindah. */
  tukar(lalu = () => this.tap()) {
    const k = this.kawan, w = k.who, lama = this.who, r = this.rig; this.close(); this.el.classList.remove('big', 'melayang'); this.el.classList.add('small', 'bertukar'); k.el.classList.add('bertukar'); this.badan.rumah(); k.badan.rumah();
    setPref({ who: w }); this.load(w, k.rig); k.ganti(lama, r); this.view.draw(this.rig.pose); void this.el.offsetWidth; for (const e of [this.el, k.el]) e.classList.remove('bertukar'); this.kick(); lalu();
  }

  /* ---------- v1.33 hinggap: di Belajar dan Kerja rumah mereka di pulaunya, bukan di pojok layar (js/hinggap.js, css/asisten.css body.hinggap) ---------- */
  hinggap({ t, cara = 'terbang' } = {}) {
    const B = document.body, akar = document.documentElement.style, semua = [this, this.kawan].filter(o => o && o.badan);
    const tampak = o => !o.el.hidden && !this.tucked && !['away', 'coach', 'docked', 'stage'].some(k => this.el.classList.contains(k)) && !B.classList.contains('pindah-' + o.who);
    const dulu = semua.map(o => { const r = tampak(o) && o.el.querySelector('.as-stage').getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.bottom } : null; });
    if (t) for (const [k, v] of [['nx', t.ngunguk.x], ['ny', t.ngunguk.y], ['cx', t.cegu.x], ['cy', t.cegu.y], ['w', t.lebar]]) akar.setProperty('--hg-' + k, v.toFixed(1) + 'px');
    B.classList.toggle('hinggap', !!t); B.classList.toggle('balon-bawah', !!(t && t.balon === 'bawah'));
    if (cara === 'geser') return;      // hanya tata letaknya yang bergeser (gambar baru termuat, layar diputar): rumahnya ikut, badan dan gelembungnya tidak diganggu
    if (this.open && cara !== 'diam') this.close();
    semua.forEach((o, i) => {
      const b = o.badan; b.o.pulangSetelah = t ? 2600 : o === this && this.el.classList.contains('coach') ? 1500 : 7000;
      if (b.dipegang) return;                                        // sedang dipegang: dilepas nanti, pulangnya ke rumah yang baru
      b.rumah(); o.el.classList.remove('melayang');
      if (cara === 'diam' || !dulu[i] || reduced()) return;
      b.taruh(dulu[i].x, dulu[i].y); if (b.dirumah) return;
      o.el.classList.add('melayang'); o.rig.setState('happy'); if (cara !== 'lompat') o.rig.fidget(o.who === 'cegu' ? 'earflap' : 'cheer');
      b.pulang({ cara: cara === 'lompat' ? 'lompat' : 'terbang' }).then(sampai => { if (sampai) { b.remas(.7); if (o.rig.state === 'happy') o.rig.setState('idle'); } });
    });
    this.kick();
  }
  /** Yang sedang tergeletak jauh dari pulaunya melompat pulang sekarang juga. */
  kePulau() { for (const o of [this, this.kawan]) { const b = o && o.badan; if (b && !b.berhenti && !b.sibuk && !b.dirumah && !b.ditahan && !o.el.hidden) { o.el.classList.add('melayang'); b.pulang({ cara: 'lompat' }); } } }      // ditahan = sedang menunggu di atas layar sampai halaman lama pergi (js/pindah.js)

  /* ---------- v1.33 tiga tempo ketukan (o = this atau this.kawan) ---------- */
  ketuk(o) {
    if (this.el.classList.contains('coach') || this.el.classList.contains('docked')) return o === this ? this.tap() : this.tukar();      // di pelajaran dan di lukisan: seperti dulu
    const now = performance.now(); if (o !== this.ketukSiapa || now - (this.ketukAt || 0) > TEMPO) this.ketukN = 0;
    this.ketukSiapa = o; this.ketukAt = now; const n = ++this.ketukN; clearTimeout(this.ketukT);
    this.lastInput = now; o.rig.poke(); if (o.rig.state === 'sleep') o.rig.setState('idle'); this.kick();
    if (n === 1) this.ketukT = setTimeout(() => (o === this ? this.tap() : this.tukar()), TENANG);
    else if (n === 2) this.ketukT = setTimeout(() => this.celoteh(o), TENANG);
    else this.tingkah(o, n);
  }
  /** Dua ketukan cepat: ia mengatakan sesuatu dari dirinya sendiri (fakta, lelucon, penyemangat), tanpa tombol; hilang sendiri. */
  celoteh(o) {
    if (o !== this && this.kawan) return this.tukar(() => this.celoteh(this));
    const n = ++this.tapN; this.showId++; if (this.typeDone) this.typeDone();
    this.queue = this.queue.then(async () => {
      if (n !== this.tapN || this.tucked) return;
      const ctx = await this.ctx(), jenis = CELOTEH[Math.floor(Math.random() * CELOTEH.length)], l = say(this.who, jenis, ctx) || say(this.who, 'poke', ctx);
      if (n !== this.tapN || !l) return;
      await this.show({ ...l, actions: null, sekilas: true, ms: Math.max(4500, 2200 + l.text.length * 55) });
    }).catch(e => console.warn('asisten', e));
  }
  /** Tiga ketukan atau lebih: tidak bicara, hanya bertingkah. Tiap ketukan berikutnya tingkah yang lain. */
  tingkah(o, n) {
    if (this.open) this.close(); this.tapN++;
    const g = TINGKAH[o.who], k = GELI[o.who]; o.rig.setState('happy'); o.rig.fidget(g[(n - 3) % g.length]); o.badan.remas(.5 + Math.min(.4, n * .05));
    if (n === 3 || Math.random() < .45) serukan(o.el.querySelector('.as-seru'), k[Math.floor(Math.random() * k.length)]);
    clearTimeout(o.tingkahT); o.tingkahT = setTimeout(() => { if (o.rig.state === 'happy' && !o.badan.sibuk) o.rig.setState('idle'); }, 1700); this.kick();
  }

  /* ---------- badan empuk: tepi layar, seruan, dan pulang sebelum bicara ---------- */
  dinding() {
    const L = tepiLayar(); if (!this.el.classList.contains('docked')) return L;
    return this.rumah && this.rumah.lukisan ? this.rumah.dinding() : L;   // di beranda mereka tetap di dalam pemandangan (di luarnya terpotong)
  }
  /* kabar seretan untuk modul lain (js/pindah.js): fase angkat | seret | lepas | batal. preventDefault() pada 'lepas' = modul itu yang meneruskan */
  siar(fase, x, y) {
    const e = new CustomEvent('fromodyssey:badan', { detail: { fase, who: this.who, x, y }, cancelable: fase === 'lepas' });
    return !window.dispatchEvent(e);
  }
  /* bayangan tetap di lantai saat badannya di udara */
  bayang(el, rig, b, D) {
    const h = rig.hopY || 0, jatuh = b.dirumah || !D ? 0 : Math.max(0, (b.jalan ? b.hy : D.bottom) - b.y), k = Math.max(0.35, 1 - h * 1.6 - jatuh / 900);
    el.style.transform = `translate(-50%,${jatuh.toFixed(0)}px) scale(${k.toFixed(3)})`; el.style.opacity = Math.max(0.12, 0.9 - h * 2 - jatuh / 500).toFixed(2);
  }
  seru(jenis, peluang, who = this.who, s = this.$('.as-seru')) {
    const t = performance.now(); if (Math.random() > peluang || (jenis !== 'angkat' && t - (this.seruAt || 0) < 700)) return; this.seruAt = t;
    const a = SERU[who][jenis]; serukan(s, a[Math.floor(Math.random() * a.length)]);
  }
  async pulangDulu() { if (!this.badan.dirumah) { await this.badan.pulang(); this.el.classList.remove('melayang'); } }

  /* ---------- talking ---------- */
  ctx() { return konteksUcapan(); }

  /* sapaan dan kiat halaman: hanya yang pertama tiap kali aplikasi dibuka, dan tidak pernah menyela pelajaran */
  offer(kind, extra = {}) {
    if (this.offered || this.open || this.el.classList.contains('coach')) return;
    if (kind === 'page' && phone() && document.querySelector('#app>.dunia')) return;         // di HP balonnya akan menutupi kartu pelajaran; ketuk dia kalau mau bertanya
    if (this.el.classList.contains('away')) { this.greeted = false; return; }                 // masih di halaman depan: menyapanya nanti, di halaman pertama
    if (document.body.classList.contains('sedang-pindah')) { clearTimeout(this.offerT); this.offerT = setTimeout(() => this.offer(kind, extra), 900); return; }
    this.offered = true; this.speak(kind, extra, true);
  }
  speak(kind, extra = {}, unasked = false) {
    this.queue = this.queue.then(async () => {
      if (this.tucked || document.body.classList.contains('sedang-pindah') || (unasked && this.el.classList.contains('coach'))) return;
      const ctx = { ...(await this.ctx()), ...extra };
      const line = say(this.who, kind, ctx);
      if (line) await this.show({ ...line, unasked });
    }).catch(e => console.warn('asisten', e));
    return this.queue;
  }

  /* ---------- teman belajar: reaksi singkat di pemutar pelajaran ---------- */
  coachSay(d) {
    if (this.tucked || !this.el.classList.contains('coach') || !d.kind) return;
    this.lastInput = performance.now(); if (this.rig.state === 'sleep') this.rig.setState('idle');
    if (d.kind === 'l_start') { if (this.startedFor === location.hash) return; this.startedFor = location.hash; }
    // aturannya dari pustaka (lib/ngunguk-cegu/coach.js): kalimat, gerak, ukuran panggung (small | pop | stage) dan lamanya
    const beat = coachBeat(this.who, d.kind, { title: d.title, n: d.n, score: d.score }, { reducedMotion: reduced() });
    if (!beat) return;
    this.grow(beat.size, beat.celebrateMs, beat.duo);
    if (beat.quiet || d.diam) {   // d.diam: mereka sudah menanggapi di dalam soalnya (js/debat.js)
 const l = beat.line; if (l.fidget) this.rig.fidget(l.fidget); this.rig.setState('happy'); clearTimeout(this.moodT); this.moodT = setTimeout(() => this.rig.state === 'happy' && this.rig.setState('idle'), 1800); this.kick(); return; }
    this.showId++; if (this.typeDone) this.typeDone();
    this.show({ ...beat.line, actions: [], coach: true, ms: beat.ms });
  }
  /* pop: membesar sebentar di tempat; stage: mengambil seluruh layar untuk merayakan, lalu kembali ke pojok */
  grow(size, ms, duo) {
    clearTimeout(this.growT); this.el.classList.remove('pop', 'stage'); this.confetti?.remove(); this.confetti = null; this.endDuo();
    if (size !== 'pop' && size !== 'stage') return;
    this.badan.rumah(); this.el.classList.remove('melayang');
    this.el.classList.add(size);
    if (size === 'stage') {
      const c = this.confetti = document.createElement('div'); c.className = 'as-confetti'; c.setAttribute('aria-hidden', 'true');
      const cols = ['#2f8f83', '#d9a441', '#c2577a', '#6a9a4b', '#4f7cac', '#e7c68a'];
      for (let i = 0; i < 26; i++) { const p = document.createElement('i'); p.style.left = (Math.random() * 100).toFixed(1) + '%'; p.style.background = cols[i % cols.length];
        p.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; p.style.animationDuration = (1.6 + Math.random() * 1.2).toFixed(2) + 's'; p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg'); c.append(p); }
      this.el.prepend(c);
      const end = () => this.grow('small'); this.el.addEventListener('click', end, { once: true });
      if (duo) this.startDuo(duo);
    }
    this.kick();
    this.growT = setTimeout(() => this.grow('small'), ms || 1200);
  }

  /* v1.12: pada momen besar (beruntun, selesai, sempurna) kadang yang satunya datang ikut merayakan; keduanya joget bareng.
     Peluangnya dari pustaka (coach.js DUO_CHANCE). Satu kanvas sementara berisi keduanya (PlushScene + Duo), lalu kembali seperti semula. */
  startDuo(move) {
    if (!this.view || reduced()) return;
    const other = this.who === 'ngunguk' ? 'cegu' : 'ngunguk', st = this.$('.as-stage');
    try {
      const cv = document.createElement('canvas'); cv.className = 'as-duo'; cv.setAttribute('aria-hidden', 'true'); st.append(cv);
      const scene = new PlushScene(cv, { maxDpr: 2 }); scene.view.pitch = 0.1;
      const q = phone() ? 0.5 : 0.7;
      scene.add('ngunguk', this.who === 'ngunguk' ? this.model : buildGraph(CHARACTERS.ngunguk, { quality: q }), { scale: sizeScale('ngunguk') });
      scene.add('cegu', this.who === 'cegu' ? this.model : buildGraph(CHARACTERS.cegu, { quality: q }));
      const rigs = { [this.who]: this.rig, [other]: new Rig(other, { reducedMotion: false }) };
      rigs[other].enter(); this.rig.setState('happy'); rigs[other].setState('happy');
      const d = new Duo(rigs); d.auto = false; d.home = { ngunguk: -0.62, cegu: 0.56 };
      this.duo = { cv, scene, rigs, d, move, t: 0 };
      this.el.classList.add('duo'); this.kick();
    } catch (e) { console.warn('asisten duo', e); this.endDuo(); }
  }
  endDuo() {
    const x = this.duo; if (!x) return; this.duo = null;
    try { x.scene.dispose(); } catch (_) {} x.cv.remove(); this.el.classList.remove('duo');
    if (this.rig.state === 'happy') this.rig.setState('idle');
  }
  async show(line) {
    const id = ++this.showId, b = this.$('.as-bubble'), tx = this.$('.as-text'), as = this.$('.as-aside'), acts = this.$('.as-acts');
    if (!this.badan.dirumah) { if (line.unasked || line.coach) return; await this.pulangDulu(); if (id !== this.showId) return; }   // sedang dimainkan: tidak menyela
    this.open = true; this.unasked = !!line.unasked; b.hidden = false; this.el.classList.remove('small'); this.el.classList.add('big'); this.kick();
    acts.innerHTML = ''; as.hidden = true; as.textContent = '';
    const r = this.rig;
    if (line.fidget) r.fidget(line.fidget);
    r.say(line.text, { speaker: 'big' });
    await this.type(tx, line.text);
    if (id !== this.showId) return;
    if (line.mood && line.mood !== 'talk') { r.setState(line.mood); clearTimeout(this.moodT); this.moodT = setTimeout(() => { if (r === this.rig && r.state === line.mood) r.setState('idle'); }, 2600); }
    if (line.aside && this.who === 'cegu') {
      await new Promise(res => setTimeout(res, 350)); if (id !== this.showId) return;
      as.hidden = false; r.fidget('whisper'); r.say(line.aside, { speaker: 'top' }); await this.type(as, line.aside); if (id !== this.showId) return;
    }
    if (line.coach || line.sekilas || this.el.classList.contains('coach')) { clearTimeout(this.closeT); this.closeT = setTimeout(() => { if (id === this.showId) this.close(); }, line.ms || 6000); return; }
    const list = [...(line.actions || []), { label: 'Apa lagi?', act: 'tap' }];
    acts.innerHTML = list.map(a => a.href ? `<button type="button" class="as-act" data-href="${esc(a.href)}">${esc(a.label)}</button>` : `<button type="button" class="as-act soft" data-act="${esc(a.act)}">${esc(a.label)}</button>`).join('');
    this.armAutoClose();
  }
  type(el, text) {
    el.textContent = '';
    if (reduced()) { el.textContent = text; return Promise.resolve(); }
    return new Promise(res => {
      this.typeDone = () => { clearTimeout(this.typeT); this.typeDone = null; res(); };
      let i = 0; const step = () => { i += 2; el.textContent = text.slice(0, i); if (i < text.length) this.typeT = setTimeout(step, 28); else this.typeDone && this.typeDone(); };
      step();
    });
  }
  armAutoClose() { clearTimeout(this.closeT); this.closeT = setTimeout(() => { if (this.el.matches(':hover') || this.el.contains(document.activeElement)) return this.armAutoClose(); this.close(); }, this.unasked ? (phone() ? 8000 : 15000) : 60000); }
  close() {
    clearTimeout(this.closeT); this.showId++; if (this.typeDone) this.typeDone(); this.open = false;
    this.$('.as-bubble').hidden = true;
    setTimeout(() => { if (!this.open) { this.el.classList.remove('big'); this.el.classList.add('small'); } }, 500);
  }

  /* ---------- the painting stage: on the home page they come out of the painting, silently ---------- */
  greetSoon() { if (this.greeted || this.tucked) return; this.greeted = true;
    if (this.stage && this.stageVisible) {   // di lukisan: bukan sapaan, melainkan satu obrolan pendek berdua
      if (this.offered) return; this.offered = true; setTimeout(() => { if (this.rumah && this.rumah.panggung && !this.open && !document.body.classList.contains('sedang-pindah') && !this.badan.sibuk) this.rumah.mulaiDuet(); }, 2200); return;
    }
    if (this.again) return;   // baru saja dibuka (< 3 jam): tidak menyapa lagi, tempatnya untuk satu kiat halaman
    setTimeout(() => this.offer('greet'), this.stage ? 1400 : 900); }
  stageFor(el) {
    if (this.stage) this.io.unobserve(this.stage);
    this.stage = el || null; this.stageVisible = !!el;
    if (el) this.io.observe(el);
    this.place();
    if (!el && this.rumah) this.rumah.lepas();
  }
  place() {
    const want = this.stage && this.stageVisible && !this.tucked && document.body.contains(this.stage);
    if (want && this.el.parentNode !== this.stage) {
      this.close(); this.badan.rumah(); this.el.classList.remove('melayang'); this.stage.append(this.el); this.el.classList.add('docked'); this.el.classList.remove('away'); this.badan.o.kelompok = 'rimba';
      (this.rumah = this.rumah || new Rumah(this)).pasang(this.stage); this.emerge(); this.kick();
    } else if (want) { if (this.rumah) this.rumah.pasang(this.stage); } else if (this.el.parentNode !== document.body) {
      this.close(); this.badan.rumah(); this.el.classList.remove('melayang'); document.body.append(this.el); this.el.classList.remove('docked'); this.badan.o.kelompok = 'pojok'; this.kick();
      if (!this.stage) this.greetSoon();
    }
    if (this.kawan) this.kawan.atur();
  }
  emerge(refresh) {
    if (!this.el.classList.contains('docked')) return;
    if (refresh) { this.rig.poke(); this.rig.fidget(); return; }
    const st = this.stage; st.classList.add('keluar'); this.el.classList.remove('muncul'); void this.el.offsetWidth; this.el.classList.add('muncul');
    this.rig.enter(); this.rig.poke(0.8); clearTimeout(this.emT); this.emT = setTimeout(() => { st.classList.remove('keluar'); this.el.classList.remove('muncul'); }, 1500);
  }

  /* ---------- interaction ---------- */
  tap() {
    if (this.rumah) this.rumah.diam();
    this.lastInput = performance.now();
    this.rig.poke(); if (this.rig.state === 'sleep') this.rig.setState('idle');
    // one click = one bubble: a short reaction and one new line together, which then stays until the next click
    // (no automatic second message). Rapid clicks only show the newest one.
    const n = ++this.tapN;
    this.showId++; if (this.typeDone) this.typeDone();
    this.queue = this.queue.then(async () => {
      if (n !== this.tapN || this.tucked) return;
      const ctx = await this.ctx(), p = say(this.who, 'poke', ctx), l = say(this.who, 'tap', ctx);
      if (n !== this.tapN) return;
      await this.show({ ...l, text: `${p.text}\n${l.text}`, fidget: l.fidget || null });
    }).catch(e => console.warn('asisten', e));
  }
  swap() {
    const next = this.who === 'ngunguk' ? 'cegu' : 'ngunguk';
    setPref({ who: next }); this.close();
    this.el.classList.add('leaving');
    setTimeout(() => { this.el.classList.remove('leaving'); this.load(next); if (this.el.classList.contains('docked')) this.emerge(); else this.speak('greet', { swap: true }); }, 260);
  }
  tuck(on, silent) {
    this.tucked = on; setPref({ tucked: on }); this.badan.rumah(); this.el.classList.remove('melayang');
    this.el.hidden = on; this.peek.hidden = !on; if (this.kawan) this.kawan.atur(); document.body.classList.toggle('has-asisten', !on);
    if (!on) { this.place(); this.rig.enter(); this.kick(); if (!silent && !this.el.classList.contains('docked')) this.speak('greet', { again: true }); }
  }
  route(page) {
    const hide = HIDE_ON.includes(page), coach = COACH_ON.includes(page);
    this.el.classList.toggle('away', hide);
    this.badan.o.pulangSetelah = coach ? 1500 : document.body.classList.contains('hinggap') ? 2600 : 7000;   // di pelajaran cepat kembali, supaya tidak menutupi jawaban; di pulau: lihat hinggap()
    if (hide || coach) { this.badan.rumah(); this.el.classList.remove('melayang'); }
    this.el.classList.toggle('coach', coach); if (this.kawan) this.kawan.atur(); document.body.classList.toggle('lesson-coach', coach && !this.tucked);
    if (!coach && this.growT) this.grow('small');
    if (hide || this.tucked) return;
    this.kick();
    if (coach) {
      if (this.open) this.close();
      // dibuka langsung ke pelajaran: asisten dimuat belakangan, jadi sapaan mulai dibuat di sini
      clearTimeout(this.startT); this.startT = setTimeout(() => { const t = document.querySelector('.lesson-title'); if (t && location.hash.startsWith('#/lesson')) this.coachSay({ kind: 'l_start', title: t.textContent.trim() }); }, 900);
      return;
    }   // di pelajaran: tidak menyapa, tidak ada kiat halaman; hanya reaksi
    if (page !== 'home') this.greetSoon();
    if (this.open) this.close();
    if (PAGE_LINES.includes(page) && !this.offered && this.again) {
      clearTimeout(this.pageT); this.pageT = setTimeout(() => { if (location.hash.includes(page)) this.offer('page', { page }); }, 1600);
    }
  }
  lookAt(e) {
    if (!this.rig || this.tucked) return;
    const r = this.canvas.getBoundingClientRect(); if (!r.width) return;
    const x = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), y = -(e.clientY - (r.top + r.height * 0.35)) / (window.innerHeight / 2);
    this.rig.look(x * 1.4, y * 1.2); if (this.kawan) this.kawan.lihat(e);
  }

  /* ---------- frame loop with an fps governor ---------- */
  kick() { if (this.kawan) this.kawan.kick(); if (!this.raf && !document.hidden && !this.tucked) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  loop(now) {
    this.raf = 0;
    if (document.hidden || this.tucked || this.el.classList.contains('away')) return;
    const dt = (now - this.last) / 1000;
    const active = this.open || this.rig.busy || !!this.duo || this.badan.sibuk, fps = active ? 60 : phone() ? 24 : 30;
    if (dt >= 1 / fps - 0.002) {
      this.last = now;
      if (!this.open && now - this.lastInput > 180e3 && this.rig.state !== 'sleep') this.rig.setState('sleep');
      if (this.duo) {
        const x = this.duo; x.t += dt; if (x.t > 0.5 && !x.d.busy) x.d.play(x.move);
        for (const w in x.rigs) x.rigs[w].update(dt);
        x.scene.draw({ ngunguk: x.rigs.ngunguk.pose, cegu: x.rigs.cegu.pose }, x.d.update(dt));
      } else {
        this.rig.update(dt);
        if (this.view) this.view.draw(this.rig.pose);
      }
      this.bayang(this.shadow, this.rig, this.badan, this.badan.dirumah ? null : this.dinding());
    }
    this.raf = requestAnimationFrame(this.loop);
  }
}
