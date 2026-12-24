# Tema Belajar buatan Claude (format `fromodyssey-tema` versi 1)

Berta bisa meminta Claude-nya membuat **tema Belajar** baru, misalnya untuk menyiapkan satu lamaran PhD. Satu tema =
satu unit dengan struktur yang sama persis dengan unit bawaan di `js/lessons.js`: beberapa pelajaran pendek (±5 menit),
tiap pelajaran berisi langkah `learn`, `mcq`, `fill`, `order`, `reflect`, `read`. Di aplikasi, tiap tema dari Claude menjadi
satu pulau sendiri di depan kepulauan bawaan, dengan gaya yang sama, kemajuan dan catatan refleksi yang sama, dan ikut "Ulang sebentar".

Contoh lengkap yang sah: [contoh-tema.json](contoh-tema.json). Validatornya: `js/tema-format.js`.

## Format
```json
{
  "format": "fromodyssey-tema", "version": 1, "rev": 1,
  "id": "t-etnografi-bunyi",
  "title": "Etnografi bunyi untuk lamaran PhD",
  "icon": "🎧",
  "blurb": "Satu kalimat: apa yang dikuasai setelah tema ini.",
  "made": "2026-12-11", "by": "Claude Berta",
  "source": {"kind": "peluang", "title": "Judul peluang atau topik asal", "link": "https://…"},
  "lessons": [
    {"id": "t-etnografi-bunyi-l1", "title": "Judul pelajaran", "blurb": "Subjudul pendek", "steps": [
      {"t": "learn", "title": "Judul kartu", "body": "<p>Penjelasan.</p><ul><li>poin</li></ul>"},
      {"t": "mcq", "q": "Pertanyaan?", "options": ["A", "B", "C", "D"], "a": 2, "why": "Kenapa C benar."},
      {"t": "fill", "q": "Istilah untuk … adalah … (satu kata)", "answers": ["jawaban", "variasi ejaan"], "why": "…"},
      {"t": "order", "q": "Urutkan dari yang paling awal.", "items": ["pertama", "kedua", "ketiga"], "why": "…"},
      {"t": "reflect", "q": "Pertanyaan refleksi dari pengalaman lapangan.", "hint": "Petunjuk menulis."},
      {"t": "read", "title": "Judul bacaan", "author": "Penulis", "year": 2015, "why": "Kenapa ini dibaca.", "url": "https://…"}
    ]}
  ]
}
```

| Kolom | Aturan |
|---|---|
| `id` | huruf kecil, angka, tanda minus; diawali `t-`. **Jangan diganti setelah dipasang.** |
| `lessons[].id` | id tema + `-l1`, `-l2`, … Kemajuan Berta tersimpan per id ini: **jangan diganti**. |
| `rev` | revisi tema. Naikkan satu angka setiap kali memperbaiki tema yang sudah ada. |
| `mcq.a` | indeks jawaban benar, mulai dari 0. 2–6 pilihan. Panjangnya mirip, pengecoh masuk akal, jawaban benar tidak selalu yang terpanjang. Urutannya diacak di layar: di `why` sebut isinya, bukan "opsi ketiga". |
| `order.items` | tulis dalam urutan BENAR; aplikasi yang mengacak. 2–8 butir berbeda. |
| `fill.answers` | jawaban pendek; beri variasi ejaan. Tidak peka huruf besar dan aksen. |
| `read.url`, `source` | opsional; hanya tautan https yang pasti. |
| HTML | hanya di `body`, `q`, `options`, `why`: `p ul ol li b i em strong blockquote br` dan `a` dengan https. Kolom lain teks biasa. Tanpa komentar di dalam JSON. |
| ukuran | 3–6 pelajaran (maks. 10), 5–9 langkah per pelajaran (maks. 14), total < 200 KB. |

Pola pelajaran yang baik (sama dengan kurikulum bawaan): 1–2 `learn` → 2–4 soal → 1 `reflect` → 1 `read`.
Bahasa Indonesia santai ("kamu"); istilah akademik boleh Inggris; contoh dari lapangan Berta (Orang Rimba, Sumba,
Semarang) kalau pas. Jangan mengarang kutipan, tahun, atau judul; bacaan hanya yang kamu yakin ada.

## Mengirim ke aplikasi (pilih yang bisa)
1. **Selalu**: satu blok ```` ```json ```` utuh di jawabanmu. Berta: Belajar → Tema → **＋ Tempel tema dari Claude** → Periksa →
   Pasang. Aplikasi memperbaiki hal kecil (id, tautan non-https, langkah rusak) dan memberi tahu apa yang dirapikan.
2. **Google Drive** (kalau kamu punya konektor Drive dan bisa melihat folder fromodyssey): buat **berkas baru**
   `99 Sistem/tema/<id>.json` (folder itu berisi `BACA-AKU.md`). Aplikasi memindainya saat Belajar dibuka. Konektor
   tidak bisa menimpa berkas, jadi revisi = berkas baru dengan `rev` lebih tinggi; aplikasi mengambil `rev` tertinggi.
3. **Repo** (Claude Code, hanya kalau Berta setuju temanya publik): `tema/<id>.json` + tambahkan nama berkasnya ke
   `tema/index.json` → `"themes": ["t-….json"]`. Jalankan `node tests/tema.test.mjs` (menguji semua tema di `tema/`),
   ikuti `CLAUDE.md`. Repo publik: tanpa hal pribadi atau strategi lamaran.

## Mengecek sendiri
```bash
node -e "import('./js/tema-format.js').then(m => { const r = m.validateTema(require('fs').readFileSync(process.argv[1], 'utf8')); console.log(r.ok ? 'sah' : r.errors, r.warnings); })" tema/t-contoh.json
```

## Yang terjadi di aplikasi
- Tema dari tempelan dan Drive disimpan di progres Berta (`fromodyssey.v1` → `tema`), ikut cadangan dan sinkron Drive.
- Tema dari repo dimuat sebagai berkas statis setiap kali Belajar dibuka.
- Tema dengan id sama: `rev` tertinggi yang dipakai. "Hapus tema" hanya menyembunyikannya; kemajuan tetap ada, dan
  revisi yang lebih baru boleh muncul lagi.
- "Langkah berikutnya" di beranda memprioritaskan tema dari Claude (yang terbaru dulu), lalu pulau bawaan.
