"""Ubah hasil render jadi berkas aplikasi: python pasang.py <render> <aset> [nama,...]
pulau: <n>-b.webp (1600 px, laptop Retina), <n>.webp (1200 px, HP dan laptop biasa), <n>-k.webp (720 px, penghemat data), <n>-d.webp (peta data, 800 px)
kemah: 1800/1200 px + potongan · ikon: 320 px. Tiap ukuran dipertajam sedikit sesudah dikecilkan.
Letak jalan dan pos (json) ikut disalin ke folder letak/ di sebelah skrip ini, untuk data.py."""
import shutil, sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); mau = sys.argv[3].split(',') if len(sys.argv) > 3 else None
PULAU = 'akar silsilah lapangan nusantara reruntuhan pluriverse planet kebun sekolah bunyi tema'.split()
def rapikan(im):
    """bersihkan debu alfa di tepi, dan isi warna piksel kosong supaya kompresinya bagus"""
    a = np.asarray(im.convert('RGBA')).copy(); A = a[..., 3].astype(np.int16); a[..., 3] = np.where(A < 6, 0, np.where(A > 250, 255, A)); return Image.fromarray(a)
def isi_tepi(im):
    """warna di luar tepi diisi warna terdekat, supaya mempertajam tidak membuat garis terang atau gelap di sekeliling gambarnya"""
    a = im.getchannel('A'); rgb = im.convert('RGB'); dasar = Image.composite(rgb, Image.new('RGB', im.size), a.point(lambda v: 255 if v > 200 else 0))
    for r in (2, 5, 12): m = a.point(lambda v: 255 if v > 200 else 0); k = np.asarray(dasar.filter(ImageFilter.GaussianBlur(r))).astype(np.float32); b = np.asarray(m.filter(ImageFilter.GaussianBlur(r))).astype(np.float32)[..., None] / 255; isi = np.clip(k / np.maximum(b, 1e-3), 0, 255).astype(np.uint8); ada = np.asarray(a)[..., None] > 200; penuh = np.where(ada, np.asarray(dasar), np.where(b > .02, isi, np.asarray(dasar))).astype(np.uint8); dasar = Image.fromarray(penuh); a = Image.fromarray(np.maximum(np.asarray(a), np.where(b[..., 0] > .02, 255, 0).astype(np.uint8)))
    return dasar
def tajam(im, w=None, persen=55, r=.9):
    """kecilkan ke lebar w, lalu pertajam; bentuk tepinya (alfa) tidak ikut dipertajam"""
    w = w or im.width; uk = (w, round(w * im.height / im.width)); al = im.getchannel('A'); c = isi_tepi(im)
    if w != im.width: c, al = c.resize(uk, Image.LANCZOS), al.resize(uk, Image.LANCZOS)
    c = c.filter(ImageFilter.UnsharpMask(r, persen, 2)); c.putalpha(al); return rapikan(c)
def simpan(im, p, q=82): p.parent.mkdir(parents=True, exist_ok=True); im.save(p, 'WEBP', quality=q, alpha_quality=88, method=6); return p.stat().st_size
total = 0
for n in PULAU:
    f = src / f'{n}.png'
    if (mau and n not in mau) or not f.exists() or not (src / f'{n}-data.png').exists(): continue
    im = rapikan(Image.open(f)); b = [simpan(tajam(im, w), out / 'pulau' / f'{n}{x}.webp', q) for x, w, q in (('-b', 1600, 78), ('', 1200, 78), ('-k', 720, 78))]
    d = Image.open(src / f'{n}-data.png').convert('RGB'); b.append(simpan(d.resize((800, round(800 * d.height / d.width)), Image.LANCZOS), out / 'pulau' / f'{n}-d.webp', 72)); total += sum(b); print(n, [round(x / 1000) for x in b], 'KB', flush=True)
IKON = 'belajar rimba kemah peluang peta baca berkas catatan air tema aku main ngobrol'.split(); BATU = 'pijak_buka pijak_selesai pijak_kini pijak_kunci loncat_a loncat_b loncat_c'.split()
for n in IKON + BATU:
    f = src / 'ikon' / f'{n}.png'
    if (mau and n not in mau) or not f.exists(): continue
    im = rapikan(Image.open(f))
    total += simpan(im, out / 'ikon' / f'{n}.webp', 86)
for n in ('papan', 'rumput'):
    f = src / 'ikon' / f'{n}.png'
    if (mau and n not in mau) or not f.exists(): continue
    im = rapikan(Image.open(f)); b = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop(b if n == 'papan' else (0, b[1], im.width, b[3])); print(n, im.size); total += simpan(im, out / f'{n}.webp', 84)
f = src / 'ikon' / 'kayu.png'
if (not mau or 'kayu' in mau) and f.exists(): a = Image.open(f).convert('RGBA'); im = Image.new('RGBA', a.size, '#6B4318'); im.alpha_composite(a); im = im.convert('RGB'); print('kayu', im.size); im.save(out / 'kayu.webp', 'WEBP', quality=78, method=6); total += (out / 'kayu.webp').stat().st_size
if (not mau or 'kemah' in mau) and (src / 'kemah.png').exists():
    im = rapikan(Image.open(src / 'kemah.png')); total += simpan(tajam(im), out / 'kemah.webp', 78); total += simpan(tajam(im, 1200), out / 'kemah-k.webp', 78); d = Image.open(src / 'kemah-data.png').convert('RGB'); total += simpan(d.resize((800, round(800 * d.height / d.width)), Image.LANCZOS), out / 'kemah-d.webp', 72)
    for n in 'peluang peta baca berkas'.split():
        if (src / f'kemah-{n}.png').exists(): total += simpan(tajam(rapikan(Image.open(src / f'kemah-{n}.png'))), out / 'kemah' / f'{n}.webp', 84)
letak = pathlib.Path(__file__).resolve().parent / 'letak'; letak.mkdir(exist_ok=True)
for n in PULAU + ['kemah']:
    if (not mau or n in mau) and (src / f'{n}.json').exists(): shutil.copyfile(src / f'{n}.json', letak / f'{n}.json')
print(f'{total / 1e6:.2f} MB')
