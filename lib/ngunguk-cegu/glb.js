// glb.js — load the high-quality, photo-matched models (plushgen GLB, uncompressed) into the same model shape that
// buildGraph() returns, so gl.js draws them and rig.js animates them with no three.js at all.
//
//   const model = await loadGLB('hq/ngunguk.glb');   // { name, nodes:[{name,parent,pivot,hidden,mesh}], tris, height, center }
//
// The GLB has one node per moving part; node translations are the joint pivots (relative to the parent),
// vertices are relative to their own node. Colours are stored linear (glTF); gl.js expects sRGB, so they are converted.
// Material "gloss" (eyes, noses, tag) becomes the gloss channel (alpha) of the vertex colour.

export async function loadGLB(src) {
  const buf = src instanceof ArrayBuffer ? src : await (await fetch(src)).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('bukan GLB');
  const jlen = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jlen)));
  const binOff = 20 + jlen + 8;
  const view = acc => {
    const a = J.accessors[acc], bv = J.bufferViews[a.bufferView], off = binOff + (bv.byteOffset || 0) + (a.byteOffset || 0);
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], n = a.count * comps;
    const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    if (bv.byteStride && bv.byteStride !== comps * T.BYTES_PER_ELEMENT) throw new Error('GLB berselang (stride) belum didukung');
    return new T(buf.slice(off, off + n * T.BYTES_PER_ELEMENT));
  };
  const gloss = (J.materials || []).map(m => (m.name === 'gloss' ? 0.8 : 0));
  const parentOf = {}; J.nodes.forEach((n, i) => (n.children || []).forEach(c => { parentOf[c] = i; }));
  const world = i => { const n = J.nodes[i], t = n.translation || [0, 0, 0], p = parentOf[i] == null ? [0, 0, 0] : world(parentOf[i]); return [p[0] + t[0], p[1] + t[1], p[2] + t[2]]; };
  const lin2s = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  let tris = 0, lo = [9, 9, 9], hi = [-9, -9, -9];
  const nodes = J.nodes.map((n, i) => {
    const pv = world(i), pos = [], nrm = [], col = [], idx = [];
    const hidden = !!(n.scale && n.scale[0] < 0.01);
    if (n.mesh != null) for (const pr of J.meshes[n.mesh].primitives) {
      const P = view(pr.attributes.POSITION), N = view(pr.attributes.NORMAL), C = pr.attributes.COLOR_0 != null ? view(pr.attributes.COLOR_0) : null;
      const I = view(pr.indices), base = pos.length / 3, g = gloss[pr.material] || 0, cn = C ? C.length / (P.length / 3) : 0, norm = C instanceof Uint8Array ? 255 : 1;
      for (let k = 0; k < P.length / 3; k++) {
        const x = P[k * 3] + pv[0], y = P[k * 3 + 1] + pv[1], z = P[k * 3 + 2] + pv[2];
        pos.push(x, y, z); nrm.push(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]);
        if (!hidden) { lo = [Math.min(lo[0], x), Math.min(lo[1], y), Math.min(lo[2], z)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y), Math.max(hi[2], z)]; }
        col.push(...(C ? [0, 1, 2].map(c => lin2s(C[k * cn + c] / norm)) : [0.6, 0.6, 0.6]), g);
      }
      for (const v of I) idx.push(v + base);
    }
    tris += idx.length / 3;
    return { name: n.name, parent: parentOf[i] == null ? null : J.nodes[parentOf[i]].name, pivot: pv, hidden,
      mesh: { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col), idx: (pos.length / 3 > 65535 ? Uint32Array : Uint16Array).from(idx) } };
  });
  return { name: J.nodes[0].name, nodes, tris, bytes: buf.byteLength, height: hi[1] - lo[1], center: [0, (lo[1] + hi[1]) / 2, 0], source: 'glb' };
}
