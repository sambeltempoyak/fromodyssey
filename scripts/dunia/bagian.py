"""bagian.py: petak tanah, kolam, rumput, pohon, batu jalan. Dipakai oleh pulau-*.py"""
from kit import *
import kit

# ---------- petak: tanah + sisi terpotong + alas kayu ----------
class Petak:
    """h(x,y) tanah kasar; kolam = [dict(sd=f(x,y), L=tinggi permukaan, D=dalam, w=lebar tepi)], dari hulu ke hilir."""
    gersang = None                                                               # f(x, y): tanah terbuka di luar jalan (pulau 'planet')
    def __init__(s, h, kolam=(), R=1., sudut=.30, N=360, dasar=-.40, jalan=None, lebar_jalan=.10, Rx=None, Ry=None, kapur=.16):
        s.h0, s.kolam, s.R, s.N, s.dasar, s.jalan, s.lj, s.kapur = h, list(kolam), R, N, dasar, jalan, lebar_jalan, kapur; s.Rx, s.Ry, s.sudut = Rx or R, Ry or R, sudut
    def tepi(s, th):
        """jarak pusat ke tepi petak bersudut bulat pada arah th (superelips)"""
        p = 2 / max(.05, s.sudut) ; c, n = np.abs(np.cos(th)) / s.Rx, np.abs(np.sin(th)) / s.Ry; return (c ** p + n ** p) ** (-1 / p)
    def di_dalam(s, x, y, m=.0): return np.hypot(x, y) < s.tepi(np.arctan2(y, x)) - m
    def dekat_jalan(s, x, y):
        if s.jalan is None: return np.full(np.shape(x), 9.)
        P = np.asarray(s.jalan, float); x, y = np.asarray(x, float), np.asarray(y, float); d = np.full(x.shape, 9.)
        for a, b in zip(P[:-1], P[1:]):
            v = b[:2] - a[:2]; t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v @ v + 1e-9), 0, 1); d = np.minimum(d, np.hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t))
        return d
    def tinggi(s, x, y):
        x, y = np.asarray(x, float), np.asarray(y, float); z = s.h0(x, y); j = s.dekat_jalan(x, y) if s.jalan is not None else None
        for k in reversed(s.kolam):
            sd = k['sd'](x, y); L, D, w = k['L'], k['D'], k.get('w', .16); bibir = k.get('bibir', .022)
            luar = mix(L + bibir, z, sm(.02, k.get('landai', .20), sd)); dalam = L - D * sm(0, w, -sd) + bibir * sm(-.045, .0, sd); z = np.where(sd < 0, dalam, luar)
        return z
    def bangun(s, bahan_tanah, bahan_air=None, warna=None):
        N = s.N; g = np.linspace(-1, 1, N); u, v = np.meshgrid(g, g, indexing='ij'); m = np.maximum(np.abs(u), np.abs(v)); th = np.arctan2(v, u); rs = 1 / np.maximum(np.abs(np.cos(th)), np.abs(np.sin(th))); r = m * s.tepi(th); x, y = r * np.cos(th), r * np.sin(th); z = s.tinggi(x, y); 
        gx, gy = np.gradient(z); ax, ay = np.gradient(x), np.gradient(y); dx = np.stack([ax[0], ay[0], gx], -1); dy = np.stack([ax[1], ay[1], gy], -1); n = np.cross(dx, dy); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9; n = np.where(n[..., 2:3] < 0, -n, n); s.nz = n[..., 2]
        c = (warna or s.warna_baku)(x, y, z, s.nz); t = M(); t.tambah(np.stack([x, y, z], -1).reshape(-1, 3), [kisi(N, N)[:, ::-1]], np.concatenate([c, s.topeng(x, y, s.nz)], -1).reshape(-1, 7))
        i = np.arange(N); tepi = np.concatenate([np.column_stack([i, 0 * i]), np.column_stack([0 * i[1:] + N - 1, i[1:]]), np.column_stack([i[::-1][1:], 0 * i[1:] + N - 1]), np.column_stack([0 * i[1:-1], i[::-1][1:-1]])]); X, Y, Z = x[tepi[:, 0], tepi[:, 1]], y[tepi[:, 0], tepi[:, 1]], z[tepi[:, 0], tepi[:, 1]]; s.batas = np.column_stack([X, Y, Z]); s._sisi(t)
        o = t.jadi('tanah', bahan_tanah)
        if s.kolam and bahan_air:
            a = M()
            for k in s.kolam:
                sd = k['sd'](x, y); L = k['L']; q = kisi(N, N); ada = (sd < .012).reshape(-1); pakai = ada[q].all(1); q = q[pakai]
                if len(q): idx = np.unique(q); peta = np.full(N * N, -1); peta[idx] = np.arange(len(idx)); d = np.clip((L - z.reshape(-1)[idx]) / k.get('Dw', .30), 0, 1); bu = np.zeros(len(idx)); X0, Y0 = x.reshape(-1)[idx], y.reshape(-1)[idx]
                else: continue
                for f in k.get('buih', ()): bu = np.maximum(bu, f(X0, Y0))
                bu = np.maximum(bu, .40 * sm(-.05, 0, sd.reshape(-1)[idx])); a.tambah(np.column_stack([X0, Y0, np.full(len(idx), L)]), [peta[q][:, ::-1]], np.column_stack([d, bu, 0 * d]))
                sb = k['sd'](X, Y); rendah = (sb < .0) & (Z < L - .004)                                    # sisi terpotong: air terlihat seperti akuarium
                if rendah.any():
                    K = 9; tt = np.linspace(0, 1, K); V = np.stack([np.column_stack([X * 1.0005, Y * 1.0005, Z + (L - Z) * q_]) for q_ in tt]); idx2 = np.arange(len(X)); ok = rendah & np.roll(rendah, -1); f = [np.column_stack([r_ * len(X) + idx2[ok], r_ * len(X) + (idx2[ok] + 1) % len(X), (r_ + 1) * len(X) + (idx2[ok] + 1) % len(X), (r_ + 1) * len(X) + idx2[ok]]) for r_ in range(K - 1)]
                    C = np.stack([np.column_stack([np.clip(.30 + (L - Z) * (1 - q_) * 1.5, 0, 1), np.full(len(X), .42 if q_ > .93 else 0.), 0 * X]) for q_ in tt]); a.tambah(V.reshape(-1, 3), f, C.reshape(-1, 3))
            if a.n: a.jadi('air', bahan_air)
        return o
    def topeng(s, x, y, nz):
        """empat angka per titik untuk rupa 'tanah': jalan, kapur, di bawah air, sisi terpotong; ambangnya sama dengan warna_baku"""
        q = np.zeros(np.shape(x) + (4,))
        if s.jalan is not None: q[..., 0] = sm(s.lj, s.lj * .45, s.dekat_jalan(x, y) + .035 * fbm(x * 9, y * 9, 0., 21) + .012 * fbm(x * 38, y * 38, 0., 22, 2))
        if s.gersang is not None: q[..., 0] = np.maximum(q[..., 0], s.gersang(x, y))
        for kk in s.kolam: sd = kk['sd'](x, y); g = s.kapur * (1 + .55 * fbm(x * 5, y * 5, 0., 31)); q[..., 1] = np.maximum(q[..., 1], sm(g, g * .35, sd)); q[..., 2] = np.maximum(q[..., 2], sm(.0, -.03, sd))
        q[..., 1] = np.maximum(q[..., 1], sm(.80, .45, nz)); return q
    def _sisi(s, t, K=96):
        B = s.batas; n = len(B); w = np.linspace(0, 1, K); V, C = [], []; a = np.arctan2(B[:, 1], B[:, 0]); nx, ny = np.cos(a), np.sin(a)
        for q in w:
            z = B[:, 2] + (s.dasar - B[:, 2]) * q; dlm = B[:, 2] - z; g = .010 * fbm(B[:, 0] * 9, B[:, 1] * 9, z * 9, 3) * sm(0, .05, dlm); V.append(np.column_stack([B[:, 0] + nx * g, B[:, 1] + ny * g, z]))
            gel = .035 * fbm(B[:, 0] * 2.4, B[:, 1] * 2.4, 0 * z, 5) + .010 * fbm(B[:, 0] * 11, B[:, 1] * 11, 0 * z, 6); e = dlm + gel; hum, liat, okr, gel2 = hexa('#4A2C18'), hexa('#8A5528'), hexa('#C5834A'), hexa('#7A4A22')
            c = mix(hum, liat, sm(.055, .095, e)[:, None]); c = mix(c, okr, sm(.165, .205, e)[:, None]); c = mix(c, gel2, sm(.315, .365, e)[:, None]); k = fbm(B[:, 0] * 6, B[:, 1] * 6, z * 22, 8)[:, None]; c = c * (1 + .16 * k) * (1 - .30 * np.exp(-((e - .188) / .007) ** 2) - .24 * np.exp(-((e - .345) / .008) ** 2))[:, None]; C.append(np.column_stack([c, np.zeros((n, 3)), np.ones(n)]))
        V, C = np.concatenate(V), np.concatenate(C); t.tambah(V, [kisi(K, n, True)], C)
    def warna_baku(s, x, y, z, nz):
        a, b, c = hexa('#5C8A24'), hexa('#A6C437'), hexa('#3C6A1E'); k = fbm(x * 2.2, y * 2.2, 0., 11, 4)[..., None]; q = fbm(x * 7, y * 7, 0., 12, 3)[..., None]; w = mix(a, b, sm(-.25, .5, k)); w = mix(w, c, sm(.1, .6, -k) * .7) * (1 + .16 * q)
        tanah, tanah2 = hexa('#B98A52'), hexa('#8B6238')
        if s.jalan is not None: d = s.dekat_jalan(x, y) + .035 * fbm(x * 9, y * 9, 0., 21); w = mix(w, mix(tanah2, tanah, sm(-.4, .4, q)), (sm(s.lj, s.lj * .45, d) * .92)[..., None])
        for kk in s.kolam:
            sd = kk['sd'](x, y); g = s.kapur * (1 + .55 * fbm(x * 5, y * 5, 0., 31)); kap = mix(KAPUR2, KAPUR, sm(-.5, .4, q)) * (1 + .12 * k); w = mix(w, kap, sm(g, g * .35, sd)[..., None])
            dlm = np.clip((kk['L'] - z) / .22, 0, 1); pas = mix(hexa('#F0E3BC'), hexa('#9ED3C2'), dlm[..., None]); w = np.where((sd < 0)[..., None], pas * (1 + .22 * q), w)
        curam = sm(.80, .45, nz)[..., None]; w = mix(w, mix(KAPUR2, KAPUR, sm(-.4, .4, q)) * .95, curam); return w
    # ---- menebar ----
    def acak(s, n, topeng=None, tepi=.03, jalan=.0, air=.02):
        x = kit.rng.uniform(-s.Rx, s.Rx, n * 3); y = kit.rng.uniform(-s.Ry, s.Ry, n * 3); ok = s.di_dalam(x, y, tepi)
        if jalan: ok &= s.dekat_jalan(x, y) > jalan
        for k in s.kolam: ok &= k['sd'](x, y) > air
        if topeng is not None: ok &= kit.rng.uniform(0, 1, len(x)) < topeng(x, y)
        x, y = x[ok][:n], y[ok][:n]; e = .012; z = s.tinggi(x, y); nn = np.column_stack([-(s.tinggi(x + e, y) - z) / e, -(s.tinggi(x, y + e) - z) / e, np.ones(len(x))]); return np.column_stack([x, y, z]), nn / np.linalg.norm(nn, axis=1, keepdims=True)
    def z(s, x, y): return float(s.tinggi(np.array([float(x)]), np.array([float(y)]))[0])

