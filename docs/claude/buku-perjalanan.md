# Buku Perjalanan Berta (untuk Claude Berta)

Supaya Claude Berta **sudah tahu perjalanannya** tanpa diceritakan ulang, aplikasi fromodyssey menulis satu buku di
Google Drive dan membaca catatan yang ditulis Claude balik. Buku ini disambungkan ke **Gudang** Berta (sistem catatan
Claude-nya sendiri di shared drive Sokola) sebagai entitas `fromodyssey`.

## Di mana
| Apa | Letak | Siapa menulis |
|---|---|---|
| Buku | berkas **`BUKU PERJALANAN BERTA (fromodyssey).md`** di folder `99 Sistem/perjalanan/` milik fromodyssey (cari dengan judul persis) | aplikasi, otomatis (ditulis ulang saat progres Berta tersinkron; berkas lama masuk tempat sampah) |
| Catatan | folder `99 Sistem/perjalanan/catatan/` (ada `BACA-AKU.md`) | **Claude Berta**, satu berkas BARU per obrolan penting |

Isi buku (Berta bisa mematikan bagian mana pun di Aku → Buku Perjalanan): siapa dia dan apa yang dikejar; catatan terbaru
dari Claude; lamaran di Pelacak (tahap, tenggat, checklist, catatannya); peluang yang disimpan dan yang ditolak beserta
alasannya; Belajar (kemajuan, tema dari Claude, bacaan); catatan refleksi terbaru beserta diskusinya dengan Ngunguk & Cegu
(tanggapan Gemini di aplikasi: teman belajar, bukan sumber; periksa lagi isinya); berkas pribadi; artefak Kanvas;
yang diingat Ngunguk & Cegu; jejak terbaru di aplikasi. Bagian yang dimatikan disebut di awal buku: jangan menebak isinya.

## Cara memakainya
1. **Baca dulu** untuk obrolan tentang PhD, hibah, lamaran, belajar, atau pesan dari fromodyssey. Setiap pesan dari
   aplikasi juga membawa ringkasan 3–5 baris ("Perjalananku sejauh ini"), jadi tanpa akses Drive pun kamu tidak mulai dari nol.
2. **Jangan mengedit atau menyalin** buku itu (akan tertimpa); rujuk dari Gudang Berta. Untuk entitas ini, buku itulah handover-nya.
3. **Tulis catatan** setelah obrolan yang menghasilkan keputusan, rencana, atau kemajuan: berkas baru
   `catatan/YYYY-MM-DD HHmm topik-singkat.md` dengan format di bawah. Konektor Drive bisa membuat berkas tapi tidak menimpa,
   jadi jangan mencoba memperbarui catatan lama; tulis yang baru.
4. Tanpa akses tulis ke Drive: akhiri jawaban dengan judul **Untuk Buku Perjalanan fromodyssey** lalu catatannya; Berta
   menempelnya di halaman Buku Perjalanan (aplikasi juga menyimpannya ke folder catatan).
5. Bagian refleksi dan ingatan Ngunguk & Cegu itu pribadi: pakai untuk memahami arah dan suara Berta, jangan dikutip ke
   dokumen tanpa izinnya.

## Format catatan
```markdown
---
jenis: catatan-claude
tanggal: YYYY-MM-DD
topik: Lamaran PhD Leiden: calon supervisor
terkait: judul peluang di Pelacak atau tema Belajar (opsional)
---
## Yang diputuskan
- …
## Yang sudah dikerjakan
- …
## Langkah berikutnya
- … (diawali kata kerja)
## Pertanyaan terbuka
- …
```
Singkat (≤ 15 butir). Judul bahasa Inggris (Decisions, Next steps…) juga terbaca. Pembacanya: `js/perjalanan-format.js` → `parseNote`.

## Menyambungkan ke Gudang (sekali)
Berta menekan **✦ Sambungkan ke Gudang-ku** di halaman Buku Perjalanan. Pesannya meminta Claude Berta, mengikuti aturan
Gudang-nya sendiri: membaca buku, membuat entitas `fromodyssey` (card + baris INDEX), menambahkan langkah baca/tulis ke
README Gudang-nya, menuliskan baris baru untuk pengaturan Claude (Instructions for Claude), menulis catatan uji pertama, dan
meringkas perjalanan Berta dalam 5 poin sebagai bukti sudah membaca.

## Kode
`js/perjalanan-format.js` (isi buku, ringkasan, format catatan; murni, diuji `tests/perjalanan.test.mjs`),
`js/perjalanan.js` (mengumpulkan, menulis ke Drive, membaca catatan, tempel), `js/perjalanan-ui.js` (halaman `#/perjalanan`).
Ringkasan di setiap brief: `briefSection()` lewat `sections` di `lib/claude-bridge` 1.1.0.
