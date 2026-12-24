"""kit.py: perkakas miniatur rimba (Blender sebagai modul Python). Semua bentuk dibuat dari persamaan; tidak ada aset luar.
Satuan: petak 2 x 2 satuan, x kanan, y menjauh, z atas. Warna ditulis sRGB lalu dilinearkan."""
import bpy, math, numpy as np
from mathutils import Vector, Matrix
from rupa import S, RUPA

import os
BENANG = int(os.environ.get('BENANG', 0))
TAU = math.pi * 2
rng = np.random.default_rng(7)
def benih(n):
    global rng; rng = np.random.default_rng(n)

# ---------- derau ----------
def _hash(ix, iy, iz, s):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 0xffffff
def noise3(x, y, z=0., s=0):
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float))
    ix, iy, iz = np.floor(x), np.floor(y), np.floor(z); fx, fy, fz = x - ix, y - iy, z - iz
    u, v, w = (f * f * f * (f * (f * 6 - 15) + 10) for f in (fx, fy, fz)); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                r = r + _hash(ix + a, iy + b, iz + c, s) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return r * 2 - 1
def fbm(x, y, z=0., s=0, okt=4, g=.5):
    r, a, t = 0, 1., 0.
    for i in range(okt):
        k = 2 ** i; r = r + a * noise3(np.asarray(x) * k + 17.3 * i, np.asarray(y) * k - 9.1 * i, np.asarray(z) * k + 3.7 * i, s + i); t += a; a *= g
    return r / t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t

def lin(c):
    c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def hexa(h):
    h = h.lstrip('#'); return lin([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])

# ---------- penyusun mesh ----------
def tujuh(c): return c if c.shape[1] == 7 else np.column_stack([c[:, :3], np.zeros((len(c), 4))])
class M:
    """Tampungan titik, muka, warna titik; digabung jadi satu objek. Kolom warna: r, g, b, lalu empat angka 'urat' untuk rupa.py (boleh tidak ada)."""
    def __init__(s): s.v, s.f, s.c, s.n = [], [], [], 0
    def tambah(s, v, f, c):
        v = np.asarray(v, float).reshape(-1, 3); c = np.asarray(c, float)
        if c.ndim == 1: c = np.tile(c, (len(v), 1))
        for q in f: s.f.append(np.asarray(q, np.int64) + s.n)
        s.v.append(v); s.c.append(tujuh(c)); s.n += len(v)
    def sebar(s, dasar, mats, warna=None):
        """dasar = (v, f, c); mats = (n,4,4); warna = (n,3) pengali"""
        v, f, c = dasar; v = np.asarray(v, float); n = len(mats)
        if not n: return
        V = np.einsum('nij,kj->nki', mats[:, :3, :3], v) + mats[:, None, :3, 3]
        c = np.asarray(c, float); c = tujuh(c if c.ndim > 1 else np.tile(c, (len(v), 1))); C = np.broadcast_to(c[None], (n, len(v), 7))
        if warna is not None: C = np.concatenate([C[..., :3] * np.asarray(warna)[:, None, :], C[..., 3:]], -1)
        for q in f:
            q = np.asarray(q, np.int64); s.f.append((q[None] + (np.arange(n) * len(v))[:, None, None] + s.n).reshape(-1, q.shape[1]))
        s.v.append(V.reshape(-1, 3)); s.c.append(C.reshape(-1, 7)); s.n += n * len(v)
    def jadi(s, nama, mat, halus=True):
        me = bpy.data.meshes.new(nama); v = np.concatenate(s.v); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel())
        per = {}
        for q in s.f: per.setdefault(q.shape[1], []).append(q)
        loops, start, total, k = [], [], [], 0
        for sisi, qs in per.items():
            q = np.concatenate(qs); loops.append(q.ravel()); start.append(k + np.arange(len(q)) * sisi); total.append(np.full(len(q), sisi)); k += q.size
        L = np.concatenate(loops); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L.astype(np.int32)); st = np.concatenate(start); me.polygons.add(len(st)); me.polygons.foreach_set('loop_start', st.astype(np.int32))
        try: me.polygons.foreach_set('loop_total', np.concatenate(total).astype(np.int32))
        except Exception: pass
        me.update(calc_edges=True); me.validate()
        a = me.color_attributes.new('warna', 'FLOAT_COLOR', 'POINT'); c = np.concatenate(s.c); a.data.foreach_set('color', np.column_stack([c[:, :3], np.ones(len(c))]).astype(np.float32).ravel())
        if np.any(c[:, 3:]): u = me.color_attributes.new('urat', 'FLOAT_COLOR', 'POINT'); u.data.foreach_set('color', c[:, 3:].astype(np.float32).ravel())
        me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), halus)); me.materials.append(mat)
        o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o); return o