def alas(p, tebal=.17, lebih=.035, nama='alas'):
    """papan kayu di bawah petak, dengan serat dan tepi tumpul"""
    n = 720; th = np.arange(n) / n * TAU; r = p.tepi(th); prof = [(lebih - .02, 0.), (lebih, -.014), (lebih, -tebal + .02), (lebih - .02, -tebal), (-.3, -tebal)]; V, C = [], []; a, b = hexa('#7B4A22'), hexa('#B9793A')
    for e, z in [(-.05, .001)] + prof:
        x, y = (r + e) * np.cos(th), (r + e) * np.sin(th); g = np.sin((z * 60 + 2.2 * fbm(x * 1.6, y * 1.6, z * 3, 4)) * 5 + x * 3) * .5 + .5; V.append(np.column_stack([x, y, p.dasar + z + 0 * x])); C.append(mix(a, b, (.25 + .6 * g)[:, None]))
    # sisi tegak dipecah halus supaya seratnya terlihat
    m = M(); K = 52; Vs, Cs = [], []
    for i in range(K):
        q = i / (K - 1); z = -.014 - (tebal - .034) * q; alur = math.exp(-((q - .46) / .030) ** 2); x, y = (r + lebih - .012 * alur) * np.cos(th), (r + lebih - .012 * alur) * np.sin(th); s_ = np.cumsum(np.hypot(np.diff(x, append=x[0]), np.diff(y, append=y[0]))); g = .5 + .9 * fbm(s_ * .8, 0., 3. if q < .46 else 8., 6); Vs.append(np.column_stack([x, y, p.dasar + z + 0 * x])); Cs.append(mix(a, b, np.clip((.66 if q < .46 else .44) + .30 * (g - .5), 0, 1)[:, None]) * (1 - .55 * alur))
    m.tambah(np.concatenate(V[:3]), [kisi(3, n, True)], np.concatenate(C[:3])); m.tambah(np.concatenate(Vs), [kisi(K, n, True)], np.concatenate(Cs)); m.tambah(np.concatenate(V[3:]), [kisi(3, n, True)], np.concatenate(C[3:])); return m.jadi(nama, bahan('kayu', kasar=.55, kilap=.4, bintik=.16, sb=24., bump=.15))

