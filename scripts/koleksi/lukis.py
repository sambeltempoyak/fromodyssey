"""Foto Koleksi jadi rupa lukis untuk rumah kaca dan akuariumnya (sejak 1.41): assets/koleksi/lukis/{ikan,buah}/<id>.webp dan js/kaca/foto.js.

  python3 scripts/koleksi/lukis.py <folder guntingan> [id …]      perlu numpy, scipy, pillow, opencv-contrib-python; seratus gambar sekitar setengah menit

Fotonya datang dari seratus kamera: ada yang keruh, ada yang silau, latarnya dulu berbeda-beda. Supaya tampak satu keluarga dengan pot dan daunnya:
butiran dan pantulan kecil dihaluskan, bentuk besarnya tetap; terangnya didekatkan satu sama lain; lalu diberi satu arah cahaya (kiri atas), garis terang tipis di
sisi yang terang, dan garis gelap tipis di sekelilingnya. Warna dan coraknya tetap dari fotonya. Foto aslinya tetap tampil di kartu, dan kreditnya menyebut pengolahan ini.
Ikan diluruskan dulu badannya, supaya di akuarium ia berenang mendatar; kemiringan aslinya dicatat untuk kartunya."""
import json, math, os, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np

sys.dont_write_bytecode = True
SINI = Path(__file__).resolve().parent; AKAR = SINI.parent.parent; sys.path.insert(0, str(SINI))
from daftar import IKAN, BUAH  # noqa: E402
from pasang import baca, olah  # noqa: E402

JADI = {'ikan': 320, 'buah': 224}      # sisi terpanjang gambar jadinya: setajam layar ponsel, tidak lebih


def miring(x):
    """kemiringan badan ikannya dalam derajat: sumbu panjang siluet foto 360 px-nya"""
    from PIL import Image
    y, x_ = np.nonzero(np.asarray(Image.open(AKAR / 'assets/koleksi/ikan' / f"{x['id']}.png").convert('RGBA').getchannel('A')) > 90)
    c = np.cov(np.stack([x_, y])); m = .5 * math.degrees(math.atan2(2 * c[0, 1], c[0, 0] - c[1, 1])); return round(m, 1) if 3.5 < abs(m) < 55 else 0


def ke_luar(c, m):
    """warna tepinya diteruskan ke luar, supaya penghalusannya tidak menarik hitam dari latar kosongnya"""
    from scipy import ndimage as nd
    kuat = m > .92
    if kuat.sum() < 20: kuat = m > .5
    i = nd.distance_transform_edt(~kuat, return_distances=False, return_indices=True); return c[i[0], i[1]]


