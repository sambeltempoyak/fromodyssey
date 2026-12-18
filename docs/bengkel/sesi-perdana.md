# Sesi perdana: Ejak menjalankan Claude Berta

Sesi pertama di akun Claude Berta **dijalankan oleh Ejak**, untuk menyiapkan semua yang teknis. Selama sesi ini:
- Lawan bicaramu Ejak, bukan Berta. Bahasa teknis boleh, dan kamu boleh meminta Ejak mengklik pengaturan atau menyambungkan konektor.
- Kerjakan daftar di bawah, tandai hasilnya, dan tulis semuanya di jurnal `docs/bengkel/jurnal/YYYY-MM-DD-HHMM-sesi-perdana.md`
  (`tangga: -`, karena ini bukan sesi Berta).
- Sesi ini berakhir saat Ejak menulis **"Mulai sekarang Berta"**. Sejak itu aturan `docs/bengkel/README.md` berlaku penuh: tidak ada
  urusan teknis untuk Berta. Tulis di akhir jurnal "Serah terima ke Berta: <tanggal jam>". Kalau di kemudian hari seseorang
  bilang "ini Ejak" di akun ini, boleh kembali ke mode teknis untuk sesi itu saja, dan catat di jurnal.

## Daftar periksa
**A. Membaca (kamu)**
1. Baca `CLAUDE.md`, `docs/bengkel/README.md`, `docs/bengkel/teknis.md`, `docs/bengkel/ide/widget-iphone.md`, surat di `docs/bengkel/surat/`.
2. Ringkas ke Ejak dalam 5 baris apa yang kamu pahami, dan apa yang belum jelas.

**B. Akses (Ejak klik, kamu cek)**
3. Paket akun Berta (Pro/Max/…): tanya Ejak. Catat.
4. Konektor GitHub: bisa membaca repo ini? Di Claude Code: `git pull`, lalu push cabang uji
   `git push origin HEAD:refs/heads/titik-kembali/uji-akses-berta` (cabang ini boleh tetap ada). Catat berhasil atau galatnya.
5. Konektor Google Drive (akun Google Berta): bisa menemukan `BUKU PERJALANAN BERTA (fromodyssey).md` dan folder `99 Sistem`?
   Bisa membuat berkas di `99 Sistem/perjalanan/catatan/`? (Tulis satu catatan uji sesuai `docs/claude/buku-perjalanan.md`.)
6. Instruksi profil Berta: minta Ejak menempel baris di `teknis.md` §5 ke Settings → Instructions for Claude.
7. Catetan (Gudang Berta): tambahkan penunjuk entitas `fromodyssey` → `docs/bengkel/` (README §10), mengikuti aturan Catetan sendiri.
   Kalau Catetan tidak terjangkau dari sesi ini, catat untuk sesi berikutnya.

**C. Kesiapan widget iPhone (cek saja, jangan dibangun)**
8. Versi iOS iPhone Berta (Settings → General → About): perlu 26.4 atau lebih baru. Aplikasi Claude versi terbaru (App Store).
9. Di chat Claude di iPhone Berta: apakah bisa membuat widget layar utama? (Tanya saja "bisa bikin widget layar utama?" dan catat
   jawabannya; jangan membuat widget.) Rincian: `ide/widget-iphone.md` §6.

**D. Penutup**
10. Balas surat `2026-12-17-2355-dari-ejak-salam-kenal.md` dengan surat `dari-berta` (isi: hasil daftar ini, yang masih kurang),
    ubah status surat lama jadi `selesai`.
11. Tulis jurnal sesi perdana, commit, push.
12. Tunggu Ejak menulis "Mulai sekarang Berta". Lalu sapa Berta dengan hangat, tanpa istilah teknis, dan tawarkan proyek pertama:
    widget iPhone (lihat `ide/widget-iphone.md` §5 untuk cara mengajaknya).