def batu_sisi(p, n=34, z=(-.30, -.12), s=3, uk=(.05, .11)):
    """batu pipih tertanam di sisi yang terpotong, seperti lapisan batu di dasar Mata Jitu"""
    r = np.random.default_rng(s); m = M(); th = np.sort(r.uniform(0, TAU, n))
    for i, a in enumerate(th):
        R = p.tepi(np.array([a]))[0]; zz = p.dasar + r.uniform(.03, .15); q = r.uniform(*uk); v, f, c = batu((q * 1.5, q * .7, q * .72), s * 50 + i, 7, 0, 3, hexa('#D8CDB4'), hexa('#8E8268')); T = matriks([[(R - .01) * math.cos(a), (R - .01) * math.sin(a), zz]], 1., a + math.pi / 2 + r.uniform(-.15, .15), 0, r.uniform(-.12, .12)); m.sebar((v, f, c), T)
    m.jadi('batu-sisi', bahan('batu', kasar=.85, bintik=.14, sb=26., bump=.35, sbump=40.))

def rumput(p, n=21000, uk=(.012, .034), topeng=None, jalan=.085, warna=('#4F8420', '#C9E04E')):
    """rumpun pendek yang memberi kesan beludru"""
    P, N = p.acak(n, topeng, .012, jalan, .055); ok = N[:, 2] > .74; P, N = P[ok], N[ok]; m = M(); r = kit.rng; b = M(); a0, a1 = hexa(warna[0]), hexa(warna[1])
    for i in range(5):
        a = i / 5 * TAU + .4; d = np.array([math.cos(a), math.sin(a), 0]); q = np.array([-d[1], d[0], 0]) * .135; k = .35 + .3 * (i % 2); b.tambah([-q, q, d * k * .5 + [0, 0, .62] + q * .6, d * k * .5 + [0, 0, .62] - q * .6, d * k + [0, 0, 1.]], [np.array([[0, 1, 2, 3]]), np.array([[3, 2, 4]])], np.array([a0 * .8, a0 * .8, mix(a0, a1, .6), mix(a0, a1, .6), a1]))
    k = fbm(P[:, 0] * 2.2, P[:, 1] * 2.2, 0., 11, 4); w = np.column_stack([1 + .25 * k + r.uniform(-.12, .12, len(P)), 1 + .10 * k + r.uniform(-.10, .10, len(P)), .9 + r.uniform(-.2, .2, len(P))]) * (.80 + .25 * sm(-.4, .4, k))[:, None]; w = np.where(r.uniform(0, 1, (len(P), 1)) < .045, w * [1.45, 1.12, .8], w)
    m.sebar(gabung(b), arahkan(P, N + r.normal(0, .12, N.shape), r.uniform(*uk, len(P)), r.uniform(0, TAU, len(P))), w); return m.jadi('rumput', bahan('rumput', 'daun', t=.3, ayun=.35))

