// duo.js — Dedek Ngunguk & Kakak Cegu together on one stage (1.6). Pure choreography: no rendering, no DOM.
//
//   const duo = new Duo({ ngunguk: rigN, cegu: rigC }, { reducedMotion, onMove: name => showHearts(name) });
//   duo.play('peluk');            // or nothing: they pick something cute every 14–26 s while both are awake (duo.auto = false to stop)
//   each frame, AFTER rig.update(dt) of both:  const places = duo.update(dt);  scene.draw({ ngunguk: rigN.pose, cegu: rigC.pose }, places);
//
// Moves (DUO_MOVES): peluk (hug) · joget (dance) · boop (she boops his tummy, his ears flap) · putar (they twirl round each other) ·
// sandar (lean heads together and sway) · tos (high five). Places are stage units (Cegu-sized), x>0 = viewer's right.
// Ngunguk stands on the left, Cegu on the right; apps scale Ngunguk with sizeScale('ngunguk') from characters.js.

export const DUO_MOVES = ['peluk', 'joget', 'boop', 'putar', 'sandar', 'tos'];
export const DUO_LABEL = { peluk: 'Pelukan', joget: 'Joget', boop: 'Boop', putar: 'Putar-putar', sandar: 'Sandaran', tos: 'Tos' };
const DUR = { peluk: 3.6, joget: 3.4, boop: 2.4, putar: 2.6, sandar: 3.8, tos: 2.0 };
const HOME = { ngunguk: -0.66, cegu: 0.6 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = u => u * u * (3 - 2 * u);
// 0 → 1 over [a, b], 1 → 0 over [c, d]  (an "in, hold, out" envelope)
const env = (u, a, b, c, d) => u <= a || u >= d ? 0 : u < b ? ease((u - a) / (b - a)) : u <= c ? 1 : ease((d - u) / (d - c));

export class Duo {
  constructor(rigs, { reducedMotion = false, onMove = null, every = [14, 26] } = {}) {
    this.r = rigs; this.reduced = reducedMotion; this.onMove = onMove; this.every = every; this.auto = true;
    this.cur = null; this.wait = 6 + Math.random() * 6; this.home = { ...HOME };
  }
  get busy() { return !!this.cur; }
  get awake() { return this.r.ngunguk.state !== 'sleep' && this.r.cegu.state !== 'sleep'; }
  play(name) {
    if (!DUO_MOVES.includes(name)) name = DUO_MOVES[Math.floor(Math.random() * DUO_MOVES.length)];
    const N = this.r.ngunguk, C = this.r.cegu;
    this.cur = { name, t: 0, dur: DUR[name] * (this.reduced ? 0.8 : 1), cues: new Set() };
    for (const rig of [N, C]) if (rig.state === 'sleep') rig.setState('idle');
    N.look(0.7, 0); C.look(-0.7, 0);
    if (this.onMove) try { this.onMove(name); } catch (_) {}
    return this.cur.dur;
  }
  _cue(at, key, fn) { const c = this.cur; if (c.t / c.dur >= at && !c.cues.has(key)) { c.cues.add(key); fn(); } }
  // returns places for the scene and adds arm/ear overrides to the rigs' poses (call after both rig.update)
  update(dt) {
    const N = this.r.ngunguk, C = this.r.cegu, h = this.home;
    const P = { ngunguk: { x: h.ngunguk, z: 0, ry: 0.22, rz: 0, py: 0 }, cegu: { x: h.cegu, z: 0, ry: -0.18, rz: 0, py: 0 } };
    if (!this.cur) {
      if (this.auto && !this.reduced && this.awake && N.state === 'idle' && C.state === 'idle') { this.wait -= dt; if (this.wait <= 0) { this.play(); this.wait = this.every[0] + Math.random() * (this.every[1] - this.every[0]); } }
      return P;
    }
    const c = this.cur; c.t += dt; const u = clamp(c.t / c.dur, 0, 1), k = this.reduced ? 0.5 : 1, t = c.t;
    const arm = (rig, side, a) => { const n = rig.pose['arm_' + side]; if (n) n.rz = (n.rz || 0) + (side === 'R' ? 1 : -1) * a; };
    const wrap = (rig, side, a) => { const n = rig.pose['arm_' + side]; if (n) n.ry = (n.ry || 0) + (side === 'L' ? 1 : -1) * a; };   // fin/arm comes forward round the other
    const ear = (rig, rx, rz) => { for (const s of ['L', 'R']) { const n = rig.pose['ear_' + s]; if (n) { n.rx = (n.rx || 0) + rx; n.rz = (n.rz || 0) + (s === 'R' ? -1 : 1) * rz; } } };
    switch (c.name) {
      case 'peluk': {                                   // walk in, wrap arms, squeeze and sway, let go
        const e = env(u, 0.05, 0.28, 0.78, 0.97);
        P.ngunguk.x = h.ngunguk + 0.3 * e; P.cegu.x = h.cegu - 0.18 * e; P.ngunguk.z = 0.1 * e;
        P.ngunguk.ry = 0.22 + 0.18 * e; P.cegu.ry = -0.18 - 0.22 * e;
        const sway = Math.sin(t * 3.2) * 0.07 * e * k;
        P.ngunguk.rz = -0.12 * e + sway; P.cegu.rz = 0.07 * e + sway;
        const sq = 1 + Math.max(0, Math.sin(t * 6.4)) * 0.025 * e;
        for (const [rig, nm] of [[N, 'ngunguk'], [C, 'cegu']]) { const r = rig.pose[nm] || (rig.pose[nm] = {}); r.sx = (r.sx ?? 1) * sq; r.sz = (r.sz ?? 1) * sq; }
        arm(N, 'R', 1.35 * e); wrap(N, 'R', 0.45 * e); arm(N, 'L', 0.5 * e); arm(C, 'L', 0.75 * e); wrap(C, 'L', 0.6 * e); arm(C, 'R', 0.6 * e);
        this._cue(0.3, 'happy', () => { N.setState('happy'); C.setState('happy'); });
        this._cue(0.8, 'idle', () => { N.setState('idle'); C.setState('idle'); });
        break;
      }
      case 'joget': {                                   // side shuffle in mirror, alternating hops, both dance
        const e = env(u, 0, 0.1, 0.88, 1);
        P.ngunguk.x = h.ngunguk + Math.sin(t * 4.4) * 0.12 * e * k; P.cegu.x = h.cegu - Math.sin(t * 4.4) * 0.1 * e * k;
        P.ngunguk.rz = Math.sin(t * 4.4) * 0.12 * e * k; P.cegu.rz = -Math.sin(t * 4.4) * 0.09 * e * k;
        P.ngunguk.ry = 0.22 + Math.sin(t * 2.2) * 0.35 * e; P.cegu.ry = -0.18 - Math.sin(t * 2.2) * 0.3 * e;
        this._cue(0.02, 'n', () => N.fidget('dance')); this._cue(0.12, 'c', () => C.fidget('dance'));
        this._cue(0.55, 'n2', () => N.fidget('cheer')); this._cue(0.62, 'c2', () => C.fidget('earflap'));
        break;
      }
      case 'boop': {                                    // she hops over, boops his tummy, his ears flap, she runs back giggling
        const go = env(u, 0.05, 0.3, 0.62, 0.9);
        P.ngunguk.x = h.ngunguk + 0.42 * go; P.ngunguk.ry = 0.22 + 0.5 * go;
        const boop = env(u, 0.3, 0.38, 0.42, 0.5);
        P.ngunguk.rz = -0.22 * boop; arm(N, 'R', 1.1 * boop);
        P.cegu.rz = 0.06 * env(u, 0.38, 0.44, 0.6, 0.75); P.cegu.x = h.cegu + 0.04 * env(u, 0.38, 0.44, 0.6, 0.75);
        this._cue(0.06, 'hop', () => N.poke(0.8));
        this._cue(0.4, 'ears', () => C.fidget('earflap'));
        this._cue(0.62, 'back', () => { N.poke(0.6); N.fidget('raspberry'); });
        break;
      }
      case 'putar': {                                   // they twirl once round each other, hopping, and land back home
        const a = Math.PI * 2 * ease(clamp((u - 0.05) / 0.85, 0, 1));
        const mid = (h.ngunguk + h.cegu) / 2, R = (h.cegu - h.ngunguk) / 2;
        P.ngunguk.x = mid - Math.cos(a) * R; P.ngunguk.z = -Math.sin(a) * R * 0.7;
        P.cegu.x = mid + Math.cos(a) * R; P.cegu.z = Math.sin(a) * R * 0.7;
        P.ngunguk.ry = 0.22 + Math.sin(a) * 0.6; P.cegu.ry = -0.18 + Math.sin(a) * 0.6;
        this._cue(0.05, 'h1', () => { N.poke(0.9); C.poke(0.7); }); this._cue(0.5, 'h2', () => { N.poke(0.9); C.poke(0.7); });
        arm(N, 'R', 1.2 * env(u, 0.05, 0.2, 0.8, 0.95)); arm(C, 'L', 0.9 * env(u, 0.05, 0.2, 0.8, 0.95));
        this._cue(0.9, 'yay', () => { N.fidget('cheer'); C.fidget('earflap'); });
        break;
      }
      case 'sandar': {                                  // shuffle close, lean heads together, sway slowly, a slow blink
        const e = env(u, 0.05, 0.25, 0.8, 0.98);
        P.ngunguk.x = h.ngunguk + 0.26 * e; P.cegu.x = h.cegu - 0.14 * e;
        const sway = Math.sin(t * 1.6) * 0.06 * e * k;
        P.ngunguk.rz = -0.2 * e + sway; P.cegu.rz = 0.14 * e + sway;
        P.ngunguk.ry = 0.22 + 0.25 * e; P.cegu.ry = -0.18 - 0.2 * e;
        ear(C, 0, -0.15 * e);
        this._cue(0.35, 'blink', () => C.fidget('slowblink'));
        this._cue(0.55, 'tail', () => N.fidget('tailflick'));
        break;
      }
      case 'tos': {                                     // step in, raise inner paws, clap them together, hop
        const e = env(u, 0.02, 0.25, 0.7, 0.95), up = env(u, 0.15, 0.35, 0.6, 0.8);
        P.ngunguk.x = h.ngunguk + 0.18 * e; P.cegu.x = h.cegu - 0.12 * e;
        arm(N, 'R', 2.1 * up); arm(C, 'L', 2.1 * up);
        P.ngunguk.rz = -0.1 * up; P.cegu.rz = 0.08 * up;
        this._cue(0.42, 'clap', () => { N.poke(1); C.poke(0.8); });
        this._cue(0.5, 'yay', () => { N.setState('happy'); C.fidget('earflap'); });
        this._cue(0.85, 'idle', () => N.setState('idle'));
        break;
      }
    }
    if (u >= 1) { this.cur = null; N.look(0, 0); C.look(0, 0); }
    return P;
  }
}
