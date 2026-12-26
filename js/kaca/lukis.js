// Pelukis rumah kaca dan akuarium di #/koleksi (sejak 1.37, rupa lukis sejak 1.41): satu kanvas WebGL untuk kedua ruang. Berkas ini tidak tahu
// apa-apa soal koleksinya; yang menyusun adegan js/kaca/rumah.js dan js/kaca/air.js.
//
// Latarnya (dinding, air, pasir) dihitung kartu grafis, tanpa gambar: tidak makan ingatan dan halus di layar mana pun. Yang digambar tangan hanya benda
// di depannya. Aturan rupanya: yang harus dilihat (buah, ikan) paling terang dan paling jenuh; latarnya lebih gelap, lebih pudar, dan buram; satu arah
// cahaya, dari kiri atas. Gerak dihitung dari satu jam, jadi JavaScript hanya menyebutkan apa dan di mana:
//   daun    bergoyang dari pangkalnya (TUMBUH)
//   ikan    ekornya mengibas menjauhi dan mendekati mata, bukan meliuk seperti ular (IKAN)
//   cahaya  berkas lebar yang hampir diam, dan jaring cahaya samar di pasir saja: satu tekstur 256 x 256 yang dihitung sekali (tenun()),
//           dua salinannya digeser berlainan arah
//
//   const L = pelukis(kanvas)                 null = tanpa WebGL
//   L.ukur(w, h, s)                           ukuran layar dalam px css, dan kerapatan pikselnya
//   L.mulai(jam)                              satu bingkai baru
//   L.petak(y0, y1)                           membatasi gambar ke antara dua garis mendatar
//   L.bidang(nama, isi)                       latar atau lapisan cahaya sepenuh petaknya (BIDANG di bawah)
//   L.benda(tekstur, potongan, x, y, isi)     satu gambar; potongan = [x, y, lebar, tinggi, asal-x, asal-y, px per satuan]
//   L.tulis(tekstur, x, y, alfa)             tulisan yang dibuat serapat kanvasnya, dipaskan ke pikselnya
//   L.tekstur(sumber) · L.lembaran(w, h, …) + L.tempel(tekstur, sumber, y) · L.hapus(tekstur) · L.hancur()

export const DIAM = 0, TUMBUH = 1, IKAN = 2;

/** Cahaya yang baru, gerak dan ukurannya sama dengan di kedua permainannya (js/mata-jitu/baru.js: sinari()). C = { aura, sinar } tekstur dari cahaya(); r = jari-jarinya;
 *  baru = bersinar terang (menunggu ditangkap), selain itu lingkaran lembut (yang paling akhir tertangkap). */
export function sinari(L, C, x, y, r, t, baru, alfa = 1) {
  if (!C || alfa <= .01) return; const n = 1 + (baru ? .07 : .04) * Math.sin(t * (baru ? 3.1 : 1.9)), satu = (tx, l, putar, a) => L.benda(tx, [0, 0, tx.w, tx.h, 0, 0, 1], x, y, { ukuran: [l * n, l * n], pangkal: [.5, .5], putar, alfa: alfa * a });
  if (baru) { satu(C.sinar, r * 3.24, t * .42, 1); satu(C.sinar, r * 2.62, .22 - t * .27, .75); } satu(C.aura, r * (baru ? 2 : 2.7), 0, baru ? 1 : .92);
}

