// Yang satunya, di pojok seberang (sejak 1.24): Ngunguk selalu di kiri bawah, Cegu di kanan bawah (css/asisten.css).
// Yang bicara tetap satu, js/asisten.js; kawan ini hanya boneka empuk yang bisa diseret dan dilempar. Diketuk = giliran dia yang bicara (Asisten.ketuk,
// lalu Asisten.tukar). Di Belajar dan Kerja keduanya berdiri di pulaunya, bukan di pojok (js/hinggap.js).
// Tidak tampil di Rimba (di sana js/rumah.js yang mendatangkannya), di pelajaran, di Ngobrol, di halaman depan, dan kalau asisten disembunyikan.
import { PlushView } from '../lib/ngunguk-cegu/gl.js';
import { Rig } from '../lib/ngunguk-cegu/rig.js';
import { kurangiGerak, tepiLayar } from './badan.js';

export class Kawan {
  constructor(a) {
    this.a = a; const el = this.el = document.createElement('div'); el.className = 'as-kawan'; el.hidden = true;
    el.innerHTML = '<div class="as-stage"><span class="as-shadow" aria-hidden="true"></span><div class="as-kulit"><canvas aria-hidden="true"></canvas></div><span class="as-seru" aria-hidden="true"></span></div>';
    document.body.append(el); const $ = s => el.querySelector(s); this.shadow = $('.as-shadow'); this.view = new PlushView($('canvas'), { maxDpr: 2 }); const seru = (j, p) => a.seru(j, p, this.who, $('.as-seru'));
    this.badan = a.dunia.tambah(el, {
      kulit: $('.as-kulit'), pegangan: $('.as-stage'), jari: 0.36, pulangSetelah: 7000, kelompok: 'pojok', dinding: tepiLayar,
      onSeret: (x, y) => this.siar('seret', x, y), onLepas: (x, y, batal) => this.siar(batal ? 'batal' : 'lepas', x, y),
      onAngkat: (x, y) => { this.siar('angkat', x, y); a.lastInput = performance.now(); if (a.open) a.close(); el.classList.add('melayang'); this.rig.setState('happy'); seru('angkat', 1); this.kick(); },
      onLempar: l => { if (l > 500) seru('lempar', 1); },
      onPantul: (s, l) => { if (l > 420 && s !== 'buah') seru(s === 'teman' ? 'teman' : 'pantul', 0.5); if (l > 900) this.rig.fidget(this.who === 'cegu' ? 'earflap' : 'wiggle'); this.kick(); },
      onDiam: () => { el.classList.remove('melayang'); this.rig.setState('idle'); seru('diam', 0.6); this.rig.fidget(this.who === 'cegu' ? 'nod' : 'cheer'); }, onPulang: () => el.classList.remove('melayang'),
    });
    $('.as-stage').addEventListener('click', () => a.ketuk(this));
    this.loop = this.loop.bind(this); this.t0 = performance.now(); new ResizeObserver(() => this.kick()).observe($('canvas'));
    this.ganti(a.who === 'ngunguk' ? 'cegu' : 'ngunguk'); this.atur();
  }
  get tampil() { return !this.el.hidden; }
  siar(fase, x, y) { return !window.dispatchEvent(new CustomEvent('fromodyssey:badan', { detail: { fase, who: this.who, x, y }, cancelable: fase === 'lepas' })); }
  ganti(who, rig) {
    this.who = who; this.el.dataset.who = who; this.rig = rig || new Rig(who, { reducedMotion: kurangiGerak() }); Object.assign(this.badan.o, who === 'cegu' ? { massa: 1.5, pantul: 0.48 } : { massa: 1, pantul: 0.62 });
    this.view.load(this.a.bangun(who)); this.view.view.pitch = who === 'cegu' ? 0.14 : 0.08; if (this.tampil) this.view.draw(this.rig.pose); this.kick();
  }
  atur() {
    const c = this.a.el.classList, on = !this.a.tucked && !['docked', 'coach', 'away'].some(k => c.contains(k)); if (on === this.tampil) return;
    this.badan.rumah(); this.el.classList.remove('melayang'); this.el.hidden = !on; if (on) { this.badan.lanjut(); this.rig.enter(); this.kick(); } else this.badan.jeda();
  }
  lihat(e) { if (!this.tampil) return; const r = this.el.getBoundingClientRect(); this.rig.look((e.clientX - r.left - r.width / 2) / (innerWidth / 2) * 1.4, -(e.clientY - r.top - r.height * 0.35) / (innerHeight / 2) * 1.2); }
  kick() { if (!this.raf && this.tampil && !document.hidden) { this.t0 = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  loop(now) {
    this.raf = 0; if (!this.tampil || document.hidden) return; const dt = (now - this.t0) / 1000, fps = this.rig.busy || this.badan.sibuk ? 60 : innerWidth <= 820 ? 20 : 30;
    if (dt >= 1 / fps - 0.002) {
      this.t0 = now; const lama = now - this.a.lastInput; if (lama > 180e3 && this.rig.state !== 'sleep') this.rig.setState('sleep'); else if (lama < 1000 && this.rig.state === 'sleep') this.rig.setState('idle');
      this.rig.update(Math.min(dt, 0.1)); this.view.draw(this.rig.pose); this.a.bayang(this.shadow, this.rig, this.badan, this.badan.dirumah ? null : tepiLayar());
    }
    this.raf = requestAnimationFrame(this.loop);
  }
}
