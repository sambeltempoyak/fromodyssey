"""ikon.py: benda kecil untuk baki, pijakan pelajaran, batu loncatan, dan papan nama. python ikon.py <sampel> <folder> [nama,...]"""
import sys, json, time
from pulau import *
from kemah import tenda
from bagian import _I2
from kit import _IKO
rumputmini = lambda m, r, n=420, uk=(.03, .06), z=0.: None
class Rata:
    """tanah bulat kecil untuk alas ikon"""
    def __init__(s, r=.5, tebal=.16, warna=None, rumput_=True, s_=1):
        n, k = 90, 26; th = np.arange(n) / n * TAU; R = r * (1 + .04 * np.sin(th * 3 + s_) + .03 * np.sin(th * 5 + s_ * 2)); m = M(); V, C = [], []
        for e, z, c in ((0, .02, '#8DB42E'), (.5, .02, '#8DB42E'), (.90, .012, '#9CC338'), (1.0, -.012, '#6E9A28'), (1.0, -.03, '#5A3A1E'), (.93, -tebal * .55, '#A8703A'), (.70, -tebal, '#7A4A22'), (.30, -tebal * 1.35, '#6A3F1E'), (0, -tebal * 1.45, '#6A3F1E')): V.append(np.column_stack([R * e * np.cos(th), R * e * np.sin(th), np.full(n, z) + .012 * fbm(np.cos(th) * 4 * e, np.sin(th) * 4 * e, z * 9, s_)])); C.append(np.tile(hexa(warna or c), (n, 1)) * (1 + .2 * fbm(np.cos(th) * 5, np.sin(th) * 5, z * 30, 4))[:, None])
        m.tambah(np.concatenate(V), [kisi(9, n, True)], np.concatenate(C)); m.jadi('alas-ikon', bahan('batu')); s.r = r
        if rumput_: s.rumput(1500 if r > .3 else 500)
    def z(s, x, y): return .02
    def tinggi(s, x, y): return np.full(np.shape(x), .02)
    def rumput(s, n):
        a, d = kit.rng.uniform(0, TAU, n), s.r * .97 * np.sqrt(kit.rng.uniform(0, 1, n)); P = np.column_stack([d * np.cos(a), d * np.sin(a), np.full(n, .012)]); b = helai(1., .10, 3, .2, .35, .3, ('#5B9222', '#CFE452')); m = M(); mj = np.column_stack([np.cos(a * 7), np.sin(a * 7), 2.2 + 0 * a]); m.sebar(b, arahkan(P, np.column_stack([np.sin(a * 7), -np.cos(a * 7), .2 + 0 * a]), kit.rng.uniform(.045, .085, n) * (s.r / .5) ** .5, 0, mj)); m.jadi('rumput-ikon', bahan('rumput', 'daun', t=.3, ayun=.35))
def bulat(r, tebal, warna, n=72, prof=None, goyang=.022, s=0):
    """cakram batu dengan tepi tumpul"""
    a, b = hexa(warna[0]), hexa(warna[1]); th = np.arange(n) / n * TAU; q = np.random.default_rng(s); R = r * (1 + goyang * np.sin(th * 3 + q.uniform(0, 6)) + goyang * .6 * np.sin(th * 5 + q.uniform(0, 6))); V, C = [], []
    for e, h in prof or ((.93, 0), (1.0, tebal * .14), (1.015, tebal * .45), (1.01, tebal * .80), (.985, tebal * .94), (.94, tebal), (.90, tebal * .985), (.87, tebal * .955), (.60, tebal * .95), (.30, tebal * .95), (0, tebal * .95)): x, y = R * e * np.cos(th), R * e * np.sin(th); V.append(np.column_stack([x, y, np.full(n, h)])); C.append(mix(b, a, sm(0, tebal * .95, h)) * (1 + .10 * fbm(x * 12, y * 12, h * 20, s))[:, None])
    return np.concatenate(V), [kisi(len(V), n, True)], np.concatenate(C)