const PRESISI = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
const VS_BENDA = `precision highp float;attribute vec2 a;uniform vec2 L;uniform vec4 K,P,U,G;uniform float F,t;varying vec2 v;varying float b;
void main(){
  vec2 d=(a-P.xy)*K.zw;b=1.;                                    // K: letak dan ukuran; P: pangkalnya di gambar (0..1), putaran, cermin; G: jenis, kuat, fase, laju
  if(G.x>1.5){
    float e=clamp((.66-a.x)/.66,0.,1.),h=G.y*e*sin(G.w-e*2.4);  // e: 0 di badan depan, 1 di ujung ekor; h: sudut ekornya terhadap bidang gambar
    d.x+=K.z*.60*e*(1.-cos(h));d.y*=1.+.20*sin(h);b=1.+.20*sin(h);
    float m=abs(P.w);d.y*=1.+.26*(1.-m)*(a.x-.45)*G.z;b*=.80+.20*m;
  }else if(G.x>.5){
    float s=max(P.y-a.y,0.)/max(P.y,.01),w=sin(t*G.w+G.z-s*F)+.42*sin(t*G.w*2.17+G.z*1.7-s*F*1.4);
    d.x+=G.y*(s*sqrt(s)*w+.30*s*sin(t*G.w*3.1+a.x*9.+a.y*6.+G.z));d.y+=G.y*.22*s*sin(t*G.w*2.6+a.x*11.+G.z*2.);
  }
  d.x*=P.w;float c=cos(P.z),s2=sin(P.z);d=vec2(d.x*c-d.y*s2,d.x*s2+d.y*c);
  vec2 q=K.xy+d;v=U.xy+a*U.zw;gl_Position=vec4(q.x/L.x*2.-1.,1.-q.y/L.y*2.,0.,1.);
}`;
const FS_BENDA = PRESISI + 'varying vec2 v;varying float b;uniform sampler2D g;uniform vec4 W,C;void main(){vec4 x=texture2D(g,v);gl_FragColor=vec4(mix(x.rgb*b*C.rgb,W.rgb*x.a,W.a),x.a)*C.a;}';
const VS_BIDANG = 'precision highp float;attribute vec2 a;uniform vec2 L;varying vec2 q;void main(){q=a*L;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}';
const KEPALA = PRESISI + `varying vec2 q;uniform sampler2D n;uniform float t;uniform vec2 L,Y;uniform vec4 z0,z1,z2,z3,z4,z5,z6,z7,z8,z9;vec4 o;
void lapis(vec3 c,float a){o=vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a));}
float tepi(float d,float l,float k){return 1.-smoothstep(l-k,l+k,abs(d));}
vec3 tiga(vec3 a,vec3 b,vec3 c,float u){return u<.5?mix(a,b,smoothstep(0.,.5,u)):mix(b,c,smoothstep(.5,1.,u));}
vec3 halus(vec3 c){return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}      // tanpa ini warna gelap yang membaur tampak bergaris
`;
const BIDANG = {
  // dinding rumah kaca, jauh dan kabur. z0..z2 = warna atas, tengah, bawah
  dinding: `void main(){float y=(q.y-Y.x)/(Y.y-Y.x);gl_FragColor=vec4(halus(mix(mix(z0.rgb,z1.rgb,clamp(y/.55,0.,1.)),z2.rgb,clamp((y-.55)/.45,0.,1.))),1.);}`,
  // cahaya dan kusen di depan pepohonannya. z0 = warna cahaya, kuat; z1 = warna kusen, kuat; z2 = geser, lebar satu ruas, letak palang, kuat berkas;
  // z3 = pusat cahaya (x, y), jari-jari; z4 = warna gelap, kuat di atas; z5 = gelap atasnya penuh sampai mana (di belakang judulnya), habis di mana, gelap bawah mulai mana, kuatnya
  kusen: `float berkas(float a,float b,float c,float d,float y){float w=.05+.03*y,g=.015*sin(t*.07+a*9.),l=mix(a,c,y)+g,r=mix(b,d,y)+g,x=q.x/L.x;return smoothstep(l-w,l+w,x)*(1.-smoothstep(r-w,r+w,x))*(.86+.14*sin(t*.19+a*20.));}
  void main(){o=vec4(0.);float y=(q.y-Y.x)/(Y.y-Y.x),b=z2.y,x=q.x+z2.x,m=mod(x,b),u=m/b,k=mod(x,b/3.);lapis(z0.rgb,z0.w*pow(max(0.,1.-length(q-z3.xy)/z3.z),2.));
  float e=max(tepi(min(m,b-m),5.,1.5),tepi(min(k,b/3.-k),1.6,1.3)*step(z2.z,q.y)),s=.68*(1.-2.*u);e=max(e,max(tepi(q.y-z2.z,2.,1.4),tepi((q.y-z2.z+b*.68*u*(1.-u))/sqrt(1.+s*s),2.5,1.5)));lapis(z1.rgb,z1.w*e);
  lapis(z0.rgb,z2.w*(berkas(.10,.24,.30,.52,y)+.8*berkas(.38,.45,.66,.80,y)));lapis(z4.rgb,z4.w*(1.-smoothstep(z5.x,z5.y,y)));lapis(z4.rgb,z5.w*clamp((y-z5.z)/(1.-z5.z),0.,1.));gl_FragColor=o;}`,
  // papan di bawah mejanya. z0 = warna tepi, z1 = warna tengah, z2 = geser, jarak alurnya
  panil: `void main(){float y=(q.y-Y.x)/(Y.y-Y.x),m=mod(q.x+z2.x,z2.y);vec3 r=mix(z0.rgb,z1.rgb,1.-abs(y*2.-1.));r=mix(r,vec3(.05,.12,.10),.36*tepi(m-2.,.8,.8));r=mix(r,vec3(.62,.76,.68),.07*tepi(m-3.6,.6,.7));
  r=mix(r,vec3(.027,.07,.06),max(.62*clamp(1.-(q.y-Y.x)/26.,0.,1.),.42*clamp(1.-(Y.y-q.y)/16.,0.,1.)));gl_FragColor=vec4(halus(r),1.);}`,
  // airnya: tiga kolom tiga warna (kiri z0..z2, tengah z3..z5, kanan z6..z8; tiap kolom atas, tengah, dasar), cahaya dari kiri atas, tiga berkas lebar, dan dua
  // baris bukit kabur. z9 = warna cahaya, geser dunia; z0.w = kuat berkasnya
  air: `float berkas(float a,float l,float y,float h){float x=q.x+y*h*.46-L.x*a,w=22.+16.*y,g=9.*sin(t*.09+a*17.);return smoothstep(g-w,g+w,x)*(1.-smoothstep(g+L.x*l*(1.+.5*y)-w,g+L.x*l*(1.+.5*y)+w+h*.06,x))*(.84+.16*sin(t*.17+a*31.));}
  void main(){float h=Y.y-Y.x,y=(q.y-Y.x)/h,u=q.x/L.x;vec3 A=tiga(z0.rgb,z3.rgb,z6.rgb,u),B=tiga(z1.rgb,z4.rgb,z7.rgb,u),C=tiga(z2.rgb,z5.rgb,z8.rgb,u),r=mix(mix(A,B,clamp(y/.42,0.,1.)),C,clamp((y-.42)/.58,0.,1.));
  r=mix(r,z9.rgb,.44*pow(max(0.,1.-length(q-vec2(L.x*.34,Y.x-h*.1))/max(L.x*.44,h)),2.));r=mix(r,z9.rgb,z0.w*(1.-.45*y)*(berkas(.12,.10,y,h)+.8*berkas(.38,.07,y,h)+berkas(.63,.12,y,h)));
  float X=(q.x+z9.w*.30)/h,g=.47+.17*(.5+.5*sin(X*3.1)*sin(X*1.7+1.)-.18*sin(X*7.3+2.));r=mix(r,mix(B,C,.32),.60*smoothstep(-.085,.085,y-g));
  X=(q.x+z9.w*.52)/h;g=.61+.11*(.5+.5*sin(X*3.9+2.)*sin(X*2.3)-.16*sin(X*9.1));r=mix(r,mix(B,C,.66),.78*smoothstep(-.034,.034,y-g));gl_FragColor=vec4(halus(r),1.);}`,
  // dasar pasirnya. z0, z2, z4 = warna muka kiri, tengah, kanan; z1, z3, z5 = warna depannya; z6 = atas air, tinggi air, geser dunia, kuat jaring cahayanya; z7 = warna cahaya, kuat garis tepinya
  pasir: `void main(){float h=z6.y,X=(q.x+z6.z)/h,g=.795+.022*sin(X*2.6+1.)+.010*sin(X*6.3),y=(q.y-z6.x)/h,e=(y-g)*h,u=q.x/L.x,k=clamp((y-g)/(1.-g),0.,1.);vec3 A=tiga(z0.rgb,z2.rgb,z4.rgb,u),B=tiga(z1.rgb,z3.rgb,z5.rgb,u);
  vec3 r=mix(A,B,k<.3?k/.6:.5+(k-.3)/1.4);r*=1.+.05*sin(X*4.7-y*17.)*(1.-k);r=mix(r,z7.rgb,z7.w*exp(-(e-1.6)*(e-1.6)*.30));
  vec2 w=vec2(q.x+z6.z,(q.y-z6.x)*2.7)*.0036;float c=min(texture2D(n,w+vec2(t*.008,t*.012)).r,texture2D(n,w*1.27-vec2(t*.010,t*.007)+.4).r);r+=z7.rgb*c*z6.w*(1.-.7*k)*smoothstep(.2,.7,texture2D(n,w*.4+vec2(t*.004,0.)).b);
  gl_FragColor=vec4(halus(r),1.)*smoothstep(-.8,.8,e);}`,
  // yang paling depan di akuarium: bayangan papan di atasnya, garis muka airnya, dan dasar yang menggelap. z0 = warna garisnya, kuat; z1 = warna gelap; z1.w = geser dunia
  permukaan: `void main(){o=vec4(0.);float h=Y.y-Y.x,y=q.y-Y.x,x=q.x+z1.w;lapis(z1.rgb,.50*clamp(1.-y/(h*.16),0.,1.)+.34*clamp(1.-(h-y)/(h*.18),0.,1.));lapis(z0.rgb,z0.w*tepi(y-7.-1.5*sin(x*.024+t*.9)-.8*sin(x*.051-t*1.3),.8,.9));gl_FragColor=o;}`,
};

