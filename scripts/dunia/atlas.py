"""Satukan gambar rumah kaca dan akuarium (kaca.py) jadi sedikit tekstur kecil, dan tulis peta letaknya untuk js/kaca/ (sejak 1.37).

    python3 scripts/dunia/atlas.py <folder hasil kaca.py>

  assets/dunia/kaca/rumah.webp   dinding kaca, meja, hutan di luar, kanopi, pot, tanaman gantung, lentera, papan di atas akuarium
  assets/dunia/kaca/air.webp     pasir, batu, kayu, tumbuhan air, serasah
  assets/dunia/kaca/tn-*.webp    satu berkas per bentuk tanaman: lapis belakang dan daun depannya. Hanya dimuat kalau tanamannya dekat ke layar
  js/kaca/peta.js                letak tiap potongan [x, y, lebar, tinggi, asal-x, asal-y] dalam px atlas, plus ukuran dan kemiringan foto ikan dan buah

Yang di TILE menyambung ke kiri dan kanan, jadi tepinya disalin dari sisi seberangnya supaya sambungannya tidak bergaris."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
SINI = os.path.dirname(os.path.abspath(__file__)); AKAR = os.path.join(SINI, '..', '..'); TUJU = os.path.join(AKAR, 'assets', 'dunia', 'kaca')
TILE = {'dinding', 'meja_a', 'meja_b', 'rimba', 'atas', 'pasir', 'dek'}
# nama: px per satuan di atlas (1 satuan = 100 px di layar laptop)
RUMAH = dict(dinding=138, meja_a=150, meja_b=150, rimba=62, atas=130, gantung_pakis=150, gantung_kantong=150, gantung_anggrek=165, gantung_sulur=140, lentera=170, dek=160, pot_a=200, pot_b=200, pot_c=200, tunas=190)
AIR = dict(pasir=165, serasah=165, batu_a=140, batu_b=150, batu_c=150, kayu_a=145, kayu_b=145, akar_atas=130, rumput_air=140, daun_air=150, daun_merah=150, batang_air=145, otelia=145, pakis_air=150, teratai=130, siput=170, udang=180)
BENTUK = 'rimbun mangga sirip palem pandan jahe talas bangkai perdu besar'.split(); PX_TANAMAN = 190
SELA = 3

def dek(px, tinggi=.57):
    """Papan tempat mereka berdiri: satu bilah dari kayu.webp, ujungnya dibaurkan supaya menyambung, tepi atasnya terang dan bawahnya gelap. Alasnya di sudut kiri atas."""
    a = np.asarray(Image.open(f'{AKAR}/assets/dunia/kayu.webp').convert('RGB').crop((0, 6, 1200, 134)), np.float32); n = a.shape[1]; b = 200
    u = np.linspace(0, 1, b)[None, :, None]; a = np.concatenate([a[:, :b] * u + a[:, n - b:] * (1 - u), a[:, b:n - b]], 1)
    h = round(tinggi * px); im = Image.fromarray(a.astype(np.uint8)).resize((round(4.0 * px), h), Image.LANCZOS); a = np.asarray(im, np.float32); y = (np.arange(h) + .5)[:, None, None] / px
    a = a + (np.array([255, 236, 196], np.float32) - a) * (.62 * np.clip(1 - y / .06, 0, 1)); a = a * (1 - .30 * np.clip((y - .36) / .16, 0, 1)); a = np.where(y > tinggi - .05, np.array([70, 40, 14], np.float32), a)
    return Image.fromarray(np.dstack([np.clip(a, 0, 255), np.full(a.shape[:2], 255.)]).astype(np.uint8), 'RGBA'), im.width / 2, 0

def lepas_tepi(im):
    """Buang daun yang terpotong sisi kiri atau kanan gambarnya: serasah hanya ada di rawa, jadi ujungnya tampak dan tidak boleh lurus seperti digunting."""
    a = np.asarray(im).copy(); buang = np.zeros(a.shape[:2], bool); isi = a[..., 3] > 6; tumpuk = [(y, x) for x in (0, im.width - 1) for y in np.nonzero(isi[:, x])[0]]
    while tumpuk:
        y, x = tumpuk.pop()
        if 0 <= y < isi.shape[0] and 0 <= x < isi.shape[1] and isi[y, x] and not buang[y, x]: buang[y, x] = True; tumpuk += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    a[buang] = 0; return Image.fromarray(a, 'RGBA'), buang.sum() / max(1, isi.sum())

def ambil(folder, n, px):
    """gambar yang sudah dipotong ke isinya dan dikecilkan → (gambar, asal-x, asal-y)"""
    if n == 'dek': return dek(px)
    im = Image.open(f'{folder}/{n}.png').convert('RGBA'); d = json.load(open(f'{folder}/{n}.json')); s = px / d['px']
    a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0); x0, y0, x1, y1 = a.getbbox()
    if n in TILE: x0, x1 = 0, im.width
    im = im.crop((x0, y0, x1, y1)); w, h = max(1, round(im.width * s)), max(1, round(im.height * s)); sx, sy = w / im.width, h / im.height
    p = np.asarray(im, np.float32); q = p.copy(); q[..., :3] *= p[..., 3:] / 255; b = Image.fromarray(np.clip(q + .5, 0, 255).astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)      # dikecilkan sesudah dikalikan alfanya
    q = np.asarray(b, np.float32); al = np.maximum(q[..., 3:], 1); q = np.concatenate([np.clip(q[..., :3] / al * 255, 0, 255), q[..., 3:]], -1); im = Image.fromarray(q.astype(np.uint8), 'RGBA')
    if n == 'serasah': im, k = lepas_tepi(im); print('serasah: dibuang', round(k * 100), '%')
    if n == 'rimba': im = im.filter(ImageFilter.GaussianBlur(.8))      # di balik kaca
    return im, (d['x'] - x0) * sx, (d['y'] - y0) * sy

def susun(isi, lebar):
    """garis langit: tiap gambar, dari yang tertinggi, diletakkan di tempat yang puncaknya paling rendah → (tinggi, {nama: (x, y)})"""
    G = [(0, 0, lebar)]; L = {}; atas = 0      # G: (x, y, lebar) ruas garis langitnya, dari kiri
    for n, im in sorted(isi.items(), key=lambda k: (-k[1].height, -k[1].width)):
        w, h = im.width + 2 * SELA, im.height + 2 * SELA; pilih = None
        for i, (x, _, _) in enumerate(G):
            if x + w > lebar: break
            y = 0
            for a, b, c in G[i:]:
                if a >= x + w: break
                y = max(y, b)
            if pilih is None or y + h < pilih[1] + h: pilih = (x, y)
        x, y = pilih; L[n] = (x + SELA, y + SELA); atas = max(atas, y + h); baru = [(a, b, min(c, x - a)) for a, b, c in G if a < x] + [(x, y + h, w)]
        for a, b, c in G:
            if a + c > x + w: k = max(a, x + w); baru.append((k, b, a + c - k))
        G = [baru[0]]
        for r in baru[1:]:
            if r[1] == G[-1][1]: G[-1] = (G[-1][0], r[1], G[-1][2] + r[2])
            else: G.append(r)
    return atas, L

def satukan(folder, daftar, berkas, lebar):
    """satu atlas selebar kira-kira `lebar` px"""
    G = {n: ambil(folder, n, px) for n, px in daftar.items()}; isi = {n: g[0] for n, g in G.items()}; terlebar = max(im.width for im in isi.values()) + 2 * SELA
    _, lebar = min((susun(isi, l)[0] * l, l) for l in range(max(terlebar, lebar * 3 // 4), lebar * 3 // 2, 4))      # lebar yang paling sedikit sisanya: tiap piksel kosong tetap makan ingatan
    tinggi, L = susun(isi, lebar); tinggi = (tinggi + 3) // 4 * 4
    o = Image.new('RGBA', (lebar, tinggi)); P = {}
    for n, (im, ax, ay) in G.items():
        x, y = L[n]; o.paste(im, (x, y))
        if n in TILE:
            for k in range(1, SELA + 1): o.paste(im.crop((im.width - k, 0, im.width - k + 1, im.height)), (x - k, y)); o.paste(im.crop((k - 1, 0, k, im.height)), (x + im.width + k - 1, y))
        P[n] = [x, y, im.width, im.height, round(ax, 1), round(ay, 1), daftar[n]]
    os.makedirs(TUJU, exist_ok=True); f = f'{TUJU}/{berkas}.webp'; o.save(f, quality=86, method=6, alpha_quality=90); print(berkas, o.size, os.path.getsize(f) // 1024, 'KB', 'isi', round(sum(g[0].width * g[0].height for g in G.values()) / (lebar * tinggi), 2))
    return dict(w=lebar, h=tinggi, isi=P)

def foto(jenis):
    """ukuran foto; untuk ikan juga kemiringan badannya dalam derajat (sumbu panjang siluetnya) dan kotaknya sesudah diluruskan (dari tengah foto), supaya di akuarium ia berenang mendatar"""
    H = {}
    for f in sorted(os.listdir(f'{AKAR}/assets/koleksi/{jenis}')):
        im = Image.open(f'{AKAR}/assets/koleksi/{jenis}/{f}').convert('RGBA'); v = [im.width, im.height]
        if jenis == 'ikan':
            y, x = np.nonzero(np.asarray(im.getchannel('A')) > 90); c = np.cov(np.stack([x, y])); m = .5 * math.degrees(math.atan2(2 * c[0, 1], c[0, 0] - c[1, 1])); m = round(m, 1) if 3.5 < abs(m) < 55 else 0
            r = im.rotate(m, expand=True, resample=Image.BICUBIC); q = r.getchannel('A').point(lambda z: 255 if z > 40 else 0).getbbox(); v += [m, round(q[0] - r.width / 2), round(q[1] - r.height / 2), q[2] - q[0], q[3] - q[1]]
        H[f[:-4]] = v
    return H

if __name__ == '__main__':
    F = sys.argv[1]; A = dict(rumah=satukan(F, RUMAH, 'rumah', 1024), air=satukan(F, AIR, 'air', 1024))
    T = {b: satukan(F, {f'tn_{b}_b': PX_TANAMAN, f'tn_{b}_d': PX_TANAMAN}, 'tn-' + b, 512) for b in BENTUK}
    T = {b: dict(w=t['w'], h=t['h'], b=t['isi'][f'tn_{b}_b'], d=t['isi'][f'tn_{b}_d']) for b, t in T.items()}
    j = lambda x: json.dumps(x, separators=(',', ':'))
    with open(f'{AKAR}/js/kaca/peta.js', 'w') as k:
        k.write('// DIBUAT OLEH scripts/dunia/atlas.py. Ubah di sana, bukan di sini.\n// Tiap potongan: [x, y, lebar, tinggi, asal-x, asal-y, px per satuan] dalam px atlasnya; 1 satuan = 100 px di layar laptop.\n')
        k.write('export const RUMAH = ' + j(A['rumah']) + ';\nexport const AIR = ' + j(A['air']) + ';\n// satu berkas per bentuk tanaman: b = lapis belakang, d = daun di depan buahnya\nexport const TANAMAN = ' + j(T) + ';\n')
        k.write('// foto buah: [lebar, tinggi]; ikan: [lebar, tinggi, kemiringan dalam derajat, lalu kotak ikannya sesudah diluruskan, dari tengah foto: x, y, lebar, tinggi]\nexport const FOTO = ' + j(dict(ikan=foto('ikan'), buah=foto('buah'))) + ';\n')