I = {}
def ikon(f): I[f.__name__] = f; return f
@ikon
def belajar():
    Rata(.44, s_=3); m = M(); buku_buka(m, (0, 0, .05), (.66, .46), AZ - .12, -.0, 0, '#D8742C'); m.jadi('buku', bahan('kertas')); d = M(); P = np.array([[0, 0, .07], [.01, .0, .20], [.0, .01, .34], [.02, .0, .46]]); d.tambah(*tabung(P, [.020, .017, .014, .010], 10, hexa('#6E9A3A'))); g = helai(1., .46, 7, .16, .35, .42, ('#4C9A2A', '#C8E84C'))
    for a, z, k, t in ((AZ + 1.9, .28, .24, .1), (AZ - 1.3, .33, .25, .0), (AZ + .5, .45, .22, -.5)): d.sebar(g, T((0, 0, z), a, -t + .25, 0, k))
    d.jadi('tunas', bahan('daun', 'daun')); return .42, .17
@ikon
def rimba():
    p = Rata(.40, s_=5); pohon(p, .0, .04, .62, .060, 3, (.03, 0), 5, .34, .085, banir=1.6, tegak=.55, z=.02); m = M(); b = pakis(); rumpun(p, [(*uv(-.24, -.16), .17), (*uv(.26, -.08), .15)], b); jamur(p, [(*uv(.10, -.26), .07), (*uv(.16, -.22), .05)]); return .49, .27
@ikon
def kemah():
    p = Rata(.50, s_=7); tenda((*uv(.02, .10), .02), AZ - .22, 1.0); api((*uv(-.16, -.30), .03), .070, 2); return .47, .22
@ikon
def peluang():
    p = Rata(.42, s_=9); papan((*uv(0, .04), .02), AZ + .10, .62, .40, .14, 2, 6, True); return .48, .25
@ikon
def peta():
    m = M(); k = M(); nu, nv = 121, 61; u, v = np.meshgrid(np.linspace(-.5, .5, nu), np.linspace(-.5, .5, nv), indexing='ij'); d = fbm(u * 4.4 + 5, v * 3.4, 0., 14, 3); c = np.zeros((nu, nv, 3)); c[:] = hexa('#6CCAC6'); c[d > .00] = hexa('#F0DFA6'); c[d > .05] = hexa('#8CBF5E'); c[d > .24] = hexa('#5E9A3E'); t = np.abs(v - .20 * np.sin(u * 6.5) - .02) < .020; c[t & ((np.floor(u * 22) % 2) == 0)] = hexa('#D13C26'); c[(np.abs(u) > .478) | (np.abs(v) > .46)] = hexa('#FBF1D6'); lip = np.abs(((u + .5) * 4) % 2 - 1); z = .13 * lip; c = c * (.90 + .16 * (np.floor((u + .5) * 4) % 2))[..., None]; P = np.stack([u * .92, v * .62, z], -1).reshape(-1, 3); T4 = T((0, 0, .05), AZ - .10, .30); k.sebar((P, [kisi(nu, nv)[:, ::-1]], c.reshape(-1, 3)), T4); k.sebar((P - [0, 0, .010], [kisi(nu, nv)], c.reshape(-1, 3) * .6), T4); k.jadi('peta', bahan('kertas')); b = M(); R0 = T4[0]; q = (R0 @ np.array([.24, .10, .10, 1]))[:3]; n = 40; t = np.linspace(0, 1, 26); al = math.asin(.11 / .27); e = np.linspace(-al, math.pi / 2, 22); prof = np.concatenate([[(0, 0), (.05 * math.tan(al) * .9, .05), (.14 * math.tan(al), .14), (.2 * math.tan(al), .2)], np.column_stack([.11 * np.cos(e), .27 + .11 * np.sin(e)])]); th = np.arange(n) / n * TAU; V = np.concatenate([np.column_stack([q[0] + r_ * np.cos(th), q[1] + r_ * np.sin(th), np.full(n, q[2] + h)]) for r_, h in prof]); b.tambah(V, [kisi(26, n, True)], hexa('#E5472C')); f = np.array([math.sin(AZ), -math.cos(AZ), .35]); f /= np.linalg.norm(f); b.tambah(_I2[0] * .050 + q + [0, 0, .270] + f * .080, [_I2[1]], hexa('#FFF4DF')); b.jadi('pin', bahan('cat', kasar=.30, kilap=.6)); return .53, .16
