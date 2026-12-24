"""Tulis js/dunia-data.js dari letak jalan dan pos yang disimpan pasang.py di folder letak/: python data.py"""
import json, pathlib
DI = pathlib.Path(__file__).resolve().parent; SRC, KE = DI / 'letak', DI.parents[1] / 'js' / 'dunia-data.js'
J = {}
for n in 'akar silsilah lapangan nusantara reruntuhan pluriverse planet kebun sekolah bunyi tema'.split():
    P = json.loads((SRC / f'{n}.json').read_text())['jejak']
    J[n] = [[round(x, 3), round(y, 3)] for x, y in (P[round(i * (len(P) - 1) / 14)] for i in range(15))]
# pulau pertama: jalannya pendek dan melingkar di samping kolam, jadi batunya diregangkan dengan tangan supaya tidak bertumpuk
J['akar'] = [[.086, .607], [.150, .630], [.278, .677], [.412, .647], [.497, .746], [.540, .796]]
K = json.loads((SRC / 'kemah.json').read_text())
baris = ',\n'.join(f"  {n}: {json.dumps(p, separators=(',', ':'))}" for n, p in J.items())
pos = ',\n'.join(f"  {n}: {{ atas: {json.dumps([round(v, 3) for v in o['atas']], separators=(',', ':'))}, kaki: {json.dumps([round(v, 3) for v in o['kaki']], separators=(',', ':'))}" + (f", kotak: {json.dumps([round(v, 4) for v in o['kotak']], separators=(',', ':'))}" if 'kotak' in o else '') + ' }' for n, o in K.items())
s = f'''// Letak benda di gambar-gambar dunia (assets/dunia/), dalam bagian 0..1 dari lebar dan tinggi gambarnya. Ditulis oleh perendernya
// (scripts/dunia/pulau.py dan kemah.py), jadi jangan diubah dengan tangan: render ulang gambarnya kalau letaknya perlu pindah.

/** Pulau tiap unit. Unit yang tidak ada di sini (tema dari Claude) mendapat pulau "tema". */
export const PULAU = {{ u1: 'akar', u2: 'silsilah', u3: 'lapangan', u4: 'nusantara', u5: 'reruntuhan', u6: 'pluriverse', u7: 'planet', u8: 'kebun', u9: 'sekolah', u10: 'bunyi' }};
export const RASIO = 1320 / 1200;      // tinggi : lebar gambar pulau

/** Jalan setapak di tiap pulau, dari kiri ke kanan; batu pijakan pelajaran ditaruh di sepanjangnya. */
export const JEJAK = {{
{baris},
}};

/** Pos di Kemah: `atas` = puncaknya (tempat papan namanya), `kaki` = tempat ia berdiri, `kotak` = letak potongan gambarnya [kiri, atas, lebar, tinggi]. */
export const POS = {{
{pos},
}};
'''
KE.write_text(s, encoding='utf8')
print(list(J), list(K), len(s))
