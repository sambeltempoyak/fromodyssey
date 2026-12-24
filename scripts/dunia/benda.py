"""benda.py: benda-benda di atas petak (kayu, kain, kertas, batu bata, lampion, perahu, dan seterusnya)"""
from bagian import *
import kit
KAYU, KAYU2, KAYU3 = hexa('#A8713C'), hexa('#7A4C25'), hexa('#C99A5B')
uv = lambda u, v: ((u - v) / 2 ** .5, (u + v) / 2 ** .5)           # u = kanan di layar, v = menjauh; ke x, y dunia
def UV(daftar): return [uv(*q) for q in daftar]
AZ = math.pi / 4                                                    # putaran supaya sisi depan benda menghadap kamera

def balok(uk, r=.15, n=5, warna=KAYU, serat=.0, s=0):
    """balok bertepi tumpul; uk = ukuran penuh; r = ketumpulan relatif terhadap sisi terpendek"""
    h = np.asarray(uk, float) / 2; R = r * h.min() * 2; g = np.linspace(-1, 1, n + 1); V, f, k = [], [], 0; a, b = np.meshgrid(g, g, indexing='ij'); o = np.ones_like(a)
    for sb, P in ((1, (a, b, o)), (-1, (b, a, -o)), (1, (o, a, b)), (-1, (-o, b, a)), (1, (b, o, a)), (-1, (a, -o, b))):
        p = np.stack(P, -1).reshape(-1, 3) * h; q = np.clip(p, -(h - R), h - R); d = p - q; l = np.linalg.norm(d, axis=1, keepdims=True); V.append(q + np.where(l > 1e-9, d / (l + 1e-12), 0) * R); f.append(kisi(n + 1, n + 1)[:, ::-1] + k); k += (n + 1) ** 2
    V = np.concatenate(V); W = np.tile(np.asarray(warna, float), (len(V), 1))
    j = int(np.argmax(h))
    if serat: W = W * (1 + serat * fbm(V[:, (j + 1) % 3] * 60, V[:, (j + 2) % 3] * 60, V[:, j] * 5, s))[:, None]
    W = np.column_stack([W[:, :3], V[:, j] + s * 1.7, V[:, (j + 1) % 3] + s * .31, V[:, (j + 2) % 3], np.ones(len(V))])      # arah serat untuk rupa.py
    return V, f, W
def T(p, rz=0., rx=0., ry=0., sk=1.): return matriks([p], sk, rz, rx, ry)
def pasang(m, b, p, rz=0., rx=0., ry=0., sk=1.): m.sebar(b, T(p, rz, rx, ry, sk))
def tiang(m, a, b, r=.018, warna=KAYU2, k=10, s=0): t = np.linspace(0, 1, 6)[:, None]; m.tambah(*tabung(np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t, r, k, warna, .10, s))
def tali(m, a, b, kendur=.1, r=.005, warna='#D8C49A', n=16): t = np.linspace(0, 1, n)[:, None]; a, b = np.asarray(a, float), np.asarray(b, float); m.tambah(*tabung(a + (b - a) * t - np.array([0, 0, 1.]) * kendur * 4 * t * (1 - t), r, 6, hexa(warna)))
def kain(m, f, nu=22, nv=22, warna='#E7873A', garis=None):
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = np.stack(f(u, v), -1).reshape(-1, 3); c = np.tile(hexa(warna), (len(P), 1)); w = (1 + .06 * fbm(u * 5, v * 5, 0., 9)).reshape(-1, 1)
    if garis: c = np.where((garis[1](u, v).reshape(-1, 1)), hexa(garis[0]), c)
    m.tambah(P, [kisi(nu, nv)], c * w); m.tambah(P - [0, 0, .004], [kisi(nu, nv)[:, ::-1]], c * w * .8)
def kertas(m, p, uk=(.09, .12), rz=0., rx=math.pi / 2, ry=0., warna='#F7EED8', tinta='#6B5A44', s=0, baris=6, lengkung=.012, dekor=None):
    """selembar kertas tegak dengan baris tulisan; bisa digambari lewat dekor(u, v, c)"""
    nu, nv = 13, 25; u, v = np.meshgrid(np.linspace(-.5, .5, nu), np.linspace(-.5, .5, nv), indexing='ij'); z = lengkung * (4 * u ** 2 - .3) + lengkung * 1.6 * np.maximum(0, -v - .25) ** 2 * 6; c = np.tile(hexa(warna), (nu * nv, 1)).reshape(nu, nv, 3).copy(); q = np.random.default_rng(s)
    for b in range(baris): y = .30 - b * .11; pj = q.uniform(.25, .40); w = (np.abs(v - y) < .022) & (u > -.38) & (u < pj); c[w] = hexa(tinta)
    if dekor: dekor(u, v, c)
    P = np.stack([u * uk[0], v * uk[1], z], -1).reshape(-1, 3); m.sebar((P, [kisi(nu, nv)], c.reshape(-1, 3)), T(p, rz, rx, ry)); m.sebar((P - [0, 0, .0015], [kisi(nu, nv)[:, ::-1]], c.reshape(-1, 3) * .8), T(p, rz, rx, ry))
