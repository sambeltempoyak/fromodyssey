"""kaca.py: rumah kaca dan isi akuarium di ruang Koleksi (#/koleksi, sejak 1.37). python kaca.py <sampel> <folder> [nama,...]
Semua dilihat dari depan (kamera sejajar, naik 12 derajat). 1 satuan = 100 px di layar; titik nolnya ditulis di letak.json untuk dirakit atlas.py.
Rumah kaca:  dinding (satu petak lengkung kaca, bersambung kiri-kanan) · meja_a, meja_b (satu petak meja) · rimba (pemandangan di luar kaca) · gantung_* · pot_* · tanaman bentuk <b> = belakang + depan
Akuarium:    pasir (bersambung) · batu_* · kayu_* · akar_atas · tumbuhan air"""
import sys, time, json, pathlib
from benda import *
from bagian import _I2
from koleksi import daun_tunas

PETAK, MEJA, EL = 4.32, 1.08, 12.          # lebar satu petak rumah kaca; jarak antar pot; tinggi kamera
KAYU_A, KAYU_B, KREM = hexa('#B9803F'), hexa('#8A5A2B'), hexa('#F1E6C8')
class Datar:
    kolam = []
    def z(s, x, y): return 0.
    def tinggi(s, x, y): return np.zeros(np.shape(x))
D = Datar()
def W(u, v, z): u, v, z = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float), np.asarray(z, float)); return np.stack([*uv(u, v), z], -1)
def bl(m, p, uk, r=.12, warna=KAYU_A, s=0, n=3, ry=0., rz=0., serat=.10):
    """balok sejajar layar: p = tengahnya (u, v, z), uk = (kanan, menjauh, atas); ry memutar di bidang layar"""
    v, f, c = balok(uk, r, n, warna, serat, int(s)); pasang(m, (v, f, c), tuple(W(*p)), AZ + rz, 0, ry)
