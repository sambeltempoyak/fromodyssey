// Badan empuk (sejak 1.18): benda yang bisa diseret, dilempar, memantul di tepi layar, dan penyok lalu membal lagi.
// Tidak tahu apa-apa soal halaman atau boneka; dipakai js/asisten.js, dan boleh dipakai layar lain.
//
//   const dunia = buatDunia({ dinding: () => ({ left, top, right, bottom }) });   // px viewport; bawaan: tepi layar, lantai = atas tabbar;
//                                                                            `pegang` (opsional) = batas bawah selama masih dipegang
//   const b = dunia.tambah(el, { kulit, pegangan, jari: .36, pantul: .55, massa: 1, pulangSetelah: 7000,
//                                bisa: () => true, onAngkat(x, y), onSeret(x, y), onLepas(x, y, batal) -> true = diambil alih (tidak dilempar), onLempar(laju), onPantul(sisi, laju), onDiam, onPulang,
//                                dinding: () => ({…}) khusus badan ini, kelompok: 'x' (hanya bertabrakan dengan yang sekelompok), onTemu(lain) -> true = tembus });
//   b.kirim({ x, y }, { cara: 'lompat' | 'jalan' | 'terbang', ms }) -> Promise<boolean>   (true = sampai, false = terputus)
//   b.keluar('kiri' | 'kanan' | 'atas' | 'bawah') · b.pulang() · b.lempar(vx, vy) · b.remas(0..1) · b.taruh(x, y) · b.rumah()
//   b.jeda() · b.lanjut() · b.hapus() · b.x b.y b.vx b.vy b.sibuk b.dipegang b.dirumah
//
// el       = yang berpindah; hanya properti CSS `translate` yang ditulis, jadi `transform` miliknya tetap bebas.
// kulit    = bagian dalam yang penyok (ditulis `transform`-nya). pegangan = tempat jari menempel; ukurannya = ukuran badan.
// x, y     = tengah telapak kaki, dalam px viewport. Yang disimpan adalah jarak dari rumah (posisi CSS-nya), jadi menggulir halaman aman.
// Ketukan biasa tetap menjadi `click` di pegangan; klik sesudah seretan ditelan. Kurangi gerak: menyeret tetap bisa, tanpa lempar dan goyang.

const G = 2700, LAJU_MAKS = 2600, GESER_MIN = 6;
const batas = (x, a, b) => Math.max(a, Math.min(b, x));
const halus = u => u * u * (3 - 2 * u);
export const kurangiGerak = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function tepiLayar() {
  const W = document.documentElement.clientWidth, t = document.getElementById('tabbar'), r = t && t.getClientRects()[0];
  // dok selebar layar (HP) = lantainya; di laptop dok hanya di tengah, jadi lantainya tepi bawah layar
  return { left: 0, top: 0, right: W, bottom: r && r.height && r.width > W * 0.9 ? Math.min(r.top, innerHeight) : innerHeight, pegang: innerHeight };
}

/** Pegas teredam: x menuju target. */
class Pegas {
  constructor(k, z) { this.x = 0; this.v = 0; this.k = k; this.d = 2 * z * Math.sqrt(k); }
  maju(t, dt) { this.v += (this.k * (t - this.x) - this.d * this.v) * dt; this.x += this.v * dt; return this.x; }
  get diam() { return Math.abs(this.x) < 0.002 && Math.abs(this.v) < 0.02; }
}

