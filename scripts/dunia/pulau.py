"""pulau.py: satu fungsi untuk tiap petak di peta Belajar. Pakai: python pulau.py <nama[,nama]> <lebar px> <sampel> <folder> [data]
Koordinat ditulis (u, v): u ke kanan layar, v menjauh. Jejaknya selalu masuk dari kiri dan keluar di kanan, dan diekspor sebagai garis di gambar."""
import sys, json, time
from benda import *
import kit
from bagian import _I2
from kit import _IKO
KEC = dict(warna=('#2F6E22', '#A2CF3E'))
bahan_tanah = lambda: bahan('tanah')
def lengkung(P, n=60):
    """garis halus (Catmull-Rom) lewat titik-titik jejak"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for t in np.linspace(0, 1, n // (len(P) - 1), endpoint=False): o.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def dasar(h, kolam, jejak, N=360, sisi=3, rumput_=21000, batu_=40, alas_=True, warna=None, topeng=None, **k):
    J = lengkung(UV(jejak)); p = Petak(h, kolam, jalan=J, lebar_jalan=.115, N=N, **k); p.bangun(bahan_tanah(), bahan('air', 'air'), warna); alas(p); batu_sisi(p, s=sisi)
    if rumput_: rumput(p, rumput_, topeng=topeng)
    if batu_: tebar_batu(p, batu_, s=sisi + 1)
    dandani(p, topeng, 2600 if rumput_ else 0); return p
rata = lambda a=.05, b=.30, s=1, g=.05: (lambda x, y: a + b * sm(-.1, 1.15, (-x + y) / 2 ** .5) + g * fbm(x * 1.7, y * 1.7, 0., s) + .012 * fbm(x * 6, y * 6, 0., s + 1))
el = lambda u, v, a, b, rot=0., s=0, g=.16: sd_elips(*uv(u, v), a, b, rot, g, s)
bh = lambda u, v, r, k=.8: buih_di(*uv(u, v), r, k)

def akar():
    J = [(-1.02, .02), (-.70, -.30), (-.30, -.10), (.04, -.34), (-.14, -.72)]
    k1 = dict(sd=el(.80, .16, .30, .22, .6, 1), L=.24, D=.13, landai=.14); k2 = dict(sd=el(.72, -.30, .27, .22, .3, 2), L=.10, D=.14, landai=.14); k3 = dict(sd=sd_sungai(UV([(.50, -.66), (.30, -.92), (.24, -1.4)]), [.15, .20, .26], .04, 3), L=-.05, D=.19, landai=.16)
    k1['buih'] = [bh(.80, .30, .09, .4)]; k2['buih'] = [bh(.76, -.12, .13)]; k3['buih'] = [bh(.56, -.56, .14)]; p = dasar(rata(.05, .34), [k1, k2, k3], J)
    terjun2(p, uv(.77, .03), uv(.74, -.18), .24, .10, (.20, .26), 1); terjun2(p, uv(.64, -.42), uv(.54, -.62), .10, -.05, (.18, .24), 2)
    x, y = uv(-.05, .72); pohon(p, x, y, 1.30, .095, 2, (.03, -.02), 8, .60, banir=2.3, tegak=.54, arah_akar=.30); m = M(); q = np.random.default_rng(5)
    for i in range(9):                                                       # akar menjalar di permukaan
        a = -math.pi / 4 - 1.25 + i * .31; r = np.linspace(.10, q.uniform(.38, .66), 14); X = x + np.cos(a + .35 * np.sin(r * 6 + i)) * r; Y = y + np.sin(a + .35 * np.sin(r * 6 + i)) * r; Z = p.tinggi(X, Y) + .014 * np.sin(np.linspace(0, 9, 14) + i) - np.linspace(-.022, .030, 14) + .016; m.tambah(*tabung(np.column_stack([X, Y, Z]), np.linspace(.036, .006, 14), 8, hexa('#94704A'), .16, i))
    m.jadi('akar', bahan('kulit')); pohon(p, *uv(.95, .42), .84, .034, 5, (.02, 0), 5, .30, **KEC); pohon(p, *uv(-.78, .55), .74, .030, 7, (-.03, 0), 5, .28, **KEC)
    bongkah([(*uv(.42, .24), p.z(*uv(.42, .24)) + .03, (.12, .10, .11), .3, 3, .7), (*uv(.98, .02), .12, (.10, .12, .11), .4, 8, .7), (*uv(.38, -.36), .06, (.08, .07, .07), 2., 9, .5), (*uv(-1.12, -.22), .02, (.09, .09, .09), 1., 12, .6)])
    pk = pakis(); rumpun(p, [(*uv(-.95, .28), .18), (*uv(-.50, .30), .15), (*uv(.42, .50), .16), (*uv(.98, -.22), .15), (*uv(-.42, -.62), .14), (*uv(.16, -.92), .13), (*uv(-.82, -.42), .12)], pk); lebar(p, [(*uv(-.62, .82), .22), (*uv(.36, .92), .22), (*uv(-1.08, .10), .12)]); semak(p, [(*uv(.68, .78), .12), (*uv(-.30, 1.0), .11), (*uv(.22, .40), .07)]); jamur(p, [(*uv(-.62, .16), .06), (*uv(-.56, .10), .045), (*uv(-.68, .10), .038), (*uv(.30, -.04), .045)]); bunga(p, [uv(-.50, -.48), uv(-.42, -.40), uv(-.02, -.24), uv(.10, -.20), uv(-.80, -.10), uv(.20, -.78)])
    return p, J
def silsilah():
    J = [(-1.0, -.06), (-.60, -.40), (-.12, -.36), (.30, -.62), (.72, -.34), (1.0, -.02)]
    k1 = dict(sd=el(-.22, -.86, .24, .14, .1, 4), L=.0, D=.13, landai=.14); p = dasar(rata(.06, .30, 4), [k1], J, sisi=5)
    x, y = uv(.05, .42); beringin(p, x, y, 1.02, 3, 20); pohon(p, *uv(-.88, .48), .80, .032, 8, (-.02, 0), 5, .29, **KEC); pohon(p, *uv(.92, .50), .88, .034, 9, (.02, 0), 5, .30, **KEC); m = M(); q = np.random.default_rng(2)
    for i, (u, v, h) in enumerate([(-.52, .06, .30), (-.30, -.02, .24), (.42, -.06, .26), (.62, .08, .33)]):              # batu bersusun, seperti nisan silsilah
        x, y = uv(u, v); z = p.z(x, y)
        for j in range(4 if h > .28 else 3): k = .085 * (1 - .18 * j); v_, f, c = batu((k, k * .8, .045), 60 + i * 5 + j, 7, .5 if j == 0 else .2, 3); m.sebar((v_, f, c), T((x, y, z + .03 + j * .068), i + j))
    m.jadi('susun', bahan('batu')); pk = pakis(); rumpun(p, [(*uv(-.92, .16), .17), (*uv(.98, .22), .16), (*uv(-.55, -.72), .14), (*uv(.56, -.86), .14), (*uv(.10, -.88), .11), (*uv(-.98, -.36), .12)], pk); lebar(p, [(*uv(-.58, .74), .20), (*uv(.60, .72), .20), (*uv(.02, -.92), .11)]); semak(p, [(*uv(-.30, .98), .12), (*uv(.34, 1.0), .12), (*uv(1.08, -.24), .07)]); bunga(p, [uv(-.36, -.60), uv(.0, -.58), uv(.52, -.24), uv(-.80, -.42), uv(.12, -.16)], '#F2C04B'); bongkah([(*uv(.92, -.42), .06, (.10, .09, .09), .3, 23, .7), (*uv(-.36, -.98), .0, (.09, .07, .07), 1.3, 25, .7)]); return p, J
def lapangan():
    J = [(-1.0, -.04), (-.64, -.40), (-.20, -.58), (.26, -.50), (.66, -.30), (1.0, -.02)]
    k1 = dict(sd=sd_sungai(UV([(.30, -.88), (.70, -.72), (1.25, -.62)]), [.09, .12, .15], .04, 6), L=-.02, D=.13, landai=.13); p = dasar(rata(.06, .24, 7), [k1], J, sisi=7)
    a, b, c = uv(-.62, .44), uv(.34, .60), uv(-.12, 1.02); pohon(p, *a, 1.05, .044, 4, (-.03, .0), 6, .36, banir=1.4, tegak=.62); pohon(p, *b, 1.16, .05, 6, (.03, .0), 6, .40, banir=1.4, tegak=.62); pohon(p, *uv(1.02, .34), .78, .03, 9, (.02, 0), 4, .27, **KEC)
    za, zb = p.z(*a), p.z(*b); A, B = np.array([*uv(-.56, .42), za + .52]), np.array([*uv(.28, .57), zb + .52]); m = M()                       # terpal di atas tali, kanan ada ayunan
    P0, P1 = np.array([*uv(-.50, .44), za + .62]), np.array([*uv(.24, .58), zb + .62]); tali(m, (*a, za + .64), (*b, zb + .64), .0, .005); w = np.array([*uv(0, -1.), 0])
    def f(u, v): t = u[..., None]; g = v[..., None] * 2 - 1; Q = P0 + (P1 - P0) * t + w * g * .36; return Q[..., 0], Q[..., 1], Q[..., 2] - .20 * np.abs(g[..., 0]) - .02 * np.sin(np.pi * u) - .012 * np.sin(u * 9) * np.abs(g[..., 0])
    kain(m, f, 30, 21, '#E98A3C', ('#F6D79A', lambda u, v: np.abs(v - .5) < .05)); m.jadi('terpal', bahan('kain', 'daun', t=.25, tembus=(1.1, .8, .5), ayun=.0)); t = M()
    for u in (0, 1):
        for g, vv in ((-1, .0), (1, 1.)): Q = np.array(f(np.array([[float(u)]]), np.array([[vv]]))).ravel(); e = uv((-.86 if u == 0 else .62), (.52 if g < 0 else .52) + (.0 if g < 0 else 0)) ; R_ = Q + w * g * .16 + np.array([*uv(-.10 if u == 0 else .10, 0), 0]); R_[2] = p.z(R_[0], R_[1]); tali(t, Q, R_, 0, .004); tiang(t, R_ - [0, 0, .02], R_ + [0, 0, .05], .008)
    t.jadi('tali', bahan('kain-tali', kasar=.9)); ayunan((*uv(-.55, .40), za + .34), (*uv(.27, .55), zb + .34), warna='#2F8F86', buku_=False); x, y = uv(.02, -.14); api((x, y, p.z(x, y)), .075, 1); r = M(); x, y = uv(-.52, .06); ransel(r, (x, y, p.z(x, y)), AZ + .3, 1.1); x, y = uv(-.30, -.04)
    v, f_, c = balok((.30, .10, .07), .45, 5, KAYU2, .2); r.sebar((v, f_, c), T((x, y, p.z(x, y) + .03), AZ - .25)); buku_buka(r, (x, y, p.z(x, y) + .072), (.15, .11), AZ - .35, 0, 0, '#B8452F'); r.jadi('bekal', bahan('kertas')); lampion(np.array([*uv(.40, .12), p.z(*uv(.40, .12)) + .05]), .036); pk = pakis(); rumpun(p, [(*uv(-1.0, .22), .17), (*uv(-.86, -.44), .13), (*uv(.80, .24), .15), (*uv(-.10, -.92), .14), (*uv(.98, -.26), .12)], pk); lebar(p, [(*uv(-.36, .92), .22), (*uv(.62, .92), .20)]); semak(p, [(*uv(.08, 1.08), .12), (*uv(-.90, .66), .12), (*uv(-.52, -.86), .07)]); bongkah([(*uv(.44, -.78), .02, (.09, .08, .08), .4, 31, .6), (*uv(.96, -.50), .02, (.08, .08, .07), .9, 33, .6)]); bunga(p, [uv(-.42, -.34), uv(.10, -.70), uv(.46, -.18), uv(-.76, -.16)], '#FFF3DA'); return p, J
def nusantara():
    J = [(-1.0, -.02), (-.58, -.30), (-.10, -.44), (.36, -.30), (.70, -.56), (1.02, -.20)]
    P = [(-.92, .02, .24), (-.52, -.30, .22), (-.10, -.46, .19), (.36, -.30, .22), (.74, -.52, .20), (1.02, -.14, .17), (-.42, .50, .30), (.40, .58, .34), (.0, .10, .12)]; C = np.array([[*uv(u, v), r] for u, v, r in P])
    def pul(x, y):
        d = np.full(np.shape(x), 9.)
        for a, b, r in C: q = np.hypot(np.asarray(x) - a, np.asarray(y) - b); d = np.minimum(d, q - r * (1 + .10 * np.sin(np.arctan2(np.asarray(y) - b, np.asarray(x) - a) * 3 + a * 9)))
        return d
    laut = dict(sd=lambda x, y: -(pul(x, y) - .0) + .035 * fbm(x * 5, y * 5, 0., 3), L=.0, D=.22, w=.36, bibir=.0, landai=.10, Dw=.24); p = dasar(lambda x, y: .055 + .05 * sm(0, .2, -pul(x, y)) + .01 * fbm(x * 6, y * 6), [laut], J, rumput_=9000, batu_=26, topeng=lambda x, y: sm(.06, .13, -pul(x, y)), kapur=.10)
    for (u, v), T_, s, mr in (((-.46, .54), .62, 2, (-.10, .04)), ((-.30, .44), .50, 4, (.10, -.02)), ((.44, .62), .74, 6, (.12, .02)), ((.30, .54), .56, 8, (-.10, -.02)), ((.56, .48), .46, 9, (.10, -.06)), ((-1.02, .10), .50, 11, (-.06, .02))): palem(p, *uv(u, v), T_, s, .34, 12, mr)
    perahu((*uv(.62, -.02), .0), AZ - .35, .52); perahu((*uv(-.16, -.86), .0), AZ + .5, .44, '#1E7F86'); bongkah([(*uv(.12, .30), .0, (.10, .08, .10), .4, 41, .5), (*uv(-.86, -.50), -.02, (.08, .07, .08), 1.2, 43, .4), (*uv(1.04, .30), -.01, (.09, .08, .12), 2.2, 45, .5), (*uv(-.02, .82), .0, (.12, .10, .16), .8, 47, .6)]); semak(p, [(*uv(-.56, .42), .07), (*uv(.24, .72), .08), (*uv(.02, .10), .05)]); rumpun(p, [(*uv(.42, .38), .12), (*uv(-.98, -.08), .10)], pakis()); bunga(p, [uv(-.50, -.18), uv(.40, -.18), uv(-.92, .06)], '#F2557A'); return p, J
def reruntuhan():
    J = [(-1.0, -.02), (-.62, -.34), (-.18, -.30), (.18, -.60), (.62, -.46), (1.0, -.06)]
    k1 = dict(sd=el(-.48, -.86, .22, .12, .1, 8), L=-.01, D=.12, landai=.13); p = dasar(rata(.06, .22, 11), [k1], J, sisi=11)
    x, y = uv(-.06, .34); tembok(p, x, y, AZ, 1.02, .66, .075, (0., .155, .24), .55, 2); tembok(p, *uv(.68, .20), AZ - math.pi / 2 + .1, .50, .40, .07, None, .85, 5); tembok(p, *uv(-.80, .30), AZ - math.pi / 2, .36, .30, .07, None, .9, 7); m = M(); q = np.random.default_rng(4); X0 = np.array([*uv(-.40, .34), p.z(*uv(-.40, .34)) + .56])
    for i in range(11):                                                      # akar yang memeluk tembok
        a = -.52 + i * .058; t = np.linspace(0, 1, 16); h0 = .60 - .25 * t; P = np.array([[*uv(-.40 + (a + .23) * 1.5 * tt ** .8 + .02 * math.sin(tt * 9 + i), .285 - .015 * math.sin(tt * 7 + i)), 0] for tt in t]); P[:, 2] = X0[2] - (.60) * t ** 1.05 + .01; m.tambah(*tabung(P, np.linspace(.020, .010, 16) * q.uniform(.7, 1.3), 7, hexa('#A5825A'), .15, i))
    m.jadi('akar', bahan('kulit')); pohon(p, *uv(-.42, .42), .62, .05, 3, (.0, .02), 6, .40, z=p.z(*uv(-.42, .42)) + .50, banir=.9, tegak=.35); pohon(p, *uv(.58, .82), 1.02, .042, 6, (.02, 0), 6, .38); pohon(p, *uv(1.02, .32), .74, .03, 9, (.02, 0), 4, .26, **KEC); b = M()
    for i, (u, v, h) in enumerate([(.38, -.12, .26), (-.92, -.36, .17)]): x, y = uv(u, v); z = p.z(x, y); vv, f, c = balok((.10, .10, h), .12, 4, hexa('#D9CBA8'), .10, i); b.sebar((vv, f, c), T((x, y, z + h / 2 - .02), AZ + .1, .06 * (1 - 2 * i))); vv, f, c = balok((.13, .13, .035), .2, 3, hexa('#C2B28C')); b.sebar((vv, f, c), T((x, y, z + h), AZ + .1, .06 * (1 - 2 * i)))
    b.jadi('patok', bahan('batu')); s_ = []
    for i in range(7): u = -.44 + .15 * i; t = np.linspace(0, 1, 10); s_.append((u, i))
    v_ = M(); g = helai(1., .42, 3, .15, .3, .4, ('#3C7A22', '#A9D544'))
    for u, i in s_: t = np.linspace(0, 1, 12); L = .16 + .14 * ((i * 7) % 3); z0 = p.z(*uv(u, .34)) + .52 - .10 * abs(u); P = np.array([[*uv(u + .02 * math.sin(tt * 6 + i), .285), z0 - L * tt] for tt in t]); v_.tambah(*tabung(P, .004, 5, hexa('#5B7A2A'))); n = 26; f_ = kit.rng.uniform(0, 1, n); Q = np.column_stack([np.interp(f_, t, P[:, j]) for j in range(3)]) + kit.rng.normal(0, .008, (n, 3)); d = np.array([*uv(0, -1), .3]); v_.sebar(g, arahkan(Q, np.tile(d, (n, 1)) + kit.rng.normal(0, .3, (n, 3)), kit.rng.uniform(.03, .05, n), 0, np.column_stack([kit.rng.normal(0, .6, n), kit.rng.normal(0, .6, n), -np.ones(n)])))
    v_.jadi('rambat', bahan('daun', 'daun')); pk = pakis(); rumpun(p, [(*uv(-.98, .20), .15), (*uv(.10, .08), .12), (*uv(-.30, .10), .10), (*uv(.94, -.34), .14), (*uv(.40, -.88), .13), (*uv(-.74, -.60), .12)], pk); lebar(p, [(*uv(-.74, .80), .22), (*uv(.10, .96), .20)]); semak(p, [(*uv(.26, .74), .11), (*uv(-1.02, .52), .10), (*uv(.02, -.90), .06)]); bunga(p, [uv(-.40, -.50), uv(.40, -.36), uv(-.04, -.44), uv(.74, -.68)], '#F2C04B'); bongkah([(*uv(-.16, -.96), .0, (.09, .07, .07), 1.3, 55, .7)]); return p, J
def pluriverse():
    J = [(-1.0, -.02), (-.60, -.34), (-.14, -.62), (.32, -.60), (.70, -.32), (1.0, .0)]
    k1 = dict(sd=el(.02, -.06, .40, .30, -.78, 9, .12), L=.05, D=.17, landai=.16); p = dasar(rata(.07, .26, 13), [k1], J, sisi=13)
    pohon(p, *uv(-.70, .50), 1.02, .042, 4, (-.02, 0), 6, .38, warna=('#1F6B4A', '#7FD07A')); pohon(p, *uv(.72, .52), 1.10, .046, 6, (.02, 0), 6, .40, warna=('#1F6B4A', '#8FD67C')); pohon(p, *uv(.05, .98), .90, .036, 9, (0, 0), 5, .32, warna=('#1F6B4A', '#6FC47A')); 
    gelembung((*uv(-.30, .20), .62), .155, pohon_mini); gelembung((*uv(.34, .26), .82), .125, pohon_mini, '#FFD59A'); gelembung((*uv(.06, .02), .44), .085, pohon_mini, '#F7B7D0'); m = M(); q = np.random.default_rng(6); JM = [(-.50, .06, .15), (-.40, .12, .10), (-.58, .14, .09), (.50, .04, .16), (.60, .12, .11), (.44, .14, .08), (-.02, .42, .13), (.10, .46, .09), (-.90, -.24, .08), (.92, -.26, .09), (.84, -.20, .06), (.06, -.88, .08), (.14, -.84, .055)]
    jamur(p, [(*uv(a, b), k) for a, b, k in JM], '#35C9B8'); ny = M()
    for a, b, k in JM: x, y = uv(a, b); z = p.z(x, y); ny.tambah(_I2[0] * [k * .40, k * .40, k * .05] + [x, y, z + k * .84], [_I2[1]], hexa('#9CFFE6')); l = bpy.data.lights.new('j', 'POINT'); l.energy = k * 4.2; l.color = (.35, 1., .85); l.shadow_soft_size = k * .3; o = bpy.data.objects.new('j', l); o.location = (x, y, z + k * .5); bpy.context.scene.collection.objects.link(o)
    ny.jadi('nyala-jamur', bahan('nyala2', 'cahaya', kuat=2.6)); pk = pakis(warna=('#1D5B45', '#79CF6A')); rumpun(p, [(*uv(-.98, .22), .17), (*uv(.98, .24), .16), (*uv(-.34, -.90), .13), (*uv(.58, -.86), .13), (*uv(-.76, -.62), .12)], pk); lebar(p, [(*uv(-.40, .80), .22), (*uv(.40, .84), .22)], ('#175A46', '#5CC07A')); semak(p, [(*uv(1.02, .52), .10), (*uv(-1.04, .50), .10)], ('#1F6B4A', '#7FD07A')); bunga(p, [uv(-.36, -.42), uv(.10, -.42), uv(.50, -.44), uv(-.80, -.12)], '#C79BFF'); return p, J
def planet():
    J = [(-1.0, -.02), (-.60, -.28), (-.18, -.54), (.24, -.46), (.62, -.26), (1.0, -.06)]
    k1 = dict(sd=sd_sungai(UV([(.02, 1.4), (.0, .70), (.05, .20), (-.02, -.20), (.02, -.80), (.0, -1.4)]), [.09, .09, .09, .10, .13, .17], .035, 14), L=.0, D=.14, landai=.13)
    gersang = lambda x, y: sm(-.02, .12, -((x + y) / 2 ** .5) - .10)                                                       # kiri: kebun sawit di tanah terbuka; kanan: hutan
    def w(x, y, z, nz): c = P_.warna_baku(x, y, z, nz); g = gersang(x, y)[..., None]; b = mix(hexa('#B98148'), hexa('#D8A765'), sm(-.4, .4, fbm(x * 6, y * 6, 0., 3))[..., None]); ada = np.minimum(1, sm(.02, .10, k1['sd'](x, y)))[..., None]; return np.where(nz[..., None] < -1, c, mix(c, b, g * ada * .92))
    jx = lengkung(UV(J)); P_ = Petak(rata(.07, .16, 15), [k1], jalan=jx, lebar_jalan=.115); P_.gersang = lambda x, y: gersang(x, y) * .9; P_.bangun(bahan_tanah(), bahan('air', 'air'), w); p = P_; alas(p); batu_sisi(p, s=15); hijau = lambda x, y: 1 - .93 * gersang(x, y); rumput(p, 16000, topeng=hijau); tebar_batu(p, 34, s=15); dandani(p, hijau)
    for i, (u, v) in enumerate([(-.94, .34), (-.62, .30), (-.32, .26), (-.80, .64), (-.48, .62), (-.24, .60), (-.42, .94)]): palem(p, *uv(u, v), .34 + .05 * (i % 3), 20 + i, .26, 14, (.0, .0), ('#2F6A28', '#7FB43C'))
    pohon(p, *uv(.40, .52), 1.22, .052, 4, (.02, 0), 7, .42, banir=1.8, tegak=.55); pohon(p, *uv(.84, .40), 1.0, .042, 6, (.02, 0), 6, .36); pohon(p, *uv(.36, .98), .92, .036, 9, (0, 0), 5, .32, **KEC); pohon(p, *uv(1.10, .12), .66, .026, 11, (.02, 0), 4, .24, **KEC); rumpun(p, [(*uv(.30, .12), .15), (*uv(.60, .06), .13), (*uv(.98, -.28), .14), (*uv(.40, -.80), .14), (*uv(.72, -.56), .13)], pakis()); lebar(p, [(*uv(.64, .74), .22), (*uv(.26, .30), .13)]); semak(p, [(*uv(.62, .22), .08), (*uv(.98, .62), .10)]); bunga(p, [uv(.44, -.28), uv(.34, -.62), uv(.78, -.40), uv(.56, -.08)], '#F26B4E'); m = M()
    for i, (u, v) in enumerate([(-.72, .02), (-.44, -.02), (-.86, -.36)]): x, y = uv(u, v); z = p.z(x, y); m.tambah(*tabung([(x, y, z - .02), (x, y, z + .07)], [.050, .044], 14, hexa('#8A6238'), .1, i)); m.tambah(*tabung([(x, y, z + .069), (x, y, z + .072)], [.043, .043], 14, hexa('#D9B27A')))
    m.jadi('tunggul', bahan('kulit')); jamur(p, [(*uv(-.67, .06), .045), (*uv(-.76, -.03), .035)], '#F2A03C'); return p, J
def kebun():
    J = [(-1.0, -.04), (-.66, -.36), (-.24, -.50), (.16, -.34), (.52, -.60), (.84, -.52)]
    k1 = dict(sd=el(.80, .16, .22, .17, .8, 5), L=.17, D=.13, landai=.12); k2 = dict(sd=el(.90, -.22, .16, .13, .3, 6), L=.05, D=.11, landai=.10); k1['buih'] = [bh(.80, .28, .08, .5)]; k2['buih'] = [bh(.87, -.12, .09)]
    def h(x, y): d = (-x + y) / 2 ** .5; u = (x + y) / 2 ** .5; t = np.clip((d - .02) / .25, 0, 4); b = np.floor(t) + sm(.80, 1., t % 1); return .05 + .02 * fbm(x * 1.7, y * 1.7, 0., 17) + .078 * b * sm(.62, .42, u) + .20 * sm(-.1, 1.1, d) * sm(.42, .62, u)
    p = dasar(h, [k1, k2], J, sisi=17, topeng=lambda x, y: 1 - .85 * sm(.04, .10, (-x + y) / 2 ** .5) * sm(.52, .44, (x + y) / 2 ** .5) * sm(-1.0, -.9, (x + y) / 2 ** .5))
    terjun2(p, uv(.83, .06), uv(.88, -.17), .17, .05, (.12, .16), 3); g = helai(1., .30, 5, .2, .6, .45, ('#3B7F24', '#A8D843')); q = np.random.default_rng(3); a, b, c = M(), M(), M()
    for t, v in enumerate((.10, .33, .60, .86)):                              # tiap undakan satu jenis tanaman
        for i in range(15 if t < 2 else 12):
            u = -.88 + i * (.094 if t < 2 else .115); x, y = uv(u, v + q.uniform(-.015, .015)); 
            if not p.di_dalam(np.array([x]), np.array([y]), .06)[0]: continue
            z = p.z(x, y) - .005
            if t == 0: f = roset(g, 9, (.5, 1.0), (.8, 1.1), i); a.sebar(f, T((x, y, z), i, 0, 0, .055)); a.tambah(_I2[0] * [.022, .022, .020] + [x, y, z + .022], [_I2[1]], hexa('#CDE97A'))
            elif t == 1: b.sebar(roset(helai(1., .42, 6, .12, .5, .38, ('#2C6E2B', '#7FC548')), 6, (.0, .6), (.8, 1.1), i), T((x, y, z), i, 0, 0, .13))
            elif t == 2:
                P = np.array([[x, y, z], [x + .006, y, z + .11], [x, y + .006, z + .22]]); c.tambah(*tabung(P, [.008, .007, .004], 7, hexa('#6E9A3A'))); c.sebar(roset(helai(1., .10, 6, .2, .9, .3, ('#4C8E2A', '#BADF55')), 7, (.0, .9), (.7, 1.1), i), T((x, y, z + .05), i, 0, 0, .17)); c.tambah(_I2[0] * [.014, .014, .038] + [x + .016, y - .016, z + .13], [_I2[1]], hexa('#F2C63C'))
            elif i % 3 == 0: lebar(p, [(x, y, .30)], ('#2A7030', '#8FD04A'), 1., .30, 7, (-.15, .45), .7, i, 'pisang')
    for m, n in ((a, 'kol'), (b, 'talas'), (c, 'jagung')): m.jadi(n, bahan('daun', 'daun'))
    m = M(); q = np.random.default_rng(1)
    for i in range(20): u = -.98 + i * .062; x, y = uv(u, -.02 + .012 * math.sin(i)); z = p.z(x, y); tiang(m, (x, y, z - .03), (x, y, z + q.uniform(.10, .13)), .009, mix(hexa('#B9A04E'), hexa('#8A7A3A'), q.uniform(0, 1)), 7, i)
    for dz in (.045, .085): P = np.array([[*uv(u, -.02 + .004), p.z(*uv(u, -.02)) + dz] for u in np.linspace(-1.0, .22, 24)]); m.tambah(*tabung(P, .006, 6, hexa('#CDB867')))
    m.jadi('pagar', bahan('bambu')); t = M(); x, y = uv(.46, -.10); z = p.z(x, y); R = np.array([.030, .058, .070, .062, .036, .030, .040]); Z = np.array([0, .03, .07, .11, .14, .155, .165]); t.tambah(*tabung(np.column_stack([np.full(7, x), np.full(7, y), z + Z]), R, 22, hexa('#B8603A'), .03)); t.jadi('kendi', bahan('cat', kasar=.55, kilap=.35, bintik=.10)); pohon(p, *uv(.54, .66), .98, .042, 6, (.02, 0), 6, .36); pohon(p, *uv(.98, .52), .80, .032, 8, (.02, 0), 5, .28, **KEC); rumpun(p, [(*uv(.52, .22), .14), (*uv(1.06, .02), .11), (*uv(-.86, -.56), .13), (*uv(.34, -.86), .13)], pakis()); bunga(p, [uv(-.44, -.34), uv(-.36, -.70), uv(.30, -.18), uv(.36, -.24), uv(-.06, -.62), uv(.66, -.34), uv(-.80, -.20)], '#F2557A', .036); semak(p, [(*uv(.72, .92), .10)]); return p, J
def sekolah():
    J = [(-1.0, .0), (-.66, -.34), (-.20, -.62), (.28, -.66), (.70, -.40), (1.0, -.02)]
    k1 = dict(sd=el(.92, -.62, .22, .12, .5, 7), L=-.02, D=.12, landai=.12); p = dasar(rata(.06, .20, 19), [k1], J, sisi=19)
    x, y = uv(-.06, .40); z = p.z(x, y); m = M(); rz = AZ; D = lambda a, b, c: (x + math.cos(rz) * a - math.sin(rz) * b, y + math.sin(rz) * a + math.cos(rz) * b, z + c)          # bale terbuka: tiang, lantai, atap rumbia
    for a in (-.40, 0, .40):
        for b in (-.24, .24): tiang(m, D(a, b, -.08), D(a, b, .60), .020, KAYU2, 9, int(a * 10 + b * 20))
    for i in range(9): v, f, c = balok((.94, .060, .026), .2, 5, mix(KAYU, KAYU3, .25 + .5 * (i % 2)), .16, i); m.sebar((v, f, c), T(D(0, -.256 + i * .064, .095), rz))
    for b in (-.24, .24): tiang(m, D(-.50, b, .60), D(.50, b, .60), .015, KAYU2, 8, 3)
    for i in range(3): v, f, c = balok((.16, .05, .03), .2, 3, KAYU2); m.sebar((v, f, c), T(D(.0, -.30 - i * .045, .075 - i * .034), rz))
    atap(m, D(0, 0, .60), 1.10, .78, .30, rz, n=3600); m.jadi('bale', bahan('kayu-benda', kasar=.6, kilap=.3, bintik=.12, sb=30., bump=.2)); X = uv(-.60, .10); papan_tulis((*X, p.z(*X)), rz + .30); r = M(); X = D(.16, -.06, .118); buku(r, X, (.10, .13, .03), rz + .3, 0, 0, '#1E7F86'); buku(r, (X[0], X[1], X[2] + .030), (.10, .13, .026), rz - .2, 0, 0, '#D8742C'); X = D(.33, .02, .118); buku_buka(r, X, (.17, .12), rz + .2, 0, 0, '#5E8C31'); r.jadi('buku', bahan('kertas')); lampion(np.array(D(.40, -.30, .42)), .034, gantung=D(.40, -.26, .60)); b = M()
    for i, (u, v, l) in enumerate([(-.30, -.26, .32), (.40, -.12, .36), (.04, -.24, .28)]): X = uv(u, v); zz = p.z(*X) + .040; q = AZ + (-.4 if u < -.1 else .4 if u > .1 else 0); d = np.array([math.cos(q), math.sin(q), 0]) * l / 2; tiang(b, np.array([*X, zz]) - d, np.array([*X, zz]) + d, .040, hexa('#8A6238'), 14, i)
    b.jadi('bangku', bahan('kulit')); pohon(p, *uv(-.88, .46), .98, .042, 4, (-.02, 0), 6, .36, banir=1.5); pohon(p, *uv(.80, .50), 1.10, .046, 6, (.03, 0), 6, .38, banir=1.5); pohon(p, *uv(.0, 1.06), .78, .03, 9, (0, 0), 4, .28, **KEC); rumpun(p, [(*uv(-1.0, .22), .15), (*uv(.86, .14), .14), (*uv(-.62, -.66), .13), (*uv(.0, -.94), .12), (*uv(.62, -.80), .12)], pakis()); lebar(p, [(*uv(-.56, .82), .20), (*uv(.56, .84), .20)]); semak(p, [(*uv(.62, .10), .08), (*uv(1.06, .30), .08)]); bunga(p, [uv(-.40, -.44), uv(.10, -.44), uv(.48, -.44), uv(-.80, -.12), uv(-.30, -.84)], '#FFD45A'); return p, J
def bunyi():
    J = [(-1.0, -.02), (-.60, -.38), (-.16, -.62), (.32, -.66), (.74, -.42), (1.0, -.06)]
    tebing = lambda x, y: sm(.30, .46, (-x + y) / 2 ** .5 + .05 * np.sin((x + y) * 5))
    k0 = dict(sd=el(.10, .80, .22, .17, .8, 2), L=.60, D=.10, landai=.10); k1 = dict(sd=el(.08, .10, .32, .24, -.78, 3), L=.06, D=.17, landai=.14); k2 = dict(sd=sd_sungai(UV([(.20, -.06), (.34, -.34), (.30, -.70), (.46, -1.3)]), [.09, .09, .10, .14], .03, 5), L=-.01, D=.12, landai=.12); k1['buih'] = [bh(.08, .28, .20, 1.)]; k2['buih'] = [bh(.24, -.14, .09, .6)]
    p = dasar(lambda x, y: .08 + .56 * tebing(x, y) + .05 * fbm(x * 2.2, y * 2.2, 0., 21) + .015 * fbm(x * 7, y * 7), [k0, k1, k2], J, sisi=21, N=380); terjun2(p, uv(.10, .68), uv(.08, .30), .60, .06, (.24, .32), 2); bongkah([(*uv(-.24, .40), .28, (.16, .12, .22), .3, 61, .6), (*uv(.42, .42), .26, (.17, .13, .22), .9, 63, .6), (*uv(-.52, .42), .24, (.15, .12, .20), 1.4, 65, .7), (*uv(.72, .42), .22, (.16, .13, .20), 2.4, 67, .7), (*uv(-.26, .16), .06, (.09, .08, .08), 1., 69, .4), (*uv(.44, .14), .06, (.10, .08, .08), 2., 71, .4), (*uv(-.84, .40), .20, (.13, .12, .17), .4, 73, .7), (*uv(.98, .36), .18, (.12, .11, .16), .4, 75, .7)])
    perekam(p, *uv(-.52, -.06), AZ + .9); m = M(); a, b = uv(.62, .0), uv(.96, .10); za, zb = p.z(*a), p.z(*b); tiang(m, (*a, za - .03), (*a, za + .40), .014, KAYU2); tiang(m, (*b, zb - .03), (*b, zb + .40), .014, KAYU2); lonceng_bambu(m, (*a, za + .39), (*b, zb + .39), 6); m.jadi('lonceng', bahan('bambu')); pohon(p, *uv(-.50, .80), .72, .036, 4, (-.02, 0), 5, .32); pohon(p, *uv(.62, .80), .76, .038, 6, (.02, 0), 5, .33); pohon(p, *uv(-1.02, .30), .74, .030, 9, (-.02, 0), 4, .26, **KEC); rumpun(p, [(*uv(-.20, .62), .15), (*uv(.40, .62), .15), (*uv(-.72, .14), .14), (*uv(.60, -.16), .12), (*uv(-.50, -.72), .13), (*uv(.70, -.78), .12), (*uv(-.92, -.36), .11)], pakis()); lebar(p, [(*uv(.10, 1.10), .16), (*uv(-.36, .22), .11)]); bunga(p, [uv(-.36, -.40), uv(.02, -.36), uv(.58, -.60), uv(-.80, -.16)], '#C79BFF'); return p, J
def tema():
    J = [(-1.0, -.02), (-.62, -.36), (-.18, -.48), (.26, -.62), (.66, -.40), (1.0, -.02)]
    k1 = dict(sd=el(.10, -.02, .24, .18, -.78, 4), L=.06, D=.14, landai=.13); p = dasar(rata(.06, .24, 23), [k1], J, sisi=23)
    x, y = uv(-.02, .60); g = pohon(p, x, y, .98, .056, 3, (.02, .0), 7, .48, warna=('#B5562A', '#FFC24B'), banir=1.6, tegak=.55); z = p.z(x, y); q = np.random.default_rng(4)
    for i in range(6): a = i / 6 * TAU + .3; d = .30 + .10 * (i % 2); P = np.array([x + math.cos(a) * d, y + math.sin(a) * d, z + .50 - .09 * (i % 3)]); lampion(P, .026, 9., '#FFB04A', (P[0], P[1], z + .74))
    pohon(p, *uv(-.80, .50), .86, .034, 7, (-.02, 0), 5, .31); pohon(p, *uv(.80, .52), .90, .036, 9, (.02, 0), 5, .32); rumpun(p, [(*uv(-1.0, .22), .15), (*uv(.98, .24), .15), (*uv(-.42, .18), .12), (*uv(.48, .16), .12), (*uv(-.40, -.86), .13), (*uv(.52, -.86), .12)], pakis()); lebar(p, [(*uv(-.46, .92), .20), (*uv(.46, .94), .20)]); semak(p, [(*uv(-.72, .16), .07), (*uv(.74, .12), .07)]); bunga(p, [uv(-.40, -.24), uv(-.32, -.62), uv(.06, -.34), uv(.42, -.40), uv(.10, -.78), uv(-.80, -.16), uv(.80, -.22)], '#FFD45A', .036); bongkah([(*uv(.42, -.10), .07, (.08, .07, .07), .4, 81, .6), (*uv(-.24, .06), .08, (.08, .07, .08), 1.4, 83, .6)]); return p, J

TINGGI = 1.10
SEMUA = dict(akar=akar, silsilah=silsilah, lapangan=lapangan, nusantara=nusantara, reruntuhan=reruntuhan, pluriverse=pluriverse, planet=planet, kebun=kebun, sekolah=sekolah, bunyi=bunyi, tema=tema)
if __name__ == '__main__':
    W, SP, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    for nama in (SEMUA if sys.argv[1] == 'semua' else sys.argv[1].split(',')):
        t0 = time.time(); sc = mulai(); kit.benih(4); cahaya(); kamera(3.05, W, round(W * TINGGI), ke=(0, 0, .40 + .5 * 3.05 * (TINGGI - 1) / math.cos(math.radians(31)))); p, J = SEMUA[nama](); L = lengkung(UV(J)); T_ = [[round(c, 4) for c in di_gambar((x, y, p.z(x, y) + .02))] for x, y in L]; json.dump({'jejak': T_}, open(f'{out}/{nama}.json', 'w')); print(nama, 'bangun', round(time.time() - t0, 1), flush=True); potret(f'{out}/{nama}', SP, len(sys.argv) > 5)
