"""rupa.py: permukaan benda (1.30). Semua teksturnya persamaan, jadi tetap tajam di ukuran berapa pun. Dipakai bahan() di kit.py.
Tiap fungsi menerima S (penyusun shader), w (warna titik), P (letak di dunia), nz (arah muka ke atas), U (atribut 'urat': empat angka per titik)
dan mengembalikan (warna, tinggi untuk bump, kekuatan bump, kekasaran atau None).
Isi 'urat': daun = (melintang -1..1, memanjang 0..1, 1, 0) · balok = (memanjang, melintang, melintang, 1) · tanah = (jalan, kapur, di bawah air, sisi terpotong)."""
import bpy

class S:
    def __init__(s, nt): s.nt, s.N, s.L = nt, nt.nodes, nt.links
    def nd(s, t, **k):
        x = s.N.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def isi(s, soket, v):
        if isinstance(v, bpy.types.NodeSocket): s.L.new(v, soket)
        else:
            n = len(soket.default_value) if hasattr(soket.default_value, '__len__') else 0
            soket.default_value = v if not n else (tuple(v) + (1.,) * (n - len(v)) if hasattr(v, '__len__') else (v,) * n)
    def h(s, op, a, b=0., c=None):
        x = s.nd('ShaderNodeMath', operation=op); s.isi(x.inputs[0], a); s.isi(x.inputs[1], b)
        if c is not None: s.isi(x.inputs[2], c)
        return x.outputs[0]
    def v(s, op, a, b=(0, 0, 0)): x = s.nd('ShaderNodeVectorMath', operation=op); s.isi(x.inputs[0], a); s.isi(x.inputs[1], b); return x.outputs[0]
    def skala(s, a, f): x = s.nd('ShaderNodeVectorMath', operation='SCALE'); s.isi(x.inputs[0], a); s.isi(x.inputs['Scale'], f); return x.outputs[0]
    def pecah(s, a): x = s.nd('ShaderNodeSeparateXYZ'); s.isi(x.inputs[0], a); return x.outputs
    def satu(s, x, y, z): q = s.nd('ShaderNodeCombineXYZ'); [s.isi(q.inputs[i], c) for i, c in enumerate((x, y, z))]; return q.outputs[0]
    def derau(s, P, sk, det=4., kasar=.55, pilin=0.):
        x = s.nd('ShaderNodeTexNoise'); s.isi(x.inputs['Vector'], P); x.inputs['Scale'].default_value = sk; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = kasar; x.inputs['Distortion'].default_value = pilin; return x.outputs[0]
    def sel(s, P, sk, tepi=False, acak=1.):
        x = s.nd('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE' if tepi else 'F1'); s.isi(x.inputs['Vector'], P); x.inputs['Scale'].default_value = sk; x.inputs['Randomness'].default_value = acak; return x.outputs['Distance'] if tepi else (x.outputs['Distance'], x.outputs['Color'])
    def halus(s, x, a, b, c=0., d=1.):
        """dari c ke d saat x lewat dari a ke b"""
        m = s.nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.isi(m.inputs['Value'], x)
        for n, q in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d)): m.inputs[n].default_value = q
        return m.outputs[0]
    def campur(s, a, b, t): x = s.nd('ShaderNodeMix', data_type='RGBA'); s.isi(x.inputs[0], t); s.isi(x.inputs[6], a); s.isi(x.inputs[7], b); return x.outputs[2]
    def angka(s, a, b, t): x = s.nd('ShaderNodeMix', data_type='FLOAT'); s.isi(x.inputs[0], t); s.isi(x.inputs[2], a); s.isi(x.inputs[3], b); return x.outputs[0]
    def liuk(s, P, sk, k): """geser titik dengan derau, supaya garisnya tidak lurus"""; x = s.nd('ShaderNodeTexNoise'); s.isi(x.inputs['Vector'], P); x.inputs['Scale'].default_value = sk; x.inputs['Detail'].default_value = 2.; return s.v('ADD', P, s.skala(s.v('SUBTRACT', x.outputs[1], (.5, .5, .5)), k))

def _hex(h):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4; h = h.lstrip('#'); return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
LUMUT, LUMUT2, LIKEN = _hex('#7F9E2C'), _hex('#456C1F'), _hex('#D9DDBB')