export function buatDunia({ dinding = tepiLayar } = {}) {
  const isi = new Set(); let raf = 0, lalu = 0;
  const bangun = () => { if (!raf) { lalu = performance.now(); raf = requestAnimationFrame(putar); } };
  function putar(now) {
    raf = 0; let sisa = Math.min(0.05, (now - lalu) / 1000); lalu = now;
    const D = dinding(), aktif = [...isi].filter(b => !b.berhenti);
    aktif.forEach(b => { b._ukur(); b.D = b.o.dinding ? b.o.dinding() : D; });
    while (sisa > 1e-4) { const h = Math.min(sisa, 1 / 120); sisa -= h; aktif.forEach(b => b._maju(h, b.D)); tabrak(aktif); }
    let hidup = false;
    aktif.forEach(b => { b._gambar(); if (b._hidup()) hidup = true; });
    if (hidup) raf = requestAnimationFrame(putar);
  }
  // dua badan bertemu: saling dorong dan sama-sama penyok
  function tabrak(a) {
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j]; if (p.jalan || q.jalan || (p.dirumah && q.dirumah) || p.o.kelompok !== q.o.kelompok) continue;
      const rp = p.w * p.o.jari, rq = q.w * q.o.jari;
      let dx = q.x - p.x, dy = (q.y - q.h * 0.45) - (p.y - p.h * 0.45); const d = Math.hypot(dx, dy) || 1, tembus = rp + rq - d;
      if (tembus <= 0) continue;
      if (p._temu(q) || q._temu(p)) continue;            // mis. buah yang dimakan: tidak memantul
      dx /= d; dy /= d;
      // yang berat dan sedang diam di rumahnya tidak terdorong oleh benda ringan (buah), hanya penyok
      const teguh = (b, l) => b.dipegang || (b.dirumah && l.o.massa < 0.5), mp = teguh(p, q) ? 0 : 1 / p.o.massa, mq = teguh(q, p) ? 0 : 1 / q.o.massa, m = mp + mq; if (!m) continue;
      p.ox -= dx * tembus * mp / m; p.oy -= dy * tembus * mp / m; q.ox += dx * tembus * mq / m; q.oy += dy * tembus * mq / m;
      const vn = (q.vx - p.vx) * dx + (q.vy - p.vy) * dy; if (vn >= 0) continue;
      const J = -(1 + 0.75) * vn / m;
      p.vx -= dx * J * mp; p.vy -= dy * J * mp; q.vx += dx * J * mq; q.vy += dy * J * mq;
      for (const [b, l, k] of [[p, q, mp], [q, p, mq]]) { if (k) b.lepas = true; b._penyok(-vn * (l.o.massa < 0.5 ? 0.4 : 1), Math.abs(dy) > Math.abs(dx) ? 'bawah' : 'sisi'); b._kabar('onPantul', l.o.massa < 0.5 ? 'buah' : 'teman', -vn); }
    }
  }

  class Badan {
    constructor(el, o) {
      this.el = el; this.o = { kulit: el, pegangan: el, jari: 0.36, atas: 0.9, pantul: 0.55, massa: 1, pulangSetelah: 0, bisa: () => true, ...o };
      this.ox = this.oy = this.vx = this.vy = 0; this.hx = this.hy = 0; this.w = this.h = 1;
      this.lentur = new Pegas(260, 0.2); this.condong = new Pegas(120, 0.32); this.sudut = 0; this.putaran = 0;   // penyok, goyang, dan guling
      this.lepas = false; this.dipegang = false; this.jalan = null; this.berhenti = false; this.telan = 0;
      const p = this.o.pegangan; p.style.touchAction = 'none';
      this.dengar = [['pointerdown', e => this._turun(e)], ['pointermove', e => this._geser(e)], ['pointerup', e => this._naik(e)], ['pointercancel', e => this._naik(e, true)],
        // layar sentuh: jari mula-mula milik anak elemen (kanvas); saat pegangan mengambilnya, "lost" milik si anak ikut menggelembung ke sini. Itu bukan batal.
        ['lostpointercapture', e => { if (e.target === p) this._naik(e, true); }], ['click', e => { if (performance.now() < this.telan) { e.stopImmediatePropagation(); e.preventDefault(); } }], ['dragstart', e => e.preventDefault()]];
      for (const [n, f] of this.dengar) p.addEventListener(n, f, n === 'click');
      this._ukur();
    }
    _temu(lain) { try { return !!(this.o.onTemu && this.o.onTemu(lain)); } catch (e) { console.warn('badan', e); return false; } }
    get x() { return this.hx + this.ox; }
    get y() { return this.hy + this.oy; }
    get dirumah() { return !this.lepas && !this.dipegang && !this.jalan && Math.abs(this.ox) < 1 && Math.abs(this.oy) < 1; }
    get sibuk() { return this.dipegang || this.lepas || !!this.jalan; }
    _kabar(n, ...a) { try { this.o[n] && this.o[n](...a); } catch (e) { console.warn('badan', e); } }
    _ukur() {
      const r = this.o.pegangan.getBoundingClientRect(); if (!r.width) return;
      this.w = r.width; this.h = r.height; this.hx = r.left + r.width / 2 - this.tx(); this.hy = r.bottom - this.ty();
    }
    tx() { return this._tx || 0; } ty() { return this._ty || 0; }

    /* ---- jari ---- */
    _turun(e) {
      if (e.button || this.berhenti || !this.o.bisa()) return;
      this._ukur(); this.jari0 = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: this.x - e.clientX, dy: this.y - e.clientY }; this.jejak = [];
      if (this.lepas || this.jalan) this._angkat(e);     // ditangkap di udara
    }
    _angkat(e) {
      this._putus(false); this.dipegang = true; this.lepas = false; this.tuju = { x: this.x, y: this.y }; clearTimeout(this.pulangT);
      try { this.o.pegangan.setPointerCapture(e.pointerId); } catch (_) {}
      this.o.pegangan.classList.add('dipegang'); this._kabar('onAngkat', e.clientX, e.clientY); bangun();
    }
    _geser(e) {
      const j = this.jari0; if (!j || e.pointerId !== j.id) return;
      if (!this.dipegang) { if (Math.hypot(e.clientX - j.x, e.clientY - j.y) < GESER_MIN) return; this._angkat(e); }
      this.tuju = { x: e.clientX + j.dx, y: e.clientY + j.dy };
      this._kabar('onSeret', e.clientX, e.clientY);
      this.jejak.push([performance.now(), e.clientX, e.clientY]); if (this.jejak.length > 12) this.jejak.shift();
      bangun();
    }
    _naik(e, batal) {
      const j = this.jari0; if (!j || e.pointerId !== j.id) return; this.jari0 = null;
      if (!this.dipegang) return;
      this.dipegang = false; this.telan = performance.now() + 350; this.o.pegangan.classList.remove('dipegang');
      try { if (this.o.onLepas && this.o.onLepas(e.clientX, e.clientY, !!batal)) { this.vx = this.vy = 0; bangun(); return; } } catch (err) { console.warn('badan', err); }   // diambil alih
      const t = performance.now(), a = this.jejak.filter(k => t - k[0] < 90), p = a[0], q = a[a.length - 1], dt = p && q ? (q[0] - p[0]) / 1000 : 0;
      let vx = 0, vy = 0; if (!batal && dt > 0.008) { vx = (q[1] - p[1]) / dt; vy = (q[2] - p[2]) / dt; }
      if (kurangiGerak()) { this.vx = this.vy = 0; const D = (this.o.dinding || dinding)(); this.oy = D.bottom - this.hy; this.lepas = false; this._jepit(D); this._gambar(); this._tenang(); return; }
      this.lempar(vx, vy); this._kabar('onLempar', Math.hypot(this.vx, this.vy));
    }

    /* ---- gerak ---- */
    lempar(vx, vy) {
      if (this.berhenti || kurangiGerak()) return; clearTimeout(this.pulangT); this._putus(false); this._ukur();
      const l = Math.hypot(vx, vy), s = l > LAJU_MAKS ? LAJU_MAKS / l : 1;
      this.vx = vx * s; this.vy = vy * s; if (this.y > (this.o.dinding || dinding)().bottom + 4) this.vy = Math.min(this.vy, -720);   // dilepas di bawah lantai (di atas tabbar): melompat keluar
      this.lepas = true; this.putaran = Math.abs(this.vx) > 650 ? this.vx * 0.0075 : 0; bangun();
    }
    remas(k = 0.5) { this.lentur.v -= 9 * batas(k, 0, 1); bangun(); }
    _penyok(laju, arah) { const k = batas(laju / 1500, 0, 1); if (kurangiGerak()) return; this.lentur.v += (arah === 'bawah' ? -9.5 : 7) * k; }
    _jepit(D) { const r = this.w * this.o.jari; this.ox = batas(this.x, D.left + r, Math.max(D.left + r, D.right - r)) - this.hx; this.oy = batas(this.y, D.top + this.h * this.o.atas, (this.dipegang && D.pegang) || D.bottom) - this.hy; }
    _maju(dt, D) {
      if (this.jalan) this._langkah(dt);
      else if (this.dipegang) {
        // ikut jari dengan pegas, jadi badannya tertinggal sedikit dan melar ke arah tarikan
        const k = kurangiGerak() ? 1 : 1 - Math.exp(-dt * 26), px = this.ox, py = this.oy;
        this.ox += (this.tuju.x - this.x) * k; this.oy += (this.tuju.y - this.y) * k; this._jepit(D);
        this.vx = (this.ox - px) / dt; this.vy = (this.oy - py) / dt;
      } else if (this.lepas) {
        this.vy += G * dt; this.ox += this.vx * dt; this.oy += this.vy * dt;
        const r = this.w * this.o.jari, e = this.o.pantul, L = D.left + r - this.hx, R = Math.max(L, D.right - r - this.hx), A = D.top + this.h * this.o.atas - this.hy, B = D.bottom - this.hy;
        if (this.ox < L || this.ox > R) {
          const s = this.ox < L ? 'kiri' : 'kanan', l = Math.abs(this.vx); this.ox = batas(this.ox, L, R); this.vx = (s === 'kiri' ? 1 : -1) * l * 0.72;
          this.putaran *= -0.6; if (l > 60) { this._penyok(l, 'sisi'); this._kabar('onPantul', s, l); }
        }
        if (this.oy < A) { const l = -this.vy; this.oy = A; if (l > 0) { this.vy = l * 0.5; this._penyok(l, 'bawah'); this._kabar('onPantul', 'atas', l); } }
        if (this.oy >= B) {
          const l = this.vy; this.oy = B; this._penyok(l, 'bawah'); this.vx *= 0.8;
          this.putaran = 0;                                        // mendarat selalu di kaki
          if (l > 170) { this.vy = -l * e; this._kabar('onPantul', 'bawah', l); }
          else { this.vy = 0; this.vx *= Math.exp(-dt * 9); if (Math.abs(this.vx) < 12) { this.vx = 0; this.lepas = false; this._tenang(); } }
        }
      }
      // penyok, goyang, guling
      const reda = kurangiGerak(), cepatY = this.sibuk && !this.jalan ? batas(Math.abs(this.vy) / 9000, 0, 0.16) : 0;
      this.lentur.maju(reda ? 0 : cepatY, dt); this.lentur.x = batas(this.lentur.x, -0.42, 0.34);
      this.condong.maju(reda ? 0 : this.dipegang ? batas(this.vx / 2600, -0.42, 0.42) : this.lepas ? batas(-this.vx / 7000, -0.2, 0.2) : 0, dt);
      if (this.putaran) this.sudut += this.putaran * dt;
      else if (this.sudut) { const t = Math.round(this.sudut / (2 * Math.PI)) * 2 * Math.PI; this.sudut += (t - this.sudut) * (1 - Math.exp(-dt * 14)); if (Math.abs(this.sudut - t) < 0.01) this.sudut = 0; }
    }
    _tenang() {
      this._kabar('onDiam');
      if (this.o.pulangSetelah) { clearTimeout(this.pulangT); this.pulangT = setTimeout(() => { if (!this.sibuk && !this.berhenti) this.pulang(); }, this.o.pulangSetelah); }
    }

    /* ---- disuruh jalan ---- */
    kirim(ke, { cara = 'lompat', ms = 0, rumah = false } = {}) {
      this._putus(false); clearTimeout(this.pulangT); this._ukur(); this.berhenti = false; this.lepas = false; this.vx = this.vy = 0; this.putaran = 0;
      if (this.dipegang) { this.dipegang = false; this.jari0 = null; this.o.pegangan.classList.remove('dipegang'); }
      const tuju = rumah ? () => [0, 0] : () => [ke.x - this.hx, ke.y - this.hy], [a, b] = tuju(), jauh = Math.hypot(a - this.ox, b - this.oy);
      if (kurangiGerak() || jauh < 2) { [this.ox, this.oy] = tuju(); this._gambar(); if (rumah) this._kabar('onPulang'); return Promise.resolve(true); }
      const n = cara === 'terbang' ? 1 : cara === 'jalan' ? Math.max(2, Math.round(jauh / 38)) : Math.max(1, Math.round(jauh / 170));
      const T = (ms || (cara === 'terbang' ? 420 + jauh * 0.55 : cara === 'jalan' ? 200 + jauh * 3 : 130 + n * 270)) / 1000;
      return new Promise(res => { this.jalan = { ax: this.ox, ay: this.oy, tuju, n, T, t: 0, cara, res, rumah, tapak: 0, tinggi: cara === 'jalan' ? 7 : cara === 'terbang' ? 60 + jauh * 0.12 : batas(this.h * 0.42, 26, 90) }; bangun(); });
    }
    _langkah(dt) {
      const j = this.jalan; j.t += dt; const u = Math.min(1, j.t / j.T), [bx, by] = j.tuju(), p = j.cara === 'terbang' ? halus(u) : u, w = (u * j.n) % 1, arah = Math.sign(bx - j.ax);
      const loncat = u >= 1 ? 0 : 4 * j.tinggi * w * (1 - w);
      this.ox = j.ax + (bx - j.ax) * p; this.oy = j.ay + (by - j.ay) * p - loncat;
      const tapak = Math.floor(u * j.n); if (tapak > j.tapak) { j.tapak = tapak; this._penyok(j.cara === 'jalan' ? 260 : 900, 'bawah'); }
      this.condong.v += arah * (j.cara === 'jalan' ? Math.sin(u * j.n * Math.PI) * 2.2 : 0.9) * dt * 10;
      if (u >= 1) { this.jalan = null; j.res(true); if (j.rumah) { this.ox = this.oy = 0; this._kabar('onPulang'); } }
    }
    _putus(ok) { const j = this.jalan; if (j) { this.jalan = null; j.res(ok); } }
    pulang(o = {}) { return this.kirim(null, { ...o, rumah: true }); }
    keluar(sisi = 'kanan', o = {}) {
      this._ukur(); const W = document.documentElement.clientWidth, m = this.w;
      const ke = { kiri: [-m, this.y], kanan: [W + m, this.y], atas: [this.x, -10], bawah: [this.x, innerHeight + this.h + 10] }[sisi] || [W + m, this.y];
      return this.kirim({ x: ke[0], y: ke[1] }, o);
    }
    taruh(x, y) { this._putus(false); clearTimeout(this.pulangT); this._ukur(); this.lepas = false; this.vx = this.vy = 0; this.ox = x - this.hx; this.oy = y - this.hy; this._gambar(); bangun(); }
    /** Langsung kembali ke tempat asal, tanpa gerakan. */
    rumah() {
      this._putus(false); clearTimeout(this.pulangT); this.dipegang = this.lepas = false; this.jari0 = null; this.o.pegangan.classList.remove('dipegang');
      this.ox = this.oy = this.vx = this.vy = this.sudut = this.putaran = 0; for (const s of [this.lentur, this.condong]) s.x = s.v = 0; this._gambar();
    }
    jeda() { this.berhenti = true; this._putus(false); clearTimeout(this.pulangT); this.dipegang = this.lepas = false; this.jari0 = null; this.vx = this.vy = 0; this.o.pegangan.classList.remove('dipegang'); }
    lanjut() { this.berhenti = false; bangun(); }
    hapus() { this.jeda(); isi.delete(this); for (const [n, f] of this.dengar) this.o.pegangan.removeEventListener(n, f, n === 'click'); this.el.style.translate = ''; this.o.kulit.style.transform = ''; this.o.pegangan.style.touchAction = ''; }

    _hidup() { return this.sibuk && !(this.dipegang && kurangiGerak()) || !!this.sudut || !this.lentur.diam || !this.condong.diam; }
    _gambar() {
      this._tx = Math.round(this.ox * 10) / 10; this._ty = Math.round(this.oy * 10) / 10;
      this.el.style.translate = this._tx || this._ty ? `${this._tx}px ${this._ty}px` : '';
      const s = this.lentur.x, sy = 1 + s, sx = 1 / Math.sqrt(sy), c = this.condong.x, a = this.sudut, k = this.o.kulit;
      if (Math.abs(s) < 0.002 && Math.abs(c) < 0.002 && !a) { k.style.transform = ''; return; }
      k.style.transformOrigin = this.dipegang ? '50% 25%' : '50% 100%';
      k.style.transform = `translateY(${this.dipegang ? 0 : -50}%) rotate(${(a + (this.dipegang ? c : 0)).toFixed(3)}rad) translateY(${this.dipegang ? 0 : 50}%) skewX(${(this.dipegang ? 0 : -c * 0.7).toFixed(3)}rad) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    }
  }
  return {
    tambah(el, o = {}) { const b = new Badan(el, o); isi.add(b); return b; },
    get isi() { return [...isi]; },
    hapus() { [...isi].forEach(b => b.hapus()); cancelAnimationFrame(raf); raf = 0; },
  };
}
