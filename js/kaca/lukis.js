// Pelukis rumah kaca dan akuarium di #/koleksi (sejak 1.37): satu kanvas WebGL untuk kedua ruang. Berkas ini tidak tahu apa-apa soal koleksinya;
// yang menyusun adegan js/kaca/rumah.js dan js/kaca/air.js.
//
// Semua gerak dihitung kartu grafis dari satu jam, jadi JavaScript hanya menyebutkan apa dan di mana:
//   daun    bergoyang dari pangkalnya (TUMBUH), yang menggantung berayun dari kaitnya (GANTUNG)
//   ikan    ekornya mengibas menjauhi dan mendekati mata, bukan meliuk seperti ular, dan sisiknya menggelap terang mengikuti kibasannya (IKAN)
//   cahaya  satu tekstur 256 x 256 yang dihitung sekali (tenun()): merah = jaring cahaya di air, hijau = bercak matahari di sela daun, biru = derau
//           halus untuk berkas sinar. Dua salinannya digeser berlainan arah; itulah kaustiknya
//
//   const L = pelukis(kanvas)                 null = tanpa WebGL
//   L.ukur(w, h, s)                           ukuran layar dalam px css, dan kerapatan pikselnya
//   L.mulai(jam)                              satu bingkai baru
//   L.petak(y0, y1)                           membatasi gambar ke antara dua garis mendatar
//   L.bidang(nama, isi)                       latar atau lapisan cahaya sepenuh petaknya ('langit', 'berkas', 'air', 'permukaan')
//   L.adegan({ cahaya, geser, skala, lampu }) cahaya bergerak yang jatuh di semua benda sesudahnya
//   L.benda(tekstur, potongan, x, y, isi)     satu gambar; potongan = [x, y, lebar, tinggi, asal-x, asal-y, px per satuan]
//   L.tekstur(sumber) · L.hapus(tekstur) · L.hancur()

export const DIAM = 0, TUMBUH = 1, GANTUNG = 2, IKAN = 3;

