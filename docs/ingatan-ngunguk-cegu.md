# Ingatan Ngunguk & Cegu di Google Sheets (sejak 1.17, server v6)

Repo ini publik: isi sheet, esai, obrolan, id berkas, dan rahasia **tidak pernah** masuk ke sini.

## Di mana
| Berkas di Drive aplikasi | Isi | Arah |
|---|---|---|
| `99 Sistem/ngunguk-cegu/Ingatan Ngunguk & Cegu` | tab `Dialog Ngunguk`, `Dialog Cegu`, `Fakta`, `Aturan balasan` | sheet → aplikasi (±10–20 menit) |
| (berkas yang sama) | tab `Esai Berta`, `Obrolan`, `Kenangan`, `Pelajaran`, `Cadangan harian`, `Pemakaian AI` (token dan biaya tiap jawaban, tanpa isi pesan) | aplikasi → sheet, untuk dibaca. `Obrolan` dan `Kenangan` juga dibaca Bot (1.45, `js/hafalan.js`); kolom `Bot` = `tidak` di baris Berta mencabut satu obrolan |
| `99 Sistem/ngunguk-cegu/rahasia/Rahasia Berta` | obrolan yang dicentang 🔒 rahasia | aplikasi → sheet; kolom "Boleh diingat" dibaca kembali |
| `99 Sistem/cadangan/` | `progress YYYY-MM-DD.json`, salinan sebelum simpanan pertama hari itu | cadangan |

`99 Sistem/progress.json` tetap mesin progres Berta. Mengubah tab `Pelajaran` atau `Esai Berta` tidak mengubah progresnya.
Arsip lama (`obrolan/*.jsonl`, `INDEX.json`, `catatan/`) tetap ditulis dan tetap dipakai oleh Ngobrol.gs.

## Mengembangkan dialog
1. Baca `Esai Berta`, `Obrolan`, `Kenangan`, dan `Aturan balasan` (karakter dan cara bicara).
2. Tulis kalimat baru di `Dialog Ngunguk` / `Dialog Cegu` dengan "Aktif" = `usulan` dan "Asal" = dari mana idenya.
3. Setelah dibaca Ejak atau Berta, ubah menjadi `ya`. "Kapan" harus memakai kunci yang sudah ada; kunci baru diabaikan aplikasi.
   Kecuali sapaan hari istimewa (sejak 1.35.1): `sapaan.<id>` = ucapannya, baris demi baris (yang tampil baris di Dialog Ngunguk; kalau kosong, Dialog Cegu), dan
   `sapaan.<id>.seru` = seruan kecil masing-masing. Id-nya ada di `js/sapaan-data.js`, misalnya `sapaan.natal`. Sejak 1.36 juga `sapaan.ultah.tanggal` (isinya memuat BB-TT): ulang tahun Berta, yang sengaja tidak ditulis di repo.
Reaksi ketukan di halaman Ngobrol (makan, goda, mandi) masih ada di pustaka Pawon, bukan di sheet.

## Rahasia: aturan untuk semua Claude dan Gemini
- Jangan membuka folder `rahasia` atas inisiatif sendiri. Hanya kalau **Berta** memintanya dengan kata-katanya sendiri di percakapan itu.
- Chatbot tidak membacanya. Pesan rahasia tetap dikirim ke Claude atau Gemini sekali untuk dijawab, tapi tidak masuk arsip, antrean ingatan, atau konteks obrolan biasa.
- Berta memberi izin per obrolan di laci 🔒 Rahasia (halaman Ngobrol) atau dengan "ya" di kolom "Boleh diingat"; barulah pesannya jadi bahan kenangan.
- Terpisah bukan berarti terkunci: siapa pun yang bisa membuka folder Drive aplikasi bisa membukanya. Layarnya bilang begitu ke Berta.

## Memasang server v6 (Ejak, di laptop)
1. Buka https://script.google.com → proyek fromodyssey.
2. `Code.gs`: ganti seluruh isinya dengan `apps-script/Code.gs`.
3. **+ → Script**, beri nama `Ingatan`, tempel seluruh isi `apps-script/Ingatan.gs`. `Ngobrol.gs` tidak berubah.
4. Project Settings → centang **Show "appsscript.json"**. Di berkas itu, tambahkan ke `oauthScopes`: `"https://www.googleapis.com/auth/spreadsheets",`
5. Simpan. Pilih fungsi `pasangIngatan` → **Run** → izinkan. Log-nya menampilkan jumlah obrolan lama yang masuk dan alamat kedua sheet.
6. **Deploy → Manage deployments → pensil → Version: New version → Deploy.** (Bukan "New deployment".)
7. Buka aplikasi, masuk, tunggu sebentar, lalu lihat tab `Pelajaran` dan `Cadangan harian` terisi.

Selama v6 belum dipasang, aplikasi 1.17 berjalan persis seperti 1.16 di server v5.

## Kenangan kosong atau hilang
Di editor, jalankan `bangunUlangIngatan()`: obrolan tersimpan yang belum pernah dipakai dijadikan kenangan (yang rahasia dilewati). Aman diulang.

## Mengembalikan progres
Tutup aplikasi di semua perangkat. Di editor, isi `TANGGAL` di `pulihkanProgres()` lalu Run; versi sekarang dicadangkan dulu.
Perangkat yang masih menyimpan progres lebih baru akan menggabungkannya lagi saat dibuka.

## Untuk pengembang
- Server: `apps-script/Ingatan.gs` (mencegat `ngobrol*`, `memori.*` sebelum Ngobrol.gs). Aksi baru: `ingatan.dialog`, `ingatan.simpan`, `rahasia.daftar`, `rahasia.izin`.
- Aplikasi: `js/ingatan.js` (dialog → `LINES`/`FACTS`, ringkasan, saringan rahasia), laci di `js/ngobrol.js`. Kunci lokal baru: `fromodyssey.ingatan`, `fromodyssey.rahasia` (sidik saja).
- Isi awal sheet: `node scripts/buat_ingatan_xlsx.mjs | python3 scripts/buat_ingatan_xlsx.py ingatan.xlsx rahasia.xlsx`.
- Uji: `node tests/ingatan.test.mjs`; server tiruan untuk peramban: `node tests/gas-mock.mjs 8787`.
