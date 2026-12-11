// rig.js — procedural animation + personality for Ngunguk & Cegu. No skeleton, no clips, no library:
// every movable part is a node with its pivot at the joint, so a pose is ~15 small rotations/scales per frame.
//
//   const rig = new Rig('ngunguk', { reducedMotion });
//   rig.enter();                 // entrance (Ngunguk pops in, Cegu rises slowly)
//   rig.setState('listen');      // idle | listen | think | talk | happy | sleep
//   rig.look(x, y);              // -1..1, pointer relative to the plush
//   await rig.say('Halo!');      // mouth moves for a time based on text length; Cegu: say(text, {speaker:'top'})
//   rig.poke();                  // hop with squash & stretch
//   rig.fidget('wiggle');        // a personality move (see PERSONA)
//   rig.fidget('earflap');      // 1.5 (Cegu): ears flap back and forth in turn, with a small hop
//   rig.twitchEar('L');          // 1.4: a quick dog-ear flick ('L' | 'R' | 'both'); Cegu does these by himself while awake
//   rig.update(dt); view.draw(rig.pose);
//   rig.busy -> true while something is moving a lot (use it to choose 60 or 30 fps)

// Springs are damped close to critical (ζ≈0.7): the v1 rig rang at ζ≈0.25 and "trembled" on every state change.
class Spring {
  constructor(k = 90, z = 0.72) { this.x = 0; this.v = 0; this.k = k; this.d = 2 * z * Math.sqrt(k); }
  step(target, dt) { const h = Math.min(dt, 1 / 30); this.v += (this.k * (target - this.x) - this.d * this.v) * h; this.x += this.v * h; return this.x; }
  kick(v) { this.v += Math.max(-3, Math.min(3, v)); }
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = u => u * u * (3 - 2 * u);

const PRESET = {
  ngunguk: { root: 'ngunguk', body: 'body', head: 'head', ears: ['ear_L', 'ear_R'], earFlap: 1, eyes: ['eye_L', 'eye_R_open'], wink: 'eye_R_wink', openVariant: 'eye_R_open',
    mouth: 'tongue', arms: ['arm_L', 'arm_R'], legs: ['leg_L', 'leg_R'], jiggle: [['bow', 'z', 2.2], ['tuft', 'z', 1.0], ['tail', 'y', 0.8]], armGain: 1 },
  cegu: { root: 'cegu', body: 'body', head: null, ears: ['ear_L', 'ear_R'], earFlap: -1, eyes: ['eye_top_L', 'eye_top_R'], squint: ['eye_L', 'eye_R'], mouth: 'mouth', faceTop: 'face_top',
    arms: ['arm_L', 'arm_R'], feet: ['foot_L', 'foot_R'], jiggle: [['tag', 'z', 1.0], ['tail', 'y', 1.0]], armGain: 0.45,
    earTwitch: [1.3, 3.4] },   // 1.4: idle dog-ear wiggle, one flick every 1.3–3.4 s (real seconds), either ear or both
};

// Personality → motion. Ngunguk (ENFP, "nakal dan lucu"): quick, bouncy, restless, mischievous fidgets.
// Cegu (INFJ, calm and wise, still cute): slow breath, slow blinks, gentle nods, whispers from the hood face.
export const PERSONA = {
  ngunguk: { tempo: 1.25, sway: 1.35, hop: 1.15, every: [4, 8], fidgets: ['wiggle', 'spin', 'peek', 'raspberry', 'tailflick', 'bounce'], enter: 'pop', happyHop: 1.1 },
  cegu: { tempo: 0.72, sway: 0.55, hop: 0.6, every: [7, 12], fidgets: ['nod', 'slowblink', 'tilt', 'wag', 'whisper', 'paw', 'earflap'], enter: 'rise', happyHop: 2.2 },
};
// 1.1: reaction moves for teaching (never chosen at random): a right answer, a miss, a streak, a finished lesson.
export const MOVES = ['cheer', 'shake', 'clap', 'dance'];
const FIDGET_DUR = { wiggle: 1.3, spin: 0.95, peek: 1.8, raspberry: 1.2, tailflick: 1.0, bounce: 1.6, nod: 1.6, slowblink: 2.0, tilt: 2.4, wag: 1.8, whisper: 2.2, paw: 1.8, earflap: 1.3, wave: 1.6, cheer: 1.4, shake: 1.1, clap: 1.6, dance: 2.4 };

const STATES = {
  idle:   { lean: 0, tilt: 0, pitch: 0, yaw: null, breath: 0.012, rate: 0.30, perk: 0, arms: 0.05, armR: 0, eyes: 1, open: 0, talk: 0, happy: 0, sway: 1 },
  listen: { lean: 0.09, tilt: 0.13, pitch: 0.04, yaw: null, breath: 0.010, rate: 0.34, perk: 0.28, arms: 0.10, armR: 0, eyes: 1, open: 1, talk: 0, happy: 0, sway: 0.4 },
  think:  { lean: -0.04, tilt: -0.22, pitch: 0.26, yaw: -0.35, breath: 0.010, rate: 0.24, perk: 0.05, arms: 0.05, armR: 0.9, eyes: 0.8, open: 1, talk: 0, happy: 0, sway: 0.6 },
  talk:   { lean: 0.03, tilt: 0.05, pitch: 0.02, yaw: null, breath: 0.012, rate: 0.40, perk: 0.12, arms: 0.22, armR: 0, eyes: 1, open: 0, talk: 1, happy: 0, sway: 1 },
  happy:  { lean: 0, tilt: 0, pitch: 0.10, yaw: null, breath: 0.014, rate: 0.50, perk: 0.35, arms: 1.0, armR: 0, eyes: 1, open: 0, talk: 0, happy: 1, sway: 1.5 },
  sleep:  { lean: 0.10, tilt: 0.28, pitch: -0.3, yaw: 0, breath: 0.022, rate: 0.17, perk: -0.25, arms: 0, armR: 0, eyes: 0, open: 0, talk: 0, happy: 0, sway: 0.3 },
};
export const RIG_STATES = Object.keys(STATES);

export class Rig {
  constructor(kind, opts = {}) {
    this.kind = kind; this.p = PRESET[kind]; this.per = PERSONA[kind]; this.reduced = !!opts.reducedMotion;
    this.state = 'idle'; this.cur = { ...STATES.idle }; this.t = Math.random() * 10; this.pose = {};
    this.lookX = 0; this.lookY = 0; this.sYaw = new Spring(40); this.sPitch = new Spring(40); this.sEar = new Spring(140, 0.7);
    this.jig = this.p.jiggle.map(() => new Spring(110, 0.68)); this.sLift = new Spring(70, 0.7);
    this.hopT = -1; this.hopH = 0; this.prevHop = 0; this.prevHopV = 0; this.blinkT = 0; this.nextBlink = 1.5 + Math.random() * 3;
    this.talkUntil = 0; this.talkLevel = null; this.speaker = 'big'; this.winkOpen = false; this.happyClock = 0;
    this.fid = null; this.nextFidget = this.rand(...this.per.every); this.enterT = -1; this.hopY = 0; this.autoFidget = opts.autoFidget !== false;
    this.twitches = []; this.nextTwitch = this.p.earTwitch ? this.rand(0.5, 1.5) : Infinity; this.autoTwitch = opts.autoTwitch !== false;
  }
  rand(a, b) { return a + Math.random() * (b - a); }
  get busy() { return this.hopT >= 0 || !!this.fid || this.enterT >= 0 || this.state === 'talk' || this.cur.happy > 0.3; }
  setState(s) { if (STATES[s]) { this.state = s; if (s === 'happy') this.happyClock = this.per.happyHop; } }
  look(x, y) { this.lookX = clamp(x, -1, 1); this.lookY = clamp(y, -1, 1); }
  poke(h = 1) { if (this.hopT < 0) { this.hopT = 0; this.hopH = (0.2 + Math.random() * 0.06) * this.per.hop * h; } }
  enter() { this.enterT = 0; }
  fidget(name) { name = name || this.per.fidgets[Math.floor(Math.random() * this.per.fidgets.length)]; if (this.reduced && ['spin', 'bounce', 'wiggle', 'dance'].includes(name)) name = name === 'dance' ? 'clap' : this.kind === 'cegu' ? 'nod' : 'peek'; this.fid = { name, t: 0, dur: (FIDGET_DUR[name] || 1.5) * (this.kind === 'cegu' && MOVES.includes(name) ? 1.25 : 1) }; if (name === 'bounce' || name === 'spin') this.poke(0.8); if (name === 'cheer') this.poke(1.25); if (name === 'earflap') this.poke(0.7); }
  // a dog-ear flick: the ear swivels, folds back a little and springs out, two or three times, settling fast
  twitchEar(side = 'L', amp = 1) {
    const idx = side === 'both' ? [0, 1] : [side === 'R' ? 1 : 0];
    idx.forEach((i, j) => this.twitches.push({ i, t: -j * 0.08, dur: 0.48 + Math.random() * 0.2, f: 2.4 + Math.random() * 0.9, amp: amp * (0.8 + Math.random() * 0.4) * (this.reduced ? 0.4 : 1) }));
  }
  say(text = '', { speaker = 'big' } = {}) {
    const rate = this.kind === 'cegu' ? 0.062 : 0.05, dur = clamp(0.25 + text.length * rate, 0.6, 12);
    this.speaker = speaker; this.talkUntil = this.t + dur; const prev = this.state === 'talk' ? 'idle' : this.state; this.setState('talk');
    return new Promise(res => setTimeout(() => { if (this.state === 'talk') this.setState(prev); this.speaker = 'big'; res(); }, dur * 1000));
  }
  _set(name, o) { if (name) this.pose[name] = Object.assign(this.pose[name] || {}, o); }
  _add(name, o) { if (!name) return; const q = this.pose[name] || (this.pose[name] = {}); for (const k in o) q[k] = k[0] === 's' ? (q[k] ?? 1) * o[k] : (q[k] || 0) + o[k]; }

