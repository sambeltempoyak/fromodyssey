// Gambar yang hidup (sejak 1.29): pulau dan Kemah sebenarnya satu gambar diam, tapi tiap gambar punya peta data kecil (<nama>-d.webp, ditulis
// perendernya): merah = seberapa dekat ke kamera, hijau = air, biru = daun. Dari situ satu shader membuatnya terasa berdalam dan bernapas:
// bagian yang dekat bergeser sedikit lebih jauh mengikuti tetikus (di HP: mengikuti gulungan), daun berayun, air berkilau, cahaya lewat pelan.
//
//   const padam = hidupkan([...elemen .pl-gambar[data-gambar] yang berisi <img>], { tampak: el => boolean });   padam();
//
// Satu konteks WebGL untuk semuanya; hasilnya disalin ke kanvas 2D di tiap gambar, jadi tetap menempel saat halaman digulung.
// Kalau WebGL tidak ada, gerak dikurangi, atau penghemat data menyala: gambarnya tetap tampil biasa. Berhenti saat tab tersembunyi
// dan sesudah 45 detik tanpa sentuhan.
//
// Ketajaman (1.29.2): lebar asli berkas dibaca dari salinan tanpa srcset. Pada <img srcset sizes>, naturalWidth sudah dibagi kepadatannya
// (di HP cuma 240), jadi jangan dipakai untuk ukuran kanvas. Kanvas mengikuti piksel layar sampai TAJAM[0] kali, dan turun sendiri kalau HP-nya kewalahan.
import { kurangiGerak } from './badan.js';