const PRESISI = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
const VS_BENDA = `precision highp float;attribute vec2 a;uniform vec2 L;uniform vec4 K,P,U,G;uniform float F,t;varying vec2 v,q;varying float b;
void main(){
  vec2 d=(a-P.xy)*K.zw;b=1.;                                    // K: letak dan ukuran; P: pangkalnya di gambar (0..1), putaran, cermin; G: jenis, kuat, fase, laju
  if(G.x>2.5){
    float e=clamp((.66-a.x)/.66,0.,1.),h=G.y*e*sin(G.w-e*2.4);  // e: 0 di badan depan, 1 di ujung ekor; h: sudut ekornya terhadap bidang gambar
    d.x+=K.z*.60*e*(1.-cos(h));d.y*=1.+.20*sin(h);b=1.+.30*sin(h);
    float m=abs(P.w);d.y*=1.+.26*(1.-m)*(a.x-.45)*G.z;b*=.74+.26*m;
  }else if(G.x>.5){
    float s=G.x>1.5?max(a.y-P.y,0.)/max(1.-P.y,.01):max(P.y-a.y,0.)/max(P.y,.01);
    float w=sin(t*G.w+G.z-s*F)+.42*sin(t*G.w*2.17+G.z*1.7-s*F*1.4);
    d.x+=G.y*((G.x>1.5?s:s*sqrt(s))*w+.30*s*sin(t*G.w*3.1+a.x*9.+a.y*6.+G.z));d.y+=G.y*.22*s*sin(t*G.w*2.6+a.x*11.+G.z*2.);
  }
  d.x*=P.w;float c=cos(P.z),s2=sin(P.z);d=vec2(d.x*c-d.y*s2,d.x*s2+d.y*c);
  q=K.xy+d;v=U.xy+a*U.zw;gl_Position=vec4(q.x/L.x*2.-1.,1.-q.y/L.y*2.,0.,1.);
}`;
const FS_BENDA = PRESISI + `varying vec2 v,q;varying float b;uniform sampler2D g,n;uniform vec4 W,C,A,H;uniform float t;
void main(){
  vec4 x=texture2D(g,v);vec2 w=vec2(q.x+A.y,q.y)*A.z;float k;
  if(A.x<.5){k=min(texture2D(n,w+vec2(t*.011,t*.017)).r,texture2D(n,w*1.31+vec2(-t*.015,t*.009)+.37).r);k*=(.25+k*1.5)*smoothstep(.22,.74,texture2D(n,w*.41+vec2(t*.008,-t*.006)).b)*1.5;}
  else k=texture2D(n,w+vec2(sin(t*.23),cos(t*.19))*.018).g*(.62+.38*texture2D(n,w*.6+vec2(t*.021,0.)).b*1.6);
  vec3 r=x.rgb*b*(C.x+C.y*k);
  if(H.w>0.){vec2 e=vec2(mod(q.x-H.x+H.y*.5,H.y)-H.y*.5,(q.y-H.z)*1.05);r+=x.rgb*b*vec3(1.75,1.02,.42)*H.w*exp(-dot(e,e)/(A.w*A.w));}      // lentera, berjarak tetap
  gl_FragColor=vec4(mix(r,W.rgb*x.a,W.a),x.a)*C.z;
}`;
const VS_BIDANG = 'precision highp float;attribute vec2 a;uniform vec2 L;varying vec2 q;void main(){q=a*L;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}';
const KEPALA = PRESISI + 'varying vec2 q;uniform sampler2D n;uniform float t;uniform vec2 L,Y;uniform vec4 z0,z1,z2,z3,z4,z5,z6,z7,z8,z9;float N(vec2 p){return texture2D(n,p).b;}\n';
const BIDANG = {
  // langit dan hutan jauh di luar rumah kaca. z0..z2 = warna atas, tengah, bawah; z3 = matahari atau bulan (x, y, jari-jari, kuat), z4 = warnanya
  langit: `void main(){float y=(q.y-Y.x)/(Y.y-Y.x);vec3 r=mix(z0.rgb,z1.rgb,smoothstep(0.,.55,y));r=mix(r,z2.rgb,smoothstep(.45,1.,y));
  float w=N(vec2(q.x+z0.w,q.y*1.6)*.0012+vec2(t*.0022,0.));r+=(w-.45)*.16*(1.-y);
  vec2 e=(q-z3.xy)/z3.z;float d=dot(e,e);r+=z4.rgb*z3.w*(exp(-d*2.2)*.55+exp(-d*26.)*.7);gl_FragColor=vec4(r,1.);}`,
  // berkas matahari lewat kaca. z0 = titik asal (x, y), miring, kuat; z1 = warna, geser dunia
  berkas: `void main(){float y=(q.y-Y.x)/(Y.y-Y.x),s=(q.x+z1.w-(q.y-z0.y)*z0.z)*.00150;float k=N(vec2(s+t*.0016,.31))*N(vec2(s*2.3-t*.0027,.77));
  k=smoothstep(.17,.52,k)*smoothstep(0.,.10,y+.06)*(1.-smoothstep(.55,1.,y));float d=.75+.5*N(vec2(q.x+z1.w,q.y+t*7.)*.0044);gl_FragColor=vec4(z1.rgb*k*z0.w*d,0.);}`,
  // airnya: tiga kolom tiga warna (kiri z0..z2, tengah z3..z5, kanan z6..z8; tiap kolom atas, tengah, dasar), berkas cahaya, dan jaring cahaya samar
  // di kejauhan. z9 = warna sinar, geser dunia
  air: `vec3 K(vec3 a,vec3 b,vec3 c,float u){return u<.5?mix(a,b,smoothstep(0.,.5,u)):mix(b,c,smoothstep(.5,1.,u));}
  void main(){float y=(q.y-Y.x)/(Y.y-Y.x),u=q.x/L.x;vec3 A=K(z0.rgb,z3.rgb,z6.rgb,u),B=K(z1.rgb,z4.rgb,z7.rgb,u),C=K(z2.rgb,z5.rgb,z8.rgb,u);
  vec3 r=mix(A,B,smoothstep(0.,.46,y));r=mix(r,C,smoothstep(.38,1.,y));float s=(q.x+z9.w*.72+(q.y-Y.x)*.42)*.00165;
  float k=N(vec2(s+t*.0031,.21))*N(vec2(s*2.1-t*.0047,.63));k=smoothstep(.17,.56,k)*pow(1.-y,1.15);r+=(z9.rgb-r*.55)*k*.50;
  vec2 w=vec2(q.x+z9.w*.72,(q.y-Y.x)*2.1)*.0032;float c=min(texture2D(n,w+vec2(t*.008,t*.012)).r,texture2D(n,w*1.27-vec2(t*.010,t*.007)+.4).r);r+=z9.rgb*c*c*.13*smoothstep(.95,.15,y)*smoothstep(.25,.7,N(w*.5+vec2(t*.006,0.)));
  gl_FragColor=vec4(r,1.);}`,
  // yang paling depan di akuarium: muka air dilihat dari samping, lalu kacanya (dua pantulan miring, tepi yang menggelap). z0 = warna kilau, geser dunia
  permukaan: `void main(){float y=q.y-Y.x,x=q.x+z0.w,h=Y.y-Y.x,u=q.x/L.x;float g=5.+2.2*sin(x*.021+t*1.1)+1.4*sin(x*.047-t*1.7);
  float garis=exp(-(y-g)*(y-g)*.22),bawah=smoothstep(54.,0.,y-g)*step(g,y);vec2 w=vec2(x,y*5.)*.0030;float c=min(texture2D(n,w+vec2(t*.020,t*.013)).r,texture2D(n,w*1.4-vec2(t*.016,-t*.011)+.2).r);
  float k=garis*.62+bawah*(.05+c*c*.62),p=(q.x*.966+y*.259)/(L.x*.966+h*.259);float pantul=.12*(1.-smoothstep(.060,.063,p))+.065*smoothstep(.084,.087,p)*(1.-smoothstep(.110,.113,p));
  float tepi=.36*(smoothstep(.055,0.,u)+smoothstep(.945,1.,u))+.40*smoothstep(h-40.,h,y);gl_FragColor=vec4(z0.rgb*k+vec3(pantul)+vec3(.008,.09,.15)*tepi,pantul+tepi);}`,
};