@ikon
def baca():
    m = M(); z = 0.
    for uk, a, w in (((.58, .42, .10), .05, '#1E7F86'), ((.52, .40, .09), -.18, '#E8A93A'), ((.50, .36, .10), .12, '#C9482C')): buku(m, (0, 0, z + uk[2] / 2 + .008), uk, AZ + a, 0, 0, w); z += uk[2] + .014
    m.jadi('buku', bahan('kertas')); c = M(); x, y = uv(.06, .04); prof = [(.0, .0), (.085, .0), (.098, .03), (.105, .09), (.105, .15), (.095, .15), (.090, .06), (0, .05)]; n = 30; th = np.arange(n) / n * TAU; c.tambah(np.concatenate([np.column_stack([x + r * np.cos(th), y + r * np.sin(th), np.full(n, z + h)]) for r, h in prof]), [kisi(8, n, True)], hexa('#F4EBD8')); c.tambah(np.concatenate([np.column_stack([x + r * np.cos(th), y + r * np.sin(th), np.full(n, z + .125)]) for r in (.095, 0)]), [kisi(2, n, True)], hexa('#5A3218')); e = np.linspace(-1.4, 1.4, 12); hx = np.array([math.cos(AZ), math.sin(AZ)]); c.tambah(*tabung(np.column_stack([x + hx[0] * (.10 + .055 * np.cos(e)), y + hx[1] * (.10 + .055 * np.cos(e)), z + .08 + .05 * np.sin(e)]), .014, 8, hexa('#F4EBD8'))); c.jadi('cangkir', bahan('cat', kasar=.3, kilap=.6)); return .47, .22
@ikon
def berkas():
    peti((0, 0, 0), AZ - .16, 1.75, 1.0); return .50, .28
@ikon
def catatan():
    m = M(); buku(m, (0, 0, .06), (.50, .64, .10), AZ + .16, 0, 0, '#7A4A22'); X = uv(.0, .0); v, f, c = balok((.06, .66, .012), .3, 3, hexa('#E8A93A')); m.sebar((v + [.14, 0, 0], f, c), T((0, 0, .118), AZ + .16)); g = helai(1., .5, 7, .10, .1, .42, ('#6FA83A', '#C8E05A')); m.sebar(g, T((*uv(-.10, -.12), .122), AZ - .5, .02, 0, .26)); a, b = np.array([*uv(.30, -.30), .03]), np.array([*uv(.40, .26), .08]); t = np.linspace(0, 1, 6)[:, None]; m.tambah(*tabung(a + (b - a) * t, .026, 6, hexa('#E5472C'), ujung=True)); m.tambah(*tabung([a - (b - a) * .10, a], [.002, .026], 6, hexa('#F1D9A6'))); m.jadi('buku', bahan('kertas')); return .46, .06
@ikon
def air():
    h = lambda x, y: .10 + .62 * sm(.02, .16, (-x + y) / 2 ** .5 + .03 * np.sin((x + y) * 9)) + .03 * fbm(x * 4, y * 4, 0., 1); k0 = dict(sd=sd_elips(*uv(0, .34), .15, .12, 0, .1, 2), L=.70, D=.08, landai=.08, bibir=.012); k1 = dict(sd=sd_elips(*uv(.0, -.24), .36, .24, AZ, .10, 3), L=.07, D=.14, landai=.10); k1['buih'] = [buih_di(*uv(0, -.06), .16, 1.)]; p = Petak(h, [k0, k1], R=.56, sudut=.45, N=180, dasar=-.12, kapur=.07); p.bangun(bahan_tanah(), bahan('air', 'air')); alas(p, .08, .02); rumput(p, 2600, (.02, .04)); terjun2(p, uv(0, .28), uv(0, -.06), .70, .07, (.20, .30), 2); bongkah([(*uv(-.22, .08), .28, (.11, .08, .20), .3, 61, .6), (*uv(.23, .08), .26, (.11, .08, .20), .9, 63, .6)]); q = type('Q', (), {})(); pohon(p, *uv(-.34, .30), .42, .030, 4, (0, 0), 4, .20, .06, tegak=.45); pohon(p, *uv(.34, .30), .46, .030, 6, (0, 0), 4, .20, .06, tegak=.45); rumpun(p, [(*uv(.40, -.06), .13), (*uv(-.40, -.06), .12)], pakis()); return .84, .40