def matriks(p, skala=1., rz=0., rx=0., ry=0.):
    """tumpuk matriks n x 4 x 4 dari letak, skala, putaran (urut: rx, ry, lalu rz)"""
    p = np.asarray(p, float).reshape(-1, 3); n = len(p); b = lambda a: np.broadcast_to(np.asarray(a, float), (n,))
    rz, rx, ry = b(rz), b(rx), b(ry); S = np.asarray(skala, float); S = np.broadcast_to(S.reshape(-1, 1) if S.ndim == 1 else S, (n, 3)) if S.ndim else np.full((n, 3), float(S))
    O, I = np.zeros(n), np.ones(n); st = lambda *r: np.stack(r, -1).reshape(n, 3, 3)
    X = st(I, O, O, O, np.cos(rx), -np.sin(rx), O, np.sin(rx), np.cos(rx)); Y = st(np.cos(ry), O, np.sin(ry), O, I, O, -np.sin(ry), O, np.cos(ry)); Z = st(np.cos(rz), -np.sin(rz), O, np.sin(rz), np.cos(rz), O, O, O, I)
    R = Z @ Y @ X * S[:, None, :]; T = np.zeros((n, 4, 4)); T[:, :3, :3] = R; T[:, :3, 3] = p; T[:, 3, 3] = 1; return T
def arahkan(p, nrm, skala=1., putar=0., maju=None):
    """matriks yang sumbu z-nya mengikuti nrm; sumbu y diputar acak (atau mengikuti `maju`)"""
    p, nrm = np.asarray(p, float), np.asarray(nrm, float); n = len(p); z = nrm / (np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9)
    if maju is None:
        a = np.where(np.abs(z[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); x = np.cross(a, z); x /= np.linalg.norm(x, axis=1, keepdims=True) + 1e-9; y = np.cross(z, x)
        k, q = np.cos(putar), np.sin(putar); k, q = np.broadcast_to(k, (n,))[:, None], np.broadcast_to(q, (n,))[:, None]; x, y = x * k + y * q, y * k - x * q
    else:
        y = maju - (maju * z).sum(1, keepdims=True) * z; y /= np.linalg.norm(y, axis=1, keepdims=True) + 1e-9; x = np.cross(y, z)
    S = np.broadcast_to(np.asarray(skala, float), (n,)); T = np.zeros((n, 4, 4)); T[:, :3, 0] = x * S[:, None]; T[:, :3, 1] = y * S[:, None]; T[:, :3, 2] = z * S[:, None]; T[:, :3, 3] = p; T[:, 3, 3] = 1; return T

def kisi(nu, nv, tutup=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - (0 if tutup else 1)), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (j + 1) % nv
    return np.column_stack([i * nv + j, i * nv + k, (i + 1) * nv + k, (i + 1) * nv + j])

# ---------- bentuk dasar ----------
def tabung(P, r, k=10, warna=(.4, .3, .2), kasar=0., s=0, akar=0., ujung=True, wfun=None, tinggi=None, arah_akar=None):
    """selongsong sepanjang titik-titik P dengan jari-jari r; akar = banir di pangkal"""
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    a = np.array([1., 0, 0]) if abs(T[0, 0]) < .8 else np.array([0, 1., 0]); X = np.zeros((n, 3)); x = a - T[0] * a.dot(T[0]); X[0] = x / np.linalg.norm(x)
    for i in range(1, n): x = X[i - 1] - T[i] * X[i - 1].dot(T[i]); X[i] = x / np.linalg.norm(x)
    Y = np.cross(T, X); th = np.arange(k) / k * TAU; R = np.tile(r[:, None], (1, k)); u = np.linspace(0, 1, n)[:, None]
    if akar:
        if tinggi: u = np.clip((P[:, 2] - P[2, 2]) / tinggi, 0, 1)[:, None]
        R = R * (1 + akar * np.exp(-u * 9) * np.abs(np.cos(th[None] * 2.5 + (s if arah_akar is None else arah_akar))) ** 2.4 + akar * .35 * np.exp(-u * 5))
    V = P[:, None] + X[:, None] * (np.cos(th)[None, :, None] * R[..., None]) + Y[:, None] * (np.sin(th)[None, :, None] * R[..., None])
    if kasar: d = fbm(V[..., 0] * 14, V[..., 1] * 14, V[..., 2] * 5, s) * kasar * R; V = V + (V - P[:, None]) / (R[..., None] + 1e-9) * d[..., None]
    f = [kisi(n, k, True)[:, ::-1]]; V = V.reshape(-1, 3); W = np.tile(np.asarray(warna, float), (len(V), 1))
    if wfun is not None: W = W * wfun(np.repeat(u[:, 0], k), np.tile(th, n))[:, None]
    pj = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); W = np.column_stack([W[:, :3], (np.cos(th)[None] * R).ravel() + s * .73, (np.sin(th)[None] * R).ravel() + s * .39, np.repeat(pj, k) + s * 1.1, np.ones(n * k)])
    if ujung: V = np.vstack([V, P[-1:], P[:1]]); W = np.vstack([W, W[-1:], W[:1]]); m = len(V); a = (n - 1) * k + np.arange(k); f.append(np.column_stack([a, np.full(k, m - 2), np.roll(a, -1)])[:, ::-1]); a = np.arange(k); f.append(np.column_stack([a, np.full(k, m - 1), np.roll(a, -1)]))
    return V, f, W

def ikosfer(sub=3):
    t = (1 + 5 ** .5) / 2; v = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float); v /= np.linalg.norm(v[0])
    f = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    for _ in range(sub):
        e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(-1); m = v[u].mean(1); m /= np.linalg.norm(m, axis=1, keepdims=True); k = len(f); a, b, c = inv[:k] + len(v), inv[k:2 * k] + len(v), inv[2 * k:] + len(v)
        f = np.concatenate([np.column_stack([f[:, 0], a, c]), np.column_stack([f[:, 1], b, a]), np.column_stack([f[:, 2], c, b]), np.column_stack([a, b, c])]); v = np.vstack([v, m])
    return v, f