def buku(m, p, uk=(.12, .16, .035), rz=0., rx=0., ry=0., warna='#B8452F'):
    a, b, c = uk; M4 = T(p, rz, rx, ry); g = hexa(warna)
    for z, t in ((c / 2, .006), (-c / 2, .006)): v, f, w = balok((a, b, t), .3, 2, g); m.sebar((v + [0, 0, z], f, w), M4)
    v, f, w = balok((.007, b, c + .004), .3, 2, g * .9); m.sebar((v + [-a / 2, 0, 0], f, w), M4); v, f, w = balok((a * .94, b * .94, c * .86), .05, 3, hexa('#F4E9CC')); w = w * (1 + .10 * np.sin(v[:, 2] * 900))[:, None]; m.sebar((v + [.002, 0, 0], f, w), M4)
def buku_buka(m, p, uk=(.30, .20), rz=0., rx=0., ry=0., warna='#B8452F', s=0):
    nu, nv = 41, 22; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-.5, .5, nv), indexing='ij'); z = .10 * np.sqrt(np.abs(u)) * (1 - .55 * np.abs(u)) * uk[0]; c = np.tile(hexa('#FBF3DC'), (nu * nv, 1)).reshape(nu, nv, 3).copy()
    for b in range(8): w = (np.abs(v - (.36 - b * .10)) < .018) & (np.abs(u) > .14) & (np.abs(u) < .84); c[w] = hexa('#7A6A52')
    P = np.stack([u * uk[0] / 2, v * uk[1], z], -1).reshape(-1, 3); M4 = T(p, rz, rx, ry); m.sebar((P + [0, 0, .008], [kisi(nu, nv)[:, ::-1]], c.reshape(-1, 3)), M4); v2, f, w = balok((uk[0] * 1.05, uk[1] * 1.06, .010), .3, 3, hexa(warna)); m.sebar((v2, f, w), M4); e = balok((uk[0] * .98, uk[1] * .99, .016), .05, 3, hexa('#EADDBB')); m.sebar((e[0] + [0, 0, .010], e[1], e[2]), M4)
def lampion(p, r=.035, kuat=9., warna='#FFA63D', gantung=None):
    m, k = M(), M(); v, f = _I2; k.tambah(v * [r, r, r * 1.25] + p, [f], hexa(warna)); k.jadi('nyala', bahan('nyala', 'cahaya', kuat=1.9)); x, y, z = p
    for dz in (-1, 1): m.tambah(*tabung([[x, y, z + dz * r * 1.05], [x, y, z + dz * r * 1.38]], r * .62, 12, KAYU2 * .7))
    for i in range(6): a = i / 6 * TAU; t = np.linspace(-1, 1, 9); q = np.sqrt(np.clip(1 - (t * .92) ** 2, 0, 1)); m.tambah(*tabung(np.column_stack([x + np.cos(a) * q * r * 1.06, y + np.sin(a) * q * r * 1.06, z + t * r * 1.18]), r * .05, 5, KAYU2 * .7))
    if gantung is not None: tali(m, gantung, (x, y, z + r * 1.4), 0, .004)
    m.jadi('rangka-lampion', bahan('kayu-benda', kasar=.6, kilap=.3)); l = bpy.data.lights.new('l', 'POINT'); l.energy = r * 34 * kuat / 9; l.color = (1., .62, .28); l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; bpy.context.scene.collection.objects.link(o)
def api(p, k=.1, s=0):
    """unggun kecil"""
    x, y, z = p; r = np.random.default_rng(s); m = M()
    for i in range(5): a = i / 5 * TAU + .3; tiang(m, (x + math.cos(a) * k * 1.05, y + math.sin(a) * k * 1.05, z + .01), (x - math.cos(a) * k * .15, y - math.sin(a) * k * .15, z + k * .55), k * .13, hexa('#5A3A22'), 8, i)
    m.jadi('kayu-api', bahan('kulit')); n = M()
    for i in range(10): a = i / 10 * TAU; v, f, c = batu((k * .24, k * .20, k * .18), 300 + i, 6, 0, 2, hexa('#B8AE9A'), hexa('#7C7466')); n.sebar((v, f, c), T((x + math.cos(a) * k * 1.35, y + math.sin(a) * k * 1.35, z + k * .08), a))
    n.jadi('batu-api', bahan('batu')); e = M()
    for i in range(9):
        a = r.uniform(0, TAU); d = r.uniform(0, .42) * k; h = k * r.uniform(1.1, 2.1) * (1 - d / k * .9); t = np.linspace(0, 1, 9); P = np.column_stack([x + math.cos(a) * d + .12 * k * np.sin(t * 5 + i) * t, y + math.sin(a) * d + .12 * k * np.cos(t * 4 + i) * t, z + k * .15 + h * t]); R = k * .30 * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** 1.1 * (1 - t * .35); v, f, c = tabung(P, R + .0005, 9, (1, 1, 1)); tt = np.clip((v[:, 2] - z) / (k * 2.1), 0, 1)[:, None]; e.tambah(v, f, mix(hexa('#FFE37A'), hexa('#F0561D'), tt))
    e.jadi('api', bahan('api', 'cahaya', kuat=2.4)); l = bpy.data.lights.new('a', 'POINT'); l.energy = k * 60; l.color = (1., .52, .20); l.shadow_soft_size = k * .6; o = bpy.data.objects.new('a', l); o.location = (x, y, z + k * 1.4); bpy.context.scene.collection.objects.link(o)
