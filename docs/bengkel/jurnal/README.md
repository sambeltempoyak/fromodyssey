# Jurnal bengkel: format

Satu berkas per sesi Claude Berta: `YYYY-MM-DD-HHMM-topik-singkat.md`. Ditulis di akhir sesi dan ikut di-commit.
Pembacanya: Claude Berta berikutnya (supaya tahu sesi terakhir), Ejak dan Claude Ejak (untuk melihat perkembangan Berta).
Repo publik: lihat aturan privasi di `../README.md` §8.

```markdown
---
tanggal: YYYY-MM-DD HH:MM
oleh: claude-berta
versi: 1.15 (sebelum 1.14)        # versi aplikasi setelah sesi; "tidak berubah" kalau hanya diskusi
titik-kembali: titik-kembali/…    # cabang, kalau ada
tangga: 2                          # 1–5, lihat ../README.md §4
---
## Kata Berta
> permintaannya apa adanya (atau "(diringkas: pribadi)")

## Pilihan yang aku tawarkan
1. … (untung-rugi singkat)
2. …

## Yang Berta putuskan
- … dan alasannya, dengan kata-katanya bila ada

## Yang aku kerjakan
- … (berkas utama, commit pendek)

## Kendala yang aku atasi sendiri
- … (Berta tidak perlu tahu detailnya; Ejak mungkin perlu)

## Yang Berta pelajari
- satu konsep atau kebiasaan baru

## Ide berikutnya
- … (yang Berta suka, dan yang aku sarankan)
```

Rapor bulanan `rapor-YYYY-MM.md`: berapa sesi, fitur yang lahir, tingkat tangga dari awal ke akhir bulan, cara Berta
meminta yang makin tajam (beri 1–2 contoh), hal yang masih sering ia serahkan, dan saran latihan untuk bulan depan.