  update(dt) {
    dt = Math.min(dt, 0.1); const P = this.p, per = this.per, c = this.cur, k = 1 - Math.exp(-dt * 4.5);
    const t = (this.t += dt * per.tempo), target = STATES[this.state], amp = this.reduced ? 0.35 : 1;
    for (const key in target) if (target[key] !== null) c[key] += (target[key] - c[key]) * k;
    this.pose = {};

    // entrance
    let enterS = 1, enterY = 0;
    if (this.enterT >= 0) {
      const u = (this.enterT += dt) / (per.enter === 'pop' ? 0.7 : 1.3);
      if (u >= 1) this.enterT = -1;
      else if (per.enter === 'pop') { const s = 1.70158 * 1.5, x = u - 1; enterS = Math.max(0.01, 1 + (s + 1) * x ** 3 + s * x ** 2); enterY = -0.25 * (1 - ease(u)); }
      else { enterS = 0.55 + 0.45 * ease(u); enterY = -0.12 * (1 - ease(u)); }
    }

    // talking envelope (synthetic syllables or an external audio level)
    const talking = this.state === 'talk' && this.t < this.talkUntil + 0.15;
    let mouth = 0;
    if (this.talkLevel != null) mouth = this.talkLevel;
    else if (talking) mouth = Math.max(0, Math.sin(t * 21) * 0.6 + Math.sin(t * 13.3) * 0.4) * (0.6 + 0.4 * Math.sin(t * 2.9));

    // fidgets (personality)
    if (this.autoFidget && !this.fid && this.state !== 'sleep' && this.state !== 'talk') { this.nextFidget -= dt; if (this.nextFidget <= 0) { this.fidget(); this.nextFidget = this.rand(...per.every); } }
    let fe = 0, fu = 0, fn = '', ft = 0;
    if (this.fid) { this.fid.t += dt; ft = this.fid.t; fu = ft / this.fid.dur; fe = Math.sin(Math.PI * clamp(fu, 0, 1)); fn = this.fid.name; if (fu >= 1) this.fid = null; }
    if (fn === 'raspberry') mouth = Math.max(mouth, (0.75 + 0.25 * Math.sin(t * 34)) * fe);
    if (fn === 'bounce' && fu > 0.38 && fu < 0.42) this.poke(0.7);
    if (fn === 'dance' && this.hopT < 0 && fu > 0.08 && fu < 0.8) this.poke(0.55);

    // hops
    if (c.happy > 0.6 && !this.reduced) { this.happyClock += dt; if (this.happyClock > per.happyHop) { this.happyClock = 0; this.poke(); } }
    let hopY = 0, sq = 1;
    if (this.hopT >= 0) {
      const u = (this.hopT += dt) / 0.6;
      if (u < 0.2) sq = 1 - 0.13 * Math.sin(Math.PI * u / 0.2);
      else if (u < 1) { const w = (u - 0.2) / 0.8; hopY = 4 * this.hopH * w * (1 - w); sq = w < 0.85 ? 1 + 0.07 * Math.sin(Math.PI * w / 0.85) : 1 - 0.11 * Math.sin(Math.PI * (w - 0.85) / 0.15); }
      else this.hopT = -1;
    }
    const hopV = (hopY - this.prevHop) / Math.max(dt, 1e-3); this.prevHop = hopY;
    const hopA = clamp((hopV - this.prevHopV) / Math.max(dt, 1e-3), -40, 40); this.prevHopV = hopV; this.hopY = hopY;

    // look-at
    const yawT = (target.yaw ?? this.lookX * 0.55) * (this.state === 'sleep' ? 0 : 1);
    const pitchT = c.pitch + (target.yaw === null ? this.lookY * 0.3 : 0);
    const yaw = this.sYaw.step(yawT, dt), pitch = this.sPitch.step(pitchT, dt);

    // root: hop, squash (volume-preserving), lean, sway, entrance, fidget moves
    const br = Math.sin(t * Math.PI * 2 * c.rate) * c.breath * amp;
    let sway = Math.sin(t * 0.9) * 0.025 * c.sway * per.sway * amp + c.happy * Math.sin(t * 6) * 0.04 * amp;
    let rootRy = P.head ? yaw * 0.15 : yaw * 0.35, rootPx = 0;
    if (fn === 'wiggle') sway += Math.sin(ft * 18) * 0.10 * fe;
    if (fn === 'spin') rootRy += 2 * Math.PI * ease(clamp(fu, 0, 1));
    if (fn === 'peek') { sway += 0.22 * fe; rootPx = -0.10 * fe; }
    if (fn === 'tilt') sway += 0.11 * fe;
    if (fn === 'shake') { sway += Math.sin(ft * 15) * 0.07 * fe; if (!P.head) rootRy += Math.sin(ft * 13) * 0.32 * fe; }
    if (fn === 'dance') { sway += Math.sin(ft * 7) * 0.17 * fe; rootRy += Math.sin(ft * 3.5) * 0.35 * fe; }
    if (fn === 'clap') sway += Math.sin(ft * 8) * 0.03 * fe;
    this._set(P.root, { py: hopY + enterY, px: rootPx, rx: c.lean, rz: sway, ry: rootRy, sy: sq * enterS, sx: enterS / Math.sqrt(sq), sz: enterS / Math.sqrt(sq) });
    let bodyRx = P.head ? 0 : -pitch * 0.12, bodyRy = 0;
    if (fn === 'wiggle') bodyRy = Math.sin(ft * 9) * 0.28 * fe;
    if (fn === 'nod') bodyRx += Math.sin(fu * Math.PI * 4) * 0.05 * fe;
    this._set(P.body, { sy: 1 + br, sx: 1 - br * 0.5, sz: 1 - br * 0.5, rx: bodyRx, ry: bodyRy });

    if (P.head) this._set(P.head, { ry: yaw * 0.6, rx: -pitch * 0.45 + mouth * 0.03 + (fn === 'nod' ? Math.sin(fu * Math.PI * 4) * 0.12 * fe : 0), rz: c.tilt + Math.sin(t * 0.7) * 0.03 * amp + (fn === 'peek' ? -0.25 * fe : 0) });
    if (P.head && fn === 'shake') this._add(P.head, { ry: Math.sin(ft * 13) * 0.42 * fe, rz: -0.08 * fe });

    // ears
    this.sEar.kick(-hopA * dt * 0.03 + this.sYaw.v * dt * 0.4);
    const ej = this.sEar.step(0, dt);
    // 1.4: dog-ear wiggle (Cegu): random flicks while awake, plus a slow uneven drift so the two ears never move as one
    if (P.earTwitch && this.autoTwitch && this.state !== 'sleep' && c.eyes > 0.4) {
      this.nextTwitch -= dt;
      if (this.nextTwitch <= 0) { const r = Math.random(); this.twitchEar(r < 0.42 ? 'L' : r < 0.84 ? 'R' : 'both'); this.nextTwitch = this.rand(...P.earTwitch) * (this.reduced ? 2.2 : 1); }
    }
    const tw = [0, 0];
    this.twitches = this.twitches.filter(w => {
      w.t += dt; const u = w.t / w.dur; if (u >= 1) return false; if (u <= 0) return true;
      tw[w.i] += w.amp * Math.sin(2 * Math.PI * w.f * u) * (1 - u) ** 1.6 * Math.min(1, u * 8); return true;
    });
    const drift = P.earTwitch ? amp * (1 - 0.8 * (1 - c.eyes)) : 0;
    P.ears.forEach((n, i) => {
      const s = n.endsWith('L') ? -1 : 1, w = tw[s < 0 ? 0 : 1];
      // 1.5: 'earflap' — the two ears flap back and forth in turn (celebration / random move); Cegu also does it inside cheer and dance
      const flapOn = fn === 'earflap' ? fe : (P.earTwitch && (fn === 'cheer' || fn === 'dance') ? fe * 0.8 : 0);
      const fl = flapOn ? Math.sin(ft * 15 + (s < 0 ? 0 : Math.PI)) * flapOn * amp : 0;
      this._set(n, {
        rz: P.earFlap * s * (c.perk + ej + Math.sin(t * 1.3 + i) * 0.03 * amp + c.happy * Math.sin(t * 9 + i) * 0.12 + (fn === 'whisper' ? 0.15 * fe : 0) + (fn === 'cheer' || fn === 'dance' ? 0.3 * fe : 0) - (fn === 'shake' ? 0.2 * fe : 0))
          - s * w * 0.4 + s * Math.sin(t * 0.83 + i * 2.1) * 0.035 * drift - s * fl * 0.35,
        ry: s * (w * 0.7 + Math.sin(t * 0.61 + i * 1.7) * 0.09 * drift),
        rx: (P.head ? 0 : -c.perk * 0.3) - Math.abs(w) * 0.22 + fl * 0.55,
      });
    });

    // eyes: blink, sleep, Ngunguk's wink <-> open swap (hidden behind a blink), Cegu's slow "cat kiss" blink
    this.blinkT += dt;
    let blink = 0;
    if (this.blinkT > this.nextBlink) { const u = (this.blinkT - this.nextBlink) / (this.kind === 'cegu' ? 0.24 : 0.15); if (u >= 1) { this.blinkT = 0; this.nextBlink = 2 + Math.random() * 4; } else blink = Math.sin(Math.PI * u); }
    if (P.openVariant) {
      const wantOpen = (c.open > 0.5 || fn === 'peek') && c.eyes > 0.3;
      if (wantOpen !== this.winkOpen && blink < 0.05) { this.winkOpen = wantOpen; this.blinkT = this.nextBlink; }
      this._set(P.openVariant, { hidden: !this.winkOpen }); this._set(P.wink, { hidden: this.winkOpen });
    }
    const lid = 1 - Math.max(blink, 1 - c.eyes) * 0.9;
    (P.eyes || []).forEach(n => this._set(n, { sy: lid }));
    const slow = fn === 'slowblink' ? clamp(fe * 1.6, 0, 1) : 0;
    (P.squint || []).forEach(n => this._set(n, { sy: (1 - c.happy * 0.25 + mouth * 0.05) * (1 - 0.8 * slow) * (1 - 0.85 * (1 - c.eyes)), py: c.happy * 0.008 - 0.01 * slow }));

    // mouth (+ Cegu's hood face whispers)
    const big = this.speaker === 'top' ? 0 : mouth;
    this._set(P.mouth, { sy: 1 + big * 0.55, sz: 1 + big * 0.3, sx: 1 + big * 0.08, rx: big * 0.15 });
    if (P.faceTop) {
      const m2 = (this.speaker === 'top' ? mouth : 0) + (fn === 'whisper' ? (0.4 + 0.4 * Math.sin(t * 18)) * fe : 0);
      this._set(P.faceTop, { sy: 1 + m2 * 0.1, sx: 1 + m2 * 0.05, py: m2 * 0.012 });
    }

    // arms: raise/wave, talking gestures, Cegu's wise little paw
    P.arms.forEach((n, i) => {
      const s = n.endsWith('L') ? -1 : 1;
      const gest = c.talk * Math.sin(t * 3.1 + i * 1.7) * 0.18 * amp;
      let raise = c.arms * (P.head ? 1.2 : 0.9) * P.armGain + (s > 0 ? c.armR * 1.3 : 0) + c.happy * Math.sin(t * 8 + i) * 0.25;
      if ((fn === 'paw' || fn === 'wave') && s > 0) raise += (P.head ? 1.6 : 1.9) * P.armGain * fe + Math.sin(ft * 9) * 0.18 * fe;
      if (fn === 'cheer') raise += (P.head ? 2.3 : 2.0) * P.armGain * fe + Math.sin(ft * 11 + i) * 0.15 * fe;
      if (fn === 'clap') raise += (P.head ? 1.3 : 1.4) * P.armGain * fe - (0.5 + 0.5 * Math.sin(ft * 16)) * 0.55 * P.armGain * fe;
      if (fn === 'dance') raise += (0.9 + Math.sin(ft * 7 + i * Math.PI) * 0.8) * P.armGain * fe;
      if (fn === 'shake') raise += 0.25 * P.armGain * fe;
      this._set(n, { rz: s * (raise * 0.9 + (Math.sin(t * 1.1 + i) * 0.04 * amp + gest) * P.armGain), rx: -(s > 0 ? c.armR : 0) * 0.8 * P.armGain });
    });
    (P.legs || []).forEach((n, i) => this._set(n, { rx: Math.sin(t * 1.4 + i * 2) * 0.04 * amp + c.happy * Math.sin(t * 7 + i * 3) * 0.15 + (fn === 'wiggle' ? Math.sin(ft * 14 + i * 3) * 0.2 * fe : 0) }));
    (P.feet || []).forEach((n, i) => this._set(n, { rx: c.happy * Math.sin(t * 9 + i * 3) * 0.3 }));

    // jiggle bits on damped springs
    P.jiggle.forEach(([n, ax, g], i) => {
      const s = this.jig[i]; s.kick((-hopA * 0.04 + this.sYaw.v * 0.5) * g * dt);
      let a = s.step(0, dt) + Math.sin(t * (1.7 + i) + i) * 0.04 * amp;
      if (n === 'tail') a += c.happy * Math.sin(t * 14) * 0.5 + Math.sin(t * 1.2) * 0.12 * amp + ((fn === 'tailflick' || fn === 'wag') ? Math.sin(ft * (fn === 'wag' ? 9 : 14)) * 0.6 * fe : 0) + (fn === 'wiggle' ? Math.sin(ft * 16) * 0.4 * fe : 0);
      if (n === 'bow') {                       // the leaf only ever lifts (never into the head) and floats after a hop
        this.sLift.kick(-hopA * dt * 0.5); const up = Math.max(0, this.sLift.step(0, dt)), air = hopY > 0.01 ? Math.min(1, hopY * 6) : 0;
        this._set(n, { rz: -Math.abs(a) * 0.5 - up * 2.4 - air * 0.16, py: up * 1.0 + air * 0.03 }); return;
      }
      this._set(n, { ['r' + ax]: a });
    });
  }
}