def bambu(p, daftar, T_=1.2, r=.017, s=0, warna=('#6E9A3A', '#B9C95A')):
    m, d = M(), M(); q = np.random.default_rng(s); a, b = hexa(warna[0]), hexa(warna[1])
    for i, (x, y) in enumerate(daftar):
        z = p.z(x, y) - .02; H = T_ * q.uniform(.78, 1.1); lx, ly = q.uniform(-.14, .14, 2); n = 40; t = np.linspace(0, 1, n); P = np.column_stack([x + lx * t ** 2, y + ly * t ** 2, z + H * t]); ru = (t * 11) % 1; R = r * (1 - .5 * t) * (1 + .16 * np.exp(-((ru - .02) / .05) ** 2)); v, f, c = tabung(P, R, 9, (1, 1, 1)); w = mix(a, b, q.uniform(.2, .9)); cc = np.repeat(np.where(ru < .10, .62, 1.), 9); cc = np.concatenate([cc, [1, 1]]); m.tambah(v, f, w * cc[:, None]); nd = 70; f_ = q.uniform(.42, 1., nd); L = np.column_stack([np.interp(f_, t, P[:, j]) for j in range(3)]); th = q.uniform(0, TAU, nd); L = L + np.column_stack([np.cos(th), np.sin(th), 0 * th]) * q.uniform(.02, .13, (nd, 1)); mj = np.column_stack([np.cos(th), np.sin(th), -.75 + 0 * th]); d.sebar(helai(1., .13, 4, .2, .3, .3, ('#4E8A22', '#C2DC50')), arahkan(L, np.column_stack([np.cos(th) * .5, np.sin(th) * .5, 0 * th + 1]), q.uniform(.07, .13, nd), 0, mj))
    m.jadi('bambu', bahan('bambu', kasar=.4, kilap=.5)); d.jadi('daun-bambu', bahan('daun', 'daun'))
def beringin(p, x, y, T_=1.05, s=0, akar=16, **o):
    """pohon dengan akar gantung yang menjadi tiang"""
    g = pohon(p, x, y, T_, .075, s, (.02, .02), 8, .62, banir=1.6, tegak=.62, pipih=.26, **o); q = np.random.default_rng(s); m = M()
    for i in range(akar): a = q.uniform(0, TAU); d = q.uniform(.12, .50); X, Y = x + math.cos(a) * d, y + math.sin(a) * d; zt = p.z(x, y) + T_ * q.uniform(.70, .86); sampai = q.uniform(0, 1) < .6; zb = p.z(X, Y) - .02 if sampai else zt - q.uniform(.15, .4); n = 12; t = np.linspace(0, 1, n); m.tambah(*tabung(np.column_stack([X + .02 * np.sin(t * 6 + i) - math.cos(a) * d * .25 * (1 - t) * 0, Y + .02 * np.cos(t * 5 + i), zt + (zb - zt) * t]), (.009 + .012 * (t if sampai else 0)) * q.uniform(.7, 1.2), 7, hexa('#9A7650'), .15, i))
    m.jadi('akar-gantung', bahan('kulit'))