_IKO = {i: ikosfer(i) for i in (1, 2, 3, 4)}

KAPUR, KAPUR2, LUMUT, LUMUT2 = hexa('#D9C9A3'), hexa('#A8946E'), hexa('#8FAE2E'), hexa('#4E7A22')
def batu(uk=(1, .8, .6), s=0, potong=9, lumut=.6, sub=4, warna=None, warna2=None):
    """bongkah kapur: bola yang dipangkas bidang-bidang acak, lalu diberi derau dan lumut di sisi atas"""
    r = np.random.default_rng(s * 31 + 5); v, f = _IKO[sub]; v = v.copy()
    for _ in range(potong):
        n = r.normal(size=3); n /= np.linalg.norm(n); d = r.uniform(.55, .86); t = v @ n - d; v = v - np.maximum(t, 0)[:, None] * n * .93
    q = v + s * 3.1; v = v * (1 + .10 * fbm(q[:, 0] * 1.7, q[:, 1] * 1.7, q[:, 2] * 1.7, s, 3)[:, None] + .035 * fbm(q[:, 0] * 6, q[:, 1] * 6, q[:, 2] * 6, s + 3, 3)[:, None])
    nz = v[:, 2] / np.linalg.norm(v, axis=1); a, b = (KAPUR if warna is None else warna), (KAPUR2 if warna2 is None else warna2); k = sm(-.5, .5, fbm(q[:, 0] * 2.6, q[:, 1] * 2.6, q[:, 2] * 5, s + 9))[:, None]; c = mix(b, a, k) * (.62 + .38 * sm(-.9, .3, nz))[:, None]
    if lumut: m = (sm(.30, .78, nz + .42 * fbm(q[:, 0] * 3, q[:, 1] * 3, q[:, 2] * 3, s + 5)) * lumut)[:, None]; c = mix(c, mix(LUMUT2, LUMUT, sm(-.4, .5, fbm(q[:, 0] * 7, q[:, 1] * 7, q[:, 2] * 7, s))[:, None]), m)
    return v * np.asarray(uk, float), [f], c

