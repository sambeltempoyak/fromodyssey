"""kemah.py: dunia Kerja. Satu petak lebar dengan empat tempat: papan (Peluang), meja peta (Peta), ayunan (Baca), peti (Berkas).
python kemah.py <lebar> <sampel> <folder> [potongan]   potongan = tiap tempat dirender sendiri, pas di atas gambar utamanya"""
import sys, json, time
from pulau import *
TEMPAT = {}
class tempat:
    def __init__(s, n): s.n = n
    def __enter__(s): s.a = set(bpy.data.objects)
    def __exit__(s, *e): TEMPAT[s.n] = [o for o in bpy.data.objects if o not in s.a]
def tenda(p_, rz, k=1., warna='#2F8F86'):
    x, y, z = p_; m = M(); L, W, H = .62 * k, .56 * k, .42 * k; ca, sa = math.cos(rz), math.sin(rz)
    D = lambda a, b, c: np.stack([x + ca * a - sa * b, y + sa * a + ca * b, z + c], -1)
    for sg in (-1, 1): kain(m, lambda u, v: tuple(np.moveaxis(D((v - .5) * W * (1 - .0 * u) * 0 + sg * W / 2 * (1 - u) ** .92, (v - .5) * L, H * u - .03 * np.sin(np.pi * u) * np.sin(np.pi * v)), -1, 0)), 20, 20, warna, ('#F3DFA9', lambda u, v: np.abs(u - .10) < .035))
    kain(m, lambda u, v: tuple(np.moveaxis(D((v * 2 - 1) * W / 2 * (1 - u) ** .92, 0 * u + L / 2 * .98, H * u), -1, 0)), 14, 14, '#256F69'); 
    for sg in (-1, 1): kain(m, lambda u, v: tuple(np.moveaxis(D(sg * (W / 2 * (1 - u) ** .92 - v * .13 * (1 - u)), 0 * u - L / 2 - .02 * np.sin(v * 3), H * u), -1, 0)), 14, 10, '#3BA79D')
    m.jadi('tenda', bahan('kain', 'daun', t=.18, tembus=(1.1, 1., .8), ayun=0.)); g = M(); v, f, c = balok((W * .8, L * .8, .03), .3, 3, hexa('#E8A24A')); g.sebar((v, f, c), T(D(0., .02, .02), rz)); tiang(g, D(0., -L / 2, -.02), D(0., -L / 2, H + .03), .010, KAYU2)
    for sg in (-1, 1): tali(g, D(0., -L / 2 * 1.0, H), D(sg * .10, -L * .86, .0), 0, .004)
    g.jadi('isi-tenda', bahan('kertas'))