def perahu(p_, rz=0., L=.62, warna='#C9502E'):
    """jukung kecil bercadik"""
    n, k = 30, 15; t = np.linspace(-1, 1, n); th = np.linspace(-math.pi / 2, math.pi / 2, k); W = .075 * (1 - np.abs(t) ** 2.6) ** .8 + .003; zd = .10 * np.abs(t) ** 3.2; V = np.stack([np.column_stack([np.full(k, t[i] * L / 2 * (1 + .06 * np.abs(t[i]))), np.sin(th) * W[i], zd[i] + .055 - np.cos(th) * (.055 + .0 * t[i])]) for i in range(n)]); m = M(); C = np.tile(hexa(warna), (n * k, 1)); C = np.where((np.abs(np.tile(th, n)) > 1.18)[:, None], hexa('#F4E6C4'), C); M4 = T(p_, rz); m.sebar((V.reshape(-1, 3), [kisi(n, k)], C), M4); D = V.copy(); D[..., 1] *= .84; D[..., 2] += .010; m.sebar((D.reshape(-1, 3), [kisi(n, k)[:, ::-1]], np.tile(hexa('#8A5B30'), (n * k, 1))), M4)
    for x in (-.32, 0, .30): v, f, c = balok((.05, .125, .008), .2, 2, KAYU); m.sebar((v + [x * L * .8, 0, .052], f, c), M4)
    for sg in (-1, 1):
        a = M(); a.tambah(*tabung(np.column_stack([np.linspace(-.42, .42, 14) * L, np.full(14, sg * .20), .012 + .03 * np.linspace(-1, 1, 14) ** 4]), .010, 7, hexa('#E8D9A8'))); 
        for x in (-.2, .2): a.tambah(*tabung([[x * L, 0, .062], [x * L, sg * .10, .080], [x * L, sg * .20, .018]], .006, 6, KAYU2))
        m.sebar(gabung(a), M4)
    m.jadi('perahu', bahan('cat', kasar=.45, kilap=.4, bintik=.08))
def tembok(p, x, y, rz, pj=.8, tg=.6, tebal=.07, lengkung=None, runtuh=.5, s=0):
    """tembok bata tua yang sebagian runtuh; lengkung = (tengah, jari) untuk gapura"""
    q = np.random.default_rng(s); z0 = p.z(x, y) - .03; m = M(); bh, bl = .042, .098; ca, sa = math.cos(rz), math.sin(rz); baris = int(tg / bh)
    def taruh(a, z, uk, ry=0., w=None): v, f, c = balok(uk, .14, 2, w if w is not None else mix(hexa('#B4583A'), hexa('#D98E62'), q.uniform(0, 1)) * q.uniform(.8, 1.1)); m.sebar((v, f, c), T((x + ca * a, y + sa * a, z0 + z), rz + q.uniform(-.02, .02), 0, ry))
    for j in range(baris):
        for i in range(int(pj / bl) + 1):
            a = -pj / 2 + (i + (.5 if j % 2 else 0)) * bl; z = (j + .5) * bh; puncak = tg * (1 - runtuh * (.5 + .5 * math.sin(a * 5.2 + s) + q.uniform(-.12, .12)) * abs(a) / (pj / 2 + .01) * 1.3)
            if z > puncak: continue
            if lengkung:
                d = math.hypot(a - lengkung[0], max(0, z - lengkung[2])); 
                if d < lengkung[1] + .035: continue
            taruh(a, z, (bl * .94, tebal, bh * .88))
    if lengkung:
        n = 13
        for i in range(n): t = math.pi * (i + .5) / n; taruh(lengkung[0] + math.cos(t) * (lengkung[1] + .03), lengkung[2] + math.sin(t) * (lengkung[1] + .03), (.062, tebal * 1.12, .046), -t + math.pi / 2 * 0, hexa('#E6C9A0') * q.uniform(.85, 1.05))
    m.jadi('tembok', bahan('bata', kasar=.9, bintik=.2, sb=44., bump=.4, sbump=60.))
def atap(m, c, pj, lb, tg, rz, warna=('#8A6A38', '#D6B46A'), n=1500, s=0):
    """atap rumbia dua sisi"""
    q = np.random.default_rng(s); M4 = T(c, rz)
    for sg in (-1, 1):
        v = np.array([[-pj / 2, 0, tg], [pj / 2, 0, tg], [pj / 2, sg * lb / 2, 0], [-pj / 2, sg * lb / 2, 0]]); m.sebar((v, [np.array([[0, 1, 2, 3]] if sg < 0 else [[3, 2, 1, 0]])], np.tile(hexa(warna[0]) * .7, (4, 1))), M4); a = q.uniform(-pj / 2, pj / 2, n); t = q.uniform(0, 1, n) ** .9; P = np.column_stack([a, sg * lb / 2 * t, tg * (1 - t) + .008]); l = math.hypot(lb / 2, tg); mj = np.tile([0, sg * lb / 2 / l, -tg / l], (n, 1)) + q.normal(0, .05, (n, 3)); nr = np.tile([0, sg * tg / l, lb / 2 / l], (n, 1)); L = arahkan(P, nr, q.uniform(.09, .13, n), 0, mj); g = helai(1., .07, 2, .1, .05, .3, warna); m.sebar(g, np.einsum('ij,njk->nik', M4[0], L), q.uniform(.7, 1.15, (n, 1)) * np.ones(3))
def ransel(m, p, rz=0., k=1., warna='#2F7F79'):
    g = hexa(warna)
    for uk, d, w in (((.16, .10, .20), (0, 0, .10), g), ((.12, .05, .10), (0, -.065, .07), g * 1.25), ((.165, .11, .05), (0, 0, .205), g * .8), ((.03, .012, .05), (0, -.095, .10), hexa('#E9C27A'))): v, f, c = balok(np.array(uk) * k, .32, 5, w); m.sebar((v + np.array(d) * k, f, c), T(p, rz))
    m.sebar(tabung([[-.085 * k, 0, .235 * k], [.085 * k, 0, .235 * k]], .030 * k, 12, hexa('#E7873A')), T(p, rz))