def lumuti(s, w, P, nz, a, b, k, sk=9.):
    """lumut di muka yang menghadap ke atas"""
    n = s.derau(P, sk, 5.); m = s.h('MULTIPLY', s.halus(s.h('ADD', nz, s.h('MULTIPLY', s.h('SUBTRACT', n, .5), 1.7)), a, b), k); bl = s.derau(P, 95., 3.); return s.campur(w, s.campur(LUMUT2, LUMUT, s.halus(bl, .32, .68)), m), s.h('MULTIPLY', m, bl)

def kulit(s, w, P, nz, U):
    """kulit kayu: alur memanjang yang bercabang, serat halus, lumut di atas banir. Alurnya mengikuti arah batang atau akarnya (urat dari tabung())"""
    Q = s.campur(P, U[0], U[1]); T = s.liuk(s.v('MULTIPLY', Q, (1, 1, .20)), 9., .050); a = s.derau(T, 26., 4., .55); b = s.derau(s.v('ADD', T, (4.3, 1.9, 0.)), 58., 3., .55); r1 = s.h('ABSOLUTE', s.h('SUBTRACT', s.h('MULTIPLY', a, 2.), 1.)); r2 = s.h('ABSOLUTE', s.h('SUBTRACT', s.h('MULTIPLY', b, 2.), 1.))
    lem = s.h('MULTIPLY', s.halus(r1, .0, .24), s.halus(r2, .0, .20, .62, 1.)); se = s.derau(s.v('MULTIPLY', Q, (1, 1, .12)), 120., 5., .6); bs = s.derau(P, 6., 3.)
    f = s.h('MULTIPLY', s.halus(lem, 0., 1., .40, 1.12), s.halus(se, .25, .75, .76, 1.22)); w = s.skala(s.campur(w, s.v('MULTIPLY', w, (.92, 1.02, 1.20)), s.halus(bs, .4, .7, 0., .8)), f); w, hl = lumuti(s, w, P, nz, .42, 1.10, .62, 7.)
    return w, s.h('ADD', s.h('MULTIPLY', lem, .62), s.h('ADD', s.h('MULTIPLY', se, .30), s.h('MULTIPLY', hl, .3))), (.95, .015), .86
def batu(s, w, P, nz, U):
    """batu kapur: bercak, retakan tipis, lubang kecil, liken"""
    bc = s.derau(P, 13., 7., .62); lb = s.derau(P, 70., 5., .62); r = s.sel(s.liuk(s.liuk(P, 7., .16), 28., .030), 7., True); garis = s.h('MULTIPLY', s.halus(r, .0, .020, 1., 0.), s.halus(s.derau(P, 6., 2.), .50, .64)); d, c = s.sel(P, 24.); acak = s.pecah(c)[0]
    li = s.h('MULTIPLY', s.halus(d, .20, .34, 1., 0.), s.h('MULTIPLY', s.h('GREATER_THAN', acak, .70), s.halus(lb, .35, .55))); f = s.h('MULTIPLY', s.halus(bc, .28, .72, .74, 1.16), s.h('MULTIPLY', s.halus(lb, .30, .62, .80, 1.08), s.halus(garis, 0., 1., 1., .56)))
    w = s.campur(s.skala(w, f), LIKEN, s.h('MULTIPLY', li, .42)); return w, s.h('SUBTRACT', s.h('ADD', s.h('MULTIPLY', bc, .55), s.h('MULTIPLY', lb, .32)), s.h('MULTIPLY', garis, .40)), (.85, .020), .84
def bata(s, w, P, nz, U):
    bc = s.derau(P, 30., 6., .62); lb = s.derau(P, 120., 4., .6); w = s.skala(w, s.h('MULTIPLY', s.halus(bc, .28, .72, .70, 1.20), s.halus(lb, .3, .65, .82, 1.06))); w, hl = lumuti(s, w, P, nz, .45, 1.1, .75, 11.); return w, s.h('ADD', s.h('MULTIPLY', bc, .6), s.h('MULTIPLY', lb, .4)), (.8, .012), .9