/** Tekstur cahaya: tiap sisinya menyambung. Tiga pola di tiga saluran. */
function tenun(n = 256) {
  const px = new Uint8Array(n * n * 4), acak = (x, y, s) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647 | 0, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const titik = (g, s) => Array.from({ length: g * g }, (_, i) => [acak(i % g, i / g | 0, s), acak(i % g, i / g | 0, s + 9), acak(i % g, i / g | 0, s + 17)]);
  const sel = (P, g, x, y) => { const X = x * g, Y = y * g, a = X | 0, b = Y | 0; let d1 = 9, d2 = 9, w = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[(b + j + g) % g * g + (a + i + g) % g], dx = a + i + p[0] - X, dy = b + j + p[1] - Y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; w = p[2]; } else if (d < d2) d2 = d; } return [Math.sqrt(d1), Math.sqrt(d2), w]; };
  const kisi = {}, halus = (g, s, x, y) => { const P = kisi[g + '.' + s] ||= Array.from({ length: g * g }, (_, i) => acak(i % g, i / g | 0, s)), X = x * g, Y = y * g, a = X | 0, b = Y | 0, f = t => t * t * (3 - 2 * t), u = f(X - a), v = f(Y - b), q = (i, j) => P[(b + j) % g * g + (a + i) % g]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
  const A = titik(6, 3), B = titik(9, 5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, b = .55 * halus(5, 1, u, v) + .30 * halus(11, 2, u, v) + .15 * halus(23, 4, u, v), gx = (u + .035 * halus(4, 6, u, v)) % 1, gy = (v + .035 * halus(4, 7, u, v)) % 1;
    const [a1, a2] = sel(A, 6, gx, gy), [c1, , w] = sel(B, 9, gx, gy), jaring = Math.max(0, 1 - (a2 - a1) * 2.1), bercak = Math.max(0, Math.min(1, (.30 + .34 * w - c1) * 4.2)) * (w > .28 ? 1 : .25), i = (y * n + x) * 4;
    px[i] = 255 * Math.min(1, jaring ** 2.6 * 1.05 + .06); px[i + 1] = 255 * bercak; px[i + 2] = 255 * Math.max(0, Math.min(1, (b - .5) * 1.9 + .5)); px[i + 3] = 255;
  }
  return px;
}

