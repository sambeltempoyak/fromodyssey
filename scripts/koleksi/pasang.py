"""Pasang gambar Koleksi: guntingan foto → assets/koleksi/{ikan,buah}/<id>.png dan js/koleksi-data.js.

  python3 scripts/koleksi/pasang.py <folder guntingan>          pasang semuanya
  python3 scripts/koleksi/pasang.py <folder guntingan> botia    pasang satu saja (js/koleksi-data.js selalu ditulis ulang)
  python3 scripts/koleksi/pasang.py -                           tulis ulang js/koleksi-data.js saja (misalnya sesudah mengubah urutan)

Isinya di daftar.py, kredit fotonya di sumber.json. Cara membuat guntingannya: BACA-AKU.md.
"""
import json, sys
from pathlib import Path
import numpy as np

sys.dont_write_bytecode = True
SINI = Path(__file__).resolve().parent; AKAR = SINI.parent.parent; sys.path.insert(0, str(SINI))
from daftar import IKAN, BUAH  # noqa: E402

SISI = 360                                                              # sisi terpanjang, piksel
HAPUS = {'durian': (.70, 0, 1, .24), 'lobi-lobi': (0, 0, 1, .24)}       # kotak yang dihapus (jari tangan, daun kabur), pecahan lebar/tinggi
PUCAT = {'jambu-bol'}                                                   # pantulan pucat di tepinya dibuang
PADAT = {'kepel'}                                                       # isinya ikut tembus pandang di guntingannya: dipadatkan, tepinya tetap lembut
# buah yang terpotong lurus karena fotonya habis di situ: tepinya dibulatkan. Tiap lengkung = (tengah x, y, jari-jari mendatar x, y, jari-jari ke tepinya x, y, dari, sampai derajat),
# dalam piksel gambar jadinya. Yang dibuang: semua di atas (atau di bawah) lengkungnya; kalau jari-jari mendatarnya negatif, hanya sudutnya
BULAT = {
    'bambangan': [(164, 180, 164, 0, 0, -180, 0, 180), (185, 180, -185, 0, 0, 165, 0, 90)],
    'kecapi': [(180, 185, 180, 0, 0, 108, 0, 180)],
    'kasturi': [(174, 65, 151, 27, -20, -59, 0, 180)],
    'kepel': [(205, 80, -53, 0, 0, -80, 90, 180)],
    'lobi-lobi': [(66, 17, 53, 0, 0, -17, 0, 180), (147, 52, 52, 0, 0, -48, 33, 130), (228, 48, 45, 0, 0, -48, 0, 149)],
    'pandan-beguin': [(107, 40, 67, 0, 0, -40, 0, 180)],
}
KULIT = {'kecapi': (166, 98, 46)}                                       # buah yang terbelah: tepi barunya diberi warna kulit, bukan sekadar digelapkan


def baca(teks, jenis):
    isi = []
    for baris in filter(str.strip, teks.strip().splitlines()):
        i, nama, latin, asal, e, status, berkas, hadap, cat = (x.strip() for x in baris.split('|'))
        assert e in 'EA' and hadap in 'LR', baris
        isi.append(dict(jenis=jenis, id=i, nama=nama, latin=latin, asal=asal, endemik=e == 'E', status='' if status == '-' else status, berkas=berkas, balik=hadap == 'L', cat=cat))
    return isi


def bulatkan(a, id, k=1):
    """Tepi yang terpotong lurus jadi lengkung, dengan bayangan tipis di sepanjang tepi barunya. a (RGBA) diubah di tempat. k: berapa kali lebih besar daripada gambar 360 px-nya."""
    from PIL import Image, ImageDraw
    from scipy import ndimage as nd
    h, w = a.shape[:2]; m = Image.new('L', (w * 4, h * 4)); d = ImageDraw.Draw(m)
    for cx, cy, ax, ay, vx, vy, dari, ke in ([v * k for v in q[:6]] + list(q[6:]) for q in BULAT[id]):
        T = np.radians(np.linspace(dari, ke, 90)); L = [(cx + ax * np.cos(t) + vx * np.sin(t), cy + ay * np.cos(t) + vy * np.sin(t)) for t in T]
        luar = [(x, y + 6 * vy) for x, y in (L[-1], L[0])] if ax > 0 else [(cx + 4 * (x - cx), cy + 4 * (y - cy)) for x, y in reversed(L)]
        d.polygon([(x * 4, y * 4) for x, y in L + luar], fill=255)
    buang = np.asarray(m.resize((w, h), Image.BOX)) / 255.; dekat = np.exp(-nd.distance_transform_edt(buang < .5) / (7. * k))[..., None]; warna = a[..., :3].astype(float)
    warna = warna + (np.array(KULIT[id]) - warna) * np.minimum(1, dekat * 1.3) if id in KULIT else warna * (1 - .38 * dekat)
    a[..., :3] = warna.round(); a[..., 3] = (a[..., 3] * (1 - buang)).round()