def bangun():
    J = lengkung(UV([(-1.42, -.10), (-1.02, -.34), (-.44, -.30), (.10, -.52), (.62, -.42), (1.10, -.22), (1.46, -.06)]), 90); c1 = lengkung(UV([(-.44, -.30), (-.36, .10), (-.10, .36)]), 24); J = np.vstack([J, J[::-1], c1]) if False else J
    k1 = dict(sd=sd_sungai(UV([(-1.9, -.86), (-1.05, -.92), (-.50, -1.06), (-.20, -1.8)]), [.12, .14, .17, .20], .05, 6), L=-.03, D=.17, landai=.16); h = lambda x, y: .06 + .22 * sm(.35, 1.5, (-x + y) / 2 ** .5) + .045 * fbm(x * 1.5, y * 1.5, 0., 31) + .012 * fbm(x * 6, y * 6, 0., 32)
    p = Petak(h, [k1], R=1.30, sudut=.30, N=440, jalan=J, lebar_jalan=.12, dasar=-.40); lingkar = lambda x, y: np.hypot(x - uv(-.14, -.06)[0], y - uv(-.14, -.06)[1])
    dj = p.dekat_jalan; p.dekat_jalan = lambda x, y: np.minimum(dj(x, y), np.maximum(0, lingkar(x, y) - .20))                         # tanah terinjak di sekitar unggun
    p.bangun(bahan_tanah(), bahan('air', 'air')); alas(p, .18); batu_sisi(p, 46, s=9, uk=(.06, .12)); rumput(p, 33000, jalan=.10); tebar_batu(p, 60, s=9); dandani(p, None, 3400)
    with tempat('peluang'): x, y = uv(-1.08, .10); papan((x, y, p.z(x, y)), AZ + .16, .66, .42, .26, 2)
    with tempat('peta'): x, y = uv(.56, -.02); meja_peta((x, y, p.z(x, y)), AZ - .18)
    a, b = uv(-.62, .62), uv(.30, .66); za, zb = p.z(*a), p.z(*b); pohon(p, *a, 1.10, .048, 4, (-.03, .0), 7, .40, banir=1.5, tegak=.64); pohon(p, *b, 1.22, .054, 6, (.02, .0), 7, .43, banir=1.5, tegak=.64)
    with tempat('baca'):
        ayunan((*uv(-.56, .58), za + .42), (*uv(.24, .62), zb + .42), warna='#E0703A'); r = M(); x, y = uv(.02, .28); z = p.z(x, y); buku(r, (x, y, z + .02), (.13, .17, .035), AZ + .3, 0, 0, '#1E7F86'); buku(r, (x, y, z + .056), (.12, .16, .030), AZ - .1, 0, 0, '#D8742C'); buku(r, (x + .004, y, z + .088), (.11, .15, .028), AZ + .5, 0, 0, '#5E8C31'); r.jadi('tumpuk', bahan('kertas'))
    with tempat('berkas'): x, y = uv(1.18, .10); peti((x, y, p.z(x, y)), AZ - .22, 1.12, 1.05)
    x, y = uv(1.00, .74); tenda((x, y, p.z(x, y)), AZ - .16, 1.12)
    with tempat('unggun'):
        x, y = uv(-.14, -.06); api((x, y, p.z(x, y)), .092, 1)
        b_ = M()
        for (u, v, l, q) in ((-.46, .02, .30, -1.0), (.17, .06, .30, 1.0)): X = uv(u, v); zz = p.z(*X) + .038; d = np.array([math.cos(AZ + q), math.sin(AZ + q), 0]) * l / 2; tiang(b_, np.array([*X, zz]) - d, np.array([*X, zz]) + d, .042, hexa('#8A6238'), 14, 3)
        b_.jadi('bangku', bahan('kulit'))
    t0, t1 = np.array([*uv(-.55, .56), za + .98]), np.array([*uv(.96, .56), p.z(*uv(.96, .56)) + .84]); m = M(); tali(m, t0, t1, .07, .004); m.jadi('tali', bahan('kain-tali', kasar=.9))
    for i in range(6): t = (i + .7) / 6.4; P = t0 + (t1 - t0) * t - np.array([0, 0, .07 * 4 * t * (1 - t)]); lampion(P - [0, 0, .055], .028, 9., '#FFA63D', P)
    lampion(np.array([*uv(-.80, -.12), p.z(*uv(-.80, -.12)) + .05]), .038); r = M(); x, y = uv(.86, .40); ransel(r, (x, y, p.z(x, y)), AZ + .5, 1.1, '#D8742C'); r.jadi('ransel', bahan('kertas'))
    pohon(p, *uv(-1.34, .56), 1.02, .044, 8, (-.03, 0), 6, .37); pohon(p, *uv(1.44, .54), .98, .042, 9, (.03, 0), 6, .36); pohon(p, *uv(-.96, 1.0), .98, .04, 11, (-.01, 0), 5, .35, **KEC); pohon(p, *uv(-.14, 1.30), 1.06, .042, 13, (0, 0), 6, .36, **KEC); pohon(p, *uv(.66, 1.12), .96, .04, 15, (.01, 0), 5, .34, **KEC); bambu(p, UV([(-1.62, .10), (-1.56, .20), (-1.66, .24), (-1.50, .28)]), .95, .016, 4)
    rumpun(p, [(*uv(-1.46, .34), .18), (*uv(-1.30, -.38), .16), (*uv(-.76, .30), .15), (*uv(.62, .44), .16), (*uv(1.52, .26), .16), (*uv(1.36, -.28), .15), (*uv(.36, -.90), .15), (*uv(-.12, -.84), .13), (*uv(.92, -.66), .14), (*uv(-.62, -.62), .12)], pakis()); lebar(p, [(*uv(-1.12, .74), .22), (*uv(.02, .98), .22), (*uv(1.26, .84), .22), (*uv(1.62, .06), .15), (*uv(.10, -1.16), .15)]); semak(p, [(*uv(-.36, .92), .13), (*uv(.46, .98), .12), (*uv(-1.62, -.12), .10), (*uv(.62, -.92), .08), (*uv(1.30, .34), .09)]); jamur(p, [(*uv(-.70, .50), .055), (*uv(-.75, .46), .04), (*uv(.42, .56), .05), (*uv(1.10, -.46), .045)]); bunga(p, UV([(-.72, -.46), (-.24, -.52), (.34, -.30), (.32, -.70), (.88, -.44), (-1.2, -.16), (.10, .16), (-.60, -.10), (1.2, -.40), (.70, -.70), (-.02, -.66)]), '#F26B4E'); bunga(p, UV([(-.30, -.60), (.44, -.62), (-1.0, -.52), (1.0, -.56), (.24, .20)]), '#FFD45A'); bongkah([(*uv(-.28, -.98), -.01, (.12, .10, .10), .3, 91, .7), (*uv(-1.36, -.62), .0, (.11, .10, .10), .8, 93, .7), (*uv(1.56, -.22), .05, (.10, .10, .11), 1.8, 95, .7), (*uv(.02, -1.46), -.02, (.10, .08, .09), 1.2, 97, .6)])
    return p