# ---------- daun ----------
def helai(L=1., W=.34, n=6, lipat=.28, lengkung=.35, puncak=.42, warna=('#2F6B1E', '#8CC63A'), tulang=.0):
    """satu daun menghadap +y, tulang di x=0, melipat dan melengkung ke bawah"""
    t = np.linspace(0, 1, n + 1); w = W * np.sin(np.pi * t ** (math.log(.5) / math.log(puncak))) ** .8; w[0] = W * .05; w[-1] = 0; y = L * t * (1 - .12 * lengkung * t); z = -L * lengkung * t ** 2.2 + L * .10 * t
    v = np.concatenate([np.column_stack([-w, y, z + w * lipat]), np.column_stack([0 * w, y, z]), np.column_stack([w, y, z + w * lipat])]); k = n + 1; f = [np.array([[i, i + 1, k + i + 1, k + i] for i in range(n)] + [[k + i, k + i + 1, 2 * k + i + 1, 2 * k + i] for i in range(n)])[:, ::-1]]
    a, b = hexa(warna[0]), hexa(warna[1]); g = np.concatenate([.35 + .65 * t, .15 + .55 * t, .35 + .65 * t])[:, None]; c = np.column_stack([mix(a, b, g), np.repeat([-1., 0., 1.], k), np.tile(t, 3), np.ones(3 * k), np.zeros(3 * k)]); return v, f, c