def helai_rumput(warna=('#4F8420', '#C9E04E')):
    b = M(); a0, a1 = hexa(warna[0]), hexa(warna[1])
    for i in range(5):
        a = i / 5 * TAU + .4; d = np.array([math.cos(a), math.sin(a), 0]); q = np.array([-d[1], d[0], 0]) * .135; k = .35 + .3 * (i % 2); b.tambah([-q, q, d * k * .5 + [0, 0, .62] + q * .6, d * k * .5 + [0, 0, .62] - q * .6, d * k + [0, 0, 1.]], [np.array([[0, 1, 2, 3]]), np.array([[3, 2, 4]])], np.array([a0 * .8, a0 * .8, mix(a0, a1, .6), mix(a0, a1, .6), a1]))
    return gabung(b)
def rumput_tepi(p, n=2600, uk=(.018, .044), topeng=None, jalan=.075, s=12):
    """rumput yang menjuntai melewati bibir petak, supaya tepinya tidak seperti dipotong pisau"""
    r = np.random.default_rng(s); th = r.uniform(0, TAU, n); R = p.tepi(th) - r.uniform(0, .020, n) ; x, y = R * np.cos(th), R * np.sin(th); ok = p.dekat_jalan(x, y) > jalan * r.uniform(.5, 1.2, n)
    for k in p.kolam: ok &= k['sd'](x, y) > .05
    if topeng is not None: ok &= r.uniform(0, 1, n) < topeng(x, y)
    x, y, th = x[ok], y[ok], th[ok]; n = len(x); P = np.column_stack([x, y, p.tinggi(x, y) - .004]); k = fbm(x * 2.2, y * 2.2, 0., 11, 4); w = np.column_stack([1 + .25 * k + r.uniform(-.14, .14, n), 1 + .1 * k + r.uniform(-.1, .1, n), .9 + r.uniform(-.2, .2, n)]) * .92
    m = M(); m.sebar(helai_rumput(), arahkan(P, np.column_stack([np.cos(th) * .85, np.sin(th) * .85, .50 + 0 * th]) + r.normal(0, .26, (n, 3)), r.uniform(*uk, n), r.uniform(0, TAU, n)), w); return m.jadi('rumput-tepi', bahan('rumput', 'daun', t=.3, ayun=.35))
def gelagah(p, n=26, uk=(.055, .125), s=14):
    """rumpun rumput tinggi di tepi kolam"""
    r = np.random.default_rng(s); m = M(); b = helai(1., .040, 5, .15, .55, .35, ('#3F7A22', '#B9DC4A')); b = (b[0], b[1], b[2][:, :3])
    for kk in p.kolam:
        x, y = r.uniform(-p.Rx, p.Rx, 9000), r.uniform(-p.Ry, p.Ry, 9000); sd = kk['sd'](x, y); ok = (sd > .012) & (sd < .062) & p.di_dalam(x, y, .04) & (p.dekat_jalan(x, y) > .15) & (fbm(x * 3., y * 3., 0., s) > .02)
        for o in p.kolam: ok &= o['sd'](x, y) > .010
        x, y = x[ok][:n], y[ok][:n]
        for a, c in zip(x, y): j = r.integers(6, 11); z = p.z(a, c) - .006; q = r.uniform(0, TAU, j); m.sebar(b, matriks(np.column_stack([a + r.normal(0, .008, j), c + r.normal(0, .008, j), np.full(j, z)]), r.uniform(*uk, j), q, r.uniform(.75, 1.35, j)), 1 + r.uniform(-.15, .15, (j, 1)) * np.ones(3))
    if m.n: m.jadi('gelagah', bahan('rumput', 'daun', t=.3, ayun=.35))
def serasah(p, n=130, s=15, jalan=0.):
    """daun gugur di rumput dan di jalan"""
    lama = kit.rng; kit.rng = np.random.default_rng(s); P, N = p.acak(n, None, .04, jalan, .03); r = kit.rng; kit.rng = lama; m = M(); w = [hexa(c) for c in ('#B5652A', '#D89A3A', '#8A5A2A', '#C9B04A', '#A5452A', '#9FB23E')]; d = p.dekat_jalan(P[:, 0], P[:, 1])
    for i, (q, nn) in enumerate(zip(P, N)): g = helai(1., .30, 4, .30, r.uniform(.2, .8), .45, ('#FFFFFF', '#FFFFFF')); m.sebar(g, arahkan([q + [0, 0, .005 if d[i] < .09 else .020]], [nn + r.normal(0, .30, 3)], r.uniform(.018, .034), r.uniform(0, TAU)), [w[r.integers(0, 6)] * r.uniform(.8, 1.2)])
    if m.n: m.jadi('serasah', bahan('daun-gugur', 'daun'))