def lukis(a, sisi, jenis):
    """a: RGBA uint8 → RGBA uint8 bersisi terpanjang `sisi`"""
    import cv2
    from scipy import ndimage as nd
    a = a[..., [2, 1, 0, 3]].astype(np.float32) / 255; c, m = a[..., :3], a[..., 3]; h, w = m.shape; pad = 10; k = (sisi * 2 - 2 * pad) / max(h, w); W, H = round(w * k), round(h * k)      # dikerjakan dua kali lebih besar
    pm = cv2.resize(np.dstack([c * m[..., None], m]), (W, H), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); m = np.clip(pm[..., 3], 0, 1); c = np.clip(pm[..., :3] / np.maximum(m, .004)[..., None], 0, 1)
    c = np.pad(c, ((pad, pad), (pad, pad), (0, 0))); m = np.pad(m, pad); c = ke_luar(c, m).astype(np.float32)
    # sapuan: butiran kecil hilang, bentuk besar tetap
    r = cv2.ximgproc.rollingGuidanceFilter((c * 255).astype(np.uint8), d=-1, sigmaColor=26, sigmaSpace=5. * sisi / 300, numOfIter=4); r = cv2.ximgproc.anisotropicDiffusion(r, .12, 14, 6).astype(np.float32) / 255; c = r * .80 + c * .20
    # nada: yang gelap diangkat, yang silau diturunkan, yang pucat sedikit dijenuhkan
    lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB); L = lab[..., 0]; tengah = float(np.median(L[m > .6])); g = np.log(np.clip(tengah, 46, 66) / 100) / np.log(np.clip(tengah, 8, 96) / 100); g = 1 + (g - 1) * .62
    L = 100 * np.power(np.clip(L / 100, .001, 1), g); L = np.where(L > 88, 88 + (L - 88) * .55, L); jenuh = 1 + .20 * np.exp(-(np.hypot(lab[..., 1], lab[..., 2]) / 60) ** 2); lab[..., 1] *= jenuh; lab[..., 2] *= jenuh
    # ruang: cahaya dari kiri atas, dihitung dari bentuk luarnya
    d = nd.distance_transform_edt(m > .5); R = np.clip(d.max(), 12, 70); z = np.sqrt(1 - (1 - np.clip(d / R, 0, 1)) ** 2); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), R * .16); gy, gx = np.gradient(z * R * .9); n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array([-.45, -.68, .58]); l /= np.linalg.norm(l); lab[..., 0] = np.clip(L + (9 if jenis == 'buah' else 6) * np.clip((n @ l - .58) / .42, -1.4, 1), 0, 100); c = np.clip(cv2.cvtColor(lab.astype(np.float32), cv2.COLOR_LAB2BGR), 0, 1)
    # tepi: garis cahaya tipis di sisi terang, garis gelap tipis di sekelilingnya
    ka = np.clip(n[..., 0] * -.55 + n[..., 1] * -.83, 0, 1); c = c + (1 - c) * (np.exp(-(np.maximum(d - 2.2, 0) / 2.6) ** 2) * (m > .5) * ka * (.42 if jenis == 'buah' else .30))[..., None]
    c = c * (1 - .45 * (np.exp(-(d / 2.4) ** 2) * (m > .5))[..., None] * (1 - ka[..., None] * .8)); luar = cv2.GaussianBlur(np.clip(1 - (nd.distance_transform_edt(m <= .5) - .5) / 2.6, 0, 1).astype(np.float32), (0, 0), .9)
    A = np.maximum(m, luar * .62); M = np.clip(m / np.maximum(A, 1e-3), 0, 1)[..., None]; o = np.dstack([(c * M + ke_luar(c, m) * .30 * (1 - M)) * A[..., None], A]).astype(np.float32)
    o = cv2.resize(o, (o.shape[1] // 2, o.shape[0] // 2), interpolation=cv2.INTER_AREA); A = np.clip(o[..., 3], 0, 1); o[..., :3] = np.clip(o[..., :3] / np.maximum(A, .004)[..., None], 0, 1); return (o[..., [2, 1, 0, 3]] * 255 + .5).clip(0, 255).astype(np.uint8)


def satu(kerja):
    import cv2
    from PIL import Image
    x, folder = kerja; cv2.setNumThreads(1); j = x['jenis']; a = olah(x, Path(folder), 640); m = 0
    if j == 'ikan':
        m = miring(x); p = a.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; r = np.asarray(Image.fromarray((p + .5).astype(np.uint8), 'RGBA').rotate(m, expand=True, resample=Image.BICUBIC), np.float32)      # diputar sesudah dikalikan alfanya
        r = np.concatenate([np.clip(r[..., :3] / np.maximum(r[..., 3:], 1) * 255, 0, 255), r[..., 3:]], -1).astype(np.uint8); y, z = np.nonzero(r[..., 3] > 40); a = r[y.min():y.max() + 1, z.min():z.max() + 1]
    im = Image.fromarray(lukis(a, JADI[j], j), 'RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox())
    o = AKAR / 'assets/koleksi/lukis' / j / f"{x['id']}.webp"; o.parent.mkdir(parents=True, exist_ok=True); im.save(o, quality=88, method=6, alpha_quality=92); return o.stat().st_size


if __name__ == '__main__':
    from PIL import Image
    ikan, buah = baca(IKAN, 'ikan'), baca(BUAH, 'buah'); kerja = [(x, sys.argv[1]) for x in ikan + buah if len(sys.argv) < 3 or x['id'] in sys.argv[2:]]
    with Pool(os.cpu_count()) as P: besar = P.map(satu, kerja, 4)
    F = {j: {x['id']: [*Image.open(AKAR / 'assets/koleksi/lukis' / j / f"{x['id']}.webp").size, *([miring(x)] if j == 'ikan' else [])] for x in isi} for j, isi in (('ikan', ikan), ('buah', buah))}
    (AKAR / 'js/kaca/foto.js').write_text('// DIBUAT OLEH scripts/koleksi/lukis.py. Ubah di sana, bukan di sini.\n// gambar lukisnya di assets/koleksi/lukis/: [lebar, tinggi] dalam px; ikan juga kemiringan badan di foto aslinya, dalam derajat (di gambar lukisnya sudah diluruskan)\nexport const FOTO = ' + json.dumps(F, separators=(',', ':')) + ';\n', 'utf-8')
    print(len(besar), 'gambar,', sum(besar) // 1024, 'KB, terbesar', max(besar) // 1024, 'KB')