def papan(p_, rz, lb=.62, tg=.40, kaki=.28, s=0, helai_=6, atap_=True):
    """papan pengumuman: tempat Peluang"""
    m, q = M(), np.random.default_rng(s); x, y, z = p_; ca, sa = math.cos(rz), math.sin(rz); D = lambda a, b, c: (x + ca * a - sa * b, y + sa * a + ca * b, z + c)
    for sg in (-1, 1): tiang(m, D(sg * lb * .46, 0, -.04), D(sg * lb * .46, 0, kaki + tg + .10), .022, KAYU2, 10, sg + 3)
    for i in range(5): v, f, c = balok((lb, .026, tg / 5 * .96), .18, 5, mix(KAYU, KAYU3, .25 + .5 * (i % 2)), .16, i); m.sebar((v, f, c), T(D(0, 0, kaki + tg * (i + .5) / 5), rz))
    k = M(); W = ['#F7EED8', '#FFF6DF', '#F3DFA9', '#CFE8DA', '#F6D3BE', '#F7EED8']
    for i in range(helai_):
        a = (-.36 + .72 * ((i % 3) / 2)) * lb * .92 + q.uniform(-.012, .012); b = kaki + tg * (.71 if i < 3 else .27) + q.uniform(-.012, .012); kertas(k, D(a, -.022, b), (.125, .15), rz, math.pi / 2, q.uniform(-.10, .10), W[i % 6], s=i); v = _I2[0] * .011; k.tambah(v + D(a, -.030, b + .062), [_I2[1]], hexa(['#D8432C', '#1E8F86', '#E8A93A'][i % 3]))
    k.jadi('kertas', bahan('kertas', kasar=.9, kilap=.1)); m.jadi('papan', bahan('kayu-benda', kasar=.6, kilap=.3, bintik=.12, sb=30., bump=.2))
    if atap_: a = M(); atap(a, D(0, 0, kaki + tg + .055), lb * 1.24, .30, .12, rz, n=900, s=s); a.jadi('atap', bahan('rumbia', 'daun', t=.12, tembus=(1, .9, .6), ayun=0.))
def meja_peta(p_, rz, s=0):
    """meja dengan peta terbentang: tempat Peta"""
    m = M(); x, y, z = p_; ca, sa = math.cos(rz), math.sin(rz); D = lambda a, b, c: (x + ca * a - sa * b, y + sa * a + ca * b, z + c); h = .23
    for a in (-1, 1):
        for b in (-1, 1): tiang(m, D(a * .25, b * .15, -.03), D(a * .21, b * .12, h), .017, KAYU2, 8, a + 2 * b)
    for i in range(4): v, f, c = balok((.58, .096, .022), .2, 5, mix(KAYU, KAYU3, .3 + .4 * (i % 2)), .16, i); m.sebar((v, f, c), T(D(0, (i - 1.5) * .099, h + .008), rz))
    m.jadi('meja', bahan('kayu-benda', kasar=.6, kilap=.3, bintik=.12, sb=30., bump=.2)); k = M()
    def gambar(u, v, c):
        d = fbm(u * 5.2 + 3, v * 4.2, 0., 14, 3); c[d > .08] = hexa('#7FB069'); c[(d > .02) & (d <= .08)] = hexa('#E8D7A0'); c[d <= .02] = hexa('#7CCFCB'); t = np.abs(v - .20 * np.sin(u * 7)) < .022; c[t & ((np.floor(u * 26) % 2) == 0)] = hexa('#C8402A')
    nu, nv = 70, 46; u, v = np.meshgrid(np.linspace(-.5, .5, nu), np.linspace(-.5, .5, nv), indexing='ij'); c = np.zeros((nu, nv, 3)); gambar(u, v, c); tp = (np.abs(u) > .475) | (np.abs(v) > .455); c[tp] = hexa('#F6E8C6'); zz = .012 + .05 * np.maximum(0, np.abs(u) - .42) ** 1.2 * 3; P = np.stack([u * .50, v * .33, zz], -1).reshape(-1, 3); k.sebar((P, [kisi(nu, nv)[:, ::-1]], c.reshape(-1, 3)), T(D(0, 0, h + .012), rz)); k.sebar(tabung([[-.265, -.17, .03], [-.265, .17, .03]], .018, 12, hexa('#F0DFB6')), T(D(0, 0, h + .012), rz))
    k.jadi('kertas-peta', bahan('kertas')); b = M(); q = _I2[0]
    for a, bb, w in ((-.08, .02, '#D8432C'), (.12, -.05, '#1E8F86')): X = D(a, bb, h + .022); b.tambah(*tabung([X, (X[0], X[1], X[2] + .055)], .004, 6, hexa('#F2EAD6'))); b.tambah(q * .019 + [X[0], X[1], X[2] + .065], [_I2[1]], hexa(w))
    X = D(.19, .09, h + .025); b.tambah(*tabung([X, (X[0], X[1], X[2] + .018)], .036, 20, hexa('#D9A441'))); b.tambah(*tabung([(X[0], X[1], X[2] + .018), (X[0], X[1], X[2] + .020)], .029, 20, hexa('#FBF6E6'))); b.jadi('alat-peta', bahan('cat', kasar=.35, kilap=.5))