@ikon
def tema():
    p = Rata(.40, s_=11); pohon(p, 0., .04, .60, .052, 5, (.02, 0), 5, .32, .08, ('#C4622A', '#FFCB54'), banir=1.4, tegak=.55, z=.02)
    for a, r, z in ((-.24, -.10, .34), (.26, -.06, .30), (.04, -.24, .28)): lampion(np.array([*uv(a, r), z]), .040, 6., '#FFB04A', (*uv(a, r), z + .20))
    return .49, .27
@ikon
def aku():
    p = Rata(.46, s_=13); m = M(); nu, nv = 26, 25; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); lb = .245 * np.sin(np.pi * (.20 + .80 * u)) ** .62; L = .13 + .31 * u; Z = .075 + .10 * np.sin(np.pi * u * .86) - .06 * v ** 2 * (.4 + u) - .05 * u ** 3
    n1 = fbm(u * 7 + 3, v * 4.2, 0., 21, 3); titik = sm(.10, .22, n1); w = mix(hexa('#C63A20'), hexa('#F7D9BE'), titik[..., None] * .92) * (.82 + .30 * u)[..., None]; Z = Z + .012 * titik
    for i in range(5):
        a = i / 5 * TAU + .32; c, s = math.cos(a), math.sin(a); X, Y = L * 1.0, v * lb; P = np.stack([c * X - s * Y, s * X + c * Y, Z + .006 * i], -1).reshape(-1, 3); m.tambah(P, [kisi(nu, nv)[:, ::-1]], w.reshape(-1, 3)); m.tambah(P - [0, 0, .040], [kisi(nu, nv)], w.reshape(-1, 3) * .55)
    m.jadi('kelopak', bahan('bunga', 'daun', t=.18, tembus=(1.2, .9, .7), kasar=.5) if False else bahan('cat', kasar=.55, kilap=.35)); b = M(); n = 56; th = np.arange(n) / n * TAU; prof = [(.11, .05), (.19, .07), (.232, .13), (.222, .19), (.168, .232), (.128, .222), (.142, .18), (.160, .13), (.110, .09), (0, .085)]; warna_ = ['#A82E18', '#C23A1E', '#D0482A', '#D9522E', '#E26A3C', '#8E2414', '#6E1A10', '#5A140C', '#4A100A', '#4A100A']
    V, C = [], []
    for (r, h), c in zip(prof, warna_): V.append(np.column_stack([r * np.cos(th), r * np.sin(th), np.full(n, h)])); q = fbm(np.cos(th) * 6, np.sin(th) * 6, h * 30, 5, 3); C.append(mix(hexa(c), hexa('#F7D9BE'), (sm(.12, .24, q) * (.8 if .12 < h < .24 and r > .16 else 0))[:, None]))
    b.tambah(np.concatenate(V), [kisi(len(prof), n, True)], np.concatenate(C)); b.jadi('mangkuk', bahan('cat', kasar=.5, kilap=.4)); d = M(); d.tambah(np.concatenate([np.column_stack([r * np.cos(th), r * np.sin(th), np.full(n, h)]) for r, h in ((.04, .08), (.05, .13), (.088, .150), (.080, .160), (0, .162))]), [kisi(5, n, True)], hexa('#E58A3C'))
    for i in range(17): a = i * 2.399; r = .072 * math.sqrt((i + .5) / 17); d.tambah(*tabung([[r * math.cos(a), r * math.sin(a), .155], [r * math.cos(a) * 1.1, r * math.sin(a) * 1.1, .200]], [.008, .002], 6, hexa('#FFD9A0')))
    d.jadi('putik', bahan('cat', kasar=.5)); lebar(p, [(*uv(-.34, .26), .20), (*uv(.36, .24), .20)]); return .52, .11
