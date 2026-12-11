# Ngunguk & Cegu — pustaka karakter

Dua boneka, Dedek Ngunguk dan Kakak Cegu, sebagai pustaka web mandiri: desain karakter, "geometry nodes" (model dibangun dari persamaan), animasi berkepribadian, dan kalimat-kalimatnya. Dipakai fromodyssey sebagai asisten pojok (`js/asisten.js`), tapi tidak bergantung pada aplikasi itu, jadi bisa diambil untuk gim atau aplikasi lain.

**Satu sumber:** folder ini di repo privat `sambeltempoyak/pawon` (`public/characters/ngunguk-cegu/`). Salinan di aplikasi lain dibuat oleh `tools/characters/release.mjs` dan diberi `SOURCE.md`; jangan diedit di sana. Alur lengkap: `design/models/ngunguk-cegu/PROCESS.md` di Pawon. Versi, bobot dan biaya terukur ada di `manifest.json`.

Dua versi di atas satu kerangka node yang sama: **matematika** (model dihitung di peramban dari ±60 resep kecil dalam 10–50 ms, tanpa unduhan model) dan **kualitas tinggi** (`hq/*.glb`, dibuat dari foto, 215–320 KB). Seluruh kode ±82 KB (±31 KB gzip); tanpa three.js, tanpa pustaka luar.

| Berkas | Isi |
|---|---|
| `characters.js` | **Desain karakter** sebagai graf node: proporsi, warna, setiap bagian. Ubah angka di sini lalu muat ulang. |
| `geo.js` | **Geometry nodes**: primitif `ellip`, `patch`, `stroke`, `tube`, `arc`, `stud`; deform (`pear`, `bum`, `crown`, `cheeks`, `boxy`, `pillow`, `cone`, `floor`); operasi seluruh karakter (`chibi`, `squashBelow`). |
| `gl.js` | Perender WebGL ±150 baris: satu shader (warna per titik, cahaya langit/tanah, rim beludru untuk kesan kain, kilap untuk mata dan hidung). |
| `rig.js` | Animasi prosedural + kepribadian: keadaan, berkedip, menoleh, melompat, gerak iseng (fidget), masuk panggung. |
| `glb.js` | Memuat model kualitas tinggi (`hq/*.glb`) ke bentuk yang sama, jadi perender dan rig yang sama bisa dipakai. |
| `manifest.json` | Versi + bobot terukur (unduhan, segitiga, draw call, memori GPU, waktu bangun). Ditulis oleh alat rilis. |
| `lines.js` | Kalimat dan suara kedua karakter, fakta antropologi yang sudah dicek, templat konteks (peluang, tenggat, berkas, pelajaran, bacaan). |
| `coach.js` | **Protokol mengajar** (1.2): tiap momen pelajaran (`l_start`, `l_right`, `l_streak`, `l_wrong`, `l_reflect`, `l_done`, `l_perfect`) → kalimat, gerak, dan ukuran panggung (`small`, `pop`, `stage` = layar penuh sebentar). Sama untuk semua aplikasi dan karakter baru. |
| `viewer.html` | Halaman uji: kedua karakter, semua keadaan dan gerak, penggeser kualitas. Buka `/lib/ngunguk-cegu/viewer.html`. |

## Desain karakter

**Dedek Ngunguk** — monyet cokelat, celana kodok kuning di atas kaos garis biru-putih, satu daun bayem sebagai topi, mengedip dengan mata kanannya, lidah menjulur di sudut bibir kirinya. Tinggal bersama Ejak di London. Kepribadian ENFP, "nakal dan lucu":
- Gerak: tempo 1,25×, goyangan besar, lompatan tinggi, gerak iseng tiap 4–8 detik: `wiggle` (goyang pantat + ekor), `spin` (berputar sambil melompat), `peek` (mengintip miring, mata kanan terbuka), `raspberry` (melet), `tailflick`, `bounce`. Masuk panggung: `pop` (meletup dengan pantulan).
- Suara: adik yang heboh dan jahil, memanggil "Kak Berta", "hehe", sedikit slang London, gampang semangat soal ide baru.