export function pelukis(kanvas) {
  const opsi = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' }, gl = kanvas.getContext('webgl2', opsi) || kanvas.getContext('webgl', opsi);
  if (!gl) return null;
  const rakit = (vs, fs, nama) => {
    const p = gl.createProgram(); for (const [j, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(j); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); gl.deleteShader(x); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('kaca: ' + nama + ' ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } gl.useProgram(p); if (u.g) gl.uniform1i(u.g, 0); if (u.n) gl.uniform1i(u.n, 1); return { p, u };
  };
  let B, bidang;
  try { B = rakit(VS_BENDA, FS_BENDA, 'benda'); bidang = Object.fromEntries(Object.entries(BIDANG).map(([k, s]) => [k, rakit(VS_BIDANG, KEPALA + s, k)])); } catch (e) { console.warn(e); return null; }

  // kisi 12 x 5 untuk yang melentur, dan satu kotak (empat sudutnya) untuk yang diam: titik yang sama, daftar segitiganya berbeda
  const NX = 12, NY = 5, titik = new Float32Array((NX + 1) * (NY + 1) * 2), id = (x, y) => y * (NX + 1) + x, segi = [id(0, 0), id(NX, 0), id(0, NY), id(0, NY), id(NX, 0), id(NX, NY)];
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { titik[id(x, y) * 2] = x / NX; titik[id(x, y) * 2 + 1] = y / NY; }
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) segi.push(id(x, y), id(x + 1, y), id(x, y + 1), id(x, y + 1), id(x + 1, y), id(x + 1, y + 1));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, titik, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(segi), gl.STATIC_DRAW);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);

  const atur = (ulang) => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, ulang], [gl.TEXTURE_WRAP_T, ulang], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const cahaya = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cahaya); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, tenun()); atur(gl.REPEAT); gl.activeTexture(gl.TEXTURE0);

  let W = 1, H = 1, s = 1, jam = 0, petak = [0, 1], pakai = null, terpasang = null, S = { cahaya: 0, geser: 0, skala: .004, lampu: null };
  const program = X => { if (pakai !== X) { gl.useProgram(X.p); pakai = X; if (X.u.L) gl.uniform2f(X.u.L, W, H); gl.uniform1f(X.u.t, jam); return true; } return false; };
  const L = {
    gl, get mati() { return gl.isContextLost(); },
    ukur(w, h, rapat) { W = w; H = h; s = rapat; const kw = Math.round(w * s), kh = Math.round(h * s); if (kanvas.width !== kw || kanvas.height !== kh) { kanvas.width = kw; kanvas.height = kh; } gl.viewport(0, 0, kw, kh); pakai = null; },
    mulai(t) { jam = t; pakai = null; terpasang = null; },
    petak(y0, y1) { petak = [y0, y1]; const a = Math.round((H - y1) * s), b = Math.round((H - y0) * s); gl.scissor(0, Math.max(0, a), kanvas.width, Math.max(0, b - Math.max(0, a))); },
    bidang(nama, isi) {
      const X = bidang[nama]; program(X); gl.uniform2f(X.u.Y, petak[0], petak[1]); for (const k in isi) if (X.u[k]) gl.uniform4f(X.u[k], isi[k][0], isi[k][1], isi[k][2], isi[k][3] || 0);
      if (nama === 'berkas') gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); if (nama === 'berkas') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);      // sinar menerangi yang gelap; yang sudah terang tidak menjadi silau
    },
    adegan(x) { S = { cahaya: 0, geser: 0, skala: .004, lampu: null, ...x }; pakai = null; },
    /** o: { s: px css per satuan, sx, sy: pengali, putar, cermin, jenis, kuat, fase, laju, rambat, terang, kilau, alfa, kabut: [r, g, b, banyak], ukuran: [w, h] menggantikan s, pangkal: [x, y] menggantikan asal potongannya } */
    benda(tx, P, x, y, o = {}) {
      if (!tx) return; const X = B, u = X.u;
      if (program(X)) { const l = S.lampu; gl.uniform4f(u.A, S.cahaya, S.geser, S.skala, l ? l.jari : 1); gl.uniform4f(u.H, l ? l.x : 0, l ? l.jarak : 1, l ? l.y : 0, l ? l.kuat : 0); }
      if (terpasang !== tx) { gl.bindTexture(gl.TEXTURE_2D, tx.t); terpasang = tx; }
      const k = (o.s || 1) / P[6], w = o.ukuran ? o.ukuran[0] : P[2] * k * (o.sx || 1), h = o.ukuran ? o.ukuran[1] : P[3] * k * (o.sy || 1), px = o.pangkal ? o.pangkal[0] : P[4] / P[2], py = o.pangkal ? o.pangkal[1] : P[5] / P[3], j = o.jenis || 0, f = o.kabut;
      gl.uniform4f(u.K, x, y, w, h); gl.uniform4f(u.P, px, py, o.putar || 0, o.cermin === undefined ? 1 : o.cermin); gl.uniform4f(u.U, P[0] / tx.w, P[1] / tx.h, P[2] / tx.w, P[3] / tx.h);
      gl.uniform4f(u.G, j, o.kuat || 0, o.fase || 0, o.laju || 0); gl.uniform1f(u.F, o.rambat || 0); gl.uniform4f(u.C, o.terang === undefined ? 1 : o.terang, o.kilau || 0, o.alfa === undefined ? 1 : o.alfa, 0);
      if (f) gl.uniform4f(u.W, f[0], f[1], f[2], f[3]); else gl.uniform4f(u.W, 0, 0, 0, 0);
      if (j) gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 12); else gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    },
    /**
     * sumber: ImageBitmap, <img>, atau <canvas>. Alfanya dikalikan di sini, kecuali bitmap yang sudah dikalikan perambannya. Yang besar dikirim sepotong demi sepotong:
     * sekali kirim 5 MB membuat peramban menyiapkan penyangga 16 MB yang tidak dilepasnya lagi.
     */
    tekstur(sumber, w = sumber.naturalWidth || sumber.width, h = sumber.naturalHeight || sumber.height) {
      const t = gl.createTexture(), dua = gl.UNPACK_SKIP_ROWS && w * h > 3e5, n = Math.max(16, Math.floor(6.4e4 / w)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); terpasang = null; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (!dua) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sumber);
      else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (let y = 0; y < h; y += n) { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, Math.min(n, h - y), gl.RGBA, gl.UNSIGNED_BYTE, sumber); } gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      }
      atur(gl.CLAMP_TO_EDGE); return { t, w, h };
    },
    hapus(tx) { if (tx && tx.t) { gl.deleteTexture(tx.t); tx.t = null; if (terpasang === tx) terpasang = null; } },
    /** Kembalikan semuanya ke kartu grafis sekarang juga, jangan menunggu pembersih ingatan. */
    hancur() { kanvas.width = kanvas.height = 1; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
  return L;
}