# ---- kapsul halaman depan (1.32): Main dan Ngobrol ----
@ikon
def main():
    """tiga buah dari permainan menangkap buah: mangga, manggis, rambutan"""
    Rata(.37, s_=15); v, f = _IKO[3]; b = M(); r = np.random.default_rng(7)
    q = v * [.165, .140, .235]; q[:, 0] += .055 * (v[:, 2] ** 2); w = mix(hexa('#EE4A26'), hexa('#FFAE22'), sm(-.95, .15, v[:, 2])[:, None]); w = mix(w, hexa('#D2DC4A'), sm(.30, 1., v[:, 2])[:, None]) * (1 + .10 * fbm(v[:, 0] * 5, v[:, 1] * 5, v[:, 2] * 5, 3))[:, None]
    Tm = T((*uv(.12, .10), .245), AZ, -.16, .34); b.sebar((q, [f], w), Tm); pk = (Tm[0] @ np.array([.055, 0, .235, 1]))[:3]; b.tambah(*tabung([pk - [0, 0, .012], pk + [.012, .0, .055]], [.014, .010], 8, hexa('#6B4A22')))
    q = v * [.165, .165, .147]; w = np.tile(hexa('#521C44'), (len(v), 1)) * (1 + .22 * fbm(v[:, 0] * 4, v[:, 1] * 4, v[:, 2] * 4, 5) + .5 * sm(.2, 1., v[:, 2]))[:, None]; pm = np.array([*uv(-.17, -.09), .162]); b.tambah(q + pm, [f], w)
    q = v * .110; pr = np.array([*uv(.17, -.22), .124]); b.tambah(q + pr, [f], hexa('#C22E26'))
    b.jadi('buah', bahan('cat', kasar=.42, kilap=.55)); k = M(); g = helai(1., .62, 5, .10, .55, .50, ('#5E9A2E', '#9CCB4A'))
    for i in range(4): k.sebar(g, T(pm + [0, 0, .141], i * TAU / 4 + .5, -.10, 0, .135))
    k.tambah(*tabung([pm + [0, 0, .138], pm + [.006, .004, .200]], [.022, .015], 8, hexa('#6E8A32'))); k.sebar(helai(1., .40, 6, .16, .30, .45, ('#3F8A26', '#B4DC4C')), T(pk + [0, 0, .03], AZ + 2.3, .35, 0, .26)); k.jadi('kelopak', bahan('daun', 'daun'))
    h = M(); n = 150; a = np.arange(n) * 2.39996; zz = 1 - 2 * (np.arange(n) + .5) / n; rr = np.sqrt(1 - zz ** 2); N = np.column_stack([rr * np.cos(a), rr * np.sin(a), zz])
    for i in range(n):
        if N[i, 2] < -.72: continue
        t = N[i] + r.normal(0, .22, 3); t /= np.linalg.norm(t); L = r.uniform(.034, .052); h.tambah(*tabung([pr + N[i] * .104, pr + N[i] * (.110 + L * .5) + t * L * .2, pr + N[i] * (.110 + L) + t * L * .5], [.0085, .0055, .0018], 5, mix(hexa('#D8402C'), hexa('#B9D24A'), .0 if i % 3 else .55), ujung=False))
    h.jadi('rambut', bahan('cat', kasar=.6, kilap=.2)); return .43, .21
@ikon
def ngobrol():
    """dua balon obrolan di atas rumput: yang depan krem dengan tiga titik, yang belakang toska"""
    Rata(.34, s_=17); v, f = _IKO[4]; b = M(); d = np.hypot(v[:, 0], v[:, 2]) + 1e-9; ux, uz = v[:, 0] / d, v[:, 2] / d; kotak = np.maximum(np.abs(ux) ** 4.6 + np.abs(uz) ** 4.6, 1e-9) ** (-1 / 4.6); bantal = np.column_stack([ux * d * kotak, v[:, 1] * (.55 + .45 * (1 - d ** 6)), uz * d * kotak])
    def balon(pusat, uk, warna, ekor, rz, rx):
        Tb = T(pusat, AZ + rz, rx); b.sebar((bantal * uk, [f], np.tile(hexa(warna), (len(v), 1))), Tb); a = np.array([ekor * uk[0] * .46, 0, -uk[2] * .80]); c = np.array([ekor * uk[0] * .84, 0, -uk[2] * 1.62]); P = np.array([a, a + (c - a) * .55 + [ekor * -.01, 0, 0], c]); V, F, W = tabung(P, [uk[2] * .36, uk[2] * .20, .004], 12, hexa(warna)); V[:, 1] *= uk[1] / (uk[2] * .36) * .55; b.sebar((V, F, W), Tb); return Tb
    balon((*uv(.12, .13), .49), (.250, .060, .170), '#2FA79C', 1, -.10, -.26); Td = balon((*uv(-.06, -.10), .36), (.300, .066, .200), '#FFF0D0', -1, .08, -.30); b.jadi('balon', bahan('cat', kasar=.38, kilap=.5))
    t = M(); bola = _I2[0] * [.040, .020, .040]
    for x in (-.135, 0, .135): t.sebar((bola + [x, -.060, .0], [_I2[1]], np.tile(hexa('#12766E'), (len(bola), 1))), Td)
    t.jadi('titik', bahan('cat', kasar=.3, kilap=.6)); return .455, .30