const VS = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;u.y=1.-u.y;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D g,d;uniform vec2 geser;uniform float t,rasio;
void main(){
  vec2 q=u;
  for(int i=0;i<3;i++)q=u-(texture2D(d,q).r-.45)*geser;                              // yang dekat bergeser lebih jauh
  vec3 m=texture2D(d,q).rgb;
  float a=q.x*15.+q.y*9.;
  q+=m.b*vec2(sin(t*1.25+a)*.0016+sin(t*2.3+a*2.7)*.0007,cos(t*1.05+a*1.4)*.0009);     // daun
  q+=m.g*vec2(sin(t*1.7+q.y*70.),cos(t*1.4+q.x*64.))*.0011;                            // riak
  vec4 c=texture2D(g,q);
  vec2 w=vec2(q.x,q.y*rasio)*34.;
  float k=sin(w.x+t*.9+1.6*sin(w.y*.7-t*.6))*sin(w.y*1.3-t*.7+1.4*sin(w.x*.6+t*.5));
  c.rgb+=c.a*smoothstep(.35,.8,m.g)*vec3(.55,.95,.9)*(pow(max(k,0.),5.)*.62+k*.030);   // kilau air
  float s=q.x+q.y*.55-fract(t/15.)*3.4+.7,sapu=exp(-s*s*16.);
  c.rgb*=1.+sapu*(.10+.16*m.b);                                                        // cahaya matahari yang lewat
  gl_FragColor=c;
}`;
const JEDA = 1000 / 24, DIAM = 45e3, TAJAM = [2.7, 1.8, 1.2], GESER = .0135;      // GESER: bagian lebar gambar, paling jauh, untuk benda paling depan

let inti = null;       // { gl, kanvas, program } dipakai bersama selama aplikasi terbuka
let mutu = 0;          // tingkat TAJAM yang dipakai; diingat sampai aplikasi ditutup
function siapkanInti() {
  if (inti) return inti;
  const kanvas = document.createElement('canvas'), gl = kanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [j, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(j); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); gl.deleteShader(x); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(pr); const L = n => gl.getUniformLocation(pr, n); gl.uniform1i(L('g'), 0); gl.uniform1i(L('d'), 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  kanvas.addEventListener('webglcontextlost', () => { inti = null; });
  return inti = { gl, kanvas, u: { geser: L('geser'), t: L('t'), rasio: L('rasio') } };
}
function tekstur(gl, im) {
  const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return x;
}
const muat = src => new Promise((ya, tidak) => { const im = new Image(); im.onload = () => ya(im); im.onerror = tidak; im.src = src; });

export function hidupkan(els, { tampak = () => true } = {}) {
  const diam = () => {};
  if (!els.length || kurangiGerak() || navigator.connection?.saveData) return diam;
  const I = siapkanInti(); if (!I) return diam;
  const { gl } = I; let raf = 0, lalu = 0, sentuhan = performance.now(), habis = false, tx = 0, ty = 0, x = 0, y = 0, lambat = 0; const jam = Math.random() * 40;
  const G = els.map(el => ({ el, img: el.querySelector('img'), kelihatan: false, siap: 0 }));

  async function siapkan(o) {
    o.siap = 1;
    try {
      await o.img.decode();
      const [g, d] = await Promise.all([o.img.currentSrc || o.img.src, new URL(`../assets/dunia/${o.el.dataset.gambar === 'kemah' ? '' : 'pulau/'}${o.el.dataset.gambar}-d.webp`, import.meta.url).href].map(muat));
      if (habis || gl.isContextLost()) return;
      o.lebar = g.naturalWidth; o.t1 = tekstur(gl, g); o.t2 = tekstur(gl, d); o.k = document.createElement('canvas'); o.k.setAttribute('aria-hidden', 'true'); o.c = o.k.getContext('2d');
      o.siap = 2; bangun();
    } catch (e) { o.siap = 3; }      // gambarnya tetap tampil sebagai gambar biasa
  }
  function gambar(o, waktu) {
    const w0 = o.el.offsetWidth, h0 = o.el.offsetHeight; if (!w0) return;
    const s = Math.min(devicePixelRatio || 1, TAJAM[mutu], o.lebar / w0), w = Math.round(w0 * s), h = Math.round(h0 * s), r = o.el.getBoundingClientRect();
    if (o.k.width !== w || o.k.height !== h) { o.k.width = w; o.k.height = h; }
    if (I.kanvas.width < w || I.kanvas.height < h) { I.kanvas.width = Math.max(I.kanvas.width, w); I.kanvas.height = Math.max(I.kanvas.height, h); }
    const gx = jepit(x + (r.left + r.width / 2 - innerWidth / 2) / innerWidth * 1.3), gy = jepit(y + (r.top + r.height / 2 - innerHeight / 2) / innerHeight * .9);
    gl.viewport(0, I.kanvas.height - h, w, h); gl.scissor(0, I.kanvas.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.t2);
    gl.uniform2f(I.u.geser, -gx * GESER, -gy * GESER * .6 * w0 / h0); gl.uniform1f(I.u.t, waktu); gl.uniform1f(I.u.rasio, h0 / w0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    o.c.clearRect(0, 0, w, h); o.c.drawImage(I.kanvas, 0, 0, w, h, 0, 0, w, h);
    if (!o.k.isConnected) { o.img.after(o.k); o.img.style.opacity = 0; }
  }
  const jepit = v => Math.max(-1, Math.min(1, v));
  function putar(now) {
    raf = 0; if (habis || document.hidden || now - sentuhan > DIAM) return;
    if (gl.isContextLost()) { padam(); return; }
    if (now - lalu >= JEDA - 2) {
      const dt = Math.min(.1, (now - lalu) / 1000), k = 1 - Math.exp(-dt * 4); lalu = now; x += (tx - x) * k; y += (ty - y) * k;
      let n = 0; for (const o of G) { if (!o.kelihatan || !tampak(o.el)) continue; if (o.siap === 0) siapkan(o); else if (o.siap === 2) { gambar(o, jam + now / 1000); n++; } }
      if (n && dt < .1) { lambat = lambat * .95 + (dt * 1000 > JEDA * 1.7 ? .05 : 0); if (lambat > .55 && mutu < TAJAM.length - 1) { mutu++; lambat = 0; } }      // lebih dari separuh bingkai terlambat
    }
    raf = requestAnimationFrame(putar);
  }
  function bangun() { if (!raf && !habis) raf = requestAnimationFrame(putar); }
  const hidup = e => { sentuhan = performance.now(); if (e && e.type === 'pointermove' && e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } bangun(); };
  const io = new IntersectionObserver(L => { for (const l of L) { const o = G.find(z => z.el === l.target); o.kelihatan = l.isIntersecting; } bangun(); }, { rootMargin: '120px' });
  G.forEach(o => io.observe(o.el));
  const acara = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll']; acara.forEach(n => addEventListener(n, hidup, { passive: true, capture: n === 'scroll' })); document.addEventListener('visibilitychange', hidup);

  function padam() {
    if (habis) return; habis = true; cancelAnimationFrame(raf); io.disconnect(); acara.forEach(n => removeEventListener(n, hidup, { capture: n === 'scroll' })); document.removeEventListener('visibilitychange', hidup);
    for (const o of G) { if (o.t1) { gl.deleteTexture(o.t1); gl.deleteTexture(o.t2); } if (o.k) { o.k.remove(); o.img.style.opacity = ''; } }
  }
  bangun(); return padam;
}