/** Tekstur cahaya: tiap sisinya menyambung. Merah = jaring cahaya, biru = derau halus. */
function tenun(n = 256) {
  const px = new Uint8Array(n * n * 4), acak = (x, y, s) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647 | 0, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const P = Array.from({ length: 36 }, (_, i) => [acak(i % 6, i / 6 | 0, 3), acak(i % 6, i / 6 | 0, 12)]), lipat = v => (v + 6) % 6;
  const sel = (x, y) => { const X = x * 6, Y = y * 6, a = X | 0, b = Y | 0; let d1 = 9, d2 = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[lipat(b + j) * 6 + lipat(a + i)], dx = a + i + p[0] - X, dy = b + j + p[1] - Y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return Math.sqrt(d2) - Math.sqrt(d1); };
  const kisi = {}, halus = (g, s, x, y) => { const K = kisi[g + '.' + s] ||= Array.from({ length: g * g }, (_, i) => acak(i % g, i / g | 0, s)), X = x * g, Y = y * g, a = X | 0, b = Y | 0, f = t => t * t * (3 - 2 * t), u = f(X - a), v = f(Y - b), q = (i, j) => K[(b + j) % g * g + (a + i) % g]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, b = .55 * halus(5, 1, u, v) + .30 * halus(11, 2, u, v) + .15 * halus(23, 4, u, v), j = Math.max(0, 1 - sel((u + .035 * halus(4, 6, u, v)) % 1, (v + .035 * halus(4, 7, u, v)) % 1) * 2.1), i = (y * n + x) * 4;
    px[i] = 255 * Math.min(1, j ** 2.6 * 1.05 + .06); px[i + 2] = 255 * Math.max(0, Math.min(1, (b - .5) * 1.9 + .5)); px[i + 3] = 255;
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

  const atur = ulang => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, ulang], [gl.TEXTURE_WRAP_T, ulang], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const cahaya = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cahaya); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, tenun()); atur(gl.REPEAT); gl.activeTexture(gl.TEXTURE0);

  let W = 1, H = 1, s = 1, jam = 0, petak = [0, 1], pakai = null, terpasang = null;
  const program = X => { if (pakai === X) return; gl.useProgram(X.p); pakai = X; if (X.u.L) gl.uniform2f(X.u.L, W, H); if (X.u.t) gl.uniform1f(X.u.t, jam); };
  return {
    gl, get mati() { return gl.isContextLost(); }, get rapat() { return s; },
    ukur(w, h, rapat) { W = w; H = h; s = rapat; const kw = Math.round(w * s), kh = Math.round(h * s); if (kanvas.width !== kw || kanvas.height !== kh) { kanvas.width = kw; kanvas.height = kh; } gl.viewport(0, 0, kw, kh); pakai = null; },
    mulai(t) { jam = t; pakai = null; terpasang = null; },
    petak(y0, y1) { petak = [y0, y1]; const a = Math.round((H - y1) * s), b = Math.round((H - y0) * s); gl.scissor(0, Math.max(0, a), kanvas.width, Math.max(0, b - Math.max(0, a))); },
    bidang(nama, isi) {
      const X = bidang[nama]; program(X); if (X.u.Y) gl.uniform2f(X.u.Y, petak[0], petak[1]); for (const k in isi) if (X.u[k]) { const v = isi[k]; gl.uniform4f(X.u[k], v[0], v[1] || 0, v[2] || 0, v[3] || 0); }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    },
    /** o: { s: px css per satuan, sx, sy: pengali, putar, cermin, jenis, kuat, fase, laju, rambat, rona: [r, g, b] pengali warnanya, alfa, kabut: [r, g, b, banyak] membaur ke warna itu, ukuran: [w, h] menggantikan s, pangkal: [x, y] menggantikan asal potongannya } */
    benda(tx, P, x, y, o = {}) {
      if (!tx || !tx.t) return; const u = B.u, c = o.rona, f = o.kabut; program(B);
      if (terpasang !== tx) { gl.bindTexture(gl.TEXTURE_2D, tx.t); terpasang = tx; }
      const k = (o.s || 1) / P[6], w = o.ukuran ? o.ukuran[0] : P[2] * k * (o.sx || 1), h = o.ukuran ? o.ukuran[1] : P[3] * k * (o.sy || 1), px = o.pangkal ? o.pangkal[0] : P[4] / P[2], py = o.pangkal ? o.pangkal[1] : P[5] / P[3], j = o.jenis || 0;
      gl.uniform4f(u.K, x, y, w, h); gl.uniform4f(u.P, px, py, o.putar || 0, o.cermin === undefined ? 1 : o.cermin); gl.uniform4f(u.U, P[0] / tx.w, P[1] / tx.h, P[2] / tx.w, P[3] / tx.h);
      gl.uniform4f(u.G, j, o.kuat || 0, o.fase || 0, o.laju || 0); gl.uniform1f(u.F, o.rambat || 0); if (c) gl.uniform4f(u.C, c[0], c[1], c[2], o.alfa === undefined ? 1 : o.alfa); else gl.uniform4f(u.C, 1, 1, 1, o.alfa === undefined ? 1 : o.alfa);
      if (f) gl.uniform4f(u.W, f[0], f[1], f[2], f[3]); else gl.uniform4f(u.W, 0, 0, 0, 0);
      if (j) gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 12); else gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    },
    /** Tulisan yang dibuat serapat kanvasnya (lebar, tinggi = px css), berpusat di x, y. Tepinya dipaskan ke piksel kanvas: tidak disaring lagi, jadi hurufnya tetap tajam juga di kanvas yang jarang. */
    tulis(l, x, y, alfa = 1) { const a = kanvas.width / W, b = kanvas.height / H; this.benda(l, [0, 0, l.w, l.h, 0, 0, 1], Math.round((x - l.lebar / 2) * a) / a, Math.round((y - l.tinggi / 2) * b) / b, { ukuran: [l.lebar, l.tinggi], alfa }); },
    /** sumber: <canvas> atau ImageBitmap; w x h: ukuran peta potongannya, kalau gambarnya sudah dikecilkan. Alfanya dikalikan di sini. */
    tekstur(sumber, w = sumber.width, h = sumber.height) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); terpasang = null; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sumber); atur(gl.CLAMP_TO_EDGE); return { t, w, h };
    },
    /** Tekstur kosong sebesar lebar x tinggi, diisi sepotong demi sepotong dengan tempel(): Chrome menyimpan penampung kirimannya sebesar potongan terbesarnya selama kanvasnya hidup. */
    lembaran(lebar, tinggi, w = lebar, h = tinggi) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); terpasang = null; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lebar, tinggi, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); atur(gl.CLAMP_TO_EDGE); return { t, w, h }; },
    tempel(tx, sumber, y) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t); terpasang = null; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, sumber); gl.getError(); },      // getError: menunggu potongannya diterima
    hapus(tx) { if (tx && tx.t) { gl.deleteTexture(tx.t); tx.t = null; if (terpasang === tx) terpasang = null; } },
    /** Kembalikan semuanya ke kartu grafis sekarang juga, jangan menunggu pembersih ingatan. */
    hancur() { kanvas.width = kanvas.height = 1; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
