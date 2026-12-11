# CLAUDE.md — fromodyssey

Situs statis (HTML/CSS/ES modules, tanpa build) untuk Berta di https://alberta.sokola.org, diterbitkan lewat GitHub Pages dari cabang `main`.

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
- Kalau `apps-script/Code.gs` berubah, Ejak harus menempel dan deploy ulang di akun Google-nya. Beri tahu di catatan pengembangan.
- Naikkan versi di `js/config.js` kalau aplikasinya berubah.

## Setelah mengedit
- Tambah entri di atas `docs/catatan-pengembangan.md`: tanggal, siapa (Claude Ejak / Claude Berta), apa yang berubah.
- Jalankan uji yang relevan: `node tests/analyze.test.mjs` · `node tests/kanvas.test.mjs` · `node tests/classify.test.mjs`.
- Setelah push: tunggu centang hijau di Actions, lalu cek versi di Aku → Tentang.