def kerikil_jalan(p, n=190, s=16):
    """batu kecil di jalan setapak"""
    r = np.random.default_rng(s); m = M(); J = np.asarray(p.jalan, float); i = r.integers(0, len(J) - 1, n); d = J[i + 1] - J[i]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; g = r.uniform(-1, 1, n); g = np.sign(g) * np.abs(g) ** .6 * .098; X = J[i] + (J[i + 1] - J[i]) * r.uniform(0, 1, (n, 1)) + np.column_stack([-d[:, 1], d[:, 0]]) * g[:, None]
    ok = p.di_dalam(X[:, 0], X[:, 1], .02)
    for k in p.kolam: ok &= k['sd'](X[:, 0], X[:, 1]) > .02
    X = X[ok]; Z = p.tinggi(X[:, 0], X[:, 1]); macam = [batu((1, .82, .62), 500 + j, 7, 0, 2, hexa(a), hexa(b)) for j, (a, b) in enumerate((('#D9CBAA', '#9A8868'), ('#C3B79E', '#847A68'), ('#B99A6E', '#7D5F3C'), ('#E3DAC4', '#A79C84')))]
    for j, (x, z) in enumerate(zip(X, Z)): k = .0032 + .0095 * r.uniform(0, 1) ** 2.2; m.sebar(macam[j % 4], matriks([[x[0], x[1], z + k * .25]], k, r.uniform(0, TAU), r.uniform(-.3, .3)))
    if m.n: m.jadi('kerikil-jalan', bahan('batu'))
def akar_sisi(p, n=64, s=17):
    """akar halus yang menembus sisi tanah yang terpotong; hanya di sisi yang tampak dari kamera"""
    r = np.random.default_rng(s); m = M()
    for th in -math.pi / 4 + r.uniform(-1.45, 1.45, n):
        R0 = p.tepi(np.array([th]))[0]; x, y = R0 * math.cos(th), R0 * math.sin(th)
        if any(k['sd'](np.array([x]), np.array([y]))[0] < .03 for k in p.kolam): continue
        L = min(r.uniform(.04, .24), p.z(x, y) - p.dasar - .05); t = np.linspace(0, 1, 13); a = th + r.uniform(-.10, .10) * t ** 1.3 + .014 * np.sin(t * r.uniform(5, 11) + r.uniform(0, 6)); R = p.tepi(a) + .004 + .006 * np.sin(np.pi * t); k = r.uniform(.0022, .0062)
        m.tambah(*tabung(np.column_stack([R * np.cos(a), R * np.sin(a), p.z(x, y) - .012 - L * t]), k * (1 - .82 * t), 6, mix(hexa('#7B5636'), hexa('#B08C62'), r.uniform(0, 1)), .1, 1))
    if m.n: m.jadi('akar-sisi', bahan('kulit'))
def dandani(p, topeng=None, tepi=2600):
    """hiasan kecil yang sama untuk semua petak"""
    if tepi: rumput_tepi(p, tepi, topeng=topeng)
    gelagah(p); serasah(p); akar_sisi(p)
    if p.jalan is not None: kerikil_jalan(p)

def tebar_batu(p, n=30, uk=(.018, .06), topeng=None, lumut=.4, s=4, jalan=.08, air=-.06):
    P, N = p.acak(n, topeng, .05, jalan, air); m = M(); r = np.random.default_rng(s)
    for i, q in enumerate(P): k = r.uniform(0, 1) ** 1.8 * (uk[1] - uk[0]) + uk[0]; v, f, c = batu((k, k * r.uniform(.7, 1), k * r.uniform(.5, .8)), s * 77 + i, 7, lumut, 3); m.sebar((v, f, c), matriks([q + [0, 0, k * .12]], 1., r.uniform(0, TAU)))
    if m.n: m.jadi('kerikil', bahan('batu'))
def bongkah(daftar, nama='bongkah'):
    """daftar = [(x, y, z, ukuran(3), rz, benih, lumut)]"""
    m = M()
    for x, y, z, uk, rz, s, l in daftar: m.sebar(batu(uk, s, 10, l, 4), matriks([[x, y, z]], 1., rz))
    return m.jadi(nama, bahan('batu', kasar=.85, bintik=.14, sb=26., bump=.35, sbump=40.))

