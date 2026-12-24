// alam.js — suara Mata Jitu (1.38): air terjun yang berubah-ubah dan penghuni rimba, seluruhnya dihitung di tempat. Tidak ada berkas suara yang diunduh.
// Diam sampai nyalakan() dipanggil dari sentuhan (peramban memang melarang suara sebelum itu).
//
//   alam.nyalakan() → true kalau berbunyi · alam.matikan() · alam.jalan
//   alam.atur(dekat)        0 = kamera jauh, 1 = dekat: airnya lebih keras dan lebih terang, penghuninya sedikit tertutup
//   alam.tetes(geser, kuat) jari menyentuh air: dua tiga gelembung · alam.cebur(kuat, geser) ada yang tercebur
//   geser: -1 kiri … 1 kanan
//
// Air (cara Andy Farnell, "Designing Sound": air = derau yang disaring + banyak gelembung kecil yang nadanya naik):
//   gemuruh (derau merah, rendah) · badan air terjun (derau merah, tengah) · desis percikan (derau putih, tinggi) · gemericik undakan (pita sempit yang goyah) · gelembung
//   Ketiga lapis pertama naik turun sendiri-sendiri dengan dua ayunan lambat yang tidak pernah bertemu, dan sesekali "embusan" acak, jadi tidak pernah terdengar berulang.
// Penghuni (semua dari osilator pendek, dijadwalkan acak, digeser kiri-kanan, diberi gema hutan): jangkrik, tonggeret, kodok, kicau, tekukur, ungko di kejauhan, tokek.
//   Siang: kicau, tonggeret, tekukur, ungko (pagi). Senja dan malam: jangkrik rapat, kodok, tokek. Jamnya jam di perangkat Berta.
// rakit(ctx, tujuan) dan jadwal(sampai) bisa dipakai di OfflineAudioContext untuk menguji (lihat docs/catatan-pengembangan.md 1.38).

