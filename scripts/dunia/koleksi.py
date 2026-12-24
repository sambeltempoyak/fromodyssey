"""koleksi.py: pot, bibit, dan dasar akuarium untuk ruang Koleksi (#/koleksi), dan ikon kapsulnya. python koleksi.py <sampel> <folder> [nama,...]"""
import sys, time
from benda import *
from bagian import _I2
from ikon import Rata

class Datar:
    kolam = []
    def z(s, x, y): return 0.
    def tinggi(s, x, y): return np.zeros(np.shape(x))

def pot(warna='#C8693A', r=.30, t=.46, s=0):
    """pot tanah liat: badan melebar ke atas, bibir tebal, tanah di dalamnya"""
    n = 64; th = np.arange(n) / n * TAU; V, C = [], []; w = hexa(warna)
    prof = [(0, 0), (.66, 0), (.70, .02), (.80, .30), (.90, .72), (.91, .76), (1.02, .78), (1.05, .82), (1.05, .95), (1.02, 1.0), (.94, 1.0), (.91, .96), (.90, .90), (.55, .915), (0, .93)]
    for i, (e, h) in enumerate(prof):
        x, y = r * e * np.cos(th), r * e * np.sin(th); V.append(np.column_stack([x, y, np.full(n, h * t)])); c = hexa('#5A3A22') if i > 11 else w * (.80 + .28 * h)
        C.append(np.tile(c, (n, 1)) * (1 + .16 * fbm(x * 9, y * 9, h * 5, 11 + s))[:, None])
    m = M(); m.tambah(np.concatenate(V), [kisi(len(prof), n, True)], np.concatenate(C)); m.jadi('pot', bahan('cat', kasar=.72, kilap=.18)); return t * .92

def daun_tunas(m, z, k, warna=('#5E9A2E', '#C3E45A')):
    g = helai(1., .52, 7, .16, .55, .45, warna); m.tambah(*tabung([[0, 0, z - .02], [.006, 0, z + k * .5], [0, .004, z + k]], [.016 * k * 3, .012 * k * 3, .009 * k * 3], 8, hexa('#7FA83A')))
    for a, L, rb in ((AZ + 1.2, 1., .15), (AZ - 1.7, .92, .18), (AZ + 2.9, .55, -.35)): m.sebar(g, T((0, 0, z + k * .97), a, rb, 0, k * L))

I = {}
def gb(f): I[f.__name__] = f; return f
@gb
def tunas():
    """belum terbuka: pot dengan tunas dua daun"""
    z = pot('#B9A088', s=3); m = M(); daun_tunas(m, z, .26); m.jadi('tunas', bahan('daun', 'daun')); return 1.0, 1.26, .55
def _bibit(warna, daun, s, bentuk):
    z = pot(warna, s=s); m = M(); k = M(); c = hexa('#7A5530')
    k.tambah(*tabung([[0, 0, z - .03], [.012, 0, z + {'rimbun': .16, 'lebar': .04}.get(bentuk, .12)], [-.008, .006, z + {'rimbun': .34, 'lebar': .10}.get(bentuk, .24)]], [.030, .024, .018], 10, c)); k.jadi('batang', bahan('kulit'))
    if bentuk == 'rimbun':
        for x, u, h, b in ((0, 0, .46, .27), (-.20, -.02, .30, .20), (.20, .02, .31, .20), (.02, -.10, .24, .17)): p = uv(x, u); tajuk(m, (p[0], p[1], z + h), (b, b, b * .74), int(300 * (b / .2) ** 1.5), .12, s + int(h * 50), daun)
    elif bentuk == 'lebar':
        g = helai(1., .42, 9, .16, .60, .40, daun)
        for i in range(11): m.sebar(g, T((0, 0, z + .10 + .022 * i), AZ + i * 2.4, 1.05 - .085 * i, 0, .40 + .012 * i))
    else:
        g = pakis(1., 16, .30, 1.0, daun, .60, .04)
        for i in range(10): m.sebar(g, T((0, 0, z + .20), AZ + i * 2.4, 1.10 - .08 * i, 0, .46 + .012 * i))
    m.jadi('daun', bahan('daun', 'daun')); return 1.0, 1.26, .55
@gb
def bibit_a(): return _bibit('#C8693A', ('#3E7A1C', '#C6E248'), 1, 'rimbun')
@gb
def bibit_b(): return _bibit('#B65A34', ('#2C6B22', '#9FD052'), 2, 'lebar')
@gb
def bibit_c(): return _bibit('#D07B45', ('#2F7030', '#A8D860'), 5, 'pakis')

def ikon_koleksi():
    Rata(.44, s_=23); z = pot('#D2703E', .22, .30, 4); m = M(); daun_tunas(m, z, .27, ('#4C9426', '#D3EE5C')); m.jadi('tunas', bahan('daun', 'daun')); return .46, .25

def kam(W, H, lebar_, ke, el):
    sc = bpy.context.scene; c = bpy.data.cameras.new('k'); c.type = 'ORTHO'; c.ortho_scale = lebar_; c.sensor_fit = 'HORIZONTAL'; o = bpy.data.objects.new('k', c); e = math.radians(el); a = AZ; d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    o.location = Vector(ke) + d * 8; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = W, H