# ---- pijakan pelajaran: empat keadaan ----
def _batu(warna, hias=None, r=.30, t=.135):
    m = M(); m.tambah(*bulat(r, t, warna, s=2)); m.jadi('pijakan', bahan('batu', kasar=.8, bintik=.10, sb=22., bump=.25, sbump=30.))
    if hias: hias(r, t)
    return .37, .045
def _lingkar_daun(r, t, warna, n=26, bunga_=None):
    q = np.random.default_rng(4); d = M(); a = np.arange(n) / n * TAU + q.uniform(-.08, .08, n); P = np.column_stack([np.cos(a) * r * 1.0, np.sin(a) * r * 1.0, t * .55 + q.uniform(-.02, .03, n)]); mj = np.column_stack([np.cos(a + 1.1), np.sin(a + 1.1), .10 + 0 * a]); d.sebar(helai(1., .36, 5, .2, .35, .42, warna), arahkan(P, np.column_stack([np.cos(a) * .6, np.sin(a) * .6, 1 + 0 * a]), q.uniform(.12, .17, n), 0, mj)); d.jadi('kalung', bahan('daun', 'daun'))
    if bunga_:
        m = M(); v, f, c = roset(helai(1., .36, 4, .2, .5, .6, (bunga_, bunga_)), 5, (.2, .3), (1, 1))
        for b, k in ((-AZ + .3, .075), (-AZ - .5, .060), (AZ * 3 + .2, .060), (AZ - .1, .055)): X = (math.cos(b) * r * 1.03, math.sin(b) * r * 1.03, t * .9); m.sebar((v, f, c), T(X, b, -.2, 0, k)); m.tambah(_I2[0] * k * .24 + X + np.array([0, 0, k * .26]), [_I2[1]], hexa('#FFD45A'))
        m.jadi('bunga', bahan('bunga', 'daun', t=.25, tembus=(1.1, 1., .9)))
@ikon
def pijak_buka(): return _batu(('#E3CD9A', '#8E7448'))
@ikon
def pijak_selesai(): return _batu(('#A9CB4C', '#55752A'), lambda r, t: _lingkar_daun(r, t, ('#4C8E2A', '#BADF55'), 26, '#F26B4E'))
@ikon
def pijak_kini(): return _batu(('#F4B93E', '#A2601C'), lambda r, t: _lingkar_daun(r, t, ('#B97A18', '#FFD45E'), 24))
@ikon
def pijak_kunci(): return _batu(('#A2A89A', '#666A5F'))
@ikon
def loncat_a(): Rata(.30, .22, s_=2); return .36, .0
@ikon
def loncat_b(): p = Rata(.24, .20, s_=6); rumpun(p, [(0, .02, .16)], pakis()); return .36, .02
@ikon
def loncat_c(): p = Rata(.27, .20, s_=9); bongkah([(.02, .02, .05, (.10, .09, .08), .3, 3, .7)]); bunga(p, [uv(.12, -.06), uv(-.12, -.04)], '#FFD45A', .05); return .36, .02
def papan_nama(out, sp):
    """papan kayu untuk nama tempat, dilihat lurus dari depan; dipotong tiga lewat border-image"""
    sc = mulai(); kit.benih(4); cahaya(arah=(-.35, -.75, .62), kuat=4.6); m = M(); W, H = 2.6, .46; q = np.random.default_rng(3)
    for i, (h, w) in enumerate(((.235, '#B97F42'), (.225, '#C98F50'))): v, f, c = balok((W * (1. if i else .985), .07, h), .22, 40, hexa(w)); g = .5 + .5 * np.sin(v[:, 2] * 95 + 3.2 * fbm(v[:, 0] * 1.4, v[:, 2] * 9, 0., 6 + i) * 2.4 + 1.3 * fbm(v[:, 0] * 7, v[:, 2] * 50, 0., 7)); c = c * (.80 + .30 * g)[:, None]; x = np.abs(v[:, 0]) / (W / 2); c = c * (1 - .22 * sm(.95, 1., x))[:, None]; v = v + np.column_stack([0 * x, 0 * x, .006 * fbm(v[:, 0] * 5, 0., i, 9)]); m.tambah(v + [0, 0, (-.115 if i == 0 else .115)], f, c)
    m.jadi('papan', bahan('kayu', kasar=.55, kilap=.35, bintik=.10, sb=24., bump=.12)); n = M()
    for sx in (-1, 1):
        for sz in (-1, 1): n.tambah(_I2[0] * [.022, .014, .022] + [sx * (W / 2 - .10), -.038, sz * .115], [_I2[1]], hexa('#5A5A50'))
    n.jadi('paku', bahan('cat', kasar=.35, kilap=.6)); c = bpy.data.cameras.new('k'); c.type = 'ORTHO'; c.ortho_scale = W * 1.02; o = bpy.data.objects.new('k', c); o.location = (0, -6, .0); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = 1100, 220; potret(f'{out}/papan', sp, False)
