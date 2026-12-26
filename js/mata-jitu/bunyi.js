// bunyi.js — suara permainan, semuanya dihitung di tempat (tanpa berkas). Diam sampai nyalakan() dipanggil dari sentuhan.
// Buah yang lebih tinggi berbunyi lebih tinggi, jadi satu lompatan menjadi satu lagu pendek. Nanti rekaman lapangan Berta bisa menggantikan petik() dan siul().
import { alam } from './alam.js';      // 1.38: kalau suara rimbanya sudah menyala, permainan tidak menambah air terjun kedua
const NADA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map(s => 293.66 * 2 ** (s / 12));   // lima nada, dari D4

export class Bunyi {
  constructor() { this.ctx = null; this.hidup = false; this.antre = []; }
  nyalakan() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
        const c = this.ctx = new C(), out = this.out = c.createGain(), rem = c.createDynamicsCompressor(); out.gain.value = 1; out.connect(rem); rem.connect(c.destination);
        const n = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, n, c.sampleRate);           // gema pendek: ruang di antara pohon
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
        const kv = this.gema = c.createConvolver(), kg = c.createGain(); kv.buffer = ir; kg.gain.value = 0.16; kv.connect(kg); kg.connect(out);
        const m = Math.floor(c.sampleRate * 0.25), nb = this.desis = c.createBuffer(1, m, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < m; i++) nd[i] = Math.random() * 2 - 1;
      }
      this.gemericik(); this.ctx.resume?.(); this.hidup = true; return true;
    } catch (_) { this.hidup = false; return false; }
  }
  bangunkan() { if (this.hidup && this.ctx && this.ctx.state !== 'running') this.ctx.resume?.()?.catch?.(() => {}); }      // ponsel sering menidurkan suara waktu pindah aplikasi
  matikan() { this.hidup = false; this.diamkan(); try { this.ctx?.suspend?.(); } catch (_) {} }
  diamkan() { for (const o of this.antre) try { o.stop(); } catch (_) {} this.antre = []; }
  _nada(f, t, dur, vol, { jenis = 'sine', dari = f, sampai = f, serang = 0.004, basah = true, simpan = false } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = jenis;
    o.frequency.setValueAtTime(dari, t); if (dari !== f) o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.06, dur * 0.4)); if (sampai !== f) o.frequency.exponentialRampToValueAtTime(sampai, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + serang); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); if (basah) g.connect(this.gema); o.start(t); o.stop(t + dur + 0.05); if (simpan) this.antre.push(o); return o;
  }
  get kini() { return this.ctx ? this.ctx.currentTime + 0.005 : 0; }
  petik(n, kuat = 1) { if (!this.hidup) return; const f = NADA[Math.max(0, Math.min(NADA.length - 1, n))], t = this.kini; this._nada(f, t, 1.1, 0.24 * kuat); this._nada(f * 2.99, t, 0.16, 0.055 * kuat); this._nada(f * 0.5, t, 0.7, 0.06 * kuat); }
  empuk(kuat = 1, pas = false) {                                                                    // Cegu menangkap: kain dan isi bantal
    if (!this.hidup) return; const c = this.ctx, t = this.kini; this._nada(110, t, 0.24, 0.3 * kuat, { dari: 165, sampai: 72, basah: false }); this._nada(205, t, 0.13, 0.13 * kuat, { jenis: 'triangle', dari: 300, sampai: 150, basah: false });      // yang kedua supaya terdengar juga di pengeras suara ponsel yang kecil
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.desis; fl.type = 'lowpass'; fl.frequency.value = 760; g.gain.setValueAtTime(0.2 * kuat, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t); s.stop(t + 0.2);
    if (pas) { this._nada(NADA[5], t + 0.02, 0.8, 0.1); this._nada(NADA[7], t + 0.09, 0.9, 0.09); }
  }
  cebur(kuat = 1) {                                                                                // tercebur: dentum pendek, lalu desis yang membuka dan menutup
    if (!this.hidup) return; const c = this.ctx, t = this.kini, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); this._nada(95, t, 0.22, 0.26 * kuat, { dari: 210, sampai: 60, basah: false }); s.buffer = this.riuh || this.desis; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 0.7; fl.frequency.setValueAtTime(500, t); fl.frequency.exponentialRampToValueAtTime(2600, t + 0.12); fl.frequency.exponentialRampToValueAtTime(700, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42 * kuat, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); s.connect(fl); fl.connect(g); g.connect(this.out); g.connect(this.gema); s.start(t); s.stop(t + 0.75); for (let i = 0; i < 4; i++) this._nada(620 + Math.random() * 700, t + 0.22 + i * 0.09 + Math.random() * 0.05, 0.07, 0.05 * kuat, { sampai: 1500 });
  }
  gemericik() {                                                                                    // air terjun di kejauhan: derau yang dilunakkan, berdesir pelan
    if (this.arus || alam.jalan) return; const c = this.ctx, n = c.sampleRate * 4, b = this.riuh = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let a = 0; for (let i = 0; i < n; i++) { a = a * 0.86 + (Math.random() * 2 - 1) * 0.14; d[i] = a * 2.2; } for (let i = 0; i < 4000; i++) { const u = i / 4000; d[i] = d[i] * u + d[n - 4000 + i] * (1 - u); } }
    const s = this.arus = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(0.11, c.currentTime + 2.5); l.frequency.value = 0.13; lg.gain.value = 0.018; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(this.out); s.start(); l.start();
  }
  kilau() { if (!this.hidup) return; const t = this.kini; this._nada(NADA[8] * 2, t, 0.9, 0.05); this._nada(NADA[10] * 2, t + 0.11, 1.2, 0.045); }                                                      // yang baru muncul, bersinar
  riang() { if (!this.hidup) return; const t = this.kini; [3, 5, 7, 8, 10].forEach((n, i) => { this._nada(NADA[n], t + i * 0.085, 1.5, 0.13); this._nada(NADA[n] * 2, t + i * 0.085, 0.5, 0.03); }); }      // yang baru masuk Koleksi
  tuk() { if (!this.hidup) return; const t = this.kini; this._nada(250, t, 0.09, 0.22, { jenis: 'triangle', dari: 420 }); }
  tarik(p) { if (!this.hidup) return; this._nada(120 + p * 70, this.kini, 0.07, 0.05, { jenis: 'triangle', basah: false }); }
  lompat(p) { if (!this.hidup) return; this._nada(330 + p * 200, this.kini, 0.26, 0.13, { dari: 190, sampai: 620 + p * 260 }); }
  /** Beo menirukan lagu: [{ j: jeda detik sebelum nada, n: nomor nada }]. saatNada(i) dipanggil tepat ketika nada itu terdengar. */
  siul(lagu, saatNada) {
    let t = this.kini + 0.1; const mulai = performance.now(), awal = t, batal = [];
    lagu.forEach((x, i) => {
      t += x.j; const f = NADA[Math.max(0, Math.min(NADA.length - 1, x.n))] * 2;
      if (this.hidup) { this._nada(f, t, 0.2, 0.105, { dari: f * 0.9, sampai: f * 1.015, serang: 0.02, simpan: true }); this._nada(f * 2, t, 0.13, 0.014, { dari: f * 1.85, simpan: true }); }
      batal.push(setTimeout(() => saatNada?.(i), Math.max(0, (t - awal) * 1000 + 100 - (performance.now() - mulai))));
    });
    return { dur: t - awal + 0.3, henti: () => { batal.forEach(clearTimeout); this.diamkan(); } };
  }
  tutup() { this.diamkan(); try { this.ctx?.close?.(); } catch (_) {} this.ctx = null; this.hidup = false; }
}
export const JUMLAH_NADA = NADA.length;