def dasar():
    """dasar akuarium: pasir bergelombang, batu, akar kayu, dan tanaman air. Lebarnya di sumbu u (kanan di layar)."""
    q = kit.rng; W = 4.4; nu, nv = 260, 60; u, v = np.meshgrid(np.linspace(-W / 2, W / 2, nu), np.linspace(-.75, .85, nv), indexing='ij'); tanah = lambda a, b: .05 * fbm(np.asarray(a) * 1.6, np.asarray(b) * 2.2, 0., 4) + .012 * np.sin(np.asarray(b) * 34 + 3 * fbm(np.asarray(a) * 2, b, 0., 7)) + .10 * sm(-.3, .85, b)
    z = tanah(u, v); x, y = uv(u, v); c = mix(hexa('#D9BC82'), hexa('#F6E3B0'), sm(-.4, .5, fbm(u * 20, v * 20, 0., 9))[..., None]); m = M(); P = np.stack([x, y, z], -1); m.tambah(P.reshape(-1, 3), [kisi(nu, nv)], c.reshape(-1, 3))
    muka = np.stack([np.stack([x[:, 0], y[:, 0], z[:, 0]], -1), np.stack([x[:, 0], y[:, 0], 0 * z[:, 0] - .5], -1)], 0); m.tambah(muka.reshape(-1, 3), [kisi(2, nu)], hexa('#C9A76A')); m.jadi('pasir', bahan('batu'))
    B = []
    for a, b, k, h in ((-1.75, .35, .30, .26), (-1.42, .12, .17, .13), (-1.95, .02, .13, .10), (1.62, .40, .34, .30), (1.95, .12, .18, .14), (1.30, .10, .13, .10), (.15, .50, .15, .12), (-.35, -.15, .07, .05), (.62, -.25, .08, .05), (-1.05, -.30, .06, .04)): X = uv(a, b); B.append((*X, float(tanah(a, b)) + h * .30, (k, k * .8, h), a * 3, int(abs(a * 10)), .45))
    bongkah(B); k = M(); A = np.array([[-.95, .42], [-.70, .40], [-.42, .34], [-.10, .30], [.24, .36], [.48, .40]]); H = np.array([.05, .20, .30, .27, .40, .62])
    P = np.array([[*uv(a, b), h] for (a, b), h in zip(A, H)]); k.tambah(*tabung(P, [.095, .085, .075, .065, .05, .02], 14, hexa('#7A4C2A'), .2, 3))
    for i, d in ((2, (-.22, -.05, .34)), (3, (.10, -.14, .22)), (1, (-.10, -.20, -.12))): e = P[i] + np.array([*uv(d[0], d[1]), d[2]]); k.tambah(*tabung([P[i], (P[i] + e) / 2 + [0, 0, .03], e], [.05, .035, .012], 10, hexa('#6E4426'), .2, i))
    k.jadi('akar', bahan('kulit')); g = M(); lurus = helai(1., .075, 12, .3, .35, .22, ('#2E7D3A', '#9BD86A')); merah = helai(1., .22, 8, .2, .5, .3, ('#A83A3A', '#F0906A')); hijau = helai(1., .26, 8, .2, .5, .35, ('#2F7F33', '#B4E468'))
    for a0, b0, n, t in ((-2.05, .55, 26, .95), (-1.55, .65, 22, .75), (-.85, .62, 18, .60), (.85, .62, 24, .80), (1.25, .66, 20, .62), (2.08, .52, 28, 1.0)):
        a, b = a0 + q.normal(0, .10, n), b0 + q.normal(0, .06, n); X, Y = uv(a, b); g.sebar(lurus, arahkan(np.column_stack([X, Y, tanah(a, b) - .02]), np.column_stack([q.normal(0, 1, n), q.normal(0, 1, n), 0 * a]), t * q.uniform(.6, 1.1, n), 0, np.column_stack([q.normal(0, .14, n), q.normal(0, .14, n), 1 + 0 * a])))
    for a, b, d, kk, nn in ((-1.15, .30, merah, .42, 16), (1.02, .30, merah, .46, 16), (-.60, .10, hijau, .34, 14), (.55, .18, hijau, .36, 14), (1.72, -.05, hijau, .28, 13), (-1.62, -.12, hijau, .28, 13), (.02, .02, hijau, .12, 10)):
        v_, f_, c_ = roset(d, nn, (.55, .7), s=int(abs(a * 9))); g.sebar((v_, f_, c_), matriks([[*uv(a, b), float(tanah(a, b)) - .01]], kk, a))
    g.jadi('tanaman', bahan('daun', 'daun')); kr = M(); n = 90; a, b = q.uniform(-W / 2, W / 2, n), q.uniform(-.7, .4, n)
    for i in range(n): kr.sebar(batu((1, .85, .6), i % 7, 8, .3, 2), T((*uv(a[i], b[i]), float(tanah(a[i], b[i])) + .004), a[i] * 9, 0, 0, q.uniform(.012, .032)))
    kr.jadi('kerikil', bahan('batu'))

if __name__ == '__main__':
    SP, out = int(sys.argv[1]), sys.argv[2]; mau = sys.argv[3].split(',') if len(sys.argv) > 3 else list(I) + ['koleksi', 'dasar']
    for n in mau:
        sc = mulai(); kit.benih(5)
        if n == 'dasar': cahaya(kuat=4.4, langit=1.1, arah=(-.30, -.50, .95)); dasar(); kam(1800, 640, 4.2, (0, 0, .50), 13)
        elif n == 'koleksi': cahaya(kuat=4.6); sc.view_settings.exposure = .05; r, t = ikon_koleksi(); kamera(r * 2 * 1.12, 320, 320, ke=(0, 0, t), jauh=6.)
        else: cahaya(kuat=4.4, arah=(-.05, -.80, .75)); sc.view_settings.exposure = .05; w, h, t = I[n](); kam(300, round(300 * h / w), w, (0, 0, t), 16)
        potret(f'{out}/{n}', SP, False)