def papan_besar(out, sp):
    """dinding papan yang bisa diulang ke bawah: latar papan pengumuman di Peluang dan peti di Berkas"""
    sc = mulai(); kit.benih(4); cahaya(arah=(-.35, -.75, .62), kuat=4.6); W, H, N = 2.4, .288, 5; m = M(); warna = ('#A8703A', '#B97F42', '#AD763C', '#C08748', '#B27A3F')
    for i in range(-1, N + 1):
        k = i % N; v, f, c = balok((W * 1.2, .07, H - .012), .20, 60, hexa(warna[k])); g = .5 + .5 * np.sin(v[:, 2] * 80 + 3.4 * fbm(v[:, 0] * 1.2 + k * 3, v[:, 2] * 8, 0., 21 + k) * 2.4 + 1.3 * fbm(v[:, 0] * 6, v[:, 2] * 46, 0., 27 + k)); c = c * (.78 + .32 * g)[:, None]; v = v + np.column_stack([0 * v[:, 0], .004 * fbm(v[:, 0] * 3, 0., k, 9), 0 * v[:, 0]])
        m.tambah(v + [0, 0, (i - (N - 1) / 2) * H], f, c)
    m.jadi('papan', bahan('kayu', kasar=.62, kilap=.22, bintik=.10, sb=24., bump=.12)); c = bpy.data.cameras.new('k'); c.type = 'ORTHO'; c.ortho_scale = W; o = bpy.data.objects.new('k', c); o.location = (0, -6, .0); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = 1200, round(1200 * N * H / W); potret(f'{out}/kayu', sp, False)