if __name__ == '__main__':
    W, SP, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; t0 = time.time(); sc = mulai(); kit.benih(4); cahaya(); LB, TG = 4.02, .86; kamera(LB, W, round(W * TG), ke=(0, 0, .40 + .5 * LB * (TG - .86) / math.cos(math.radians(31))), jauh=10.); p = bangun(); titik = dict(peluang=(-1.08, .10, .74), peta=(.56, -.02, .34), baca=(-.16, .62, .36), berkas=(1.18, .10, .40), unggun=(-.14, -.06, .10)); J = {n: [round(c, 4) for c in di_gambar((*uv(u, v), p.z(*uv(u, v)) + dz))] for n, (u, v, dz) in titik.items()}; J = {n: dict(atas=q, kaki=[round(c, 4) for c in di_gambar((*uv(*titik[n][:2]), p.z(*uv(*titik[n][:2]))))]) for n, q in J.items()}; print('bangun', round(time.time() - t0, 1), flush=True)
    for m in kit._mat.values(): pass
    potret(f'{out}/kemah', SP, True, jauh=10.)
    if len(sys.argv) > 4:
        from PIL import Image
        semua = [o for o in bpy.data.objects if o.type == 'MESH']
        for n, os_ in TEMPAT.items():
            for o in semua: o.is_holdout = o not in os_
            sc.render.filepath = f'{out}/kemah-{n}.png'; sc.cycles.samples = SP; bpy.ops.render.render(write_still=True); im = Image.open(sc.render.filepath); bb = im.getbbox(); J[n]['kotak'] = [round(bb[0] / im.width, 4), round(bb[1] / im.height, 4), round((bb[2] - bb[0]) / im.width, 4), round((bb[3] - bb[1]) / im.height, 4)]; im.crop(bb).save(sc.render.filepath); print(n, bb, round(time.time() - t0, 1), flush=True)
    json.dump(J, open(f'{out}/kemah.json', 'w'))
