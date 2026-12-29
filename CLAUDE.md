# CLAUDE.md — fromodyssey

Situs statis (HTML/CSS/ES modules, tanpa build) untuk Berta di https://alberta.sokola.org, diterbitkan lewat GitHub Pages dari cabang `main`.

## Bengkel Berta (baca dulu)
fromodyssey juga **bengkel** Berta: ia bebas menambah fitur dan mengubah tampilan bersama Claude-nya.
- **Claude milik Berta:** sebelum menjawab apa pun tentang mengubah aplikasi, baca `docs/bengkel/README.md` utuh. Intinya:
  jangan pernah menyerahkan urusan teknis atau galat ke Berta; buat titik kembali sebelum perubahan besar; beri pilihan
  dan ajari; catat setiap sesi di `docs/bengkel/jurnal/`; yang hanya bisa Ejak kerjakan ditulis sebagai surat di
  `docs/bengkel/surat/`. Sesi pertama dijalankan Ejak: `docs/bengkel/sesi-perdana.md`. Peta teknis: `docs/bengkel/teknis.md`.
- **Claude milik Ejak:** saat mulai, baca surat `untuk: ejak` yang `status: baru` dan jurnal sejak sesi terakhirmu
  (`docs/bengkel/README.md` §11).

## Siapa yang mengedit
Ada dua Claude yang mengedit repo ini:
- **Claude milik Ejak** (Ejak pemelihara repo)
- **Claude milik Berta** (Berta kolaborator dengan hak push; mulai 11 Des 2026)

Selain itu ada robot harian dan scout mingguan yang menulis ke `data/`. Jadi isi `main` bisa berubah dari mana saja.

## Sebelum mengedit
1. `git pull` (atau fetch + rebase) dulu. Jangan berasumsi salinanmu yang terbaru.
2. Baca `docs/catatan-pengembangan.md` (entri teratas = perubahan terbaru), `README.md` (cara merawat), dan `docs/SPEC.md` (kontrak desain).

## Aturan
- Jangan menimpa `data/` dari luar robot/scout. Jangan menambah berkas workflow kedua.
- Jangan mengganti nama kunci penyimpanan (`fromodyssey.*`), id pelajaran, atau id peluang, karena kemajuan Berta akan hilang.
- Repo ini publik: jangan menaruh email, foto, id folder Drive, passcode, atau nilai konstanta Apps Script.
- `lib/ngunguk-cegu/` salinan dari Pawon; jangan diedit di sini.
- Dialog, aturan balasan, dan ingatan Ngunguk & Cegu ada di Google Sheets (`docs/ingatan-ngunguk-cegu.md`). Jangan membuka folder `rahasia` di Drive kecuali Berta memintanya langsung.
- Kalau `apps-script/Code.gs`, `Ingatan.gs`, atau `Claude.gs` berubah, Ejak harus menempel dan deploy ulang di akun Google-nya. Beri tahu di catatan pengembangan.
- Naikkan versi di `js/config.js` kalau aplikasinya berubah.
- `lib/claude-bridge/` pustaka bersama (sumber utamanya di sini, disalin ke aplikasi lain milik Ejak). Jangan diubah untuk keperluan fromodyssey saja; yang khusus fromodyssey ada di `js/claude.js`. Kalau memang harus diubah: tetap app-agnostic, naikkan versinya di README-nya, catat di catatan pengembangan.
- **Satu templat gradien untuk seluruh aplikasi** (aturan tetap dari Ejak): empat tingkat di `css/theme.css`: emas (yang ditekan dulu, sekali per layar), toska (kamu di sini / ke mana), dalam (tulisan di atas gambar), kertas (yang dibaca). Jangan membuat gradien atau warna tombol baru per halaman. Aturannya di `docs/SPEC.md`, "Templat gradien"; dijaga `tests/templat.test.mjs`.
- `tema/` hanya untuk tema Belajar publik (repo ini publik). Daftarkan di `tema/index.json`. Jangan mengganti id tema atau id pelajaran yang sudah ada.

## Pesan dari aplikasi ("Bawa ke Claude")
Berta bisa mengirim bagian mana pun dari aplikasi ke Claude-nya (tombol ✦ atau klik kanan / tahan lama). Pesannya dimulai dengan "Halo Claude! Pesan ini aku kirim dari **fromodyssey**". Cara membacanya, jalan pulang hasilnya ke aplikasi, dan aturan kalau kamu dibuka lewat Claude Code di repo ini: `docs/claude/README.md`. Format tema Belajar: `docs/claude/tema-belajar.md`. Buku Perjalanan Berta (yang dibaca Claude Berta dulu, dan catatan yang ia tulis balik): `docs/claude/buku-perjalanan.md`.

## Setelah mengedit
- Claude Berta: tulis juga jurnal sesi (`docs/bengkel/jurnal/`).
- Tambah entri di atas `docs/catatan-pengembangan.md`: tanggal, siapa (Claude Ejak / Claude Berta), apa yang berubah.
- Jalankan uji yang relevan: `node tests/analyze.test.mjs` · `node tests/kanvas.test.mjs` · `node tests/pindah.test.mjs` · `node tests/pulau.test.mjs` · `node tests/sandung.test.mjs` · `node tests/peta.test.mjs` · `node tests/classify.test.mjs` · `node tests/tema.test.mjs` · `node tests/perjalanan.test.mjs` · `node tests/sync-merge.test.mjs` · `node tests/ingatan.test.mjs` · `node tests/claude-server.test.mjs` · `node tests/debat.test.mjs` · `node tests/obrol.test.mjs` · `node tests/hafalan.test.mjs` · `node tests/pilih-model.test.mjs` · `node tests/hinggap.test.mjs` · `node tests/koleksi.test.mjs` · `node tests/latar.test.mjs` · `node tests/jaga.test.mjs` · `node tests/sapaan.test.mjs` · `node tests/templat.test.mjs` · `node tests/pohon.test.mjs`. Kalau warna berubah: `node tests/contrast.mjs`.
- Setelah push: tunggu centang hijau di Actions, lalu cek versi di Aku → Tentang.