def rumput_tepi(out, sp):
    """rumput di bibir atas setiap panel: dilihat hampir lurus dari depan, menjuntai sedikit ke muka papan"""
    sc = mulai(); kit.benih(6); cahaya(arah=(-.30, -.70, .64), kuat=4.6); sc.view_settings.exposure = .05; W = 3.2; q = kit.rng; nx = 240; x = np.linspace(-W / 2, W / 2, nx); prof = [(.16, .02), (.0, .035), (-.12, .030), (-.165, .012), (-.18, -.012), (-.172, -.034), (-.155, -.046)]
    m = M(); jt = .5 + .5 * fbm(x * 5, 0 * x, 0., 3, 3) * 2; V = np.stack([np.column_stack([x, y + 0 * x + (.006 * fbm(x * 9, 0 * x + i, 0., 5) if i > 2 else 0), z + 0 * x - (np.clip(jt - .5, 0, 1.0) * .020 if i > 3 else 0)]) for i, (y, z) in enumerate(prof)], 1); w = np.stack([np.tile(hexa(c), (nx, 1)) for c in ('#5E8E24', '#7DAE2C', '#8DBB33', '#7FAE2C', '#6A9826', '#557F20', '#47701C')], 1); m.tambah(V.reshape(-1, 3), [kisi(nx, len(prof))], w.reshape(-1, 3)); m.jadi('gebalan', bahan('batu', kasar=.9, bintik=.2, sb=30., bump=.4, sbump=40.))
    b = helai(1., .085, 4, .2, .45, .30, ('#4F8420', '#D3E852')); g = M(); n = 5200; px, py = q.uniform(-W / 2, W / 2, n), q.uniform(-.165, .14, n); lebat = .75 + .5 * fbm(px * 2.6, py, 0., 8, 3); P = np.column_stack([px, py, .022 + 0 * px]); g.sebar(b, arahkan(P, np.column_stack([q.normal(0, .5, n), q.normal(-.2, .5, n), .25 + 0 * px]), q.uniform(.040, .092, n) * lebat, 0, np.column_stack([q.normal(0, .45, n), q.normal(-.12, .35, n), 1.6 + 0 * px])))
    n = 3000; px = q.uniform(-W / 2, W / 2, n); jl = np.clip(.55 + 1.1 * fbm(px * 4.2, 0 * px, 0., 12, 3), .12, 1.5); P = np.column_stack([px, np.full(n, -.172), .012 - q.uniform(0, 1, n) * .030 * jl]); g.sebar(b, arahkan(P, np.column_stack([q.normal(0, .35, n), np.full(n, -1.), q.uniform(.1, .9, n)]), q.uniform(.030, .066, n) * jl ** .7, 0, np.column_stack([q.normal(0, .34, n), np.full(n, -.40), q.uniform(-1.4, -.2, n)])), np.tile([.80, .84, .80], (n, 1))); g.jadi('helai', bahan('rumput', 'daun', t=.3, ayun=.35))
    f = M(); s_ = pakis(); X = [-1.46, -1.02, -.55, .18, .72, 1.12, 1.50]
    for i, xx in enumerate(X):
        for j in range(6): a = q.uniform(0, TAU); f.sebar(s_, matriks([[xx + q.uniform(-.02, .02), .04, .02]], q.uniform(.085, .135), a, q.uniform(.5, .9)))
    f.jadi('paku', bahan('daun', 'daun')); v, fc, c = batu((1, .8, .62), 3, 9, .5, 3); s = M()
    for xx, k in ((-1.24, .050), (-.30, .038), (-.22, .055), (.46, .046), (1.33, .042), (.98, .030)): s.sebar((v, fc, c), T((xx, -.10, .035), xx * 7, .2, 0, k))
    s.jadi('kerikil', bahan('batu')); h = M(); r5 = roset(helai(1., .36, 4, .2, .5, .6, ('#FF9A5A', '#F2542E')), 5, (.2, .3), (1, 1))
    for i, (xx, k) in enumerate(((-1.34, .040), (-.80, .034), (-.70, .044), (.02, .036), (.30, .040), (.60, .032), (1.24, .042))): X0 = (xx, -.12, .085 + .02 * (i % 3)); h.sebar(r5, T(X0, i * 1.3, .75, 0, k)); h.tambah(_I2[0] * k * .26 + X0 + np.array([0, -.010, .006]), [_I2[1]], hexa('#FFD45A'))
    h.jadi('bunga', bahan('bunga', 'daun', t=.25, tembus=(1.1, 1., .9))); c = bpy.data.cameras.new('k'); c.type = 'ORTHO'; c.ortho_scale = W * .985; o = bpy.data.objects.new('k', c); e = math.radians(10); o.location = (0, -6 * math.cos(e), .020 + 6 * math.sin(e)); o.rotation_euler = (math.pi / 2 - e, 0, 0); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = 1800, 176; potret(f'{out}/rumput', sp, False)
if __name__ == '__main__':
    SP, out = int(sys.argv[1]), sys.argv[2]; mau = sys.argv[3].split(',') if len(sys.argv) > 3 else list(I) + ['papan', 'kayu', 'rumput']
    for n in mau:
        if n in ('papan', 'kayu', 'rumput'): {'papan': papan_nama, 'kayu': papan_besar, 'rumput': rumput_tepi}[n](out, SP); continue
        t0 = time.time(); sc = mulai(); kit.benih(5); cahaya(kuat=4.6); sc.view_settings.exposure = .05; r, tengah = I[n](); W = 300 if n.startswith(('pijak', 'loncat')) else 320; kamera(r * 2 * 1.12, W, W, ke=(0, 0, tengah), jauh=6.); potret(f'{out}/{n}', SP, False)