def pakis(L=1., pasang=15, W=.30, lengkung=.75, warna=('#24591B', '#7DBB34'), jatuh=.25, lebar=.026):
    """satu pelepah: tulang melengkung dengan anak daun berpasangan (paku-pakuan, palem)"""
    m = M(); a, b = hexa(warna[0]), hexa(warna[1]); t = np.linspace(0, 1, pasang + 3); P = np.column_stack([0 * t, L * (t - .18 * lengkung * t ** 2), L * (.62 * t - lengkung * .98 * t ** 2)]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    m.tambah(*tabung(P, np.linspace(.013, .003, len(t)) * L, 4, a * .8, ujung=False))
    for i in range(1, len(t) - 1):
        u = t[i]; l = W * L * (np.sin(np.pi * min(1, u * .92 + .10)) ** .75) * (1 - .25 * u); 
        for sg in (-1, 1):
            d = np.array([sg * .92, 0, 0]) + T[i] * .55; d[2] -= jatuh; d /= np.linalg.norm(d); q = T[i] * lebar * L * (1.2 + .8 * (1 - u)); p = P[i]; e = p + d * l; mid = p + d * l * .45 + np.array([0, 0, .03 * L])
            m.tambah([p, mid - q, e, mid + q], [np.array([[0, 1, 2, 3]])], np.array([a, mix(a, b, .5 + .3 * u), mix(a, b, .8 + .2 * u), mix(a, b, .6 + .3 * u)]))
    return np.concatenate(m.v), m.f, np.concatenate(m.c)
def gabung(m): return np.concatenate(m.v), m.f, np.concatenate(m.c)
def roset(satu, n=10, rebah=(.1, .7), skala=(.75, 1.1), s=1):
    """pelepah atau daun disusun melingkar dari satu pangkal"""
    r = np.random.default_rng(s); m = M(); a = np.arange(n) / n * TAU + r.uniform(-.25, .25, n); T = matriks(np.zeros((n, 3)), r.uniform(*skala, n), a, -r.uniform(*rebah, n) + .35); m.sebar(satu, T, 1 + r.uniform(-.18, .18, (n, 1)) * np.ones(3)); return gabung(m)

# ---------- bahan ----------
_mat = {}
# rupa tiap bahan (rupa.py); yang tidak tertulis memakai bintik dan bump biasa. Ditulis di sini supaya tidak tergantung siapa yang memanggil lebih dulu.
SIFAT = {'kulit': dict(rupa='kulit', kilap=.2), 'batu': dict(rupa='batu', kilap=.3), 'bata': dict(rupa='bata', kilap=.15), 'tanah': dict(rupa='tanah', kilap=.2), 'kayu': dict(rupa='alas', kilap=.4), 'kayu-benda': dict(rupa='serat', kilap=.35), 'daun': dict(rupa='daun'), 'daun-gugur': dict(rupa='daun', ayun=0.), 'kain': dict(rupa='kain'), 'bambu': dict(bintik=.12, sb=60., kasar=.42, kilap=.5), 'cat': dict(bintik=.09, sb=40., kasar=.45, kilap=.4, bump=.12, sbump=60.), 'jamur': dict(bintik=.08, sb=50.), 'kertas': dict(kasar=.9, kilap=.1, bintik=.05, sb=90.)}
def bahan(nama, jenis='padat', **o):
    if nama in _mat: return _mat[nama]
    o = {**o, **SIFAT.get(nama, {})}
    m = bpy.data.materials.new(nama); m.use_nodes = True; nt = m.node_tree; N, Lk = nt.nodes, nt.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); out.name = 'OUT'
    def nd(t, **k):
        x = N.new(t)
        for a, b in k.items():
            if a.startswith('_'): setattr(x, a[1:], b)
            else: x.inputs[a.replace('__', ' ')].default_value = b
        return x
    kol = nd('ShaderNodeVertexColor', _layer_name='warna'); tc = nd('ShaderNodeTexCoord'); warna = kol.outputs['Color']
    if o.get('bintik', .0):
        nz = nd('ShaderNodeTexNoise', Scale=o.get('sb', 38.), Detail=5.); Lk.new(tc.outputs['Object'], nz.inputs['Vector']); mr = nd('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - o['bintik']; mr.inputs['To Max'].default_value = 1 + o['bintik']; Lk.new(nz.outputs['Fac'], mr.inputs['Value'])
        vm = nd('ShaderNodeVectorMath', _operation='SCALE'); Lk.new(warna, vm.inputs[0]); Lk.new(mr.outputs['Result'], vm.inputs['Scale']); warna = vm.outputs['Vector']
    arah = None
    if o.get('rupa'):
        q = S(nt); at = nd('ShaderNodeAttribute', _attribute_name='urat'); gm = nd('ShaderNodeNewGeometry'); warna, tg, (kuat, jrk), ks = RUPA[o['rupa']](q, warna, tc.outputs['Object'], q.pecah(gm.outputs['Normal'])[2], (at.outputs['Vector'], at.outputs['Alpha'])); bp = nd('ShaderNodeBump', Strength=kuat, Distance=jrk); Lk.new(tg, bp.inputs['Height']); arah = bp.outputs['Normal']
        if ks is not None: o['kasar'] = ks
    if jenis == 'padat':
        b = nd('ShaderNodeBsdfPrincipled', Roughness=o.get('kasar', .8)); b.inputs['Specular IOR Level'].default_value = o.get('kilap', .25); Lk.new(warna, b.inputs['Base Color'])
        if arah: Lk.new(arah, b.inputs['Normal'])
        elif o.get('bump'):
            n2 = nd('ShaderNodeTexNoise', Scale=o.get('sbump', 30.), Detail=6.); Lk.new(tc.outputs['Object'], n2.inputs['Vector']); bp = nd('ShaderNodeBump', Strength=o['bump'], Distance=.02); Lk.new(n2.outputs['Fac'], bp.inputs['Height']); Lk.new(bp.outputs['Normal'], b.inputs['Normal'])
        s = b.outputs[0]
    elif jenis == 'daun':
        d = nd('ShaderNodeBsdfPrincipled', Roughness=.5); d.inputs['Specular IOR Level'].default_value = .35; Lk.new(warna, d.inputs['Base Color']); tr = nd('ShaderNodeBsdfTranslucent')
        if arah: Lk.new(arah, d.inputs['Normal'])
        vm = nd('ShaderNodeVectorMath', _operation='MULTIPLY'); Lk.new(warna, vm.inputs[0]); vm.inputs[1].default_value = o.get('tembus', (1.25, 1.35, .45)); Lk.new(vm.outputs['Vector'], tr.inputs['Color'])
        mx = nd('ShaderNodeMixShader', Fac=o.get('t', .42)); Lk.new(d.outputs[0], mx.inputs[1]); Lk.new(tr.outputs[0], mx.inputs[2]); s = mx.outputs[0]
    elif jenis == 'air':
        # warna titik = R: dalam 0..1, G: buih 0..1. Serapan menurut kedalaman, pantulan menurut Fresnel; tanpa pembiasan supaya bersih dari bintik.
        sp = nd('ShaderNodeSeparateColor'); Lk.new(kol.outputs['Color'], sp.inputs[0]); cr = nd('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = 0; e[0].color = (*hexa(o.get('dangkal', '#D9F7EE')), 1); e[1].position = 1; e[1].color = (*hexa(o.get('dalam', '#0B8E93')), 1); x = e.new(.35); x.color = (*hexa(o.get('tengah', '#5FD8CF')), 1); Lk.new(sp.outputs[0], cr.inputs[0])
        tp = nd('ShaderNodeBsdfTransparent'); Lk.new(cr.outputs[0], tp.inputs[0]); em = nd('ShaderNodeBsdfDiffuse'); Lk.new(cr.outputs[0], em.inputs[0]); isi = nd('ShaderNodeMixShader'); mr = nd('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .04; mr.inputs['To Max'].default_value = o.get('keruh', .42); Lk.new(sp.outputs[0], mr.inputs['Value']); Lk.new(mr.outputs[0], isi.inputs[0]); Lk.new(tp.outputs[0], isi.inputs[1]); Lk.new(em.outputs[0], isi.inputs[2])
        nz = nd('ShaderNodeTexNoise', Scale=o.get('riak', 16.), Detail=3.); nz.inputs['Distortion'].default_value = .7; Lk.new(tc.outputs['Object'], nz.inputs['Vector']); bp = nd('ShaderNodeBump', Strength=o.get('gelombang', .35), Distance=.02); Lk.new(nz.outputs['Fac'], bp.inputs['Height'])
        gl = nd('ShaderNodeBsdfGlossy', Roughness=.06); Lk.new(bp.outputs['Normal'], gl.inputs['Normal']); fr = nd('ShaderNodeFresnel', IOR=1.36); Lk.new(bp.outputs['Normal'], fr.inputs['Normal']); a = nd('ShaderNodeMixShader'); Lk.new(fr.outputs[0], a.inputs[0]); Lk.new(isi.outputs[0], a.inputs[1]); Lk.new(gl.outputs[0], a.inputs[2])
        bu = nd('ShaderNodeBsdfDiffuse', Color=(.93, .98, .97, 1)); n3 = nd('ShaderNodeTexNoise', Scale=46., Detail=4.); Lk.new(tc.outputs['Object'], n3.inputs['Vector']); ma = nd('ShaderNodeMath', _operation='ADD'); Lk.new(sp.outputs[1], ma.inputs[0]); Lk.new(n3.outputs['Fac'], ma.inputs[1]); m2 = nd('ShaderNodeMapRange'); m2.inputs['From Min'].default_value = .92; m2.inputs['From Max'].default_value = 1.14; Lk.new(ma.outputs[0], m2.inputs['Value']); c = nd('ShaderNodeMixShader'); Lk.new(m2.outputs[0], c.inputs[0]); Lk.new(a.outputs[0], c.inputs[1]); Lk.new(bu.outputs[0], c.inputs[2])
        lp = nd('ShaderNodeLightPath'); t2 = nd('ShaderNodeBsdfTransparent'); Lk.new(cr.outputs[0], t2.inputs[0]); d = nd('ShaderNodeMixShader'); Lk.new(lp.outputs['Is Shadow Ray'], d.inputs[0]); Lk.new(c.outputs[0], d.inputs[1]); Lk.new(t2.outputs[0], d.inputs[2]); s = d.outputs[0]
    elif jenis == 'cahaya':
        e = nd('ShaderNodeEmission', Strength=o.get('kuat', 6.)); Lk.new(warna, e.inputs[0]); s = e.outputs[0]
    if o.get('rupa') and jenis in ('padat', 'daun'):
        ds = nd('ShaderNodeBsdfDiffuse'); Lk.new(kol.outputs['Color'], ds.inputs[0]); biasa = ds.outputs[0]
        if jenis == 'daun': t2 = nd('ShaderNodeBsdfTranslucent'); v2 = nd('ShaderNodeVectorMath', _operation='MULTIPLY'); Lk.new(kol.outputs['Color'], v2.inputs[0]); v2.inputs[1].default_value = o.get('tembus', (1.25, 1.35, .45)); Lk.new(v2.outputs['Vector'], t2.inputs['Color']); mb = nd('ShaderNodeMixShader', Fac=o.get('t', .42)); Lk.new(biasa, mb.inputs[1]); Lk.new(t2.outputs[0], mb.inputs[2]); biasa = mb.outputs[0]
        lp = nd('ShaderNodeLightPath'); mk = nd('ShaderNodeMixShader'); Lk.new(lp.outputs['Is Camera Ray'], mk.inputs[0]); Lk.new(biasa, mk.inputs[1]); Lk.new(s, mk.inputs[2]); s = mk.outputs[0]
    Lk.new(s, out.inputs[0]); m['utama'] = s.node.name
    # penanda untuk gambar data: R jauh, G air, B daun
    cd = nd('ShaderNodeCameraData'); mr = nd('ShaderNodeMapRange'); mr.name = 'JAUH'; Lk.new(cd.outputs['View Z Depth'], mr.inputs['Value']); cc = nd('ShaderNodeCombineColor'); Lk.new(mr.outputs[0], cc.inputs[0]); cc.inputs[1].default_value = o.get('air', 1. if jenis == 'air' else 0.); cc.inputs[2].default_value = o.get('ayun', 1. if jenis == 'daun' else 0.)
    ed = nd('ShaderNodeEmission'); ed.name = 'DATA'; Lk.new(cc.outputs[0], ed.inputs[0]); _mat[nama] = m; return m

# ---------- adegan ----------
def mulai(benang=0):
    bpy.ops.wm.read_factory_settings(use_empty=True); _mat.clear(); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.2; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 7; c.diffuse_bounces = 3; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 4; sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED' if BENANG else 'AUTO'; sc.render.threads = BENANG or 4
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .20; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; return sc
def cahaya(kuat=5.4, langit=1.05, arah=(-.20, -.66, .80), warna=(1., .92, .76), biru=('#E4FBF6', '#8ADAD2', '#8C9A7A')):
    sc = bpy.context.scene; l = bpy.data.lights.new('matahari', 'SUN'); l.energy = kuat; l.angle = math.radians(2.8); l.color = warna; o = bpy.data.objects.new('matahari', l); o.rotation_euler = Vector(arah).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('langit'); sc.world = w; w.use_nodes = True; nt = w.node_tree; N, L = nt.nodes, nt.links; N.clear(); out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = langit; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; cr = N.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .15; e[0].color = (*hexa(biru[2]), 1); e[1].position = 1; e[1].color = (*hexa(biru[0]), 1); x = e.new(.52); x.color = (*hexa(biru[1]), 1)
    L.new(tc.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], bg.inputs[0]); L.new(bg.outputs[0], out.inputs[0])
def kamera(lebar=3.1, W=1200, H=1080, az=45., el=31., ke=(0, 0, .28), jauh=9.):
    sc = bpy.context.scene; c = bpy.data.cameras.new('kam'); c.type = 'ORTHO'; c.ortho_scale = lebar; c.clip_end = 60; o = bpy.data.objects.new('kam', c); a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); o.location = Vector(ke) + d * jauh; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = W, H; c.sensor_fit = 'HORIZONTAL'
    bpy.context.view_layer.update(); return o
def di_gambar(p):
    from bpy_extras.object_utils import world_to_camera_view as f
    q = f(bpy.context.scene, bpy.context.scene.camera, Vector(p)); return (q.x, 1 - q.y)
def potret(path, sampel=96, data=True, jauh=9.):
    import time; sc = bpy.context.scene; sc.cycles.samples = sampel; sc.render.filepath = path + '.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('gambar', path, round(time.time() - t, 1), 'd', flush=True)
    if data:
        k = sc.camera.location.length
        for m in _mat.values():
            nt = m.node_tree; j = nt.nodes['JAUH']; j.inputs['From Min'].default_value = jauh + 2; j.inputs['From Max'].default_value = jauh - 2; nt.links.new(nt.nodes['DATA'].outputs[0], nt.nodes['OUT'].inputs[0])
        v, ek = sc.view_settings.view_transform, sc.view_settings.exposure; sc.view_settings.view_transform = 'Raw'; sc.view_settings.exposure = 0.; d, b = sc.cycles.use_denoising, sc.cycles.max_bounces; sc.cycles.use_denoising = False; sc.cycles.samples = 12; sc.render.filepath = path + '-data.png'; bpy.ops.render.render(write_still=True); sc.view_settings.view_transform = v; sc.view_settings.exposure = ek; sc.cycles.use_denoising = d; sc.cycles.max_bounces = b
        for m in _mat.values(): nt = m.node_tree; nt.links.new(nt.nodes[m['utama']].outputs[0], nt.nodes['OUT'].inputs[0])
        print('data', round(time.time() - t, 1), 'd', flush=True)