const AIR = .42, HEWAN = 1.8;      // seberapa keras airnya dan penghuninya (diukur dari render luring: air sekitar -27 dB, kicau sekitar 13 dB di atas air di pitanya)
const acak = (a, b) => a + Math.random() * (b - a), pilih = a => a[Math.floor(Math.random() * a.length)], jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Alam {
  constructor() { this.ctx = null; this.jalan = false; this.dekat = 0; this.jam = new Date().getHours(); this.keras = .9; }

  /** Rangkai semuanya di konteks mana pun. */
  rakit(c, tujuan = c.destination) {
    this.c = c; const sr = c.sampleRate, G = (v = 1) => { const g = c.createGain(); g.gain.value = v; return g; }, F = (jenis, f, q = .7) => { const x = c.createBiquadFilter(); x.type = jenis; x.frequency.value = f; x.Q.value = q; return x; };
    const out = this.out = G(0), rem = c.createDynamicsCompressor(); rem.threshold.value = -16; rem.ratio.value = 3; out.connect(rem); rem.connect(tujuan);
    // gema hutan: derau yang meredup dan makin redam, 2,4 detik
    { const n = Math.floor(sr * 2.4), ir = c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let a = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .12 + .7 * (1 - u) ** 2; a += ((Math.random() * 2 - 1) - a) * k; d[i] = a * (1 - u) ** 2.6 * (i < 400 ? i / 400 : 1); } } const kv = c.createConvolver(); kv.buffer = ir; this.gema = G(1); this.gema.connect(kv); const kg = G(.5); kv.connect(kg); kg.connect(out); }
    // dua gambar derau: putih (2 detik) dan merah (6 detik, dua saluran yang berbeda supaya airnya lebar), ujungnya dilebur supaya putarannya tidak terdengar
    const derau = (detik, saluran, merah) => { const n = Math.floor(sr * detik), b = c.createBuffer(saluran, n, sr), lebur = Math.floor(sr * .08); for (let ch = 0; ch < saluran; ch++) { const d = b.getChannelData(ch); let a = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (merah) { a = (a + w * .045) / 1.012; d[i] = a * 5.2; } else d[i] = w; } for (let i = 0; i < lebur; i++) { const u = i / lebur; d[i] = d[i] * u + d[n - lebur + i] * (1 - u); } } return { b, akhir: (n - lebur) / sr }; };
    const putar = (x, laju = 1) => { const s = c.createBufferSource(); s.buffer = x.b; s.loop = true; s.loopEnd = x.akhir; s.playbackRate.value = laju; s.start(0, Math.random() * x.akhir * .9); return s; };
    const putih = this.putih = derau(2, 1), merah = derau(6, 2, true), ayun = (hz, dalam, ke) => { const o = c.createOscillator(), g = G(dalam); o.frequency.value = hz; o.connect(g); g.connect(ke); o.start(0, 0); return o; };
    const air = this.air = G(AIR); air.connect(out); const kg = G(.10); air.connect(kg); kg.connect(this.gema);
    const m = putar(merah), p = putar(putih, .93);
    const bawah = F('highpass', 55), rendah = F('lowpass', 230), gR = this.gR = G(.040); m.connect(bawah); bawah.connect(rendah); rendah.connect(gR); gR.connect(air); ayun(.053, .008, gR.gain);      // gemuruhnya tipis saja: pengeras suara ponsel tidak sampai ke sana, dan di pelantang telinga ia cepat melelahkan
    const badan = F('bandpass', 640, .55), gB = this.gB = G(.26); m.connect(badan); badan.connect(gB); gB.connect(air); ayun(.071, .034, gB.gain); ayun(.113, .03, gB.gain);
    const tinggi = F('highpass', 1700), tutup = this.tutup = F('lowpass', 6800), gD = this.gD = G(.095); p.connect(tinggi); tinggi.connect(tutup); tutup.connect(gD); gD.connect(air); ayun(.091, .018, gD.gain); ayun(.137, 700, tutup.frequency);
    const p2 = putar(putih, 1.31), cicit = F('bandpass', 2300, 3.2), gC = this.gC = G(.036); p2.connect(cicit); cicit.connect(gC); gC.connect(air); ayun(.31, 520, cicit.frequency); ayun(.83, 240, cicit.frequency); ayun(6.7, .011, gC.gain);      // gemericik undakan di depan
    const udara = F('bandpass', 6400, 2.5), gU = G(.004); p2.connect(udara); udara.connect(gU); gU.connect(out); ayun(23, .0017, gU.gain);                                                                           // dengung serangga yang sangat halus, "udara" rimbanya
    this.hewan = G(HEWAN); this.hewan.connect(out); this.geser_ = !!c.createStereoPanner; this.nanti = { gelembung: .4, embus: 3, jangkrik: acak(1, 4), kicau: acak(2, 5), kodok: acak(5, 11), tonggeret: acak(9, 20), tekukur: acak(12, 26), ungko: acak(20, 45), tokek: acak(15, 40), jangkrikJauh: acak(0, 2) };
    out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(this.keras, c.currentTime + 2.5); return this;
  }

  /* ---------- satu suara pendek ---------- */
  _ke(geser = 0, basah = .5, tujuan = this.hewan) { const c = this.c, g = c.createGain(); let ujung = g; if (this.geser_) { const p = c.createStereoPanner(); p.pan.value = jepit(geser, -1, 1); g.connect(p); ujung = p; } ujung.connect(tujuan); if (basah) { const b = c.createGain(); b.gain.value = basah; ujung.connect(b); b.connect(this.gema); } return g; }
  /** Osilator dengan nada yang bergerak: titik = [[detik, hz], …]; sampul = [[detik, kuat], …] (dari 0, kembali ke 0). */
  _siul(t, titik, sampul, { jenis = 'sine', geser = 0, basah = .5, tujuan, saring } = {}) {
    const c = this.c, o = c.createOscillator(), g = this._ke(geser, basah, tujuan); o.type = jenis; o.frequency.setValueAtTime(titik[0][1], t); for (const [d, f] of titik.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + d);
    g.gain.setValueAtTime(0, t); let akhir = 0; for (const [d, v] of sampul) { g.gain.linearRampToValueAtTime(v, t + d); akhir = d; } g.gain.linearRampToValueAtTime(0, t + akhir + .02);
    if (saring) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = saring[0]; f.Q.value = saring[1]; o.connect(f); f.connect(g); } else o.connect(g); o.start(t); o.stop(t + akhir + .06); return akhir;
  }
  _gelembung(t, kuat = 1, geser = acak(-.7, .7), tujuan = this.air) { const f = acak(420, 1500), d = acak(.028, .085); this._siul(t, [[0, f], [d, f * acak(1.25, 1.9)]], [[.004, acak(.012, .034) * kuat], [d, .0004]], { geser, basah: .25, tujuan }); }
  _desis(t, dur, kuat, dari, puncak, sampai, geser = 0) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this._ke(geser, .35, this.out); s.buffer = this.putih.b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(dari, t); f.frequency.exponentialRampToValueAtTime(puncak, t + dur * .2); f.frequency.exponentialRampToValueAtTime(sampai, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .025); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + dur + .05); }

  /* ---------- penghuni ---------- */
  jangkrik(t, jauh) { const f = acak(4100, 5000), n = Math.floor(acak(5, 15)), jeda = acak(.40, .62), v = jauh ? acak(.004, .008) : acak(.010, .018), sampul = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i * jeda + k * .031; sampul.push([a, 0], [a + .005, v], [a + .019, 0]); } this._siul(t, [[0, f]], sampul, { geser: acak(-1, 1), basah: jauh ? .9 : .4 }); return n * jeda; }
  tonggeret(t) { const f = acak(2700, 3300), naik = acak(1.6, 3), tahan = acak(1.5, 3.5), v = acak(.005, .009), sampul = [[.01, 0]]; let a = 0; while (a < naik + tahan + 1.8) { const k = a < naik ? (a / naik) ** 2 : a < naik + tahan ? 1 : Math.max(0, 1 - (a - naik - tahan) / 1.8); sampul.push([a + .006, v * k], [a + .013, v * k * .25]); a += .0155; } const g = acak(-.9, .9); for (const s of [1, 1.011]) this._siul(t, [[0, f * s], [naik + tahan, f * s * 1.03], [naik + tahan + 1.8, f * s * .94]], sampul, { jenis: 'sawtooth', geser: g, basah: .7, saring: [f * 1.05, 5] }); return naik + tahan + 1.8; }
  kodok(t) { const f = acak(140, 230), n = Math.floor(acak(2, 6)), jeda = acak(.55, 1), v = acak(.035, .06), g = acak(-.8, .8); for (let i = 0; i < n; i++) { const a = t + i * jeda + acak(0, .05), sampul = []; for (const [mulai, dur] of [[0, .06], [.10, .17]]) for (let u = 0; u < dur; u += .026) sampul.push([mulai + u + .004, v], [mulai + u + .022, v * .12]); this._siul(a, [[0, f * .82], [.10, f], [.27, f * 1.18]], sampul, { jenis: 'sawtooth', geser: g, basah: .5, saring: [f * 4.6, 2.6] }); } return n * jeda; }
  kicau(t) {
    const g = acak(-1, 1), v = acak(.015, .032), f = acak(1900, 3500), macam = Math.random(); let a = 0;
    if (macam < .4) { const n = Math.floor(acak(2, 5)); for (let i = 0; i < n; i++) { const d = acak(.10, .26), f0 = f * acak(.8, 1.25); this._siul(t + a, [[0, f0], [d * .5, f0 * acak(.85, 1.3)], [d, f0 * acak(.8, 1.15)]], [[.02, v], [d * .7, v * .8], [d, 0]], { geser: g, basah: .7 }); a += d + acak(.04, .16); } }      // siulan dua sampai empat nada
    else if (macam < .72) { const n = Math.floor(acak(6, 14)), langkah = acak(.055, .085), turun = acak(.975, 1.005); let fi = f * 1.2; for (let i = 0; i < n; i++) { this._siul(t + a, [[0, fi * 1.12], [.035, fi]], [[.006, v * .8], [.04, 0]], { geser: g, basah: .7 }); fi *= turun; a += langkah; } }                                                // rentetan cepat
    else { const f0 = f * .8; for (let i = 0; i < 2; i++) { this._siul(t + a, [[0, f0 * 1.5], [.09, f0], [.30, f0 * .92]], [[.015, v], [.22, v * .6], [.30, 0]], { geser: g, basah: .8 }); a += acak(.42, .6); } }                                                                                                         // dua nada turun, seperti kutilang
    return a;
  }
  tekukur(t) { const f = acak(500, 610), v = acak(.014, .022), g = acak(-.9, .9); let a = 0; for (const [d, k] of [[.16, 1], [.44, 1.07], [.18, .97]]) { this._siul(t + a, [[0, f * k * .96], [d * .3, f * k], [d, f * k * .95]], [[.04, v], [d * .8, v * .7], [d, 0]], { jenis: 'triangle', geser: g, basah: .8 }); a += d + .13; } return a; }
  ungko(t) { const f = acak(560, 680), n = Math.floor(acak(4, 8)), v = acak(.006, .011), g = acak(-.6, .6); let a = 0, jeda = acak(.75, .95); for (let i = 0; i < n; i++) { const d = jeda * .62; this._siul(t + a, [[0, f], [d * .7, f * acak(1.7, 2.05)], [d, f * 1.6]], [[.05, v], [d * .75, v * 1.1], [d, 0]], { geser: g, basah: 1.6 }); a += jeda; jeda *= .93; } return a; }      // owa ungko, jauh di balik bukit
  tokek(t) { const n = Math.floor(acak(3, 7)), v = acak(.016, .028), g = acak(-.9, .9); let a = 0, jeda = .78; for (let i = 0; i < n; i++) { this._siul(t + a, [[0, 720], [.09, 560]], [[.008, v], [.09, 0]], { jenis: 'square', geser: g, basah: .6, saring: [950, 3] }); this._siul(t + a + .17, [[0, 520], [.2, 370]], [[.01, v * .9], [.2, 0]], { jenis: 'square', geser: g, basah: .6, saring: [760, 3] }); a += jeda; jeda *= 1.09; } return a; }

  /** Jadwalkan semua yang mulai sebelum detik `sampai` (jam konteksnya). Dipanggil berulang dengan `sampai` yang maju sedikit-sedikit. */
  jadwal(sampai) {
    const n = this.nanti, h = this.jam, malam = h >= 19 || h < 5, senja = (h >= 17 && h < 19) || h === 5, pagi = h >= 6 && h < 10, siang = !malam && !senja, tiap = (nama, f) => { let jaga = 0; while (n[nama] < sampai && jaga++ < 40) n[nama] += f(n[nama]); };
    tiap('gelembung', t => { this._gelembung(t, 1 + this.dekat * .6); return acak(.05, .42) / (1 + this.dekat * .8); });
    tiap('embus', t => { const k = acak(.75, 1.4), d = acak(1.2, 3); this.gD.gain.setTargetAtTime(.095 * k * (1 + this.dekat * .7), t, d); this.gB.gain.setTargetAtTime(.26 * acak(.85, 1.2) * (1 + this.dekat * .45), t, d); this.gC.gain.setTargetAtTime(.036 * acak(.6, 1.5), t, d * .6); return acak(3.5, 9); });      // "embusan": percikannya menebal atau menipis
    tiap('jangkrik', t => this.jangkrik(t) + (malam ? acak(.3, 2.5) : senja ? acak(1, 5) : acak(7, 22)));
    tiap('jangkrikJauh', t => this.jangkrik(t, true) + (siang ? acak(5, 16) : acak(.2, 2)));
    tiap('kicau', t => siang ? this.kicau(t) + (pagi ? acak(1.5, 6) : acak(3, 11)) : senja ? this.kicau(t) + acak(8, 20) : acak(30, 60));
    tiap('kodok', t => this.kodok(t) + (siang ? acak(18, 45) : acak(4, 14)));
    tiap('tonggeret', t => siang || senja ? this.tonggeret(t) + (senja ? acak(8, 20) : acak(16, 42)) : acak(40, 80));
    tiap('tekukur', t => siang ? this.tekukur(t) + acak(16, 44) : acak(40, 80));
    tiap('ungko', t => pagi ? this.ungko(t) + acak(40, 110) : acak(60, 120));
    tiap('tokek', t => malam || senja ? this.tokek(t) + acak(25, 70) : acak(60, 120));
  }

  /* ---------- hidup dan mati ---------- */
  nyalakan() {
    try {
      if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; this.ctx = new C(); this.rakit(this.ctx); }
      const c = this.ctx; c.resume?.(); this.jam = new Date().getHours(); const kini = c.currentTime; for (const k in this.nanti) if (this.nanti[k] < kini) this.nanti[k] = kini + acak(.2, 3);
      this.out.gain.cancelScheduledValues(kini); this.out.gain.setTargetAtTime(this.keras, kini, .7); clearInterval(this.detak); this.detak = setInterval(() => { if (this.ctx.state === 'running') this.jadwal(this.ctx.currentTime + 1.2); }, 400); clearTimeout(this.tidur); this.jalan = true; return true;
    } catch (e) { console.warn('alam', e); this.jalan = false; return false; }
  }
  matikan() { if (!this.ctx) return; const c = this.ctx, kini = c.currentTime; this.jalan = false; clearInterval(this.detak); this.out.gain.cancelScheduledValues(kini); this.out.gain.setTargetAtTime(0, kini, .25); clearTimeout(this.tidur); this.tidur = setTimeout(() => { if (!this.jalan) c.suspend?.(); }, 1500); }
  bangunkan() { if (this.jalan && this.ctx.state !== 'running') this.ctx.resume?.()?.catch?.(() => {}); }      // ponsel menidurkan suara waktu pindah aplikasi
  atur(dekat) { dekat = jepit(dekat); if (!this.jalan || Math.abs(dekat - this.dekat) < .03) return; this.dekat = dekat; const t = this.c.currentTime; this.air.gain.setTargetAtTime(AIR * (1 + dekat * .8), t, .5); this.tutup.frequency.setTargetAtTime(6800 + dekat * 2600, t, .5); this.hewan.gain.setTargetAtTime(HEWAN * (1 - dekat * .3), t, .5); }
  tetes(geser = 0, kuat = 1) { if (!this.jalan) return; const t = this.c.currentTime + .01, n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) this._gelembung(t + i * acak(.04, .09), 2.6 * kuat, geser + acak(-.15, .15), this.out); this._desis(t, .09, .02 * kuat, 2500, 5200, 3000, geser); }
  cebur(kuat = 1, geser = 0) { if (!this.jalan) return; const t = this.c.currentTime + .01; kuat = jepit(kuat, .2, 1.4); this._siul(t, [[0, 190], [.2, 62]], [[.008, .12 * kuat], [.2, .001]], { geser, basah: .2, tujuan: this.out }); this._desis(t, .75, .10 * kuat, 480, 2700, 650, geser); for (let i = 0; i < 6; i++) this._gelembung(t + .18 + i * acak(.05, .1), 3 * kuat, geser + acak(-.2, .2), this.out); }
}
export const alam = new Alam();
