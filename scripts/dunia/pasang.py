"""Ubah hasil render jadi berkas aplikasi: python pasang.py <render> <aset> [nama,...]
pulau: <n>.webp (1200 px), <n>-k.webp (720 px, HP), <n>-d.webp (peta data, 600 px) · kemah: 1800/1000 px + potongan · ikon: 320 px
Letak jalan dan pos (json) ikut disalin ke folder letak/ di sebelah skrip ini, untuk data.py."""
import shutil, sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); mau = sys.argv[3].split(',') if len(sys.argv) > 3 else None
PULAU = 'akar silsilah lapangan nusantara reruntuhan pluriverse planet kebun sekolah bunyi tema'.split()
def rapikan(im):
    """bersihkan debu alfa di tepi, dan isi warna piksel kosong supaya kompresinya bagus"""
    a = np.asarray(im.convert('RGBA')).copy(); A = a[..., 3].astype(np.int16); a[..., 3] = np.where(A < 6, 0, np.where(A > 250, 255, A)); return Image.fromarray(a)
def simpan(im, p, q=82): p.parent.mkdir(parents=True, exist_ok=True); im.save(p, 'WEBP', quality=q, alpha_quality=88, method=6); return p.stat().st_size
total = 0
for n in PULAU:
    f = src / f'{n}.png'
    if (mau and n not in mau) or not f.exists() or not (src / f'{n}-data.png').exists(): continue
    im = rapikan(Image.open(f)); total += simpan(im, out / 'pulau' / f'{n}.webp', 80); total += simpan(im.resize((720, round(720 * im.height / im.width)), Image.LANCZOS), out / 'pulau' / f'{n}-k.webp', 80)
    d = Image.open(src / f'{n}-data.png').convert('RGB'); total += simpan(d.resize((600, round(600 * d.height / d.width)), Image.LANCZOS), out / 'pulau' / f'{n}-d.webp', 72)
IKON = 'belajar rimba kemah peluang peta baca berkas catatan air tema aku'.split(); BATU = 'pijak_buka pijak_selesai pijak_kini pijak_kunci loncat_a loncat_b loncat_c'.split()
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
    im = rapikan(Image.open(src / 'kemah.png')); total += simpan(im, out / 'kemah.webp', 80); total += simpan(im.resize((1000, round(1000 * im.height / im.width)), Image.LANCZOS), out / 'kemah-k.webp', 80); d = Image.open(src / 'kemah-data.png').convert('RGB'); total += simpan(d.resize((800, round(800 * d.height / d.width)), Image.LANCZOS), out / 'kemah-d.webp', 72)
    for n in 'peluang peta baca berkas'.split():
        if (src / f'kemah-{n}.png').exists(): total += simpan(rapikan(Image.open(src / f'kemah-{n}.png')), out / 'kemah' / f'{n}.webp', 84)
letak = pathlib.Path(__file__).resolve().parent / 'letak'; letak.mkdir(exist_ok=True)
for n in PULAU + ['kemah']:
    if (not mau or n in mau) and (src / f'{n}.json').exists(): shutil.copyfile(src / f'{n}.json', letak / f'{n}.json')
print(f'{total / 1e6:.2f} MB')