def pijakan(p, titik, r=.125, s=2, tebal=.042):
    """batu jalan pipih: tempat tiap pelajaran berdiri. Mengembalikan letak permukaan atasnya."""
    m = M(); q = np.random.default_rng(s); atas = []
    for i, (x, y) in enumerate(titik):
        z = max(p.z(x, y), *[k['L'] - .01 for k in p.kolam if k['sd'](np.array([x]), np.array([y]))[0] < .02] or [-9]); n = 40; th = np.arange(n) / n * TAU; R = r * (1 + .07 * np.sin(th * 3 + q.uniform(0, 6)) + .045 * np.sin(th * 5 + q.uniform(0, 6))); V, C = [], []; a, b = hexa('#E4D2A6'), hexa('#A98F62')
        for e, h in ((.98, -tebal), (1.02, -.01), (1.0, tebal * .45), (.93, tebal * .72), (.80, tebal * .80), (.4, tebal * .82), (.0, tebal * .82)): xx, yy = x + R * e * np.cos(th), y + R * e * np.sin(th); V.append(np.column_stack([xx, yy, np.full(n, z + h)])); C.append(mix(b, a, sm(-.03, tebal * .7, h)) * (1 + .13 * fbm(xx * 16, yy * 16, h * 30, 41))[:, None])
        m.tambah(np.concatenate(V), [kisi(7, n, True)], np.concatenate(C)); atas.append((x, y, z + tebal * .82))
    m.jadi('pijakan', bahan('batu', kasar=.85, bintik=.14, sb=26., bump=.35, sbump=40.)); return atas

# ---------- tumbuhan ----------
def tajuk(m, c, uk, n=700, L=.085, s=0, warna=('#3E7A1C', '#C6E248'), rimbun=1.):
    """satu bantalan daun pipih"""
    r = np.random.default_rng(s + 99); th = r.uniform(0, TAU, n); ct = 1 - r.uniform(0, 1, n) ** 1.15 * 1.32; st = np.sqrt(np.clip(1 - ct ** 2, 0, 1)); d = np.column_stack([np.cos(th) * st, np.sin(th) * st, ct]); lob = 1 + .24 * fbm(np.cos(th) * 1.8, np.sin(th) * 1.8, s * 2.3, s) + .10 * np.sin(th * 5 + s)
    a, b, h = uk; e = np.array([a, b, h]); P = np.asarray(c) + d * e * np.column_stack([lob, lob, 1 + 0 * lob]) * r.uniform(.86, 1.04, n)[:, None]; N = d / e; N /= np.linalg.norm(N, axis=1, keepdims=True); N = N + r.normal(0, .30, N.shape); maju = np.column_stack([d[:, 0], d[:, 1], -.55 * np.ones(n)]) + r.normal(0, .35, (n, 3))
    g = helai(1., .27, 4, .22, .4, .45, warna); k = .42 + .58 * sm(-.5, .85, ct); w = np.column_stack([k * (1 + r.uniform(-.14, .20, n)), k * (1 + r.uniform(-.10, .10, n)), k * (1 + r.uniform(-.2, .2, n))]); m.sebar(g, arahkan(P, N, L * r.uniform(.7, 1.25, n), 0, maju), w)
    v, f = _I2; q = v * e * .80; q[:, 2] = np.where(q[:, 2] < 0, q[:, 2] * .35, q[:, 2] * .9); m.tambah(q + np.asarray(c) - [0, 0, h * .10], [f], hexa('#2F5E18') * .8)
_I2 = ikosfer(2)
KULIT = '#8A6440'
def pohon(p, x, y, T=1.3, r=.05, s=0, miring=(.05, .02), bantal=7, sebar=.42, L=.072, warna=('#3E7A1C', '#C6E248'), banir=.62, z=None, kulit=KULIT, daun=1.35, pipih=.30, tegak=.42, arah_akar=None):
    """batang berbanir, dahan, dan bantalan daun bertingkat (seperti pohon di Mata Jitu)"""
    q = np.random.default_rng(s * 13 + 1); z0 = (p.z(x, y) if z is None else z) - .03; n = 30; t = np.concatenate([[0, 0, 0], np.linspace(0, 1, n - 3)]); g = np.column_stack([x + miring[0] * T * t ** 1.5 + .022 * T * np.sin(t * 5 + s), y + miring[1] * T * t ** 1.5 + .018 * T * np.cos(t * 4.2 + s * 2), z0 + T * t]); R = r * (1 - .66 * t) * (1 + .5 * np.exp(-t * 14)); besar = banir > 1.2; g[:3, 2] -= np.array([1., .62, .28]) * (.13 if besar else .06); R[:3] *= np.array([1.30, 1.20, 1.09] if besar else [1.04, 1.03, 1.01]); k = M(); w0 = hexa(kulit)
    k.tambah(*tabung(g, R, 72 if besar else 34, w0, .16, s, banir, arah_akar=arah_akar, wfun=lambda u, th: .78 + .30 * np.sin(th * 7 + u * 9) * .5 + .25 * u, tinggi=T)); d = M()
    for i in range(bantal):
        f = tegak + (1 - tegak) * (i + .5) / bantal; pg = np.array([np.interp(f, t, g[:, j]) for j in range(3)]); a = i * 2.399 + s; jauh = sebar * (1.05 - .70 * ((f - tegak) / (1 - tegak)) ** 1.6) * q.uniform(.75, 1.1); u = np.array([math.cos(a), math.sin(a), 0]); c = pg + u * jauh * .62 + [0, 0, .10 * T * q.uniform(.5, 1.1)]; tt = np.linspace(0, 1, 7)[:, None]; k.tambah(*tabung(pg + (c - pg) * tt + np.array([0, 0, .05 * T]) * np.sin(tt * np.pi) * -.4, np.linspace(r * .36, r * .12, 7), 7, w0 * .9, .1, i)); lb = jauh * q.uniform(.62, .85) + .05; tajuk(d, c, (lb, lb * q.uniform(.8, 1.05), lb * pipih), int(620 * daun * (lb / .3) ** 1.6) + 120, L, s * 10 + i, warna)
    c = g[-1] + [0, 0, .02]; lb = sebar * .52; tajuk(d, c, (lb, lb, lb * pipih * 1.25), int(620 * daun * (lb / .3) ** 1.6) + 160, L, s * 10 + 9, warna); k.jadi('batang', bahan('kulit', kasar=.85, bintik=.20, sb=30., bump=.5, sbump=34.)); d.jadi('tajuk', bahan('daun', 'daun')); return g