def olah(x, folder, sisi=SISI):
    """Guntingan yang sudah menghadap kanan, dipangkas, dan dirapikan tepinya; sisi terpanjangnya paling besar `sisi` px → RGBA. Dipakai juga oleh lukis.py."""
    from PIL import Image, ImageOps
    from scipy import ndimage as nd
    im = Image.open(folder / f"{x['berkas']}.png").convert('RGBA')
    if x['balik']: im = ImageOps.mirror(im)
    if HAPUS.get(x['id']):
        a, b, c, d = HAPUS[x['id']]; w, h = im.size; im.paste((0, 0, 0, 0), (int(a * w), int(b * h), int(c * w), int(d * h)))
    alfa = np.asarray(im.getchannel('A')); ys, xs = np.where(alfa > 24); im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    asli = max(im.size); im.thumbnail((sisi, sisi), Image.LANCZOS)
    if max(im.size) < SISI * .7: f = SISI * .7 / max(im.size); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    a = np.array(im); k = max(im.size) / min(SISI, max(SISI * .7, asli))
    if x['id'] in PUCAT: c = a[..., :3].astype(float); jenuh = (c.max(-1) - c.min(-1)) / (c.max(-1) + 1); isi = nd.gaussian_filter(nd.binary_fill_holes(nd.binary_opening(jenuh > .45, iterations=round(4 * k))).astype(float), 1.2 * k); a[..., 3] = np.minimum(a[..., 3], isi * 255)
    if x['id'] in PADAT: a[..., 3] = np.clip((a[..., 3].astype(float) - 30) * 255 / 90, 0, 255).round()
    if x['id'] in BULAT: bulatkan(a, x['id'], k)
    a[a[..., 3] < 6] = 0      # warna di balik piksel yang tembus dibuat nol
    return a


def pasang(x, folder):
    """Foto di kartu dan di permainannya: 360 px, dipadatkan ke 256 warna (tepi lembutnya ikut)."""
    from PIL import Image
    a = olah(x, folder)
    o = AKAR / 'assets/koleksi' / x['jenis'] / f"{x['id']}.png"; o.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(a, 'RGBA').quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(o, optimize=True)
    return o.stat().st_size


def tulis(ikan, buah):
    sumber = json.loads((SINI / 'sumber.json').read_text('utf-8')); q = lambda s: json.dumps(s, ensure_ascii=False)
    def baris(x):
        k = sumber[x['berkas']]
        return f"  {{ id: {q(x['id'])}, nama: {q(x['nama'])}, latin: {q(x['latin'])}, asal: {q(x['asal'])}, endemik: {'true' if x['endemik'] else 'false'}, status: {q(x['status'])}, cat: {q(x['cat'])}, foto: {q(k['foto'])}, lisensi: {q(k['lisensi'])}, url: {q(k['url'])} }},"
    (AKAR / 'js/koleksi-data.js').write_text('\n'.join([
        '// DIBUAT OLEH scripts/koleksi/pasang.py dari scripts/koleksi/daftar.py. Ubah di sana, bukan di sini.',
        '// Urut dari yang paling umum dan sederhana ke yang paling langka dan indah. endemik: true = di alam hanya ada di Indonesia.',
        'export const IKAN = [', *map(baris, ikan), '];', 'export const BUAH = [', *map(baris, buah), '];', '']), 'utf-8')


if __name__ == '__main__':
    ikan, buah = baca(IKAN, 'ikan'), baca(BUAH, 'buah'); semua = ikan + buah
    assert len({(x['jenis'], x['id']) for x in semua}) == len(semua), 'id kembar'
    tulis(ikan, buah)
    if sys.argv[1] != '-':
        besar = [pasang(x, Path(sys.argv[1])) for x in semua if len(sys.argv) < 3 or x['id'] in sys.argv[2:]]
        print(len(besar), 'gambar,', sum(besar) // 1024, 'KB, terbesar', max(besar) // 1024, 'KB')
    print(len(ikan), 'ikan,', len(buah), 'buah; endemik', sum(x['endemik'] for x in ikan), 'dan', sum(x['endemik'] for x in buah))
