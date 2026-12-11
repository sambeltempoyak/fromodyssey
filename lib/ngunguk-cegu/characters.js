// characters.js — the two character graphs (the "geometry node trees").
// Every number here is a design decision you can change; rebuild happens in the browser.
// Proportions follow the Nov 2026 photo-matched models (plushgen v7), simplified into pure equations.
import { V } from './geo.js';

const FRONT = [0, 0, -1];
const side = f => [-1, 1].map(f).flat();
const LR = sx => (sx < 0 ? 'L' : 'R');

/* ============================== Dedek Ngunguk ==============================
   Brown monkey, yellow dungarees over a blue-striped shirt, one spinach leaf ("bayem") as a hat,
   winks with her right eye, tongue out at the corner of her left lip. Lives with Ejak in London. */
const N = {
  brown: '#5E3F30', face: '#E7C4AB', yellow: '#F0DE84', stripeA: '#5F93D3', stripeB: '#F4F6F8',
  leaf: '#78C93F', leafD: '#4E9B2A', tongue: '#D8352C', mouth: '#8A2A22', blush: '#F2A39E', eye: '#24160F', white: '#FFFFFF', button: '#F7F4EA',
};
const PHI = Math.atan2(0.45, 1.0), LEAF_AT = [-0.16, 1.25, 0.12], TOP = [0.32, -1, -0.62];

