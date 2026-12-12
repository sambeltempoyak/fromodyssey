// gl.js — a ~150-line WebGL renderer for the procedural plushies. No three.js, no downloads.
// One shader: vertex colour + soft hemisphere light + wrapped key light + velvet rim (fabric fuzz) + gloss for eyes/noses.
//
//   const view = new PlushView(canvas);
//   view.load(model);                 // from buildGraph()
//   view.draw(rig.pose);              // pose: { nodeName: {px,py,pz, rx,ry,rz, sx,sy,sz} }, missing = rest
//   view.dispose();
//
// 1.6: PlushScene — several characters in one canvas (Ngobrol stage, games):
//   const scene = new PlushScene(canvas, { frame: { w: 2.7, h: 1.95, cy: 0.92 } });
//   scene.add('cegu', modelC, { scale: 1 }); scene.add('ngunguk', modelN, { scale: SIZE scale });
//   scene.draw({ cegu: rigC.pose, ngunguk: rigN.pose }, { cegu: { x: 0.62 }, ngunguk: { x: -0.62, ry: 0.2 } });

// 1.7: soft contact. Pp = press plane (unit normal xyz, offset w) in world space; Pb = bulge centre xyz + amount w (0 = off).
// Anything past the plane is pushed back onto it (the fabric flattens where two plushies meet) and the part near the plane
// swells a little sideways, so a hug squashes instead of sinking one mesh into the other.
const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 M,VP;uniform mat3 NM;uniform vec4 Pp,Pb;uniform vec2 Py;uniform float Pc;varying vec3 vn,vw;varying vec4 vc;
void main(){vec4 w=M*vec4(p,1.);vec3 nn=NM*n;
if(Pb.w>0.&&Pc>0.){float band=smoothstep(Py.x-.12,Py.x+.1,w.y)*(1.-smoothstep(Py.y-.1,Py.y+.12,w.y));
float s=dot(w.xyz,Pp.xyz)-Pp.w;float q=.03;float f=(s>q?s:(s>-q?(s+q)*(s+q)/(4.*q):0.))*band;w.xyz-=Pp.xyz*f;
float near=(1.-smoothstep(0.,.22,abs(s)))*band;vec3 r=w.xyz-Pb.xyz;r-=Pp.xyz*dot(r,Pp.xyz);w.xyz+=r*Pb.w*near;
nn=mix(normalize(nn),-Pp.xyz,clamp(f*2.,0.,.15));}
vw=w.xyz;vn=nn;vc=c;gl_Position=VP*w;}`;
const FS = `precision mediump float;varying vec3 vn,vw;varying vec4 vc;uniform vec3 eye,L,sky,gnd,key;uniform float floorY;
void main(){vec3 n=normalize(vn);vec3 v=normalize(eye-vw);if(dot(n,v)<-0.2)n=-n;
vec3 b=pow(vc.rgb,vec3(2.2));vec3 amb=mix(gnd,sky,n.y*.5+.5);float w=max((dot(n,L)+.45)/1.45,0.);
float rim=pow(1.-max(dot(n,v),0.),2.4);vec3 h=normalize(L+v);float sp=pow(max(dot(n,h),0.),70.)*vc.a;
vec3 col=b*(amb+key*w)+rim*.30*(b*.55+sky*.45)+sp*(.25+.75*vc.a);
col*=mix(.74,1.,smoothstep(floorY,floorY+.32,vw.y));
gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);}`;

/* column-major mat4 helpers */
const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function mul(a, b, o = new Float32Array(16)) {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function trs(px, py, pz, rx, ry, rz, sx, sy, sz) {   // T · Rx·Ry·Rz · S
  const ca = Math.cos(rx), sa = Math.sin(rx), cb = Math.cos(ry), sb = Math.sin(ry), cc = Math.cos(rz), sc = Math.sin(rz);
  const r00 = cb * cc, r01 = -cb * sc, r02 = sb, r10 = ca * sc + sa * sb * cc, r11 = ca * cc - sa * sb * sc, r12 = -sa * cb, r20 = sa * sc - ca * sb * cc, r21 = sa * cc + ca * sb * sc, r22 = ca * cb;
  return new Float32Array([r00 * sx, r10 * sx, r20 * sx, 0, r01 * sy, r11 * sy, r21 * sy, 0, r02 * sz, r12 * sz, r22 * sz, 0, px, py, pz, 1]);
}
const tr = (x, y, z) => { const m = I4(); m[12] = x; m[13] = y; m[14] = z; return m; };
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; }
function lookAt(e, c, u = [0, 1, 0]) {
  let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(...z); z = z.map(v => v / l);
  let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(...x); x = x.map(v => v / l);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
}
function normalMat(m) {                                   // inverse-transpose of the upper 3x3 (cofactors / det)
  const M00 = m[0], M01 = m[4], M02 = m[8], M10 = m[1], M11 = m[5], M12 = m[9], M20 = m[2], M21 = m[6], M22 = m[10];
  const C00 = M11 * M22 - M12 * M21, C01 = -(M10 * M22 - M12 * M20), C02 = M10 * M21 - M11 * M20;
  const C10 = -(M01 * M22 - M02 * M21), C11 = M00 * M22 - M02 * M20, C12 = -(M00 * M21 - M01 * M20);
  const C20 = M01 * M12 - M02 * M11, C21 = -(M00 * M12 - M02 * M10), C22 = M00 * M11 - M01 * M10;
  const d = Math.abs(M00 * C00 + M01 * C01 + M02 * C02) || 1e-9;
  return new Float32Array([C00 / d, C10 / d, C20 / d, C01 / d, C11 / d, C21 / d, C02 / d, C12 / d, C22 / d]);
}

export class PlushView {
  constructor(canvas, { maxDpr = 1.75 } = {}) {
    this.canvas = canvas; this.maxDpr = maxDpr;
    const gl = this.gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL tidak tersedia');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = this.prog = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    this.loc = {}; for (const k of ['p', 'n', 'c']) this.loc[k] = gl.getAttribLocation(pr, k);
    for (const k of ['M', 'VP', 'NM', 'eye', 'L', 'sky', 'gnd', 'key', 'floorY', 'Pp', 'Pb', 'Py', 'Pc']) this.loc[k] = gl.getUniformLocation(pr, k);
    this.u32 = !!gl.getExtension('OES_element_index_uint');
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    this.view = { yaw: 0, pitch: 0.06, zoom: 1, lift: 0 };
    this.items = [];
  }
  load(model) { this.unload(); this.model = model; this.items = this._upload(model); }
  _upload(model) {
    const gl = this.gl;
    const order = [], seen = new Set(), byName = Object.fromEntries(model.nodes.map(n => [n.name, n]));
    const visit = n => { if (seen.has(n.name)) return; if (n.parent) visit(byName[n.parent]); seen.add(n.name); order.push(n); };
    model.nodes.forEach(visit);
    return order.map(n => {
      const it = { n, core: !/arm|ear|tail|leg|foot|tag|bow|tuft/.test(n.name), count: n.mesh.idx.length, type: n.mesh.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
      if (!it.count) return it;
      const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
      it.p = buf(n.mesh.pos); it.nb = buf(n.mesh.nrm); it.c = buf(n.mesh.col);
      it.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, it.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n.mesh.idx, gl.STATIC_DRAW);
      return it;
    });
  }
  unload() { this._free(this.items); this.items = []; }
  _free(items) { const gl = this.gl; for (const it of items) for (const k of ['p', 'nb', 'c', 'i']) if (it[k]) gl.deleteBuffer(it[k]); }
  _frame(eye, c, asp) {
    const gl = this.gl, fov = 0.42;
    gl.uniformMatrix4fv(this.loc.VP, false, mul(persp(fov, asp, 0.1, 30), lookAt(eye, c)));
    gl.uniform3fv(this.loc.eye, eye); gl.uniform3fv(this.loc.L, [0.42, 0.78, 0.46]);
    gl.uniform3fv(this.loc.sky, [0.58, 0.60, 0.62]); gl.uniform3fv(this.loc.gnd, [0.30, 0.25, 0.21]); gl.uniform3fv(this.loc.key, [0.80, 0.76, 0.70]);
  }
  _drawItems(items, pose, base) {
    const gl = this.gl, world = {};
    for (const it of items) {
      const n = it.n, q = pose[n.name] || {}, pv = n.pivot;
      const local = mul(mul(tr(pv[0] + (q.px || 0), pv[1] + (q.py || 0), pv[2] + (q.pz || 0)), trs(0, 0, 0, q.rx || 0, q.ry || 0, q.rz || 0, q.sx ?? 1, q.sy ?? 1, q.sz ?? 1)), tr(-pv[0], -pv[1], -pv[2]));
      const W = world[n.name] = n.parent ? mul(world[n.parent], local) : (base ? mul(base, local) : local);
      const hidden = q.hidden ?? n.hidden;
      if (!it.count || hidden) continue;
      gl.uniformMatrix4fv(this.loc.M, false, W); gl.uniformMatrix3fv(this.loc.NM, false, normalMat(W)); gl.uniform1f(this.loc.Pc, it.core ? 1 : 0);
      const at = (b, l, sz) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, 0, 0); };
      at(it.p, this.loc.p, 3); at(it.nb, this.loc.n, 3); at(it.c, this.loc.c, 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, it.i); gl.drawElements(gl.TRIANGLES, it.count, it.type, 0);
    }
  }
  resize() {
    const c = this.canvas, d = Math.min(window.devicePixelRatio || 1, this.maxDpr), w = Math.max(1, Math.round(c.clientWidth * d)), h = Math.max(1, Math.round(c.clientHeight * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  }
  draw(pose = {}) {
    const gl = this.gl, m = this.model; if (!m) return;
    this.resize(); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.prog);
    const v = this.view, H = m.height, fov = 0.42, asp = this.canvas.width / this.canvas.height;
    const fitH = H * 0.62 / Math.tan(fov / 2), fitW = H * 0.55 / Math.tan(fov / 2) / Math.min(asp, 1);
    const dist = Math.max(fitH, fitW) / v.zoom, c = [m.center[0], m.center[1] + v.lift, m.center[2]];
    const eye = [c[0] + Math.sin(v.yaw) * Math.cos(v.pitch) * dist, c[1] + Math.sin(v.pitch) * dist, c[2] + Math.cos(v.yaw) * Math.cos(v.pitch) * dist];
    this._frame(eye, c, asp);
    gl.uniform4f(this.loc.Pb, 0, 0, 0, 0);
    gl.uniform1f(this.loc.floorY, (pose[m.name]?.py || 0));
    this._drawItems(this.items, pose, null);
  }
  dispose() { this.unload(); const ext = this.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
}

// Several characters on one stage. Each actor has its own scale (SIZE in characters.js) and a place {x, z, ry, rz, py} in stage units
// (Cegu-sized: 1 unit ≈ 0.57 of Cegu's height). The camera frames a fixed box so nobody jumps when one of them moves.
export class PlushScene extends PlushView {
  constructor(canvas, { frame = { w: 2.7, h: 1.95, cy: 0.92 }, ...o } = {}) { super(canvas, o); this.frame = frame; this.actors = []; }
  add(name, model, { scale = 1 } = {}) {
    // half-width of the soft core (body/head, not arms, ears, tail, legs) and the height of its middle: used for the contact squash
    let r = 0.3, ys = [];
    for (const n of model.nodes) if (!/arm|ear|tail|leg|foot|tag|bow|tuft/.test(n.name)) { const P = n.mesh.pos; for (let i = 0; i < P.length; i += 3) { r = Math.max(r, Math.abs(P[i])); ys.push(P[i + 1]); } }
    const cy = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : model.center[1];
    this.actors.push({ name, model, scale, r, cy, items: this._upload(model) }); this.model = this.model || model; return this;
  }
  clear() { for (const a of this.actors) this._free(a.items); this.actors = []; }
  draw(poses = {}, places = {}) {
    const gl = this.gl; if (!this.actors.length) return;
    this.resize(); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(this.prog);
    const v = this.view, f = this.frame, fov = 0.42, asp = this.canvas.width / this.canvas.height, t = Math.tan(fov / 2);
    const dist = Math.max(f.h * 0.56 / t, f.w * 0.52 / t / asp) / v.zoom, c = [0, f.cy + v.lift, 0];
    const eye = [Math.sin(v.yaw) * Math.cos(v.pitch) * dist, c[1] + Math.sin(v.pitch) * dist, Math.cos(v.yaw) * Math.cos(v.pitch) * dist];
    this._frame(eye, c, asp);
    places = Object.fromEntries(Object.entries(places).map(([k, v]) => [k, { ...v }]));
    const press = this._contact(places);
    for (const k in places) if (places[k].__x != null) places[k].x = places[k].__x;
    for (const a of this.actors) {
      const pl = places[a.name] || {}, pose = poses[a.name] || {}, s = a.scale, pr = press[a.name];
      if (pr) { gl.uniform4f(this.loc.Pp, pr.n[0], 0, pr.n[2], pr.d); gl.uniform4f(this.loc.Pb, pr.c[0], pr.c[1], pr.c[2], pr.k); gl.uniform2f(this.loc.Py, pr.y[0], pr.y[1]); }
      else gl.uniform4f(this.loc.Pb, 0, 0, 0, 0);
      gl.uniform1f(this.loc.floorY, (pl.py || 0) + (pose[a.model.name]?.py || 0) * s);
      this._drawItems(a.items, pose, trs(pl.x || 0, pl.py || 0, pl.z || 0, 0, pl.ry || 0, pl.rz || 0, s, s, s));
    }
  }
  // where two soft cores overlap, a shared plane halfway through the overlap; each one is flattened against it from its own side
  _contact(places) {
    const out = {}, A = this.actors;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j], pa = places[a.name] || {}, pb = places[b.name] || {};
      const ax = pa.x || 0, az = pa.z || 0, bx = pb.x || 0, bz = pb.z || 0;
      let dx = bx - ax, dz = bz - az; const d = Math.hypot(dx, dz) || 1e-6; dx /= d; dz /= d;
      const ra = a.r * a.scale, rb = b.r * b.scale; let over = ra + rb - d;
      if (over <= 0) continue;
      // 1.9: a dent of depth h in a round body of radius r removes h²(3r−h)/(4r³) of its volume. 0.27 r would be 5 %, but a 5 % dent
      // all in one spot reads as a crushed face, so each body is pressed in at most 0.08 r (≈ 0.5 % of its volume, a soft kiss of fabric);
      // closer than that, the stage keeps them apart. Only the soft core (body, head, face) is pressed; arms, ears, tails, the leaf are left alone (eyes and mouths ride on the skin, so they are pressed with it).
      const ha = 0.08 * ra, hb = 0.08 * rb;
      if (over > ha + hb) { const push = (over - ha - hb) / 2; pa.__x = ax - dx * push; pb.__x = bx + dx * push; over = ha + hb; }
      // they only press where both are: from the floor up to the shorter one's top (minus a little for the rounded crown)
      const top = Math.min((pa.py || 0) + a.model.height * a.scale, (pb.py || 0) + b.model.height * b.scale) * 0.92, y = [0.05, top];
      const axx = pa.__x ?? ax, t = ra - over * ha / (ha + hb), px = axx + dx * t, pz = az + dz * t, k = Math.min(0.025, over * 0.2);
      out[a.name] = { n: [dx, 0, dz], d: dx * px + dz * pz, c: [ax, (pa.py || 0) + a.cy * a.scale, az], k, y };
      out[b.name] = { n: [-dx, 0, -dz], d: -(dx * px + dz * pz), c: [bx, (pb.py || 0) + b.cy * b.scale, bz], k, y };
    }
    return out;
  }
  dispose() { this.clear(); super.dispose(); }
}
