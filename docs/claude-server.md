# Memasang Claude untuk Ngunguk & Cegu (Ejak, di laptop)

Claude menjawab dulu sampai batas belanja bulanannya, lalu Gemini gratis. Kuncinya hanya di Script Properties: jangan di repo, di chat, atau di `js/`.

1. Claude Console: buat workspace `fromodyssey`, pasang spend limit $50 untuk workspace itu, buat kunci API di dalamnya.
2. https://script.google.com → proyek fromodyssey → **Project Settings → Script Properties**: tambah `CLAUDE_API_KEY`.
3. `Code.gs`: ganti seluruh isinya dengan `apps-script/Code.gs`.
4. **+ → Script**, beri nama `Claude`, tempel seluruh isi `apps-script/Claude.gs`. Lalu buka `Ingatan` dan ganti seluruh isinya dengan `apps-script/Ingatan.gs`. `Ngobrol` tidak berubah.
5. Simpan. Pilih fungsi `cekClaude` → **Run**. Log-nya harus berbunyi "Claude menjawab: …" dan pemakaian bulan ini. Kalau tidak, log-nya menyebut alasannya.
6. **Deploy → Manage deployments → pensil → Version: New version → Deploy.** (Bukan "New deployment".)
7. Buka Ngobrol di aplikasi: tombol Claude sudah hidup.

## Mengubahnya nanti
- Batas: Script Property `CLAUDE_BATAS` (dolar per bulan; `0` mematikan Claude). Tidak perlu deploy ulang. Samakan dengan batas di Console.
- Model tiap obrolan dipilih di aplikasi (menu kiri atas kotak obrolan). Yang dipakai Otomatis: `CLAUDE_MODEL`, bawaan Opus; `claude-sonnet-5-6` separuh harganya, `claude-haiku-5-5` jauh lebih murah lagi. Model lain: tambah harganya dulu di `CL_HARGA`.
- Melihat siapa yang menjawab dan semua batasnya: ketuk baris di bawah kotak tulis di aplikasi. Rinciannya di tab `Pemakaian AI` dan kolom Model di tab `Obrolan` (sheet Ingatan).
- Pemakaian bulan ini: jalankan `cekClaude` (satu pesan uji), atau lihat Script Property `CL_PAKAI`. Yang resmi tetap halaman Usage di Console.
- Masa uji: kunci sekarang berakhir 28 Januari 2027. Mau lanjut: buat kunci baru, ganti `CLAUDE_API_KEY`, jalankan `cekClaude`. Kredit promosi di Console punya tanggal habisnya sendiri, lihat halaman Billing. Ringkasannya di panel Pemakaian AI.
- Mencabut: hapus `CLAUDE_API_KEY`. Semuanya kembali ke Gemini.