export const NGUNGUK = {
  name: 'ngunguk', height: 1.62, center: [0, 0.80, 0],
  nodes: [
    { name: 'ngunguk' },
    { name: 'body', parent: 'ngunguk', pivot: [0, 0.22, 0] },
    { name: 'head', parent: 'body', pivot: [0, 0.80, 0.02] },
    { name: 'ear_L', parent: 'head', pivot: [-0.40, 1.17, -0.03] },
    { name: 'ear_R', parent: 'head', pivot: [0.40, 1.17, -0.03] },
    { name: 'eye_L', parent: 'head', pivot: [-0.15, 1.125, 0], pivotZ: 'auto' },
    { name: 'eye_R_wink', parent: 'head', pivot: [0.15, 1.125, 0], pivotZ: 'auto' },
    { name: 'eye_R_open', parent: 'head', pivot: [0.15, 1.125, 0], pivotZ: 'auto', hidden: true },
    { name: 'tongue', parent: 'head', pivot: [0.078, 0.972, 0], pivotZ: 'auto' },
    { name: 'bow', parent: 'head', pivot: [0.10, 1.33, 0.02] },
    { name: 'tuft', parent: 'head', pivot: [0.18, 1.48, 0.0] },
    { name: 'arm_L', parent: 'body', pivot: [-0.25, 0.70, 0] },
    { name: 'arm_R', parent: 'body', pivot: [0.25, 0.70, 0] },
    { name: 'leg_L', parent: 'body', pivot: [-0.14, 0.27, 0.06] },
    { name: 'leg_R', parent: 'body', pivot: [0.14, 0.27, 0.06] },
    { name: 'tail', parent: 'body', pivot: [0, 0.30, -0.22] },
  ],
  parts: [
    // torso: yellow dungarees below, blue/white striped shirt above (crisp latitude bands)
    { node: 'body', type: 'ellip', id: 'torso', c: [0, 0.50, 0], r: [0.30, 0.36, 0.26], lat: 12, deform: [['pear', 0.10, 0.10], ['bum', 0.10]],
      bands: { edges: [-90, 2, 11, 20, 29, 38, 47, 56, 90], colors: [N.yellow, N.stripeA, N.stripeB, N.stripeA, N.stripeB, N.stripeA, N.stripeB, N.stripeA], rows: [7, 1, 1, 1, 1, 1, 1, 2] } },
    { node: 'body', type: 'patch', on: 'torso', at: [0, 0.53, 0], outline: ['ell', [0.135, 0.075, 4]], rings: 3, segs: 24, off: 0.004, color: N.yellow },
    ...side(sx => [
      { node: 'body', type: 'arc', on: 'torso', o: [sx * 0.135, 0.50, 0], axis: 'x', a0: 8, a1: 170, n: 14, out: 0.012, r: 0.02, flat: 0.45, up: [1, 0, 0], color: N.yellow },
      { node: 'body', type: 'stud', on: 'torso', at: [sx * 0.135, 0.575, 0], r: [0.022, 0.022, 0.01], off: 0.012, color: N.button, gloss: 0.5 },
    ]),
    // head: oval, fuller cheeks, lower crown
    { node: 'head', type: 'ellip', id: 'head', c: [0, 1.12, 0.02], r: [0.47, 0.42, 0.40], lat: 13, deform: [['cheeks', 0.09], ['crown', 0.84]], color: N.brown },
    { node: 'head', type: 'patch', on: 'head', at: [0, 1.03, 0], rings: 5, segs: 40, off: 0.008, color: N.face,
      outline: ['union', [[-0.15, 0.10, 0.18, 0.16], [0.15, 0.10, 0.18, 0.16], [0, -0.058, 0.37, 0.19], [0, 0.04, 0.10, 0.10]]] },
    ...side(sx => ({ node: 'head', type: 'patch', on: 'head', at: [sx * 0.275, 0.975, 0], outline: ['ell', [0.068, 0.04]], rings: 2, segs: 16, off: 0.012, color: N.blush })),
    { node: 'head', type: 'stroke', on: 'head', pts: [[-0.105, 1.005], [-0.06, 0.968], [0, 0.955], [0.06, 0.968], [0.105, 1.005]], r: 0.0095, off: 0.013, taper: true, color: N.mouth },
    // ears (outer brown disc + inner face-coloured patch)
    ...side(sx => {
      const rot = [0, sx * -18, sx * -8], c = [sx * 0.545, 1.18, -0.03], id = 'ear' + LR(sx);
      const dir = [Math.sin(sx * -18 * Math.PI / 180) * -1, 0, -Math.cos(sx * -18 * Math.PI / 180)];
      return [
        { node: 'ear_' + LR(sx), type: 'ellip', id, c, r: [0.18, 0.18, 0.064], rot, lat: 7, color: N.brown },
        { node: 'ear_' + LR(sx), type: 'patch', on: id, dir, at: [sx * 0.56, 1.18, -0.03], outline: ['ell', [0.118, 0.122]], rings: 3, segs: 20, off: 0.003, puff: 0.006, color: N.face },
      ];
    }),
    // eyes: left open (glossy, two highlights), right winks; the open right eye is a hidden variant
    ...[['eye_L', -0.15, 1], ['eye_R_open', 0.15, -1]].map(([node, x, m]) => [
      { node, type: 'patch', on: 'head', at: [x, 1.125, 0], outline: ['ell', [0.05, 0.06]], rings: 3, segs: 18, off: 0.012, puff: 0.012, color: N.eye, gloss: 0.9 },
      { node, type: 'patch', on: 'head', at: [x + m * 0.017, 1.148, 0], outline: ['ell', [0.017, 0.019]], rings: 1, segs: 10, off: 0.031, color: N.white, gloss: 0.6 },
      { node, type: 'patch', on: 'head', at: [x - m * 0.018, 1.100, 0], outline: ['ell', [0.008, 0.008]], rings: 1, segs: 8, off: 0.029, color: N.white, gloss: 0.6 },
    ]).flat(),
    { node: 'eye_R_wink', type: 'stroke', on: 'head', pts: [[0.195, 1.160], [0.150, 1.137], [0.112, 1.124], [0.150, 1.110], [0.195, 1.088]], r: 0.0115, off: 0.014, k: 16, color: N.eye },
    // tongue at the corner of her left lip (viewer's right)
    { node: 'tongue', type: 'patch', on: 'head', at: [0.086, 0.928, 0], outline: ['ell', [0.037, 0.048, 2.2, 22]], rings: 3, segs: 18, off: 0.014, puff: 0.017, color: N.tongue },
    { node: 'tongue', type: 'stroke', on: 'head', pts: [[0.081, 0.952], [0.093, 0.92]], r: 0.0045, off: 0.03, k: 5, color: '#A8241E' },
    // the bayem: one wavy spinach leaf lying on the head like a little hat, two-sided, with a midrib and veins
    { node: 'bow', type: 'patch', id: 'leaf', on: 'head', dir: TOP, up: [0, 0, -1], at: LEAF_AT, outline: ['leaf', [0.27, 0.165, PHI]],
      rings: 6, segs: 36, off: 0.03, puff: 0.026, wave: [0.024, 5, 0.04], back: [N.leafD, 0.012], color: N.leaf },
    g => {
      const rib = [0.85, 0.5, 0.2, 0].map(r => g.leafPoint('leaf', r, Math.PI, 0.004)).concat([0.3, 0.6, 0.85].map(r => g.leafPoint('leaf', r, 0, 0.004)));
      const veins = [[0.35, 0.9], [0.35, -0.9], [0.4, 2.3], [0.4, -2.3]].map(([r0, th]) => [g.leafPoint('leaf', 0.1, th, 0.004), g.leafPoint('leaf', r0 + 0.3, th, 0.004), g.leafPoint('leaf', r0 + 0.45, th * 0.92, 0.004)]);
      const base = g.leafPoint('leaf', 1, Math.PI, 0);
      return [
        { node: 'bow', type: 'tube', pts: rib, r: [0.0075, 0.005], seg: 5, k: 10, cap: [1, 1], color: N.leafD },
        ...veins.map(pts => ({ node: 'bow', type: 'tube', pts, r: [0.0045, 0.003], seg: 4, k: 5, cap: [1, 1], color: N.leafD })),
        { node: 'bow', type: 'tube', pts: [base, V.add(base, [0.045, 0.02, 0]), V.add(base, [0.07, 0.06, 0.01])], r: [0.013, 0.012], seg: 6, k: 5, cap: [0.5, 0.8], color: N.leafD },
      ];
    },
    // the tuft of hair: four soft spikes
    g => {
      const { p, n } = g.hit('head', [0.20, 1.6, -0.02], [-0.2, -1, -0.1], [0, 0, -1]);
      return [[-30, 0.17, 0.05], [0, 0.23, 0.058], [28, 0.2, 0.052], [52, 0.14, 0.042]].map(([ang, L, r]) => {
        const a = ang * Math.PI / 180, d = V.nrm(V.add([Math.sin(a), Math.cos(a), 0], V.mul(n, 0.5)));
        const pts = [0, 0.33, 0.66, 1].map(t => V.add(V.sub(p, V.mul(n, 0.03)), V.add(V.mul(d, L * t), [Math.sin(a + 0.26) * 0.05 * t * t, 0, -0.015 * t])));
        return { node: 'tuft', type: 'tube', pts, r: t => r * (1 - t) ** 0.8 + 0.004, seg: 8, k: 7, cap: [0.3, 0.4], color: N.brown };
      });
    },
    // arms with striped sleeves, hands
    ...side(sx => {
      const node = 'arm_' + LR(sx);
      return [
        { node, type: 'tube', pts: [[sx * 0.22, 0.72, 0], [sx * 0.31, 0.62, 0.04], [sx * 0.36, 0.48, 0.09], [sx * 0.36, 0.40, 0.11]], r: [0.072, 0.078], seg: 10, k: 8, cap: [0.6, 0], color: N.brown },
        { node, type: 'ellip', c: [sx * 0.36, 0.385, 0.11], r: [0.085, 0.09, 0.08], lat: 5, color: N.brown },
        { node, type: 'tube', pts: [[sx * 0.215, 0.725, 0], [sx * 0.25, 0.69, 0.015], [sx * 0.285, 0.655, 0.03]], r: [0.086, 0.095], seg: 12, k: 8, cap: [0.6, 0.25],
          colorFn: u => (Math.floor(u * 4.99) % 2 ? N.stripeB : N.stripeA) },
      ];
    }),
    // legs: brown, yellow shorts, big feet forward (she sits)
    ...side(sx => {
      const node = 'leg_' + LR(sx);
      return [
        { node, type: 'tube', pts: [[sx * 0.14, 0.27, 0.05], [sx * 0.18, 0.20, 0.20], [sx * 0.20, 0.17, 0.30]], r: [0.10, 0.095], seg: 10, k: 6, cap: [0.5, 0], color: N.brown },
        { node, type: 'tube', pts: [[sx * 0.14, 0.27, 0.06], [sx * 0.17, 0.215, 0.17]], r: [0.122, 0.118], seg: 12, k: 3, cap: [0.5, 0.4], color: N.yellow },
        { node, type: 'ellip', c: [sx * 0.205, 0.145, 0.34], r: [0.15, 0.145, 0.165], rot: [-20, sx * 10, 0], lat: 6, color: N.brown },
      ];
    }),
    // fat curly tail
    { node: 'tail', type: 'tube', pts: [[0, 0.30, -0.20], [0.06, 0.22, -0.36], [0.16, 0.26, -0.48], [0.22, 0.40, -0.47], [0.17, 0.48, -0.40], [0.11, 0.43, -0.38]], r: [0.068, 0.05], seg: 8, k: 16, cap: [0.3, 0.8], color: N.brown },
  ],
  post: [['chibi', 'head', 0.84, 1.12]],
};