def ayunan(a, b, s=0, warna='#E0703A', buku_=True):
    """hammock di antara dua titik, dengan buku: tempat Baca"""
    a, b = np.asarray(a, float), np.asarray(b, float); m = M(); d = (b - a); pj = np.linalg.norm(d[:2]); e = d / np.linalg.norm(d); q = np.array([-e[1], e[0], 0]); lb = .17
    def f(u, v): t = .16 + .68 * u; w = np.sin(np.pi * (.06 + .88 * u)) ** .6 * lb; g = v * 2 - 1; P = a + d * t[..., None] + q * (g * w)[..., None]; z = P[..., 2] - .30 * pj * 4 * t * (1 - t) + .075 * g ** 2 * np.sin(np.pi * u) ** .5; return P[..., 0], P[..., 1], z
    kain(m, f, 40, 16, warna, ('#F7E3B8', lambda u, v: (np.floor(v * 7.99) % 3) == 1)); m.jadi('ayunan', bahan('kain', 'daun', t=.2, tembus=(1.1, .8, .5), ayun=.0)); t = M()
    for uj, u0 in ((a, 0.), (b, 1.)):
        for v in np.linspace(0, 1, 6): P = np.array(f(np.array([[u0]]), np.array([[v]]))).ravel(); tali(t, uj, P, .004, .0035)
    t.jadi('tali', bahan('kain-tali', kasar=.9)); mid = a + d * .5; mid = np.array([mid[0], mid[1], mid[2] - .30 * pj])
    if buku_: k = M(); buku_buka(k, mid + [0, 0, .035], (.20, .14), math.atan2(d[1], d[0]), .08, 0, '#1E7F78'); k.jadi('buku-ayun', bahan('kertas'))
def peti(p_, rz, k=1., buka=1.0, s=0):
    """peti kayu berisi gulungan dan map: tempat Berkas"""
    m = M(); x, y, z = p_; ca, sa = math.cos(rz), math.sin(rz); D = lambda a, b, c: (x + (ca * a - sa * b) * k, y + (sa * a + ca * b) * k, z + c * k); L, Wd, H = .40, .25, .17; g = hexa('#8A5426'); lg = hexa('#E0B24C')
    for i in range(3):
        for sg in (-1, 1): v, f, c = balok(np.array((L, .020, H / 3 * .95)) * k, .2, 4, mix(g, KAYU, .3 * (i % 2) + .2), .18, i + sg); m.sebar((v, f, c), T(D(0, sg * Wd / 2, H * (i + .5) / 3), rz)); v, f, c = balok(np.array((.020, Wd, H / 3 * .95)) * k, .2, 4, mix(g, KAYU, .3 * (i % 2) + .2), .18, i); m.sebar((v, f, c), T(D(sg * L / 2, 0, H * (i + .5) / 3), rz))
    v, f, c = balok(np.array((L, Wd, .02)) * k, .2, 3, g * .6); m.sebar((v, f, c), T(D(0, 0, .012), rz)); n, kk = 17, 24; th = np.linspace(0, math.pi, n); u = np.linspace(-1, 1, kk); V = np.stack([np.column_stack([u * L / 2 * 1.02, np.full(kk, -math.cos(t) * Wd / 2 * 1.03), np.full(kk, math.sin(t) * .095)]) for t in th]).reshape(-1, 3) * k; C = np.tile(g, (n * kk, 1)) * (1 + .18 * np.repeat(np.sin(np.arange(n) * 2.2), kk))[:, None]; tut = M(); tut.tambah(V, [kisi(n, kk)[:, ::-1]], C); tut.tambah(V * [.97, .95, .93], [kisi(n, kk)], C * .6)
    for sg in (-1, 1): a = np.array([[sg * L / 2 * 1.02 * k, 0, 0]]); r_ = np.column_stack([np.full(n, sg * L / 2 * 1.015 * k), -np.cos(th) * Wd / 2 * 1.03 * k, np.sin(th) * .095 * k]); tut.tambah(np.vstack([r_, a]), [np.column_stack([np.arange(n - 1), np.arange(1, n), np.full(n - 1, n)])[:, ::sg]], g * .9)
    for a in (-.32, .32): r_ = np.stack([np.column_stack([np.full(n, (a + e) * L * k), -np.cos(th) * Wd / 2 * 1.05 * k, np.sin(th) * .100 * k]) for e in (-.035, .035)], 1); tut.tambah(r_.reshape(-1, 3), [kisi(n, 2)[:, ::-1]], lg)
    v, f, c = gabung(tut); eng = np.array([0, Wd / 2 * k, 0]); R = matriks([[0, 0, 0]], 1., 0, -buka)[0, :3, :3]; v = (v - eng) @ R.T + eng; m.sebar((v, f, c), T(D(0, 0, H), rz))
    for a in (-.32, .32):
        v, f, c = balok(np.array((.026, .008, H)) * k, .2, 2, lg); m.sebar((v, f, c), T(D(a * L, -Wd / 2 - .012, H / 2), rz))
    v, f, c = balok(np.array((.05, .012, .06)) * k, .25, 3, lg); m.sebar((v, f, c), T(D(0, -Wd / 2 - .014, H * .80), rz)); m.jadi('peti', bahan('kayu-benda', kasar=.6, kilap=.3, bintik=.12, sb=30., bump=.2)); q = M(); r = np.random.default_rng(s)
    for i in range(5): a = -.15 + i * .075; h = r.uniform(.05, .11); A = D(a, r.uniform(-.05, .05), .08); B = D(a + r.uniform(-.03, .03), r.uniform(-.05, .06), H + h); q.tambah(*tabung([A, B], .021 * k, 12, hexa(['#F6E8C6', '#EAD6A4', '#CFE8DA', '#F6E8C6', '#F3C9A8'][i])))
    for i, w in enumerate(('#1E8F86', '#D8742C', '#5E8C31')): v, f, c = balok(np.array((.26, .012, .19)) * k, .15, 3, hexa(w)); m4 = T(D(.01 + .012 * i, .055 + i * .022, H * .95 + .01 * i), rz, -.10); q.sebar((v, f, c), m4)
    q.jadi('isi-peti', bahan('kertas'))