def matahari(u, v, z, kuat, warna=(1., .95, .82), sudut=3.):
    l = bpy.data.lights.new('m', 'SUN'); l.energy = kuat; l.angle = math.radians(sudut); l.color = warna; o = bpy.data.objects.new('m', l); o.rotation_euler = Vector(tuple(W(u, v, z))).to_track_quat('Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def terang(kunci=3.4, tepi=2.6, langit=1.05, biru=('#F2FFF6', '#B7E3CF', '#8C9A7A')):
    """cahaya rumah kaca: matahari dari kiri atas depan, cahaya tembus dari kanan belakang, langit lembut"""
    cahaya(kuat=kunci, langit=langit, arah=tuple(W(-.55, -.62, .85)), warna=(1., .95, .82), biru=biru); matahari(.45, .75, .62, tepi, (1., .97, .80), 6.)
kayu = lambda: bahan('kayu-benda', kasar=.6, kilap=.3)
I = {}
def gb(f): I[f.__name__] = f; return f

# ---------- daun dan pelepah ----------
def arah_daun(m, satu, P, maju, nrm, k, warna=None): m.sebar(satu, arahkan(np.atleast_2d(P), np.atleast_2d(nrm), k, 0, np.atleast_2d(maju)), warna)
def majemuk(L=1., pasang=6, l=.30, lb=.30, lengkung=.6, warna=('#2F7024', '#A9D64A'), jatuh=.30, ujung=True, n=6, sudut=.95):
    """satu daun majemuk: tulang melengkung dengan anak daun berpasangan yang bertulang dan melipat"""
    m = M(); t = np.linspace(0, 1, 14); P = np.column_stack([0 * t, L * (t - .16 * lengkung * t ** 2), L * (.45 * t - lengkung * .95 * t ** 2)]); m.tambah(*tabung(P, np.linspace(.014, .004, 14) * L ** .5, 6, hexa(warna[0]) * 1.1, ujung=False)); g = helai(1., lb, n, .22, .45, .42, warna); r = np.random.default_rng(int(L * 100) + pasang)
    for i in range(pasang):
        a = .20 + .74 * (i + .5) / pasang; p = np.array([np.interp(a, t, P[:, j]) for j in range(3)]); d = np.array([np.interp(a + .02, t, P[:, j]) for j in range(3)]) - p; d /= np.linalg.norm(d); u = l * L * (np.sin(np.pi * (.18 + .72 * a)) ** .7) * r.uniform(.92, 1.08)
        for sg in (-1, 1): q = np.array([sg * sudut, 0, 0]) + d * .62 + [0, 0, -jatuh * r.uniform(.7, 1.3)]; arah_daun(m, g, p, q, [sg * -.18, -d[2], 1.], u, 1 + r.uniform(-.10, .12, (1, 1)) * np.ones(3))
    if ujung: arah_daun(m, g, P[-1], P[-1] - P[-3], [0, .1, 1.], l * L * .95)
    return gabung(m)
def pancar(m, satu, n, z, k, tegak=(.2, 1.1), s=0, r0=.0, putar=2.39996, rata=.12, pilih=None):
    """n daun memancar dari batang; tegak = sudut naik dari bawah ke atas. pilih(u, v) memilih arah yang dipakai (belakang atau depan)"""
    q = np.random.default_rng(s)
    for i in range(n):
        a = i * putar + q.uniform(-.2, .2); e = tegak[0] + (tegak[1] - tegak[0]) * i / max(1, n - 1) + q.uniform(-rata, rata); u, v = math.cos(a), math.sin(a)
        if pilih and not pilih(u, v): continue
        d = np.array([*uv(u * math.cos(e), v * math.cos(e)), math.sin(e)]); nr = np.array([*uv(-u * math.sin(e), -v * math.sin(e)), math.cos(e)]); zz = z[0] + (z[1] - z[0]) * i / max(1, n - 1)
        arah_daun(m, satu, W(u * r0, v * r0, zz), d, nr, k * q.uniform(.86, 1.12), 1 + q.uniform(-.12, .12, (1, 1)) * np.ones(3))
def hati(L=1., Lb=.62, warna=('#1F6A34', '#8FD05A'), cekung=.10, telinga=.42):
    """bilah daun berbentuk hati atau panah (talas): pangkalnya di titik nol, ujungnya ke +y"""
    nt, ns = 15, 9; t = np.linspace(-telinga, 1, nt); V, C = [], []; a, b = hexa(warna[0]), hexa(warna[1])
    for ti in t:
        if ti >= 0: w = Lb * (1 - ti ** 1.7) ** .85 * (1 - .10 * math.exp(-ti * 9)); dlm = 0.
        else: k = -ti / telinga; w = Lb * math.sqrt(max(0, 1 - k ** 2.2)) * .97; dlm = Lb * .40 * k ** .8
        s = np.linspace(-1, 1, ns); x = np.sign(s) * (dlm + (np.maximum(w, dlm) - dlm) * np.abs(s)); y = ti * L + 0 * s; z = -cekung * L * (1 - np.abs(s) ** 1.4) + .10 * L * np.abs(s) - .34 * L * max(ti, 0) ** 2 + .05 * L * np.sin(ti * 16) * np.abs(s)
        V.append(np.column_stack([x * L, y, z])); C.append(np.column_stack([mix(a, b, (.28 + .55 * np.abs(s) * (1 - .3 * ti))[:, None]), s, np.full(ns, max(ti, 0) * .9 + .05), np.ones(ns), np.zeros(ns)]))
    f = kisi(nt, ns); buang = [k for k, q in enumerate(f) if t[q[0] // ns] < -.001 and (q[0] % ns) in (ns // 2 - 1, ns // 2) and False]
    return np.concatenate(V), [np.delete(f, buang, 0)], np.concatenate(C)

# ---------- rumah kaca: dinding ----------
def busur(R, z0, tinggi, n=40): a = np.linspace(0, math.pi, n); return np.column_stack([-R * np.cos(a), z0 + tinggi * np.sin(a) ** .92])
def pita(m, P, tebal, dalam, v, warna, s=0):
    """balok melengkung: P = [(u, z)] garis tengah, tebal di bidang layar, dalam = menjauh"""
    P = np.asarray(P, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); nr = np.column_stack([-d[:, 1], d[:, 0]]); pj = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); V, C = [], []
    b = .012; prof = [(-.5, -.5 + b / dalam), (-.5 + b / tebal, -.5), (.5 - b / tebal, -.5), (.5, -.5 + b / dalam), (.5, .5), (-.5, .5)]
    for x, y in prof: q = P + nr * x * tebal; V.append(W(q[:, 0], v + y * dalam, q[:, 1])); C.append(np.column_stack([np.tile(warna, (len(P), 1)), pj + s, np.full(len(P), x * tebal + s * .3), np.full(len(P), y * dalam), np.ones(len(P))]))
    m.tambah(np.concatenate(V), [kisi(len(prof), len(P), False)[:, ::-1] if True else 0], np.concatenate(C)); n = len(P); i = np.arange(n - 1); k = (len(prof) - 1) * n; m.f.append(np.column_stack([k + i, k + i + 1, i + 1, i])[:, ::-1][:, ::-1] + m.n - len(prof) * n)
ATAP, PEGAS, PUNCAK = 3.05, 1.42, 1.28
@gb
def dinding():
    m, k = M(), M(); H = PETAK / 2; R = H - .17
    for sg in (-1, 0, 1):          # tiang di kedua tepi petak (digambar juga di petak sebelah, supaya bersambung)
        for t in (-1, 1): pass
    for u in (-PETAK * 1.5, -H, H, PETAK * 1.5):
        bl(m, (u, 0, ATAP / 2 - .35), (.20, .20, ATAP + .7), .10, KAYU_A, int(u * 3) + 9); bl(m, (u, -.015, PEGAS - .02), (.30, .25, .10), .2, KAYU_B, 3); bl(m, (u, -.015, .10), (.28, .24, .16), .2, KAYU_B, 4)
        bl(m, (u, -.015, ATAP - .16), (.30, .25, .10), .2, KAYU_B, 5)
    bl(m, (0, 0, ATAP), (PETAK * 3, .24, .20), .10, KAYU_A, 1); bl(m, (0, -.03, ATAP + .13), (PETAK * 3, .30, .07), .2, KAYU_B, 2)      # balok atas
    for d in (-PETAK, 0, PETAK):
        A = busur(R, PEGAS, PUNCAK, 60); A[:, 0] += d; pita(m, A, .15, .20, 0, KAYU_A, 3 + d); B = busur(R - .115, PEGAS, PUNCAK - .115, 60); B[:, 0] += d; pita(k, B, .045, .10, -.02, KREM, 1)
        c = busur(.72, PEGAS, .62, 30); c[:, 0] += d; pita(k, c, .045, .07, .0, KREM, 1)
        for a in np.radians([22, 45, 67.5, 90, 112.5, 135, 158]):          # jeruji kipas
            p0 = np.array([math.cos(a) * .72, PEGAS + .62 * math.sin(a) ** .92]); p1 = np.array([math.cos(a) * (R - .10), PEGAS + (PUNCAK - .10) * math.sin(a) ** .92]); t = np.linspace(0, 1, 6)[:, None]; P = p0 + (p1 - p0) * t; P[:, 0] += d; pita(k, P, .034, .06, .0, KREM, 1)
        bl(k, (d, 0, PEGAS), (PETAK - .20, .08, .055), .2, KREM, 1, serat=.03); bl(k, (d, 0, .62), (PETAK - .20, .07, .040), .2, KREM, 1, serat=.03)
        for u in np.arange(-3, 4) * (PETAK - .20) / 8: bl(k, (d + u, 0, PEGAS / 2 - .02), (.036, .06, PEGAS + .05), .2, KREM, 1, serat=.03)
        bl(m, (d, 0, -.03), (PETAK, .22, .12), .12, KAYU_B, 6)
    m.jadi('rangka', kayu()); k.jadi('jeruji', bahan('cat', kasar=.5, kilap=.35)); terang(3.2, 1.6, 1.0)
    return PETAK, 3.62, (0, 0, 1.44)
# ---------- rumah kaca: meja ----------
def pot_bentuk(m, x, y, z, r=.16, t=.24, warna='#C8693A', s=0, miring=0., isi=None):
    n = 40; th = np.arange(n) / n * TAU; w = hexa(warna); prof = [(0, 0), (.66, 0), (.70, .02), (.80, .30), (.90, .72), (.91, .76), (1.02, .78), (1.05, .82), (1.05, .95), (1.02, 1.0), (.94, 1.0), (.91, .96), (.88, .70), (.60, .30), (0, .28)]; V, C = [], []
    for i, (e, h) in enumerate(prof): V.append(np.column_stack([r * e * np.cos(th), r * e * np.sin(th), np.full(n, h * t)])); C.append(np.tile((hexa('#3A2416') if i > 12 else w * (.80 + .28 * h)), (n, 1)))
    m.sebar((np.concatenate(V), [kisi(len(prof), n, True)], np.concatenate(C)), T(tuple(W(x, y, z)), AZ, 0, miring))
def meja(var):
    m, b, g = M(), M(), M(); r = np.random.default_rng(3 + var); H = PETAK / 2; zr = -.66; zl = -1.12
    for d in (-PETAK, 0, PETAK):
        for i, v in enumerate(np.linspace(-.40, .42, 6)): bl(m, (d, v, -.035), (PETAK - .004, .150, .07), .14, mix(KAYU_A, KAYU_B, .15 + .5 * r.uniform()) * 1.06, i + d * 0 + var * 9)
        bl(m, (d, -.505, -.075), (PETAK - .002, .05, .17), .14, KAYU_A * 1.12, 21 + var)
        for u in (-H, 0): bl(m, (d + u, -.36, -.60), (.15, .13, 1.08), .12, KAYU_B, 31); bl(m, (d + u, .36, -.60), (.13, .12, 1.08), .12, KAYU_B * .8, 32)
        for i, v in enumerate(np.linspace(-.34, .38, 5)): bl(m, (d, v, zr), (PETAK - .004, .155, .05), .14, KAYU_B * (.95 + .2 * r.uniform()), 41 + i)
        for u0 in (-H, 0):
            bl(m, (d + u0 + .34, -.37, -.25), (.62, .05, .06), .15, KAYU_B, 51, ry=-.62) if False else None
        nu, nz = 60, 16; u, z = np.meshgrid(np.linspace(-H, H, nu), np.linspace(-1.4, .02, nz), indexing='ij'); w = mix(hexa('#5B4A35'), hexa('#7C6A4B'), sm(-.4, .4, fbm(np.sin(u / H * math.pi) * 3, np.cos(u / H * math.pi) * 3, z * 5, 4))[..., None]) * .8; b.tambah(W(d + u, .62, z).reshape(-1, 3), [kisi(nu, nz)], w.reshape(-1, 3))
        nu, nv = 80, 26; u, v = np.meshgrid(np.linspace(-H, H, nu), np.linspace(-1.5, .65, nv), indexing='ij'); cu, su = np.cos(u / H * math.pi) * 2.4, np.sin(u / H * math.pi) * 2.4; q = fbm(cu * 3, su * 3, v * 6, 5); b.tambah(W(d + u, v, zl + .02 * q).reshape(-1, 3), [kisi(nu, nv)], mix(hexa('#8C7A55'), hexa('#C2AE80'), sm(-.4, .4, q)[..., None]).reshape(-1, 3))
        # benda di rak bawah
        if var == 0:
            for j, (u, n) in enumerate(((-1.72, 4), (-1.34, 3))):
                for i in range(n): pot_bentuk(b, d + u, .02, zr + .03 + i * .055, .16, .24, ('#C8693A', '#B65A34', '#D07B45')[(i + j) % 3], i)
            pot_bentuk(b, d - .98, -.10, zr + .19, .17, .25, '#D07B45', 2, 1.45)
            kaleng(b, d + .62, -.02, zr + .025); semai(b, g, d + 1.50, 0, zr + .025, r)
        else:
            semai(b, g, d - 1.42, 0, zr + .025, r); keranjang(b, d + .55, .0, zr + .025); 
            for i, u in enumerate((1.30, 1.72)): pot_bentuk(b, d + u, .05 - .1 * i, zr + .03, .18, .26, ('#B65A34', '#C8693A')[i], i); roset_kecil(g, d + u, .05 - .1 * i, zr + .24, .26, i)
    kr = M(); a, c = r.uniform(-H, H, 170), r.uniform(-1.4, .5, 170)
    for d in (-PETAK, 0, PETAK):
        for i in range(170): kr.sebar(batu((1, .85, .6), i % 7, 8, .5 if i % 3 else 0, 2), T(tuple(W(d + a[i], c[i], zl + .01)), a[i] * 9, 0, 0, .022 + .03 * ((i * .618) % 1)))
        for i in range(14): u = -H + (i + r.uniform(.1, .9)) * PETAK / 14 if d == -PETAK else None
    q = np.random.default_rng(8 + var); pk = pakis(1., 13, .30, .9, ('#2B6A22', '#9BD04A'), .5, .05)
    for u, v, k in ((-1.95, -.75, .34), (-.55, -.92, .26), (.25, .35, .40), (1.15, -.86, .30), (2.02, .30, .42)) if var == 0 else ((-.30, -.88, .32), (-1.05, .30, .38), (.95, -.95, .24), (1.9, -.80, .30)):
        for d in (-PETAK, 0, PETAK): vv, ff, cc = roset(pk, 9, (.05, .6), s=int(abs(u * 10)) + 3); g.sebar((vv, ff, cc), T(tuple(W(d + u, v, zl)), u * 5, 0, 0, k))
    m.jadi('meja', kayu()); b.jadi('perabot', bahan('cat', kasar=.72, kilap=.18)); kr.jadi('kerikil', bahan('batu')); g.jadi('hijau', bahan('daun', 'daun')); terang(3.6, 1.0, .95)
    return PETAK, 1.56, (0, -.30, -.545)
def kaleng(m, u, v, z):
    """kaleng penyiram"""
    w = hexa('#4E9C8E'); n = 36; th = np.arange(n) / n * TAU; V, C = [], []
    for e, h in ((0, 0), (.155, 0), (.16, .02), (.16, .27), (.150, .29), (.140, .28), (.140, .05), (0, .04)): V.append(np.column_stack([e * np.cos(th), e * np.sin(th), np.full(n, h)])); C.append(np.tile(w * (.8 + .6 * h), (n, 1)))
    P = lambda a, b, c: tuple(W(u + a, v + b, z + c)); m.sebar((np.concatenate(V), [kisi(8, n, True)], np.concatenate(C)), T(P(0, 0, 0), 0)); m.tambah(*tabung([P(.14, 0, .07), P(.26, 0, .16), P(.40, 0, .33)], [.030, .022, .018], 12, w)); m.tambah(*tabung([P(.385, 0, .315), P(.43, 0, .365)], [.022, .055], 16, w * 1.1)); t = np.linspace(0, math.pi, 16); m.tambah(*tabung(W(u - .15 - .10 * np.sin(t), v, z + .06 + .20 * (1 - np.cos(t)) / 2), .012, 8, w * .9)); m.tambah(*tabung(W(u + .11 * np.cos(t), v, z + .28 + .12 * np.sin(t)), .012, 8, w * .9))
def semai(m, g, u, v, z, r):
    """baki kayu berisi semaian kecil"""
    for a in (-1, 1): bl(m, (u, v + a * .17, z + .06), (.86, .025, .12), .1, KAYU_A * 1.1, 5)
    for a in (-1, 1): bl(m, (u + a * .42, v, z + .06), (.025, .36, .12), .1, KAYU_A * 1.1, 6)
    bl(m, (u, v, z + .045), (.82, .32, .06), .1, hexa('#4A2F1C'), 7); d = helai(1., .42, 5, .16, .5, .45, ('#5E9A2E', '#CDEB62'))
    for i in range(8):
        for j in range(3): p = W(u - .35 + i * .10 + r.uniform(-.012, .012), v - .10 + j * .10, z + .075); h = r.uniform(.05, .10); g.tambah(*tabung([p, p + [0, 0, h]], .006, 5, hexa('#8DB84A'))); [g.sebar(d, T(tuple(p + [0, 0, h]), AZ + a + i, .15, 0, r.uniform(.055, .08))) for a in (0, math.pi)]
def keranjang(m, u, v, z):
    """keranjang rotan"""
    n = 40; th = np.arange(n) / n * TAU; w = hexa('#C79A55'); V, C = [], []
    for i in range(15): h = i * .018; e = .19 + .05 * (i / 14) + .006 * (i % 2); V.append(W(u + e * np.cos(th), v + e * np.sin(th) * .8, z + h)); C.append(w[None] * (.72 + .34 * ((np.arange(n) // 2 + i) % 2))[:, None])
    m.tambah(np.concatenate(V), [kisi(15, n, True)], np.concatenate(C)); t = np.append(th, 0); m.tambah(*tabung(W(u + .245 * np.cos(t), v + .196 * np.sin(t), z + .262), .016, 8, w * 1.05, ujung=False)); t = np.linspace(0, math.pi, 22); m.tambah(*tabung(W(u + .24 * np.cos(t), v, z + .26 + .24 * np.sin(t)), .013, 8, w * .95))
    for i in range(26): a, e = i * 2.4, .17 * math.sqrt((i + .5) / 26); vv, ff, cc = batu((1, .9, .8), i % 7, 6, 0, 2, hexa(('#D8A33A', '#C9502E', '#7FA83A')[i % 3]), hexa(('#A97A22', '#8E3320', '#55762A')[i % 3])); m.sebar((vv, ff, cc), T(tuple(W(u + e * math.cos(a), v + e * .8 * math.sin(a), z + .245 + .02 * (i % 3))), a, 0, 0, .046))
def roset_kecil(g, u, v, z, k, s): vv, ff, cc = roset(helai(1., .30, 7, .2, .5, .4, ('#2E7D3A', '#B9E06A')), 9, (.1, .9), s=s + 5); g.sebar((vv, ff, cc), T(tuple(W(u, v, z)), s, 0, 0, k))
@gb
def meja_a(): return meja(0)
@gb
def meja_b(): return meja(1)

# ---------- pemandangan di luar kaca ----------
@gb
def rimba():
    L = 8.6; q = np.random.default_rng(4); p = D; tj = M(); kb = M()
    for d in (-L, 0, L):
        for i, (u, v, z, b) in enumerate(((-3.9, 3.2, 2.7, .95), (-2.5, 3.8, 3.3, 1.15), (-1.1, 3.4, 2.5, .85), (.3, 4., 3.5, 1.25), (1.7, 3.3, 2.6, .9), (3.0, 3.9, 3.2, 1.1), (-3.2, 2.2, 1.35, .75), (-1.7, 2.4, 1.5, .8), (.9, 2.3, 1.4, .8), (2.3, 2.3, 1.55, .7), (3.9, 2.4, 1.3, .7), (-.4, 2.0, .9, .6))): tajuk(tj, tuple(W(d + u, v, z)), (b, b * .8, b * .62), int(420 * b ** 1.6), .17, i, ('#2F6E1E', '#BFE04A') if i % 3 else ('#2A6A34', '#9FD65E'))
        for i, u in enumerate((-3.5, -1.9, -.2, 1.3, 3.4)): kb.tambah(*tabung(W(np.array([d + u, d + u + .05, d + u + .02]), 3.6, np.array([-1., 1.2, 3.])), [.12, .09, .06], 12, hexa('#8A6A48')))
    kb.jadi('batang', bahan('kulit')); tj.jadi('tajuk', bahan('daun', 'daun')); pl = M(); dn = majemuk(1., 17, .30, .10, .9, ('#2D6E24', '#A8DC4C'), .35, n=3); ps = helai(1., .17, 12, .22, .75, .45, ('#3C8428', '#C8EC62'))
    for d in (-L, 0, L):
        for i, (u, v, z, k) in enumerate(((-2.0, 1.6, 2.35, 1.25), (1.2, 1.5, 2.0, 1.15), (3.6, 1.7, 2.6, 1.2))): pancar(pl, dn, 13, (z, z + .12), k, (-.5, 1.1), i, .02); pl.tambah(*tabung(W(np.array([d * 0 + u, u + .06, u]), v, np.array([-1., 1., z])), [.06, .05, .04], 10, hexa('#9A7B55')))
        break
    for d in (-L, L):
        for i, (u, v, z, k) in enumerate(((-2.0, 1.6, 2.35, 1.25), (1.2, 1.5, 2.0, 1.15), (3.6, 1.7, 2.6, 1.2))):
            n = M(); pancar(n, dn, 13, (z, z + .12), k, (-.5, 1.1), i, .02); v_, f_, c_ = gabung(n); pl.tambah(v_ + W(d, 0, 0), f_, c_)
    for d in (-L, 0, L):
        for i, (u, v, k) in enumerate(((-3.3, 1.1, 1.5), (-.7, 1.2, 1.7), (2.4, 1.0, 1.55), (.5, .9, 1.1), (-1.6, .8, .95), (3.7, .9, 1.2))): n = M(); pancar(n, ps, 9, (0, .1), k, (.55, 1.4), i + 3, .03); v_, f_, c_ = gabung(n); pl.tambah(v_ + W(d + u, v, -.45), f_, c_)
    pl.jadi('palem', bahan('daun', 'daun')); terang(3.4, 4.6, 1.3, ('#FFFFFF', '#D8F2E0', '#A8C08A')); return L, 4.3, (0, 1.5, 1.55)

# ---------- pot ----------
def bejana(prof, w, t, dalam, n=64, pola=None):
    th = np.arange(n) / n * TAU; V, C = [], []
    for i, (e, h) in enumerate(prof):
        x, y = e * np.cos(th), e * np.sin(th); c = np.tile(hexa('#4B2F1B') if i >= dalam else hexa(w) * (.78 + .30 * h / t), (n, 1)); c = pola(th, h / t, c) if pola and i < dalam else c
        V.append(np.column_stack([x, y, np.full(n, h)])); C.append(c * (1 + .12 * fbm(x * 9, y * 9, h * 5, 11))[:, None])
    m = M(); m.tambah(np.concatenate(V), [kisi(len(prof), n, True)], np.concatenate(C)); return m
POT_H = .46
def tanah_pot(prof_r, z): return [(prof_r, z), (prof_r * .55, z + .012), (0, z + .02)]
def selesai_pot(): terang(3.6, 1.6, 1.0); return .74, .62, (0, 0, .235)
@gb
def pot_a():
    from koleksi import pot
    pot(); return selesai_pot()
@gb
def pot_b():
    """gerabah berglasir hijau telur asin dengan garis krem"""
    P = [(0, 0), (.17, 0), (.185, .015), (.25, .09), (.285, .19), (.292, .28), (.280, .36), (.285, .40), (.305, .425), (.308, .45), (.295, .465), (.275, .455), (.262, .42)] + tanah_pot(.258, .405)
    def pola(th, h, c): return np.where((abs(h - .60) < .055) | (abs(h - .42) < .012), hexa('#F3E6C2'), c)
    h_ = []; L = [P[0]]
    for a, b in zip(P[:-1], P[1:]):
        k = max(1, int(abs(b[1] - a[1]) / .012)) if len(L) and P.index(b) < 9 else 1; L += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(1, k + 1)]
    m = bejana(L, '#5FAE97', .46, len(L) - 4, pola=pola); m.jadi('pot', bahan('cat', kasar=.32, kilap=.6)); return selesai_pot()
@gb
def pot_c():
    """keranjang anyaman"""
    n = 72; th = np.arange(n) / n * TAU; w = hexa('#C2904A'); V, C = [], []; K = 26
    for i in range(K): h = i / (K - 1) * .44; e = .215 + .085 * (h / .44) ** .8 + .007 * (i % 2); V.append(np.column_stack([e * np.cos(th), e * np.sin(th), np.full(n, h)])); C.append(w[None] * (.66 + .40 * (((np.arange(n) // 3) + i // 1) % 2))[:, None])
    for e, h in tanah_pot(.268, .405): V.append(np.column_stack([e * np.cos(th), e * np.sin(th), np.full(n, h)])); C.append(np.tile(hexa('#4B2F1B'), (n, 1)))
    m = M(); m.tambah(np.concatenate(V), [kisi(len(V), n, True)], np.concatenate(C)); t = np.append(th, 0); m.tambah(*tabung(np.column_stack([.300 * np.cos(t), .300 * np.sin(t), .445 + 0 * t]), .018, 8, w * 1.08, ujung=False)); m.tambah(*tabung(np.column_stack([.225 * np.cos(t), .225 * np.sin(t), .012 + 0 * t]), .014, 8, w * .8, ujung=False)); m.jadi('pot', bahan('cat', kasar=.72, kilap=.18)); return selesai_pot()

# ---------- tanaman dalam pot: lapis belakang, lalu beberapa daun di depan buahnya. Titik nol = permukaan tanah pot ----------
HIJAU = dict(biasa=('#2A6A24', '#9FD048'), tua=('#1C5630', '#6FB856'), muda=('#5C9A2A', '#DCF06A'), tembaga=('#8E4526', '#EBA765'))
def ruang_tanaman(b=''): terang(3.3, 2.5, 1.0); return (2.14, 1.98, (0, 0, .64)) if b in ('palem', 'pandan') else (1.90, 1.78, (0, 0, .64))
def btg(m, P, R, w='#7A5530', s=0, k=10): P = np.asarray(P, float); m.tambah(*tabung(W(P[:, 0], P[:, 1], P[:, 2]), R, k, hexa(w), .10, s))
def rangkai(m, satu, p0, n, k, tegak=(.0, .8), s=0, r0=.01, warna=None, rebah=.0):
    """serumpun daun di ujung dahan p0 = (u, v, z)"""
    q = np.random.default_rng(s)
    for i in range(n):
        a = i * 2.39996 + s; e = tegak[0] + (tegak[1] - tegak[0]) * ((i * .618) % 1) + q.uniform(-.08, .08); u, v = math.cos(a), math.sin(a); d = W(u * math.cos(e), v * math.cos(e), math.sin(e)); nr = W(-u * math.sin(e), -v * math.sin(e), math.cos(e) + .2)
        arah_daun(m, satu, W(p0[0] + u * r0, p0[1] + v * r0, p0[2]), d, nr, k * q.uniform(.85, 1.12), (1 + q.uniform(-.12, .12, (1, 1)) * np.ones(3)) * (1 if warna is None else np.asarray(warna)))
def kipas(m, satu, sudut, k, r0=.17, pusat=(0, -.34, .47), s=0, condong=.25):
    """daun-daun di depan: berpangkal di balik tepi buah dan mekar ke arah sudut (derajat, 0 = kanan, 90 = atas)"""
    q = np.random.default_rng(s + 40)
    for i, a in enumerate(sudut): a = math.radians(a + q.uniform(-6, 6)); d = W(math.cos(a), -condong, math.sin(a)); arah_daun(m, satu, W(pusat[0] + r0 * math.cos(a), pusat[1], pusat[2] + r0 * math.sin(a)), d, W(q.uniform(-.3, .3), -1., .55), k * q.uniform(.85, 1.15), 1 + q.uniform(-.08, .12, (1, 1)) * np.ones(3))
BENTUK = {}
def tn(f): BENTUK[f.__name__[3:]] = f; return f
def tanaman(b, lapis):
    m, k = M(), M(); BENTUK[b](m, k, lapis == 'belakang'); 
    if m.v: m.jadi('daun', bahan('daun', 'daun'))
    if k.v: k.jadi('batang', bahan('kulit'))
    return ruang_tanaman(b)
@tn
def tn_rimbun(m, k, blk):
    g = helai(1., .30, 7, .2, .4, .45, HIJAU['biasa'])
    if not blk: return kipas(m, g, (188, 214, 240, 268, 296, 322, 350, 160, 20), .27)
    btg(k, [[0, 0, -.04], [.012, 0, .20], [-.01, 0, .46]], [.034, .028, .018])
    for i, (u, v, z, b) in enumerate(((0, .10, .66, .34), (-.30, .02, .47, .25), (.31, .04, .49, .25), (-.12, -.06, .34, .20), (.16, -.02, .33, .20))): tajuk(m, tuple(W(u, v, z)), (b, b, b * .74), int(230 * (b / .2) ** 1.5), .165, 3 + i, HIJAU['biasa'])
    for i, (u, z) in enumerate(((-.16, .90), (.12, .94), (.36, .70))): rangkai(m, g, (u, 0, z), 6, .15, (.2, 1.2), i + 2, warna=(1.35, 1.15, .9))
@tn
def tn_mangga(m, k, blk):
    g = helai(1., .125, 10, .28, .45, .42, HIJAU['tua']); mu = helai(1., .125, 10, .28, .45, .42, HIJAU['tembaga'])
    if not blk: return kipas(m, g, (200, 228, 254, 282, 310, 338), .44, .16)
    btg(k, [[0, 0, -.04], [.01, 0, .25], [-.01, 0, .52], [.02, .02, .78]], [.036, .030, .022, .014])
    for i, (u, v, z, n, a) in enumerate(((.02, .02, .80, 12, 0), (-.27, .05, .62, 11, 0), (.29, .05, .60, 11, 0), (-.18, -.12, .40, 9, 0), (.20, -.10, .40, 9, 0), (.0, .22, .60, 9, 0))): btg(k, [[0, 0, z - .22], [u * .6, v * .6, z - .08], [u, v, z]], [.018, .014, .009], s=i); rangkai(m, g, (u, v, z), n, .40, (-.55, .75), i)
    rangkai(m, mu, (.10, -.02, .90), 7, .26, (.1, 1.0), 4); rangkai(m, mu, (-.31, .0, .72), 5, .22, (.1, 1.0), 6)
@tn
def tn_sirip(m, k, blk):
    g = majemuk(1., 5, .36, .27, .75, HIJAU['biasa'], .28, n=6)
    if not blk: return kipas(m, g, (205, 250, 292, 335), .46, .12, condong=.35)
    btg(k, [[0, 0, -.04], [.01, 0, .25], [-.01, 0, .56], [.0, .0, .72]], [.034, .028, .020, .012]); pancar(m, g, 15, (.24, .72), .66, (-.15, 1.25), 3, .02)
@tn
def tn_palem(m, k, blk):
    g = majemuk(1., 16, .36, .085, 1.0, ('#2A6A2C', '#A9DC54'), .22, n=3, sudut=.80)
    if not blk: return kipas(m, g, (208, 332, 268), .52, .10, pusat=(0, -.34, .42), condong=.4)
    btg(k, [[0, 0, -.04], [0, 0, .08], [0, 0, .20]], [.060, .052, .040], '#7F6A3C'); pancar(m, g, 13, (.10, .22), .92, (.35, 1.42), 5, .03)
@tn
def tn_pandan(m, k, blk):
    g = helai(1., .058, 16, .55, .95, .22, ('#1E5838', '#9AD070'))
    if not blk: return kipas(m, g, (196, 222, 250, 290, 318, 344), .58, .08, pusat=(0, -.30, .36))
    btg(k, [[0, 0, .10], [.0, 0, .24], [0, 0, .40]], [.046, .044, .034], '#A08658')
    for i in range(7): a = i / 7 * TAU + .3; btg(k, [[.03 * math.cos(a), .03 * math.sin(a), .20], [.10 * math.cos(a), .10 * math.sin(a), .08], [.14 * math.cos(a), .14 * math.sin(a), -.03]], [.012, .012, .010], '#A08658', i, 7)
    pancar(m, g, 30, (.24, .46), .98, (.15, 1.40), 4, .02, putar=2.2, rata=.10)
@tn
def tn_jahe(m, k, blk):
    g = helai(1., .145, 10, .22, .42, .40, HIJAU['biasa'])
    if not blk: return kipas(m, g, (200, 232, 306, 340), .40, .10, pusat=(0, -.30, .24))
    for i, (u0, u1, v, z) in enumerate(((-.05, -.42, .02, .98), (.03, .06, .10, 1.16), (.07, .44, .03, .96), (-.10, -.18, .16, 1.10), (.12, .25, .14, 1.12))):
        t = np.linspace(0, 1, 9); P = np.column_stack([u0 + (u1 - u0) * t ** 1.5, 0 * t + v, -.03 + z * t]); btg(k, P, np.linspace(.022, .010, 9), '#7FA046', i, 9)
        for j in range(9): a = .24 + .76 * j / 8; p = np.array([np.interp(a, t, P[:, c]) for c in range(3)]); sg = 1 if (j + i) % 2 else -1; arah_daun(m, g, W(*p), W(sg * .9, -.12, .55 + .3 * a), W(-sg * .5, -.45, .8), .37 * (1 - .35 * abs(a - .55)), 1 + .10 * math.sin(i * 7 + j) * np.ones((1, 3)))
@tn
def tn_talas(m, k, blk):
    g = hati(1., .40, ('#1F6A3A', '#9BD65C'))
    if not blk: return kipas(m, hati(1., .38, ('#2A7A3C', '#B4E46A')), (222, 318), .30, .14, pusat=(0, -.36, .34))
    for i, (u, v, z, kk, rr) in enumerate(((-.36, .00, .56, .42, -1), (.37, .02, .60, .43, 1), (-.16, .16, .88, .46, -.45), (.20, .18, .84, .44, .5), (.0, .22, 1.02, .36, .05), (-.45, .1, .30, .30, -1.3), (.45, .1, .32, .30, 1.3))):
        btg(k, [[u * .06, v * .1, -.03], [u * .45, v * .6, z * .62], [u * .86, v, z]], [.026, .018, .011], '#7DAE4E', i, 8); arah_daun(m, g, W(u * .86, v, z), W(rr * .9, -.35, -.55), W(rr * .25, -.85, .65), kk)
@tn
def tn_bangkai(m, k, blk):
    g = helai(1., .20, 9, .22, .45, .42, ('#2B7030', '#A6DA5E'))
    if not blk: return kipas(m, g, (205, 335), .26, .16, pusat=(.02, -.30, .10))
    t = np.linspace(0, 1, 26); P = np.column_stack([-.24 + .06 * np.sin(t * 2), .14 + 0 * t, -.03 + .84 * t]); v, f, c = tabung(W(P[:, 0], P[:, 1], P[:, 2]), np.linspace(.046, .030, 26), 14, (1, 1, 1), ujung=False); nz = fbm(v[:, 0] * 34, v[:, 1] * 34, v[:, 2] * 22, 3); c = np.array(c); c[:, :3] = np.where((nz > .14)[:, None], hexa('#D9E3B0'), hexa('#4E7A3C')); k.tambah(v, f, c[:, :3]); ujung = P[-1]
    for i in range(3):
        a = i / 3 * TAU + .5; d = np.array([math.cos(a), math.sin(a) * .8, .22]); q = ujung + d * .20; btg(k, [ujung, ujung + d * .1, q], [.022, .017, .012], '#6A9A48', i, 8)
        for j in range(3): b = a + (j - 1) * .75; e = np.array([math.cos(b), math.sin(b) * .8, .05]); r = q + e * .30; btg(k, [q, (q + r) / 2 + [0, 0, .02], r], [.010, .008, .004], '#6A9A48', j, 6); [arah_daun(m, g, W(*(q + (r - q) * h)), W(e[0] * .7 - sg * e[1] * .9, e[1] * .7 + sg * e[0] * .9, -.12), W(0, -.2, 1.), .24 * (1.1 - .3 * h)) for h in (.35, .68, 1.) for sg in ((-1, 1) if h < 1 else (0,))]
@tn
def tn_perdu(m, k, blk):
    g = helai(1., .36, 7, .2, .4, .48, ('#2F6E30', '#A2D25A'))
    if not blk: return kipas(m, g, (186, 208, 232, 258, 284, 310, 334, 356), .20, .20)
    q = np.random.default_rng(3)
    for i in range(9):
        a = i * 2.4 + .6; e = .30 + .30 * ((i * .618) % 1); h = .55 + .42 * ((i * .38) % 1); t = np.linspace(0, 1, 10); P = np.column_stack([math.cos(a) * e * t ** 1.3 * 1.25, math.sin(a) * e * t ** 1.3 * .7, -.03 + h * (1.55 * t - .75 * t ** 2.4)]); btg(k, P, np.linspace(.015, .005, 10), '#8A5A3A', i, 7)
        for j in range(9): b = .22 + .78 * j / 8; p = np.array([np.interp(b, t, P[:, c]) for c in range(3)]); sg = 1 if j % 2 else -1; dd = np.array([math.cos(a + sg * 1.1), math.sin(a + sg * 1.1) * .8, .25]) if j < 8 else np.array([math.cos(a), math.sin(a), .1]); arah_daun(m, g, W(*p), W(*dd), W(-dd[0] * .3, -.4, 1.), .205 * q.uniform(.8, 1.15), 1 + q.uniform(-.12, .14, (1, 1)) * np.ones(3))
@tn
def tn_besar(m, k, blk):
    g = helai(1., .30, 13, .12, .55, .60, ('#245F2E', '#8CCB50'))
    if not blk: return kipas(m, g, (212, 246, 294, 328), .36, .16)
    btg(k, [[0, 0, -.04], [.01, 0, .22], [-.01, 0, .50]], [.038, .032, .022]); pancar(m, g, 14, (.16, .52), .68, (-.05, 1.30), 7, .02)
for _b in BENTUK:
    for _l in ('belakang', 'depan'): I[f'tn_{_b}_{_l[0]}'] = (lambda b=_b, l=_l: tanaman(b, l))
@gb
def tunas():
    m = M(); daun_tunas(m, 0, .26); m.jadi('tunas', bahan('daun', 'daun')); terang(3.5, 3., 1.05); return .60, .52, (0, 0, .17)

# ---------- tanaman gantung: titik nol = kaitnya ----------
def tali_pot(m, z, r, n=3):
    for i in range(n): a = i / n * TAU + .4; m.tambah(*tabung([W(0, 0, 0), W(r * math.cos(a) * .55, r * math.sin(a) * .55, z * .55), W(r * math.cos(a), r * math.sin(a), z)], .007, 6, hexa('#D8C49A')))
def sabut(m, z, r, t):
    """pot sabut kelapa"""
    n = 40; th = np.arange(n) / n * TAU; V, C = [], []
    for i in range(12): a = i / 11 * math.pi / 2; e = r * math.sin(a) ** .7 + .001; V.append(np.column_stack([e * np.cos(th), e * np.sin(th), np.full(n, z - t * math.cos(a))])); C.append(hexa('#8A5E34')[None] * (.75 + .45 * fbm(np.cos(th) * 9, np.sin(th) * 9, i * 1.7, 3, 3) + .15 * (i / 11))[:, None])
    V.append(np.column_stack([0 * th, 0 * th, np.full(n, z - .01)])); C.append(np.tile(hexa('#4B2F1B'), (n, 1))); m.tambah(np.concatenate(V), [kisi(13, n, True)], np.concatenate(C))
def ruang_gantung(h=1.75, w=1.5): terang(3.4, 3.4, 1.05); return w, h, (0, 0, -h / 2 + .08)
@gb
def gantung_pakis():
    b, m = M(), M(); tali_pot(b, -.62, .20); sabut(b, -.62, .21, .20); g = majemuk(1., 15, .22, .12, 1.05, ('#2C7028', '#B6E45E'), .22, n=3, sudut=1.0); q = np.random.default_rng(2)
    for i in range(30): a = i * 2.39996; e = 1.25 - 1.55 * ((i + .5) / 30); u, v = math.cos(a), math.sin(a); arah_daun(m, g, W(u * .10, v * .10, -.61), W(u * math.cos(e), v * math.cos(e), math.sin(e)), W(-u * math.sin(e), -v * math.sin(e), math.cos(e)), .66 * q.uniform(.8, 1.1), 1 + q.uniform(-.12, .12, (1, 1)) * np.ones(3))
    b.jadi('wadah', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', bahan('daun', 'daun')); return ruang_gantung(1.62, 2.0)
@gb
def gantung_kantong():
    """kantong semar"""
    b, m, c = M(), M(), M(); tali_pot(b, -.50, .17); sabut(b, -.50, .18, .17); g = helai(1., .13, 9, .2, .5, .5, ('#3C7E2C', '#C4E46A')); q = np.random.default_rng(4); n = 18; th = np.arange(n) / n * TAU
    prof = [(0, 0), (.022, .006), (.036, .030), (.041, .062), (.036, .100), (.030, .135), (.031, .150), (.044, .158), (.046, .166), (.034, .166), (.024, .150), (.018, .10)]
    for i in range(11):
        a = i * 2.39996 + .5; u, v = math.cos(a), math.sin(a); e = .75 - .95 * (i / 11); L = .42 * q.uniform(.85, 1.15); d = np.array([u * math.cos(e), v * math.cos(e), math.sin(e)]); p0 = np.array([u * .06, v * .06, -.49]); arah_daun(m, g, W(*p0), W(*d), W(-u * math.sin(e), -v * math.sin(e), math.cos(e)), L)
        p1 = p0 + d * L * .92 + [0, 0, -.13]; k = q.uniform(.95, 1.35); jt = q.uniform(.24, .52); t = np.linspace(0, 1, 12); X = np.column_stack([p1[0] + u * .10 * np.sin(t * math.pi * .9), p1[1] + v * .10 * np.sin(t * math.pi * .9), p1[2] - jt * t - .03 * np.sin(t * math.pi)]); btg(c, X, .0055, '#9CBF58', i, 6)
        dasar = X[-1] + [0, 0, -.004]; V, C = [], []
        for r_, h in prof: V.append(W(dasar[0] + r_ * k * np.cos(th), dasar[1] + r_ * k * np.sin(th), dasar[2] - .02 + h * k)); w = mix(hexa('#D8E08A'), hexa('#B23A2E'), sm(.02, .15, h)) if h < .152 else hexa('#C2282E'); bt = (fbm(np.cos(th) * 6 + i, np.sin(th) * 6, h * 60, 5, 2) > .10)[:, None]; C.append(np.where(bt, hexa('#8E2A2E'), w) * 1.0)
        c.tambah(np.concatenate(V), [kisi(len(prof), n, True)], np.concatenate(C)); arah_daun(c, helai(1., .46, 6, .1, .5, .5, ('#A8442E', '#D8C25E')), W(dasar[0] - u * .02, dasar[1] - v * .02, dasar[2] - .02 + .175 * k), W(u, v, .75), W(-u * .6, -v * .6, 1), .085 * k)
    b.jadi('wadah', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', bahan('daun', 'daun')); c.jadi('kantong', bahan('kantong', 'daun', t=.25, tembus=(1.1, 1., .7))); return ruang_gantung(1.66, 1.6)
def anggrek(m, p, d, k, s=0):
    """satu bunga anggrek bulan menghadap d"""
    d = np.asarray(d, float); d /= np.linalg.norm(d); put, kel = ('#F4F2F8', '#FFFFFF'), helai(1., .60, 7, -.06, .15, .55, ('#EFEFF6', '#FFFFFF')); sep = helai(1., .36, 7, -.05, .15, .5, put); at = np.array([0, 0, 1.]); ka = np.cross(at, d); ka /= np.linalg.norm(ka); at = np.cross(d, ka)
    for a, g, r in ((90, sep, .92), (215, sep, .88), (325, sep, .88), (8, kel, 1.), (172, kel, 1.)): a = math.radians(a); y = ka * math.cos(a) + at * math.sin(a); arah_daun(m, g, p + d * (.004 if g is kel else 0), y + d * .10, d, k * r)
    b = helai(1., .42, 5, .5, .7, .5, ('#F2B93A', '#C23A5E')); arah_daun(m, b, p + d * .012, -at + d * .8, d + at * .4, k * .42); arah_daun(m, helai(1., .5, 4, .3, .2, .5, ('#F7D26A', '#F0C040')), p + d * .014, at * .3 + d, d, k * .22)
@gb
def gantung_anggrek():
    b, m, bg = M(), M(), M(); b.tambah(*tabung([W(0, 0, 0), W(0, 0, -.34)], .007, 6, hexa('#D8C49A'))); b.jadi('tali', bahan('cat', kasar=.85, kilap=.1)); ky = M(); btg(ky, [[-.05, 0, -.30], [-.02, 0, -.50], [.03, .0, -.72], [.02, 0, -.92]], [.055, .085, .080, .045], '#6E4A2C', 3, 16); q = np.random.default_rng(6)
    for i in range(12): u = q.uniform(-.09, .09); btg(ky, [[u * .7, -.07, -.52], [u * 1.6, -.09, -.72 - .1 * (i % 3)], [u * 2.4 + .02 * math.sin(i), -.04, -.98 - .05 * (i % 4)]], [.010, .009, .005], '#B9C7A2', i, 6)
    ky.jadi('kayu', bahan('kulit')); g = helai(1., .22, 9, .18, .55, .5, ('#2A6E34', '#8FCB52')); [arah_daun(m, g, W(.0, -.07, -.52), W(*d), W(-d[0] * .3, -.5, 1.), L) for d, L in (((-.9, -.4, .05), .44), ((.9, -.4, .10), .46), ((-.55, -.5, .65), .34), ((.6, -.5, .60), .36), ((.15, -.8, -.35), .30))]
    for sg, n, L in ((-1, 6, 1.), (1, 7, 1.12)):
        t = np.linspace(0, 1, 30); X = np.column_stack([sg * (.62 * L * t ** .9), -.10 - .10 * t, -.50 + .30 * L * np.sin(t * math.pi * .78) - .52 * L * t ** 2.6]); btg(m, X, np.linspace(.010, .005, 30), '#7FA046', 1, 7)
        for j in range(n): a = .44 + .56 * j / (n - 1); p = np.array([np.interp(a, t, X[:, c]) for c in range(3)]); sd = 1 if j % 2 else -1; anggrek(bg, W(p[0] + .02 * sd, p[1] - .06, p[2] - .035 + .03 * sd), W(sg * .25 + .18 * sd, -1, .08), .125 * (1.05 - .30 * (j / n)), j)
        for j in range(3): p = X[-1] + [sg * .02 * j, 0, -.035 * (j + 1)]; v, f = _I2; bg.tambah(v * [.017, .017, .024] * (1 - .2 * j) + W(*p), [f], hexa('#D8E4C0'))
    m.jadi('daun', bahan('daun', 'daun')); bg.jadi('bunga', bahan('bunga', 'daun', t=.30, tembus=(1.05, 1.03, 1.0))); return ruang_gantung(1.46, 1.7)
@gb
def gantung_sulur():
    b, m, k = M(), M(), M(); tali_pot(b, -.42, .17); sabut(b, -.42, .18, .17); g = hati(1., .44, ('#2F7A34', '#C6EA6A'), .05, .22); q = np.random.default_rng(9); pancar(m, g, 12, (-.42, -.40), .24, (-.1, 1.1), 2, .06)
    for i in range(9):
        a = i * 2.39996; u, v = math.cos(a), math.sin(a) * .8; L = q.uniform(.55, 1.25); t = np.linspace(0, 1, 26); X = np.column_stack([u * (.17 + .10 * np.sin(np.clip(t * 5, 0, 1.57)) + .05 * np.sin(t * 7 + i) * t), v * (.17 + .10 * np.sin(np.clip(t * 5, 0, 1.57))), -.40 + .05 * np.sin(np.clip(t * 9, 0, 3.14)) - L * t ** 1.05]); btg(k, X, np.linspace(.008, .004, 26), '#7FA046', i, 6); n = int(L * 11)
        for j in range(n): c = .10 + .90 * j / (n - 1); p = np.array([np.interp(c, t, X[:, z]) for z in range(3)]); sg = 1 if j % 2 else -1; arah_daun(m, g, W(*p), W(sg * .8, -.35, -.55), W(sg * .15, -1., .45), .155 * (1.1 - .45 * c) * q.uniform(.85, 1.15), 1 + q.uniform(-.1, .16, (1, 1)) * np.ones(3))
    b.jadi('wadah', bahan('cat', kasar=.85, kilap=.1)); k.jadi('batang', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', bahan('daun', 'daun')); return ruang_gantung(1.86, 1.2)
@gb
def lentera():
    b = M(); b.tambah(*tabung([W(0, 0, 0), W(0, 0, -.22)], .007, 6, hexa('#6E5A3C'))); b.jadi('tali', bahan('cat', kasar=.85, kilap=.1)); lampion(tuple(W(0, 0, -.38)), .105, 5., '#FFB04D'); cahaya(kuat=2.4, langit=.8); return .46, .68, (0, 0, -.28)
@gb
def atas():
    """juntaian daun di langit-langit, bersambung kiri-kanan"""
    m, k = M(), M(); q = np.random.default_rng(12); g = hati(1., .42, ('#1F5E30', '#8CC850'), .05, .22); ln = helai(1., .20, 8, .2, .6, .5, ('#24682C', '#A2D655')); H = PETAK / 2; daftar = [(q.uniform(-H, H), q.uniform(-.3, .3), q.uniform(.22, .95) ** 1.3, q.integers(0, 2)) for _ in range(30)]
    for d in (-PETAK, 0, PETAK):
        for i in range(9): u = -H + (i + .5) * PETAK / 9; tajuk(m, tuple(W(d + u, .1, .12 + .06 * math.sin(i * 2.2))), (.42, .34, .20 + .05 * (i % 3)), 190, .20, i, ('#2A6A2A', '#A5D850'))
        for i, (u, v, L, j) in enumerate(daftar):
            t = np.linspace(0, 1, 18); X = np.column_stack([d + u + .04 * np.sin(t * 5 + i), v + 0 * t, .06 - L * t]); btg(k, X, .006, '#6E9040', i, 5); n = max(3, int(L * 11))
            for a in range(n): c = .12 + .88 * a / (n - 1); p = np.array([np.interp(c, t, X[:, z]) for z in range(3)]); sg = 1 if a % 2 else -1; arah_daun(m, g if j else ln, W(*p), W(sg * .75, -.3, -.6), W(sg * .15, -1., .4), (.165 if j else .20) * (1.1 - .4 * c), (1 + .12 * math.sin(i * 5 + a)) * np.ones((1, 3)))
    k.jadi('batang', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', bahan('daun', 'daun')); terang(3.2, 3.6, 1.05); return PETAK, 1.32, (0, 0, -.42)

# ---------- akuarium ----------
AIR = 4.8
def bawah_air(kunci=3.6): cahaya(kuat=kunci, langit=1.25, arah=tuple(W(-.30, -.55, 1.)), warna=(1., .98, .92), biru=('#FFFFFF', '#D6EEE6', '#B8B08E')); matahari(.3, .8, .6, 1.2)
@gb
def pasir():
    m, kr = M(), M(); q = np.random.default_rng(3); H = AIR / 2; nu, nv = 300, 90; u, v = np.meshgrid(np.linspace(-H, H, nu), np.linspace(-2.4, 1.6, nv), indexing='ij'); f = lambda a, b: (lambda c, s: .10 * fbm(c * 1.5, s * 1.5, b * 1.1, 4) + .014 * np.sin(b * 30 + 3 * fbm(c * 1.6, s * 1.6, b * .8, 7)) + .05 * sm(-.3, 1.4, b))(np.cos(a / H * math.pi) * 1.5, np.sin(a / H * math.pi) * 1.5)
    z = f(u, v); w = mix(hexa('#D8C08E'), hexa('#F7E9BF'), sm(-.4, .5, fbm(np.cos(u / H * math.pi) * 14, np.sin(u / H * math.pi) * 14, v * 18, 9))[..., None])
    for d in (-AIR, 0, AIR): m.tambah(W(d + u, v, z).reshape(-1, 3), [kisi(nu, nv)], w.reshape(-1, 3))
    a, b, s = q.uniform(-H, H, 230), q.uniform(-2.2, 1.2, 230), q.uniform(.012, .05, 230) 
    for d in (-AIR, 0, AIR):
        for i in range(230): kr.sebar(batu((1, .85, .6), i % 7, 8, 0, 2, hexa(('#CBBE9E', '#A79A80', '#E4D7B4')[i % 3]), hexa('#7F745E')), T(tuple(W(d + a[i], b[i], float(f(a[i], b[i])) + .004)), a[i] * 9, 0, 0, s[i]))
    m.jadi('pasir', bahan('pasir', kasar=.95, kilap=.05, bintik=.16, sb=70., bump=.25, sbump=80.)); kr.jadi('kerikil', bahan('batu')); bawah_air(); return AIR, .94, (0, -.35, -.01)
def bongkahan(L, lumut=.35, w=('#D4C8AE', '#8E836C')):
    m = M()
    for i, (u, v, z, a, b, c, s) in enumerate(L): m.sebar(batu((a, b, c), s, 9, lumut, 4, hexa(w[0]), hexa(w[1])), T(tuple(W(u, v, z)), s * 1.7))
    m.jadi('batu', bahan('batu'))
@gb
def batu_a(): bongkahan([(0, 0, .30, .62, .50, .50, 4), (.62, -.12, .12, .30, .26, .22, 9), (-.62, -.05, .13, .26, .24, .22, 12), (.30, -.42, .06, .17, .15, .12, 6), (-.34, -.42, .05, .13, .12, .10, 15)]); bawah_air(); return 1.96, 1.06, (0, 0, .36)
@gb
def batu_b(): bongkahan([(-.40, .1, .16, .34, .28, .26, 21), (.18, .0, .12, .30, .26, .20, 25), (.58, .06, .08, .20, .18, .14, 28), (-.06, .22, .34, .26, .22, .22, 31), (-.76, -.05, .06, .15, .13, .11, 33), (.36, -.30, .05, .12, .11, .09, 35)]); bawah_air(); return 1.86, .86, (0, 0, .26)
@gb
def batu_c(): bongkahan([(-.62, 0, .26, .34, .32, .42, 41), (-.56, .02, .80, .28, .26, .28, 43), (.58, 0, .24, .36, .32, .40, 45), (.52, .02, .76, .26, .24, .28, 47), (-.18, .02, 1.12, .46, .26, .20, 49), (.30, .02, 1.10, .36, .24, .18, 51), (.05, .04, 1.32, .26, .20, .14, 53), (-.98, -.1, .08, .18, .16, .13, 55), (.96, -.1, .08, .17, .15, .12, 57)], .5); bawah_air(); return 2.34, 1.66, (0, 0, .66)
def dahan(k, P, R, w='#6E4A2E', s=0): P = np.asarray(P, float); t = np.linspace(0, 1, 14); a = np.linspace(0, 1, len(P)); X = np.column_stack([np.interp(t, a, P[:, c]) for c in range(3)]); X = X + np.column_stack([.02 * np.sin(t * 9 + s), .02 * np.cos(t * 7 + s), .012 * np.sin(t * 11 + s)]) * np.sin(t * math.pi)[:, None]; btg(k, X, np.interp(t, np.linspace(0, 1, len(R)), R), w, s, 16)
@gb
def kayu_a():
    k = M(); dahan(k, [[-1.10, .1, .02], [-.62, .06, .34], [.02, .0, .46], [.60, -.04, .30], [1.05, -.05, .02]], [.10, .15, .13, .11, .07], s=1); dahan(k, [[-.55, .05, .36], [-.72, .0, .72], [-1.02, -.05, .98]], [.10, .06, .02], s=2); dahan(k, [[.05, 0, .46], [.24, .05, .86], [.16, .08, 1.18]], [.09, .05, .015], s=3); dahan(k, [[.22, .04, .80], [.52, .02, .98], [.70, .0, 1.20]], [.04, .028, .010], s=4); dahan(k, [[.55, -.04, .32], [.86, -.2, .48], [1.12, -.3, .74]], [.07, .04, .012], s=5); dahan(k, [[-.25, -.05, .42], [-.32, -.25, .20], [-.40, -.34, .0]], [.07, .05, .03], s=6); k.jadi('kayu', bahan('kulit')); bawah_air(); return 2.44, 1.40, (0, 0, .58)
@gb
def kayu_b():
    k = M(); q = np.random.default_rng(8); dahan(k, [[0, 0, .30], [.03, .02, .85], [-.05, .04, 1.45], [.02, .04, 1.95]], [.22, .15, .10, .05], s=1)
    for i in range(11): a = i / 11 * TAU + .2; e = q.uniform(.55, .95); dahan(k, [[.05 * math.cos(a), .05 * math.sin(a), .42 + .25 * (i % 3) / 2], [e * .5 * math.cos(a), e * .4 * math.sin(a), .30 + .1 * (i % 2)], [e * math.cos(a), e * .7 * math.sin(a), -.03]], [.085, .055, .022], s=i + 3)
    dahan(k, [[0, .02, 1.10], [.32, .0, 1.42], [.62, -.02, 1.58]], [.07, .04, .012], s=20); dahan(k, [[-.03, .02, .95], [-.36, .0, 1.18], [-.52, -.02, 1.46]], [.07, .035, .012], s=22); k.jadi('kayu', bahan('kulit')); bawah_air(); return 2.0, 2.10, (0, 0, .92)
@gb
def akar_atas():
    """akar yang menjuntai ke air dari permukaan; titik nol = permukaan"""
    k = M(); q = np.random.default_rng(5)
    for i in range(17):
        u = -.72 + 1.44 * (i + .5) / 17 + q.uniform(-.04, .04); L = q.uniform(.45, 1.55); g = q.uniform(-.16, .16); dahan(k, [[u, q.uniform(-.1, .1), .15], [u + g * .4, 0, -L * .45], [u + g, 0, -L]], [q.uniform(.020, .042), .020, .005], '#7A5434', i)
        for j in range(q.integers(1, 4)): f = q.uniform(.3, .75); l = L * q.uniform(.2, .4); sg = q.choice([-1, 1]); dahan(k, [[u + g * f, 0, -L * f], [u + g * f + sg * l * .35, 0, -L * f - l * .5], [u + g * f + sg * l * .45, 0, -L * f - l]], [.012, .008, .003], '#8A6440', i * 7 + j)
    k.jadi('akar', bahan('kulit')); bawah_air(); return 1.8, 1.80, (0, 0, -.76)
def rebak(m, satu, n, r0, k, condong, s, z=(-.02, 0), skala=(.6, 1.1), warna=None):
    q = np.random.default_rng(s); a, e = q.uniform(0, TAU, n), r0 * np.sqrt(q.uniform(0, 1, n)); u, v = e * np.cos(a), e * np.sin(a); X = W(u, v, q.uniform(*z, n)); mj = W(u / r0 * condong + q.normal(0, condong * .4, n), v / r0 * condong * .7 + q.normal(0, condong * .3, n), 1 + 0 * u); nr = W(q.normal(0, 1, n), -np.abs(q.normal(0, 1, n)) - .4, 0 * u); m.sebar(satu, arahkan(X, nr, k * q.uniform(*skala, n), 0, mj), 1 + q.uniform(-.12, .14, (n, 1)) * np.ones(3))
def ruang_air(w, h): bawah_air(); return w, h, (0, 0, h / 2 - .10)
hij = lambda: bahan('daun', 'daun')
@gb
def rumput_air(): m = M(); rebak(m, helai(1., .032, 16, .35, .28, .25, ('#2C7A3C', '#B2E66E')), 46, .22, 1.75, .13, 3); m.jadi('daun', hij()); return ruang_air(1.2, 2.10)
@gb
def daun_air(): m = M(); g = helai(1., .26, 11, .18, .55, .52, ('#2C7834', '#BCEB6C')); pancar(m, g, 17, (0, .06), .58, (.25, 1.35), 5, .02); m.jadi('daun', hij()); return ruang_air(1.5, .90)
@gb
def daun_merah(): m = M(); g = helai(1., .22, 11, .18, .55, .52, ('#8E2E34', '#F2A070')); pancar(m, g, 19, (0, .06), .60, (.30, 1.40), 8, .02); m.jadi('daun', hij()); return ruang_air(1.5, .92)
@gb
def batang_air():
    m, k = M(), M(); q = np.random.default_rng(4); g = helai(1., .20, 5, .15, .35, .45, ('#3E8E34', '#D2F07A'))
    for i in range(9):
        u0, v0 = q.normal(0, .15), q.normal(0, .10); L = q.uniform(.85, 1.65); t = np.linspace(0, 1, 16); X = np.column_stack([u0 + .10 * (u0 / .15) * t ** 1.4 + .03 * np.sin(t * 6 + i), v0 + 0 * t, -.02 + L * t]); btg(k, X, .008, '#8AB04C', i, 6); n = int(L * 17)
        for j in range(n):
            c = .10 + .90 * j / (n - 1); p = np.array([np.interp(c, t, X[:, z]) for z in range(3)])
            for h in range(4): a = h / 4 * TAU + j * .78; arah_daun(m, g, W(*p), W(math.cos(a), math.sin(a), .35 + .8 * (c > .9)), W(0, -.5, 1.), .125 * (1 - .35 * c) * q.uniform(.9, 1.1), (.9 + .35 * c) * np.ones((1, 3)))
    k.jadi('batang', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', hij()); return ruang_air(1.1, 1.92)
@gb
def otelia():
    """daun lebar berombak, tembus cahaya"""
    m, k = M(), M(); q = np.random.default_rng(6); nt, ns = 40, 9; t = np.linspace(0, 1, nt)[:, None]; s = np.linspace(-1, 1, ns)[None]; w = .115 * np.sin(np.pi * np.clip(t * .94 + .05, 0, 1)) ** .6; x = w * s; z = .030 * np.sin(t * 46) * np.abs(s) ** 1.5 + .03 * np.abs(s); y = t + 0 * s; a, b = hexa('#4E9A4A'), hexa('#DDF59A'); C = np.concatenate([mix(a, b, (.25 + .55 * np.abs(s) + .15 * t))[..., None] * 1. if False else mix(a[None, None], b[None, None], (.25 + .50 * np.abs(s) + .15 * t)[..., None]), (s + 0 * t)[..., None], (t + 0 * s)[..., None], np.ones((nt, ns, 1)), np.zeros((nt, ns, 1))], -1); g = (np.stack([x, y, z], -1).reshape(-1, 3), [kisi(nt, ns)], C.reshape(-1, 7))
    for i in range(11): u, v = q.normal(0, .12), q.normal(0, .08); d = np.array([u * 2.6 + q.normal(0, .08), v, 1.]); L = q.uniform(.25, .55); btg(k, [[u * .3, v, -.02], [u * .3 + d[0] * L * .5, v, L * .5], [u * .3 + d[0] * L, v, L]], [.012, .010, .009], '#8AB04C', i, 6); arah_daun(m, g, W(u * .3 + d[0] * L, v, L), W(d[0], d[1], 1.), W(q.uniform(-.6, .6), -1., .15), q.uniform(.75, 1.1))
    k.jadi('batang', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', bahan('daun', 'daun')); return ruang_air(1.30, 1.70)
@gb
def pakis_air():
    m = M(); bongkahan([(0, .02, .10, .30, .24, .18, 61), (.26, -.05, .05, .15, .13, .10, 63)], .7); g = helai(1., .10, 12, .2, .5, .45, ('#1F6434', '#86CF5A')); pancar(m, g, 24, (.18, .26), .66, (.25, 1.45), 5, .05); m.jadi('daun', hij()); return ruang_air(1.6, 1.1)
@gb
def teratai():
    """daun teratai mengapung; titik nol = permukaan, tangkainya turun ke dasar"""
    m, k, b = M(), M(), M(); q = np.random.default_rng(7); n = 40; th = np.linspace(.16, TAU - .16, n)
    for i, (u, v, r, L) in enumerate(((-.46, .1, .34, 1.9), (.18, -.15, .40, 2.0), (.66, .2, .27, 1.7), (-.08, .42, .30, 1.6))):
        V, C = [np.zeros((n, 3))], [np.tile(hexa('#CBE58A'), (n, 1))]
        for e in (.3, .6, .85, 1.): rr = r * e * (1 + .03 * np.sin(th * 7 + i)); V.append(np.column_stack([rr * np.cos(th), rr * np.sin(th), .012 * e * np.sin(th * 5 + i) - .012 * e])); C.append(mix(hexa('#8CC24E'), hexa('#4F9A3E'), e)[None] * (1 + .18 * np.cos(th * 11))[:, None])
        m.sebar((np.concatenate(V), [kisi(5, n)], np.concatenate(C)), T(tuple(W(u, v, 0)), i * 1.9)); t = np.linspace(0, 1, 16); btg(k, np.column_stack([u * (1 - t) + .05 * u + .05 * np.sin(t * 5 + i), v * (1 - t), -.01 - L * t]), np.linspace(.013, .010, 16), '#A9A452', i, 7)
    t = np.linspace(0, 1, 12); btg(k, np.column_stack([-.16 + .1 * t, -.1 + 0 * t, .20 - 1.9 * t]), .012, '#A9A452', 9, 7); kl = helai(1., .30, 7, .35, -.35, .5, ('#F7C6DA', '#E2568E'))
    for c, (nn, e, L) in enumerate(((8, .55, .19), (7, .95, .17), (5, 1.25, .14))): [arah_daun(b, kl, W(-.16, -.1, .20), W(math.cos(j / nn * TAU + c) * math.cos(e), math.sin(j / nn * TAU + c) * math.cos(e), math.sin(e)), W(-math.cos(j / nn * TAU + c) * math.sin(e), -math.sin(j / nn * TAU + c) * math.sin(e), math.cos(e)), L) for j in range(nn)]
    k.jadi('batang', bahan('cat', kasar=.85, kilap=.1)); m.jadi('daun', hij()); b.jadi('bunga', bahan('bunga', 'daun', t=.30, tembus=(1.1, .9, .95))); bawah_air(); return 2.0, 2.45, (0, 0, -.80)
@gb
def serasah():
    """daun gugur dan ranting di dasar rawa, bersambung kiri-kanan"""
    m, k = M(), M(); q = np.random.default_rng(15); H = AIR / 2; g = [helai(1., .30, 7, .25, .25, .45, w) for w in (('#6A3418', '#C27A3A'), ('#4E2A16', '#96562A'), ('#7E4A20', '#D9A050'))]; n = 260; u, v = q.uniform(-H, H, n), q.uniform(-2.2, 1.1, n); a, s, h = q.uniform(0, TAU, n), q.uniform(.13, .26, n), q.uniform(.01, .07, n); nr = np.column_stack([q.normal(0, .35, n), q.normal(0, .35, n), np.ones(n)])
    for d in (-AIR, 0, AIR):
        for i in range(3): p = np.arange(n) % 3 == i; m.sebar(g[i], arahkan(W(d + u[p], v[p], h[p]), nr[p], s[p], 0, W(np.cos(a[p]), np.sin(a[p]), 0 * a[p])))
        for i in range(12): dahan(k, [[d + u[i], v[i], .03], [d + u[i] + .3 * math.cos(a[i]), v[i] + .3 * math.sin(a[i]), .08], [d + u[i] + .6 * math.cos(a[i]), v[i] + .6 * math.sin(a[i]), .03]], [.018, .014, .006], s=i)
    m.jadi('daun', bahan('daun-gugur', 'daun', t=.2)); k.jadi('ranting', bahan('kulit')); bawah_air(); return AIR, .80, (0, -.40, .03)
@gb
def siput():
    """siput menara (Tylomelania), khas danau-danau tua di Sulawesi"""
    m = M(); n = 28; K = 150; t = np.linspace(0, 1, K); th = np.linspace(0, TAU, n, endpoint=False); L = .34; P, R = [], []; a = t * TAU * 8.; r = .070 * (1 - t) ** .95 + .003; X = np.column_stack([-.12 + L * t, r * .55 * np.cos(a), .075 * (1 - t) + .03 + r * .55 * np.sin(a)]); v, f, c = tabung(W(X[:, 0], X[:, 1], X[:, 2]), r * .62, 14, (1, 1, 1)); gl = .5 + .5 * np.sin(np.repeat(a, 14) * 3); c = mix(hexa('#2E2622'), hexa('#8E6F4C'), np.append(gl, [0, 0])[:, None]); m.tambah(v, f, c); v, f = _I2; b = v * [.075, .045, .030]; m.sebar((b, [f], np.tile(hexa('#F0C23A'), (len(b), 1))), T(tuple(W(-.17, -.02, .028)), AZ)); [btg(m, [[-.22, -.02 + s * .02, .04], [-.27, -.03 + s * .03, .07]], [.007, .003], '#F0C23A', 0, 6) for s in (-1, 1)]; m.jadi('siput', bahan('cat', kasar=.4, kilap=.5)); bawah_air(); return .62, .28, (0, 0, .08)
@gb
def udang():
    """udang merah kecil bertotol putih"""
    m = M(); t = np.linspace(0, 1, 26); X = np.column_stack([-.13 + .28 * t, 0 * t, .075 + .035 * np.sin(t * math.pi) - .07 * t ** 3]); R = .034 * np.sin(np.pi * np.clip(t * .86 + .08, 0, 1)) ** .7; v, f, c = tabung(W(X[:, 0], X[:, 1], X[:, 2]), R, 18, (1, 1, 1)); w = np.tile(hexa('#B3202A'), (len(v), 1)); u = (v[:, 0] + v[:, 1]) / 2 ** .5; sel = (np.abs((u * 30) % 1 - .5) < .2) & (np.abs((v[:, 2] * 34) % 1 - .5) < .24); w[sel] = hexa('#FFFFFF'); m.tambah(v, f, w)
    for i in range(6): u0 = -.08 + .035 * i; btg(m, [[u0, -.01, .06], [u0 - .012, -.03, .03], [u0 - .03, -.035, .0]], [.006, .005, .003], '#F6E9E4' if i < 3 else '#B3202A', i, 5)
    for s in (-1, 1): btg(m, [[-.13, s * .01, .09], [-.22, s * .03, .14], [-.34, s * .05, .13]], [.004, .003, .0015], '#C8303A', 1, 5); v, f = _I2; m.tambah(v * .010 + W(-.115, s * .022, .098), [f], hexa('#141414'))
    [arah_daun(m, helai(1., .4, 4, .1, .1, .6, ('#B3202A', '#E8505A')), W(.145, 0, .035), W(1, s * .4, -.1), W(0, -.3, 1), .07) for s in (-1, 0, 1)]; m.jadi('udang', bahan('cat', kasar=.35, kilap=.5)); bawah_air(); return .60, .26, (-.07, 0, .07)

# ---------- merender ----------
def bidik(w, h, ke, px):
    """kamera sejajar ke titik ke = (u, v, z); mengembalikan letak titik nol di gambarnya (px dari kiri atas)"""
    from koleksi import kam
    W_, H_ = round(w * px), round(h * px); kam(W_, H_, w, tuple(W(*ke)), EL); e = math.radians(EL); return W_ / 2 - ke[0] * px, H_ / 2 + (ke[2] * math.cos(e) + ke[1] * math.sin(e)) * px
def render(n, sampel, folder, px):
    sc = mulai(); kit.benih(5); w, h, ke = I[n](); sc.view_settings.exposure = .05; x, y = bidik(w, h, ke, px); potret(f'{folder}/{n}', sampel, False)
    f = pathlib.Path(folder) / f'{n}.json'; f.write_text(json.dumps(dict(px=px, x=round(x, 2), y=round(y, 2))))
if __name__ == '__main__':
    SP, out = int(sys.argv[1]), sys.argv[2]; px = float(__import__('os').environ.get('PX', 200)); pathlib.Path(out).mkdir(parents=True, exist_ok=True)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else list(I)): render(n, SP, out, px)