/* ============================== Kakak Cegu ==============================
   Corgi-hood pillow with two faces: a quiet hood face on top, and a big smiling face on the body.
   Blue collar with a gold "C" tag, triangular paws above the collar. Lives with Berta. */
const C = {
  tan: '#DFA35E', cream: '#EFD2A6', belly: '#F5E4CA', white: '#FFF7EC', pink: '#F2B2BA', nose: '#4A2E22',
  line: '#5B3A2A', tongue: '#EE8C93', mouthIn: '#6B2A30', blush: '#F3A39C', collar: '#86CDD8', gold: '#E8C03A', goldD: '#B07F16', hl: '#FFFFFF',
};
export const CEGU = {
  name: 'cegu', height: 1.76, center: [0, 0.85, 0],   // 1.4.0: taller ears need a little more headroom
  nodes: [
    { name: 'cegu' },
    { name: 'body', parent: 'cegu', pivot: [0, 0, 0] },
    { name: 'face_top', parent: 'body', pivot: [0, 1.49, 0], pivotZ: 'auto' },
    { name: 'eye_top_L', parent: 'face_top', pivot: [-0.17, 1.49, 0], pivotZ: 'auto' },
    { name: 'eye_top_R', parent: 'face_top', pivot: [0.17, 1.49, 0], pivotZ: 'auto' },
    { name: 'eye_L', parent: 'body', pivot: [-0.232, 1.16, 0], pivotZ: 'auto' },
    { name: 'eye_R', parent: 'body', pivot: [0.232, 1.16, 0], pivotZ: 'auto' },
    { name: 'mouth', parent: 'body', pivot: [-0.004, 0.988, 0], pivotZ: 'auto' },
    { name: 'tag', parent: 'body', pivot: [0, 0.72, 0.3] },
    { name: 'ear_L', parent: 'body', pivot: [-0.31, 1.50, -0.035] },
    { name: 'ear_R', parent: 'body', pivot: [0.31, 1.50, -0.035] },
    { name: 'arm_L', parent: 'body', pivot: [-0.46, 0.97, 0] },
    { name: 'arm_R', parent: 'body', pivot: [0.46, 0.97, 0] },
    { name: 'foot_L', parent: 'body', pivot: [-0.22, 0.08, 0.12] },
    { name: 'foot_R', parent: 'body', pivot: [0.22, 0.08, 0.12] },
    { name: 'tail', parent: 'body', pivot: [0, 0.36, -0.28] },
  ],
  parts: [
    { node: 'body', type: 'ellip', id: 'body', c: [0, 0.80, 0], r: [0.57, 0.78, 0.32], lat: 20, deform: [['boxy', 2.3, 3.1], ['pillow'], ['floor', -0.74]], color: C.tan },
    // big face oval and a separate belly oval (tan between them)
    { node: 'body', type: 'patch', on: 'body', at: [0, 1.10, 0], outline: ['ell', [0.465, 0.238, 2.1]], rings: 5, segs: 44, off: 0.006, color: C.cream },
    { node: 'body', type: 'patch', on: 'body', at: [0, 0.44, 0], outline: ['ell', [0.36, 0.33, 3.6]], rings: 5, segs: 40, off: 0.006, color: C.belly },
    ...side(sx => ({ node: 'body', type: 'patch', on: 'body', at: [sx * 0.365, 1.03, 0], outline: ['ell', [0.075, 0.047]], rings: 2, segs: 16, off: 0.010, color: C.blush })),
    { node: 'body', type: 'patch', on: 'body', at: [0, 1.095, 0], outline: ['union', [[0, 0.01, 0.068, 0.036], [0, -0.012, 0.035, 0.03]]], rings: 3, segs: 22, off: 0.011, puff: 0.024, color: C.nose, gloss: 0.8 },
    { node: 'body', type: 'patch', on: 'body', at: [-0.02, 1.108, 0], outline: ['ell', [0.018, 0.009]], rings: 1, segs: 8, off: 0.033, color: C.hl, gloss: 0.6 },
    { node: 'body', type: 'stroke', on: 'body', pts: [[-0.175, 1.035], [-0.11, 0.998], [-0.04, 0.982], [0.03, 0.983], [0.1, 0.996], [0.17, 1.03]], r: 0.0115, off: 0.011, taper: true, k: 18, color: C.line },
    // calm smiling eye arcs, high near the nose, sloping down toward the red cheeks
    ...side(sx => ({ node: 'eye_' + LR(sx), type: 'stroke', on: 'body', at: [sx * 0.232, 1.16, 0], r: 0.0135, off: 0.011, taper: true, k: 14,
      pts: [[-0.085, -0.05], [-0.058, -0.014], [-0.02, 0.01], [0.02, 0.019], [0.06, 0.012], [0.072, 0.002]].map(([x, y]) => [sx < 0 ? x : -x, y]), color: C.line })),
    // open mouth with a small tongue (talks)
    { node: 'mouth', type: 'patch', on: 'body', at: [-0.004, 0.952, 0], outline: ['ell', [0.05, 0.04, 2.6]], rings: 3, segs: 18, off: 0.013, color: C.mouthIn },
    { node: 'mouth', type: 'patch', on: 'body', at: [-0.004, 0.938, 0], outline: ['ell', [0.028, 0.017]], rings: 2, segs: 12, off: 0.018, puff: 0.006, color: C.tongue },
    // hood face: white muzzle, nose, little w-mouth, white blaze, open eyes
    { node: 'face_top', type: 'patch', on: 'body', at: [0, 1.458, 0], outline: ['ell', [0.118, 0.066, 2.2]], rings: 3, segs: 22, off: 0.009, puff: 0.014, color: C.white },
    { node: 'face_top', type: 'patch', on: 'body', at: [0, 1.487, 0], outline: ['ell', [0.024, 0.016]], rings: 2, segs: 12, off: 0.021, puff: 0.01, color: C.nose, gloss: 0.8 },
    { node: 'face_top', type: 'stroke', on: 'body', pts: [[-0.052, 1.458], [-0.027, 1.442], [0, 1.456], [0.027, 1.442], [0.052, 1.458]], r: 0.0065, off: 0.022, k: 12, color: C.line },
    { node: 'face_top', type: 'patch', on: 'body', at: [0, 1.53, 0], outline: ['union', [[0, -0.014, 0.03, 0.034], [0, 0.008, 0.019, 0.024]]], rings: 3, segs: 16, off: 0.011, color: C.white },
    ...side(sx => [
      { node: 'eye_top_' + LR(sx), type: 'patch', on: 'body', at: [sx * 0.17, 1.49, 0], outline: ['ell', [0.022, 0.026]], rings: 2, segs: 14, off: 0.012, puff: 0.008, color: C.nose, gloss: 0.9 },
      { node: 'eye_top_' + LR(sx), type: 'patch', on: 'body', at: [sx * 0.17 + 0.007, 1.498, 0], outline: ['ell', [0.007, 0.007]], rings: 1, segs: 8, off: 0.023, color: C.hl, gloss: 0.6 },
    ]).flat(),
    // collar ring + gold C tag
    { node: 'body', type: 'arc', on: 'body', o: [0, 0.745, 0], axis: 'y', a0: 0, a1: 360, n: 40, out: 0.014, r: 0.032, flat: 0.55, up: [0, 1, 0], closed: true, color: C.collar },
    g => {
      const col = g.hit('body', [0, 0.72, 0], FRONT, undefined, 0.02), disc = g.hit('body', [0, 0.60, 0], FRONT, undefined, 0.032);
      const c = V.add(disc.p, V.mul(disc.n, 0.012));
      return [
        { node: 'tag', type: 'tube', pts: [col.p, V.add(c, [0, 0.085, 0.006])], r: [0.011, 0.011], seg: 6, k: 3, cap: [0.8, 0.8], color: C.collar },
        { node: 'tag', type: 'ellip', id: 'disc', c, r: [0.083, 0.083, 0.019], face: disc.n, lat: 7, color: C.gold, gloss: 0.7 },
        { node: 'tag', type: 'stroke', on: 'disc', at: c, r: 0.0085, off: 0.004, k: 12, color: C.goldD,
          pts: Array.from({ length: 9 }, (_, i) => { const a = (55 + 250 * i / 8) * Math.PI / 180; return [Math.cos(a) * 0.042, Math.sin(a) * 0.042]; }) },
      ];
    },
    // big pointed corgi ears with pink insides (1.4.0 bigger; 1.5.0 wide-based like the photo: about as wide as tall)
    ...side(sx => {
      const id = 'ear' + LR(sx), node = 'ear_' + LR(sx);
      return [
        { node, type: 'ellip', id, c: [sx * 0.34, 1.66, -0.04], r: [0.215, 0.225, 0.06], rot: [0, 0, sx * -14], deform: [['cone', 0.74, 1.15]], lat: 9, color: C.tan },
        { node, type: 'patch', on: id, at: [sx * 0.345, 1.655, 0], outline: ['ell', [0.13, 0.14, 2, sx * -14]], rings: 3, segs: 20, off: 0.004, puff: 0.005, color: C.pink },
      ];
    }),
    // little fins on the sides, just above the collar (1.4.0: rest pose out to the side, flat front-to-back; was folded to the front).
    // Pivot inside the body so a flap never shows a gap.
    ...side(sx => g => {
      const h = g.out('body', [0, 0.99, 0], [sx, 0, 0.1]), d = V.nrm([sx * 0.9, -0.42, 0.08]), s = V.sub(h.p, V.mul(h.n, 0.12));
      const pts = [0, 0.33, 0.66, 1].map(t => V.add(s, V.mul(d, 0.05 + 0.26 * t)));
      return { node: 'arm_' + LR(sx), type: 'tube', pts, r: t => 0.115 * (1 - t) ** 0.7 + 0.046, flat: 0.4, up: [0, 1, 0], seg: 10, k: 7, cap: [0.3, 1], color: C.tan };
    }),
    ...side(sx => ({ node: 'foot_' + LR(sx), type: 'ellip', c: [sx * 0.22, 0.065, 0.22], r: [0.11, 0.07, 0.12], lat: 5, color: C.tan })),
    { node: 'tail', type: 'tube', pts: [[0, 0.34, -0.25], [0, 0.38, -0.36], [0, 0.46, -0.41]], r: t => 0.07 + 0.01 * Math.sin(Math.PI * t) - 0.05 * t * t, seg: 8, k: 6, cap: [0.3, 0.8], color: C.cream },
  ],
  post: [['squashBelow', 0.745, 0.75]],
};

export const CHARACTERS = { ngunguk: NGUNGUK, cegu: CEGU };
// 1.6: how tall each one is next to the other (Cegu = 1). Dedek Ngunguk is the little sister: about 0.68 of Kakak Cegu (between 3/5 and 3/4).
export const SIZE = { cegu: 1, ngunguk: 0.68 };
// scale factor to apply to a model so the pair stands at SIZE (heights measured from each graph's own height)
export const sizeScale = who => SIZE[who] * CEGU.height / CHARACTERS[who].height;
export const PALETTES = { ngunguk: N, cegu: C };