def papan_tulis(p_, rz, s=0):
    m = M(); x, y, z = p_; ca, sa = math.cos(rz), math.sin(rz); D = lambda a, b, c: (x + ca * a - sa * b, y + sa * a + ca * b, z + c)
    for sg in (-1, 1): tiang(m, D(sg * .20, -.05, -.03), D(sg * .13, .02, .56), .014, KAYU2, 8, 3 + sg)
    tiang(m, D(0, .17, -.03), D(0, .02, .54), .013, KAYU2, 8, 9); v, f, c = balok((.50, .022, .34), .12, 4, KAYU, .15); m.sebar((v, f, c), T(D(0, -.01, .36), rz, -.10)); m.jadi('kuda-kuda', bahan('kayu-benda', kasar=.6, kilap=.3, bintik=.12, sb=30., bump=.2)); k = M()
    def g(u, v, c):
        c[:] = hexa('#1F4A3D') * (1 + .10 * fbm(u * 8, v * 8, 0., 3))[..., None]
        for a, b, r in ((-.24, .12, .10), (.24, .14, .10), (0., -.18, .12)): d = np.hypot((u - a) * 1.45, v - b); c[np.abs(d - r) < .020] = hexa('#F3F0E2')
        c[(np.abs(v - .13) < .014) & (np.abs(u) < .15)] = hexa('#F3F0E2'); c[(np.abs((v + .02) - (u - .12) * 1.2) < .022) & (u > .06) & (u < .19)] = hexa('#F6D77A')
    nu, nv = 90, 62; u, v = np.meshgrid(np.linspace(-.5, .5, nu), np.linspace(-.5, .5, nv), indexing='ij'); c = np.zeros((nu, nv, 3)); g(u, v, c); P = np.stack([u * .45, 0 * u, v * .29], -1).reshape(-1, 3); k.sebar((P, [kisi(nu, nv)[:, ::-1]], c.reshape(-1, 3)), T(D(0, -.0225, .36), rz, -.10)); k.jadi('kapur-tulis', bahan('kertas'))
