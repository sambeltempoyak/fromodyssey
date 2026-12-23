"""Membuat isi awal ingatan sebagai .xlsx (lihat buat_ingatan_xlsx.mjs). Tidak berisi data Berta."""
import json
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

LEBAR = {'Kalimat': 80, 'Aturan': 90, 'Teks': 80, 'Jawaban': 80, 'Isi': 70, 'Pertanyaan': 50, 'Ringkas': 40, 'Berkas cadangan': 40, 'Catatan': 30, 'Pelajaran': 32, 'Topik': 28}
PANDUAN = [
    ('Ingatan Ngunguk & Cegu', ''),
    ('', 'Satu tempat untuk suara, aturan, dan ingatan mereka di fromodyssey.'),
    ('BISA KAMU UBAH', 'Aplikasi membaca tab-tab ini. Perubahan sampai ke aplikasi dalam kira-kira 10 sampai 20 menit.'),
    ('Dialog Ngunguk, Dialog Cegu', 'Kalimat pendek mereka di pojok layar. "Kapan" adalah saat kalimat itu muncul, misalnya greet.pagi atau teach.l_wrong. Tambah baris baru dengan "Kapan" yang sudah ada.'),
    ('Fakta', 'Fakta kecil yang mereka ceritakan. Cek sumbernya dulu sebelum menambah.'),
    ('Aturan balasan', 'Kepribadian, karakter, cara bicara, dan batasan saat mereka membalas obrolan. Satu baris satu aturan, dibaca dari atas ke bawah.'),
    ('Kolom Aktif', '"ya" atau kosong: dipakai. "usulan": belum dipakai, menunggu dibaca. "tidak": disimpan saja.'),
    ('Kata dalam kurung kurawal', '{call}, {title}, {days}, {newCount}, {year}, {n}, {score} diganti otomatis. Biarkan tulisannya persis begitu.'),
    ('UNTUK DIBACA SAJA', 'Ditulis oleh aplikasi. Mengubahnya di sini tidak mengubah progres Berta.'),
    ('Esai Berta', 'Jawaban refleksi di Belajar. Kalau ia mengubah jawabannya, versi lama tetap ada.'),
    ('Obrolan', 'Obrolan dengan mereka, termasuk jawaban mereka dan diskusi esai. Satu baris satu gelembung.'),
    ('Kenangan', 'Yang benar-benar mereka ingat sekarang.'),
    ('Pelajaran, Cadangan harian', 'Progres belajar dan catatan cadangan per hari. Cadangan aslinya di 99 Sistem/cadangan.'),
    ('RAHASIA', 'Ada di berkas lain (folder rahasia), supaya tidak ikut terbaca saat berkas ini dibuka oleh Claude atau Gemini. Hanya dipakai kalau Berta mengizinkan.'),
    ('Nama tab dan judul kolom', 'Jangan diganti, aplikasi mencarinya dengan nama itu. Urutan kolom dan warna boleh diubah.'),
]
KEPALA = PatternFill('solid', fgColor='DDE8DC')
BUNGKUS = Alignment(wrap_text=True, vertical='top')


def tab(wb, nama, kolom, baris):
    ws = wb.create_sheet(nama)
    ws.append(kolom)
    for r in baris:
        ws.append(r)
    for i, k in enumerate(kolom, 1):
        huruf = get_column_letter(i)
        ws.column_dimensions[huruf].width = LEBAR.get(k, 18)
        for r in range(1, max(len(baris) + 1, 300) + 1):
            c = ws.cell(r, i)
            c.number_format, c.alignment = '@', BUNGKUS
            if c.data_type == 'f':
                c.data_type = 's'
        ws.cell(1, i).font, ws.cell(1, i).fill = Font(bold=True), KEPALA
        if k in ('Aktif', 'Boleh diingat'):
            pilihan = '"ya,usulan,tidak"' if k == 'Aktif' else '"ya,tidak"'
            dv = DataValidation(type='list', formula1=pilihan, allow_blank=True)
            ws.add_data_validation(dv)
            dv.add(f'{huruf}2:{huruf}1000')
    ws.freeze_panes = 'A2'


data = json.load(sys.stdin)
wb = Workbook()
ws = wb.active
ws.title = 'Panduan'
for a, b in PANDUAN:
    ws.append([a, b])
ws.column_dimensions['A'].width, ws.column_dimensions['B'].width = 32, 100
for row in ws.iter_rows():
    row[0].font = Font(bold=True, size=14 if row[0].row == 1 else 11)
    for c in row:
        c.alignment = BUNGKUS
for nama, kolom in data['tab'].items():
    tab(wb, nama, kolom, data['isi'].get(nama, []))
wb.save(sys.argv[1])
wb = Workbook()
wb.remove(wb.active)
for nama, kolom in data['rahasia'].items():
    tab(wb, nama, kolom, [])
wb.save(sys.argv[2])