def tanah(s, w, P, nz, U):
    """satu bahan untuk muka tanah dan sisi yang terpotong; topengnya datang dari titik-titiknya"""
    jl, kp, ai, si = *s.pecah(U[0]), U[1]
    halus_, sedang, kasar = s.derau(P, 190., 3., .6), s.derau(P, 62., 4., .6), s.derau(P, 15., 5., .6)
    # rumput: tanah gelap di sela helai
    w0 = s.skala(w, s.halus(sedang, .30, .66, .50, 1.06)); h0 = sedang
    # jalan: pasir berbutir dengan kerikil tertanam
    d, c = s.sel(s.liuk(P, 30., .008), 44.); a = s.pecah(c); besar = s.h('GREATER_THAN', a[0], .66); kr = s.h('MULTIPLY', s.halus(d, .24, .36, 1., 0.), besar); tp = s.h('MULTIPLY', s.halus(s.h('ABSOLUTE', s.h('SUBTRACT', d, .36)), 0., .07, 1., 0.), besar)
    w1 = s.skala(w, s.h('MULTIPLY', s.halus(halus_, .28, .72, .80, 1.18), s.halus(kasar, .30, .70, .84, 1.12))); w1 = s.campur(w1, s.skala(_hex('#CDB78F'), s.halus(a[1], 0., 1., .52, 1.15)), kr); w1 = s.skala(w1, s.halus(tp, 0., 1., 1., .70)); h1 = s.h('ADD', s.h('MULTIPLY', halus_, .28), s.h('MULTIPLY', s.h('SQRT', s.h('MAXIMUM', 0., s.h('SUBTRACT', 1., s.h('MULTIPLY', d, 2.8)))), s.h('MULTIPLY', besar, .85)))
    # kapur di tepi kolam
    w2, h2, _, _ = batu(s, w, P, nz, U)
    # dasar kolam: jala cahaya dari riak di atasnya
    k1, k2 = s.sel(s.liuk(P, 6., .16), 8., True), s.sel(s.liuk(s.v('ADD', P, (3.1, 1.7, 0.)), 7., .16), 11., True); jala = s.h('ADD', s.halus(k1, 0., .11, 1., 0.), s.h('MULTIPLY', s.halus(k2, 0., .10, 1., 0.), .6)); w3 = s.skala(w2, s.h('ADD', .88, s.h('MULTIPLY', jala, .62)))
    # sisi terpotong: lapisan, remah, batu kecil, retakan tegak
    lp = s.derau(s.v('MULTIPLY', s.liuk(P, 5., .05), (3.2, 3.2, 46.)), 1., 5., .62); d2, c2 = s.sel(P, 58.); d3, c3 = s.sel(s.v('MULTIPLY', s.liuk(P, 40., .010), (1, 1, 1.5)), 17.); b3 = s.pecah(c3); ada = s.h('GREATER_THAN', b3[0], .72); d3 = s.h('DIVIDE', d3, s.h('ADD', .08, s.h('MULTIPLY', b3[2], .26))); b = s.h('MULTIPLY', s.halus(d3, .80, 1.05, 1., 0.), ada); by = s.h('MULTIPLY', s.halus(s.h('ABSOLUTE', s.h('SUBTRACT', d3, 1.12)), 0., .30, 1., 0.), ada)
    rt = s.h('MULTIPLY', s.halus(s.sel(s.v('MULTIPLY', s.liuk(s.liuk(P, 6., .14), 30., .02), (1, 1, .42)), 7., True), 0., .026, 1., 0.), s.halus(s.derau(P, 7., 2.), .46, .60)); f4 = s.h('MULTIPLY', s.halus(lp, .26, .74, .62, 1.30), s.h('MULTIPLY', s.halus(d2, .0, .62, 1.10, .74), s.halus(halus_, .3, .7, .84, 1.12))); f4 = s.h('MULTIPLY', f4, s.h('SUBTRACT', 1., s.h('ADD', s.h('MULTIPLY', rt, .34), s.h('MULTIPLY', by, .42))))
    w4 = s.campur(s.skala(w, f4), s.skala(_hex('#A39073'), s.h('MULTIPLY', s.halus(b3[1], 0., 1., .45, 1.05), s.halus(sedang, .3, .7, .75, 1.15))), b); h4 = s.h('ADD', s.h('ADD', s.h('MULTIPLY', lp, .55), s.h('MULTIPLY', s.h('SUBTRACT', 1., d2), .30)), s.h('SUBTRACT', s.h('MULTIPLY', b, .55), s.h('MULTIPLY', rt, .3)))
    W, H = w0, s.h('MULTIPLY', h0, .8)
    for w_, h_, t in ((w1, h1, jl), (w2, h2, kp), (w3, s.h('MULTIPLY', h2, .4), ai), (w4, h4, si)): W, H = s.campur(W, w_, t), s.angka(H, h_, t)
    return W, H, (.85, .016), .92