**Kakak Cegu** — bantal corgi dengan dua wajah: wajah tudung yang pendiam di atas, wajah besar tersenyum di badan; kalung biru dengan liontin emas "C", telinga corgi yang besar, sirip kecil di kedua sisi di atas kalung (sejak 1.4.0; dulu kaki terlipat ke depan). Tinggal bersama Berta. Kepribadian INFJ, tenang dan bijak tapi tetap imut:
- Gerak: tempo 0,72×, napas lambat, kedip lambat, gerak tiap 7–12 detik: `nod`, `slowblink` (kedip kucing), `tilt`, `wag`, `whisper` (wajah tudung berbisik), `paw` (mengangkat sirip), `earflap` (telinga mengepak bergantian maju-mundur sambil melompat kecil; juga saat `cheer` dan `dance`). Telinganya bergerak sendiri seperti telinga anjing selama terjaga (kibasan cepat kiri, kanan atau keduanya tiap 1,3–3,4 detik; `rig.twitchEar('L'|'R'|'both')` untuk memicunya dari game, `new Rig('cegu', { autoTwitch: false })` untuk mematikannya). Masuk panggung: `rise` (bangkit pelan).
- Suara: kakak yang sedikit bicara, hangat, memperhatikan keadaan Berta, pengingat lembut, sedikit walikan Malang ("oyi", "ojok lali"). Wajah tudung kadang menambah bisikan.

## Berdua (1.6.0)

Ngunguk kira-kira 0,68 tinggi Cegu (`SIZE`, `sizeScale` di `characters.js`). Satu panggung untuk keduanya: `PlushScene` di `gl.js`. Gerak berdua di `duo.js`: `peluk`, `joget`, `boop`, `putar`, `sandar`, `tos`; dipilih acak tiap 14–26 detik selama keduanya bangun, atau `duo.play('peluk')`.

```js
const scene = new PlushScene(canvas); scene.add('ngunguk', buildGraph(CHARACTERS.ngunguk), { scale: sizeScale('ngunguk') }); scene.add('cegu', buildGraph(CHARACTERS.cegu));
const duo = new Duo({ ngunguk: rigN, cegu: rigC });
// tiap frame: rigN.update(dt); rigC.update(dt); scene.draw({ ngunguk: rigN.pose, cegu: rigC.pose }, duo.update(dt));
```

## Pakai di proyek lain

```js
import { buildGraph } from './geo.js';
import { CHARACTERS } from './characters.js';
import { PlushView } from './gl.js';
import { Rig } from './rig.js';
import { say } from './lines.js';

const view = new PlushView(canvas);                    // <canvas> dengan ukuran CSS
view.load(buildGraph(CHARACTERS.cegu, { quality: 0.6 }));
const rig = new Rig('cegu', { reducedMotion: false });
rig.enter();
let last = performance.now();
requestAnimationFrame(function loop(now) { rig.update((now - last) / 1000); last = now; view.draw(rig.pose); requestAnimationFrame(loop); });

const line = say('cegu', 'greet', { hour: 9, opp: { title: 'PhD di Leiden', href: '#' } });
rig.say(line.text);                                    // mulut bergerak selama kalimat
```

- `quality` 0,35–1,5 mengatur kerapatan segitiga (Ngunguk ±3,4 ribu segitiga di 0,5; ±5,5 ribu di 0,7; Cegu lebih ringan).
- `rig.pose` berisi `{ namaNode: { px,py,pz, rx,ry,rz, sx,sy,sz, hidden } }`, jadi bisa dipakai perender lain (mis. three.js: terapkan ke node yang namanya sama).
- `rig.busy` benar saat ada gerakan besar: pakai untuk memilih 60 atau 24–30 fps.
- Gerak baru = satu kasus di `rig.update` + namanya di `PERSONA`. Ekspresi baru = node varian tersembunyi (seperti `eye_R_open`).

## Catatan
- Proporsi mengikuti model foto v7 (25 Nov 2026), disederhanakan menjadi persamaan murni. Ekor Ngunguk dan posisi lengan Cegu masih tebakan (tidak terlihat di foto).
- Pegas animasi diredam dekat kritis (ζ≈0,7); gemetar saat berganti keadaan pada rig v1 sudah hilang.
- Wajah tudung Cegu ada di bagian atas bantal, jadi dari depan matanya hanya terlihat bila kamera agak dari atas (asisten memakai `pitch` 0,14).

## Jadi teman belajar (coach) di aplikasi lain

1. Aplikasi mengirim satu event per momen pelajaran: `{ kind, title, n, score }` (lihat `coach.js`).
2. `coachBeat(who, kind, ctx)` mengembalikan `{ line, quiet, size, ms, celebrateMs }`. `line.fidget` dijalankan di rig, `line.text` di gelembung.
3. Aplikasi hanya mengatur tempat: `small` di pojok, `pop` membesar sebentar di tempat, `stage` mengambil seluruh layar selama `celebrateMs`
   lalu kembali ke pojok. Contoh lengkap: fromodyssey `js/asisten.js` (`coachSay`) dan `css/asisten.css` (`.asisten.stage`, `.asisten.pop`).
4. Karakter baru: tambahkan presetnya di `rig.js` (PERSONA, termasuk gerak `cheer`, `shake`, `clap`, `dance`) dan blok `teach` di `lines.js`.
   `coach.js` tidak perlu diubah.
