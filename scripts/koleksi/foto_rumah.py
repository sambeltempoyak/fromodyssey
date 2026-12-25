"""Foto pohon (50 buah) dan foto rumah air (28 tempat) untuk kartu Koleksi.

pakai:  python3 scripts/koleksi/foto_rumah.py <folder unduhan> [kunci …]

Membaca scripts/koleksi/foto_rumah.tsv:  jenis, kunci, sumber, potong, pembuat, lisensi, keterangan
  sumber   inat:<id foto>.<akhiran>   (iNaturalist, bucket data terbuka)
           commons:<nama berkas>      (Wikimedia Commons)
  potong   x0,y0,x1,y1 dalam pecahan 0..1 dari foto aslinya. Yang dibuang: wajah orang, cap tanggal, lapangan parkir.
Menulis assets/koleksi/pohon/<kunci>.webp dan assets/koleksi/habitat/<kunci>.webp (sisi panjang 820 px).
Fotonya hanya dipotong dan dikecilkan; warnanya tidak diubah. Unduhan disimpan di <folder unduhan>, bukan di repo.
"""
import csv, os, sys, time, urllib.parse, urllib.request
from io import BytesIO
from PIL import Image, ImageCms, ImageOps

SINI = os.path.dirname(os.path.abspath(__file__))
AKAR = os.path.dirname(os.path.dirname(SINI))
TUJUAN = {'pohon': 'assets/koleksi/pohon', 'habitat': 'assets/koleksi/habitat'}
SISI, MUTU = 820, 64
KEPALA = {'User-Agent': 'photo-lookup/1.0 (educational)'}


def baca():
    with open(os.path.join(SINI, 'foto_rumah.tsv'), encoding='utf8') as f:
        return [b for b in csv.DictReader(f, delimiter='\t')]


def alamat(sumber):
    """Halaman yang bisa dibuka orang."""
    asal, nama = sumber.split(':', 1)
    if asal == 'inat':
        return 'https://www.inaturalist.org/photos/' + nama.split('.')[0]
    return 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(nama.replace(' ', '_'), safe="(),.-_'")


def ambil(sumber, folder):
    asal, nama = sumber.split(':', 1)
    simpan = os.path.join(folder, asal + '_' + nama.replace('/', '_'))
    if not (os.path.exists(simpan) and os.path.getsize(simpan) > 3000):
        if asal == 'inat':
            idf, akhir = nama.split('.')
            calon = [f'https://inaturalist-open-data.s3.amazonaws.com/photos/{idf}/original.{akhir}'] * 5
        else:      # yang aslinya lebih kecil dari 1280 px ditolak: minta yang lebih kecil
            calon = ['https://commons.wikimedia.org/w/thumb.php?' + urllib.parse.urlencode({'f': nama, 'w': w}) for w in (1280, 1280, 1024, 800, 640)]
        for k, u in enumerate(calon):
            try:
                b = urllib.request.urlopen(urllib.request.Request(u, headers=KEPALA), timeout=60).read()
                open(simpan, 'wb').write(b)
                break
            except Exception:
                if k == 4:
                    raise
                time.sleep(2 * (k + 1))
    return simpan


def buka(berkas):
    im = Image.open(berkas)
    icc = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(BytesIO(icc)), ImageCms.createProfile('sRGB'), outputMode='RGB')
        except Exception:
            pass
    return im.convert('RGB')


def main():
    folder, pilih = sys.argv[1], set(sys.argv[2:])
    os.makedirs(folder, exist_ok=True)
    jumlah = berat = 0
    for b in baca():
        if pilih and b['kunci'] not in pilih:
            continue
        im = buka(ambil(b['sumber'], folder))
        w, h = im.size
        x0, y0, x1, y1 = (float(v) for v in b['potong'].split(','))
        im = im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)))
        k = min(1, SISI / max(im.size))
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        keluar = os.path.join(AKAR, TUJUAN[b['jenis']], b['kunci'] + '.webp')
        os.makedirs(os.path.dirname(keluar), exist_ok=True)
        im.save(keluar, quality=MUTU, method=6)
        jumlah += 1
        berat += os.path.getsize(keluar)
        print(f"{b['jenis']:8} {b['kunci']:18} {im.width}x{im.height} {im.width / im.height:.2f} {os.path.getsize(keluar) // 1024} KB")
    print(jumlah, 'foto,', berat // 1024, 'KB')


if __name__ == '__main__':
    main()