def perekam(p, x, y, rz, s=0):
    """perekam bunyi di atas kaki tiga, dengan mikrofon berbulu"""
    z = p.z(x, y); m = M(); H = .40
    for i in range(3): a = i / 3 * TAU + .5; tiang(m, (x + math.cos(a) * .15, y + math.sin(a) * .15, p.z(x + math.cos(a) * .15, y + math.sin(a) * .15) - .01), (x, y, z + H), .009, hexa('#2E3A3A'), 8, i)
    tiang(m, (x, y, z + H - .02), (x, y, z + H + .07), .010, hexa('#2E3A3A')); ca, sa = math.cos(rz), math.sin(rz); v, f, c = balok((.13, .055, .095), .18, 5, hexa('#2F6F69')); m.sebar((v, f, c), T((x, y, z + H - .10), rz)); v, f, c = balok((.075, .006, .040), .15, 2, hexa('#CFF5DE')); m.sebar((v, f, c), T((x + sa * .031, y - ca * .031, z + H - .085), rz)); 
    for i in range(3): v = _I2[0] * .011; X = np.array([x + sa * .031 + ca * (i - 1) * .032, y - ca * .031 + sa * (i - 1) * .032, z + H - .128]); m.tambah(v + X, [_I2[1]], hexa(['#E0482E', '#F2C04B', '#EDEAD9'][i]))
    m.jadi('perekam', bahan('cat', kasar=.35, kilap=.5)); b = M(); n = 2600; q = np.random.default_rng(s); d = q.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); e = np.array([ca, sa, .12]); e /= np.linalg.norm(e); c0 = np.array([x, y, z + H + .10]); P = c0 + d * .046 + e * (d @ e)[:, None] * .070; b.sebar(helai(1., .10, 2, .1, .2, .3, ('#8E8272', '#EFE6D2')), arahkan(P, np.cross(d, e) + 1e-3, q.uniform(.028, .045, n), 0, d + e * .25)); v = _I2[0]; b.tambah(v * .046 + (v @ e)[:, None] * e * .070 + c0, [_I2[1]], hexa('#9C907E')); b.jadi('bulu-mik', bahan('bulu', 'daun', t=.15, tembus=(1, 1, 1), ayun=.2))
def lonceng_bambu(m, a, b, n=6, s=0):
    a, b = np.asarray(a, float), np.asarray(b, float); q = np.random.default_rng(s); tiang(m, a, b, .013, hexa('#B9A04E'), 9)
    for i in range(n): t = (i + .5) / n; P = a + (b - a) * t; l = .09 + .10 * (1 - abs(t - .5) * 1.4) + .02 * (i % 2); tali(m, P, P - [0, 0, .05], 0, .003); m.tambah(*tabung([P - [0, 0, .05], P - [0, 0, .05 + l]], .014, 10, mix(hexa('#C9B152'), hexa('#E9D68A'), q.uniform(0, 1))))
def gelembung(p_, r, isi=None, warna='#9FE8E0'):
    """bola dunia kecil yang melayang (pluriverse): kulit bening, isinya pulau mini"""
    x, y, z = p_; v, f = kit._IKO[4]; m = bpy.data.materials.get('bening')
    if m is None:
        m = bpy.data.materials.new('bening'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); o.name = 'OUT'; t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*hexa('#E6FFFB'), 1); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; fr = N.new('ShaderNodeLayerWeight'); fr.inputs['Blend'].default_value = .22; mx = N.new('ShaderNodeMixShader'); L.new(fr.outputs['Facing'], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(g.outputs[0], mx.inputs[2]); em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*hexa(warna), 1); em.inputs[1].default_value = .35; ad = N.new('ShaderNodeMixShader'); p2 = N.new('ShaderNodeMath'); p2.operation = 'POWER'; p2.inputs[1].default_value = 3.; L.new(fr.outputs['Facing'], p2.inputs[0]); L.new(p2.outputs[0], ad.inputs[0]); L.new(mx.outputs[0], ad.inputs[1]); L.new(em.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], o.inputs[0]); m['utama'] = ad.name
        cd = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange'); mr.name = 'JAUH'; L.new(cd.outputs['View Z Depth'], mr.inputs['Value']); cc = N.new('ShaderNodeCombineColor'); L.new(mr.outputs[0], cc.inputs[0]); ed = N.new('ShaderNodeEmission'); ed.name = 'DATA'; L.new(cc.outputs[0], ed.inputs[0]); kit._mat['bening'] = m
    b = M(); b.tambah(v * r + p_, [f], (1, 1, 1)); b.jadi('gelembung', m); t = M(); g = _IKO[3][0] * r * .62; g = np.where(g[:, 2:3] > 0, g * [1, 1, .18], g * [1, 1, .75]); c = np.where(g[:, 2:3] > -.01 * r, hexa('#8FC23C'), hexa('#9A6A3A')) * (1 + .2 * fbm(g[:, 0] * 40, g[:, 1] * 40, g[:, 2] * 40, 3))[:, None]; t.tambah(g + p_, [_IKO[3][1]], c); t.jadi('pulau-mini', bahan('batu')); d = M()
    if isi: isi(d, np.asarray(p_, float), r)
    if d.n: d.jadi('isi-mini', bahan('daun', 'daun'))
def pohon_mini(d, c, r):
    for a, q, k in ((.0, .0, 1.), (2.2, .32, .7), (4.1, .34, .62)): tajuk(d, c + [math.cos(a) * r * q, math.sin(a) * r * q, r * .42 * k], (r * .24 * k, r * .24 * k, r * .20 * k), 160, r * .13, int(a * 10)); d.tambah(*tabung([c + [math.cos(a) * r * q, math.sin(a) * r * q, 0], c + [math.cos(a) * r * q, math.sin(a) * r * q, r * .42 * k]], r * .035, 6, hexa('#7A5230')))
from kit import _IKO
from bagian import _I2