def serat(s, w, P, nz, U):
    """kayu: serat memanjang (balok membawa arahnya sendiri lewat 'urat'), pori gelap, mata kayu samar"""
    Q = s.campur(s.v('MULTIPLY', P, (1., 1., 1.)), U[0], U[1]); a = s.v('MULTIPLY', s.liuk(Q, 5., .035), (4.5, 42., 42.)); g = s.derau(a, 1., 6., .62); p = s.derau(s.v('MULTIPLY', Q, (9., 230., 230.)), 1., 3., .6); f = s.h('MULTIPLY', s.halus(g, .28, .72, .62, 1.24), s.halus(p, .34, .60, .78, 1.05)); return s.skala(w, f), s.h('ADD', s.h('MULTIPLY', g, .6), s.h('MULTIPLY', p, .4)), (.6, .008), .62
def alas(s, w, P, nz, U):
    """papan di bawah petak: serat mendatar mengelilinginya"""
    Q = s.liuk(P, 3.5, .03); g = s.derau(s.v('MULTIPLY', Q, (2.6, 2.6, 62.)), 1., 7., .64, .3); p = s.derau(s.v('MULTIPLY', P, (7., 7., 330.)), 1., 3., .6); bc = s.derau(P, 3., 3.); f = s.h('MULTIPLY', s.halus(g, .27, .73, .52, 1.30), s.h('MULTIPLY', s.halus(p, .34, .62, .74, 1.06), s.halus(bc, .3, .7, .86, 1.12))); return s.skala(w, f), s.h('ADD', s.h('MULTIPLY', g, .62), s.h('MULTIPLY', p, .38)), (.75, .010), .58
def daun(s, w, P, nz, U):
    """tulang daun, urat samping, dan bercak halus; benda berjenis daun tanpa urat (rumput, paku) tidak berubah"""
    u, v, ada = s.pecah(U[0]); au = s.h('ABSOLUTE', u); tl = s.halus(au, .02, .13, 1., 0.); f = s.h('FRACT', s.h('MULTIPLY', s.h('SUBTRACT', v, s.h('MULTIPLY', au, .30)), 7.5)); tri = s.h('MULTIPLY', s.h('ABSOLUTE', s.h('SUBTRACT', f, .5)), 2.); ur = s.h('MULTIPLY', s.halus(tri, .70, 1.), s.h('SUBTRACT', 1., tl)); bc = s.derau(P, 60., 3.)
    k = s.h('ADD', s.h('ADD', s.halus(bc, .3, .7, .88, 1.10), s.h('MULTIPLY', tl, .55)), s.h('SUBTRACT', s.h('MULTIPLY', ur, .26), s.halus(au, .72, 1., 0., .16))); w2 = s.skala(s.v('MULTIPLY', w, (.95, 1.02, .95)), k); return s.campur(w, w2, ada), s.h('MULTIPLY', ada, s.h('SUBTRACT', s.h('MULTIPLY', s.h('SUBTRACT', 1., tri), .5), s.h('MULTIPLY', tl, .6))), (.55, .004), None
def kain(s, w, P, nz, U):
    a = s.derau(P, 240., 2.); b = s.derau(P, 14., 4.); return s.skala(w, s.h('MULTIPLY', s.halus(a, .3, .7, .88, 1.08), s.halus(b, .3, .7, .90, 1.08))), s.h('ADD', s.h('MULTIPLY', a, .4), b), (.4, .006), None
RUPA = dict(kulit=kulit, batu=batu, bata=bata, tanah=tanah, serat=serat, alas=alas, daun=daun, kain=kain)