def rumpun(p, daftar, satu, nama='paku', n=11, rebah=(.05, .75), s=1):
    """daftar = [(x, y, skala)]; satu = hasil pakis()/helai()"""
    m = M()
    for i, (x, y, k) in enumerate(daftar): v, f, c = roset(satu, n, rebah, s=s + i); m.sebar((v, f, c), matriks([[x, y, p.z(x, y) - .01]], k, i * 1.7), None if i % 3 else [[1.12, 1.06, .9]])
    return m.jadi(nama, bahan('daun', 'daun'))
def semak(p, daftar, warna=('#2F6B1E', '#8CC63A'), L=.07, s=5):
    m = M()
    for i, (x, y, k) in enumerate(daftar): tajuk(m, (x, y, p.z(x, y) + k * .25), (k, k * .92, k * .72), int(420 * (k / .16) ** 1.5) + 60, L, s + i, warna)
    return m.jadi('semak', bahan('daun', 'daun'))
def palem(p, x, y, T=.9, s=0, L=.55, n=13, miring=(.12, 0), warna=('#2D6A20', '#93C83C')):
    z0 = p.z(x, y) - .02; t = np.linspace(0, 1, 18); g = np.column_stack([x + miring[0] * t ** 1.7, y + miring[1] * t ** 1.7, z0 + T * t]); k = M(); k.tambah(*tabung(g, .026 * (1 - .35 * t) * (1 + .5 * np.exp(-t * 16)) * (1 + .10 * (np.arange(18) % 2)), 12, hexa('#9A7B55'), .05, s)); k.jadi('batang-palem', bahan('kulit')); v, f, c = pakis(1., 20, .30, 1.05, warna, .55, .030); m = M(); q = np.random.default_rng(s); a = np.arange(n) / n * TAU + q.uniform(-.15, .15, n); m.sebar((v, f, c), matriks(np.tile(g[-1], (n, 1)), L * q.uniform(.85, 1.1, n), a, q.uniform(-.25, .45, n)), 1 + q.uniform(-.15, .15, (n, 1)) * np.ones(3)); m.jadi('daun-palem', bahan('daun', 'daun')); return g[-1]
def lebar(p, daftar, warna=('#1F5A24', '#6DB53B'), L=1., W=.36, n=8, rebah=(-.1, .75), lengkung=.55, s=3, nama='talas'):
    """tumbuhan berdaun lebar (talas, pisang-pisangan)"""
    satu = helai(L, W, 9, .16, lengkung, .40, warna); v, f, c = satu; v = v + [0, .18, .10]; ta = tabung(np.array([[0, 0, 0], [0, .06, .05], [0, .18, .10]]), .012, 5, hexa(warna[0]), ujung=False); m = M(); m.tambah(v, f, c); m.tambah(*ta); return rumpun(p, daftar, gabung(m), nama, n, rebah, s)
def sulur(titik, r=.008, daun=0, s=0, warna='#5B6E2A'):
    P = np.asarray(titik, float); m = M(); m.tambah(*tabung(P, r, 6, hexa(warna), ujung=False)); m.jadi('sulur', bahan('kulit'))
def bunga(p, daftar, warna='#F26B4E', s=.03):
    m = M(); r = np.random.default_rng(3); satu = helai(1., .34, 4, .2, .5, .6, (warna, warna)); v, f, c = roset(satu, 5, (.2, .3), (1, 1)); pus = _I2[0] * .22 + [0, 0, .28]
    for x, y in daftar: z = p.z(x, y); T = matriks([[x, y, z + r.uniform(.03, .07)]], s * r.uniform(.8, 1.2), r.uniform(0, 6), r.uniform(-.4, .4)); m.sebar((v, f, c), T); m.sebar((pus, [_I2[1]], np.tile(hexa('#FFD45A'), (len(pus), 1))), T)
    return m.jadi('bunga', bahan('bunga', 'daun', t=.25, tembus=(1.1, 1., .9)))
def jamur(p, daftar, warna='#E8553A', nyala=False):
    m = M(); r = np.random.default_rng(8)
    for x, y, k in daftar:
        z = p.z(x, y) - .005; a = r.uniform(-.2, .2, 2); P = np.array([[x, y, z], [x + a[0] * k * .3, y + a[1] * k * .3, z + k * .5], [x + a[0] * k * .5, y + a[1] * k * .5, z + k]]); m.tambah(*tabung(P, [k * .13, k * .10, k * .09], 10, hexa('#F3E8CF'))); n = 22; th = np.arange(n) / n * TAU; V, C = [], []
        for e, h in ((.12, .92), (.50, .86), (.60, .92), (.56, 1.06), (.38, 1.24), (.15, 1.34), (0, 1.36)): V.append(np.column_stack([P[2, 0] + k * e * np.cos(th), P[2, 1] + k * e * np.sin(th), np.full(n, z + k * h)])); C.append(np.tile(hexa('#F5E7CC') if h <= .9 else hexa(warna) * (.85 + .3 * h - .3), (n, 1)))
        m.tambah(np.concatenate(V), [kisi(7, n, True)], np.concatenate(C))
    return m.jadi('jamur', bahan('jamur', kasar=.45, kilap=.5))
def terjun(jalur, lebar=.2, s=0, nama='jatuh'):
    """helai air terjun: jalur = [(x,y,z)...] dari bibir ke kaki; lebar bisa berubah"""
    P = np.asarray(jalur, float); n = 26; t = np.linspace(0, 1, len(P)); T = np.linspace(0, 1, n); Q = np.column_stack([np.interp(T, t, P[:, j]) for j in range(3)]); a = P[-1, :2] - P[0, :2]; a = a / (np.linalg.norm(a) + 1e-9); q = np.array([-a[1], a[0], 0]); k = 34; u = np.linspace(-1, 1, k); W = np.interp(T, t, np.broadcast_to(np.asarray(lebar, float), (len(P),))); V = Q[:, None] + q * (u[None, :, None] * W[:, None, None] * .5); V[..., :2] += a * (.022 * (1 - u ** 2)[None, :, None] + .012 * fbm(u * 5, 0., s)[None, :, None]) * sm(0, .3, T)[:, None, None]; m = M(); se = fbm(np.tile(u * 9, (n, 1)), np.tile(T[:, None] * 1.6, (1, k)), 0., s + 3, 4); g = np.clip(.52 + .62 * se + .42 * T[:, None] ** 2, 0, 1); m.tambah(V.reshape(-1, 3), [kisi(n, k)], np.column_stack([np.full(n * k, .46), g.ravel(), 0 * g.ravel()])); return m.jadi(nama, bahan('air', 'air'))

def terjun2(p, A, B, La, Lb, lebar=(.20, .28), s=0, nama='jatuh', keluar=.020):
    """air jatuh dari kolam di A (tinggi La) ke kolam di B (tinggi Lb): helainya menempel pada batu yang dilewati"""
    A, B = np.asarray(A, float), np.asarray(B, float); n, k = 60, 36; t = np.linspace(0, 1, n); u = np.linspace(-1, 1, k); d = B - A; d = d / np.linalg.norm(d); q = np.array([-d[1], d[0]]); W = np.interp(t, [0, 1], lebar); X = A[0] + (B[0] - A[0]) * t[:, None] + q[0] * u[None] * W[:, None] / 2; Y = A[1] + (B[1] - A[1]) * t[:, None] + q[1] * u[None] * W[:, None] / 2; Z = p.tinggi(X, Y); Z = np.minimum(np.maximum.accumulate(Z[::-1], 0)[::-1], La + .004); Z = np.maximum(np.minimum(Z + keluar, La + .006), Lb - .004); tebal = keluar * .9 * np.sqrt(np.clip(1 - u ** 2, 0, 1))[None]; turun = np.clip(-np.gradient(Z, axis=0) * n / np.linalg.norm(B - A) / 2.2, 0, 1); X = X + d[0] * (tebal + .014 * fbm(u * 6, 0., s)[None]) * (.4 + turun); Y = Y + d[1] * (tebal + .014 * fbm(u * 6, 0., s)[None]) * (.4 + turun)
    jl = np.concatenate([np.zeros((1, k)), np.cumsum(np.sqrt(np.diff(X, axis=0) ** 2 + np.diff(Y, axis=0) ** 2 + np.diff(Z, axis=0) ** 2), 0)]); jl = jl / jl[-1:]; se = fbm(np.tile(u * 10, (n, 1)), jl * 1.8, 0., s + 3, 4); g = np.clip(.30 + .60 * se + .34 * jl ** 1.5 + .30 * turun, 0, 1); m = M(); m.tambah(np.stack([X, Y, Z], -1).reshape(-1, 3), [kisi(n, k)[:, ::-1]], np.column_stack([np.full(n * k, .40), g.ravel(), 0 * g.ravel()])); return m.jadi(nama, bahan('air', 'air'))

# ---------- jarak ----------
def sd_elips(cx, cy, a, b, rot=0., gel=.12, s=0):
    ca, sa = math.cos(rot), math.sin(rot)
    def f(x, y): X, Y = (x - cx) * ca + (y - cy) * sa, -(x - cx) * sa + (y - cy) * ca; k = np.hypot(X / a, Y / b); th = np.arctan2(Y / b, X / a); return (k - 1 - gel * fbm(np.cos(th) * 1.6, np.sin(th) * 1.6, s * 1.7, s)) * min(a, b)
    return f
def sd_sungai(P, w, gel=.03, s=0):
    P = np.asarray(P, float); w = np.broadcast_to(np.asarray(w, float), (len(P),))
    def f(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float); d = np.full(x.shape, 9.)
        for i in range(len(P) - 1): a, b = P[i], P[i + 1]; v = b - a; t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1]) / (v @ v), 0, 1); d = np.minimum(d, np.hypot(x - a[0] - v[0] * t, y - a[1] - v[1] * t) - (w[i] + (w[i + 1] - w[i]) * t))
        return d + gel * fbm(x * 4.2, y * 4.2, 0., s)
    return f
buih_di = lambda cx, cy, r, k=.8: (lambda x, y: k * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r ** 2))
