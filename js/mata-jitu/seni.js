// Lukisan cahaya yang mengalir, seluruhnya dari kode. Lima noda warna (hijau, toska, sian) mengembara dan saling melebur, dibengkokkan gelombang
// supaya tepinya seperti tinta di air; satu garis sian melintang, dan di sepanjang garis itu seberkas cahaya kuning yang ramping melintas dari kanan ke kiri.
// Sejak 1.32 berkas itu hidup: lajunya bernapas (melesat, melambat, melesat lagi), ekornya memanjang saat cepat dan meninggalkan butir cahaya, pijarnya
// berdenyut, dan ada satu berkas kecil yang menyusul. Emasnya menggantikan warna di bawahnya (bukan ditambahkan), jadi tidak pernah terbakar putih.
// Lukisannya juga menjawab sentuhan: s.sentuh(x, y, kuat) melepas cincin riak yang mendorong warnanya dan pijar lembut di bawah jari (uniform jari[4]).
// Gagasan noda berbobot jarak: paper-design/shaders (mesh gradient); tepi yang kaburnya berubah-ubah: alexharri.com/blog/webgl-gradients. Ditulis sendiri.
// Dipakai dunia.js sebagai langit, dan bisa berdiri sendiri tanpa memuat dunia 3D:
//   const s = new Seni(canvas);  s.ukuran(lebar, tinggi);  s.gambar(detik, x, y);  s.lepas();      // s.ada = false kalau WebGL tidak tersedia
//   s.sentuh(x, y, kuat)   x, y: -1..1 dari tengah kanvas (kanan dan atas positif), kuat 0..1; s.riak = masih ada riak yang berjalan
// x, y: geseran latar dalam ukuran layar (1 = setengah layar, ke kanan dan ke atas), supaya ikut bergeser bersama benda di depannya. Boleh dikosongkan.
// SENI_FUNGSI: hanya fungsi seni(titik, waktu, asp) untuk dirangkai ke shader lain (HP: di balik hutan).
// Warnanya lembut, jadi kanvas kecil (mis. seperempat layar) yang direntangkan CSS sudah cukup.
export const JARI = 4, UMUR_RIAK = 3.6;
export const SENI_FUNGSI = `uniform float tb;      // jam berkas emasnya sendiri (1.38), supaya lajunya bisa diatur tanpa mengubah laju lukisannya
uniform vec4 jari[${JARI}];      // sentuhan: x, y (seperti v), saat disentuh (seperti t), kuat
vec3 lin(vec3 c){return c*c;}
float der(vec2 q){return .5*(sin(q.x*2.3+1.3*sin(q.y*1.9+.7))*.5+sin(q.y*2.7-q.x*1.1+1.6*sin(q.x*1.5+2.1))*.32+sin(q.x*3.7+q.y*3.1+1.2*sin(q.y*2.9-q.x))*.18);}   // gelombang, bukan petak derau: tidak ada sambungan
float kubik(vec2 d){float r=dot(d,d);return r*sqrt(r);}
float garis(float x,float t,float asp){float a=(x+.46)/.30,b=(x-.75)/.22,c=(x-.22)/.15;return mix(.72+.09*sin(x*2.6+2.2),.50+.48*exp(-a*a)+.12*exp(-b*b)-.07*exp(-c*c),smoothstep(.65,1.25,asp))+.028*sin(x*3.1+t*.37)+.015*sin(x*7.-t*.53);}      // jalur cahaya: goresan tangan Ejak di layar lebar; di HP lebih landai, lewat celah pohon
// seberkas cahaya di sepanjang garis: u = seberapa jauh perjalanannya (0..1); mengembalikan seberapa kuning titik ini (0..1)
float berkas(vec2 v,float dy,float pita,float u,float t,float asp){
float laju=1.+.72*cos(u*12.566),s=1.40-3.9*(u+.72*sin(u*12.566)/12.566),dx=v.x-s,pj=.50+.50*laju;                               // lajunya bernapas dua kali sepanjang jalan
float ekor=exp(-max(dx,0.)*3.2/pj),r=length(vec2(min(dx,0.)*asp*.5,dy)),tebal=mix(.0016,.0056,ekor);                          // kepala bulat kecil di kiri, ekor menipis ke kanan; makin cepat makin panjang
float denyut=.80+.20*sin(t*2.7+u*40.),inti=exp(-r*r/(tebal*tebal))*ekor,pijar=(exp(-r/.013)*.46+exp(-r/.044)*.16)*ekor*denyut;
float manik=pow(max(sin(dx*46.-t*3.4),0.),10.)*exp(-max(dx,0.)*2.4/pj)*step(0.,dx)*exp(-dy*dy/.000028);                        // butir cahaya yang tertinggal di ekornya
float sapu=pita*exp(-dx*dx*7.);
return inti*.86+pijar+manik*.45+sapu*.10;}
vec3 seni(vec2 v,float t,float asp){vec2 p=v*vec2(asp,1.)*.5;float T=t*.215,sinar=0.;
for(int i=0;i<${JARI};i++){vec4 j=jari[i];float u=t-j.z;if(j.w>0.&&u>=0.&&u<${UMUR_RIAK.toFixed(1)}){vec2 d=p-j.xy*vec2(asp,1.)*.5;float r=length(d)+1e-4,x=r-u*.30,g=exp(-x*x*26.)*exp(-u*.95)*j.w;     // cincin riak dari tiap sentuhan
p+=d/r*sin(x*21.)*g*.105;sinar+=exp(-r*r*30.)*exp(-u*2.4)*j.w*.9+g*(.5+.5*sin(x*21.+1.57))*.62;}}
vec2 g1=vec2(der(p*1.5+vec2(T*.55,3.)),der(p*1.5+vec2(7.,-T*.48))),q=p+g1*.54;
q+=vec2(sin(T*1.1+q.y*3.1),cos(T*.9+q.x*2.6+1.))*.11;
vec3 c=vec3(0.);float W=0.,w;vec2 d;
d=q-vec2(-.62+.22*sin(T*.7),.34+.16*cos(T*.9));w=1./(kubik(d)+.012);c+=lin(vec3(.015,.20,.14))*w;W+=w;
d=q-vec2(.66+.20*cos(T*.6),.30+.20*sin(T*.8+1.));w=1./(kubik(d)+.012);c+=lin(vec3(.03,.50,.47))*w;W+=w;
d=q-vec2(-.44+.30*cos(T*.5+2.),-.20+.18*sin(T*.7));w=1./(kubik(d)+.012);c+=lin(vec3(.20,.80,.82))*w;W+=w;
d=q-vec2(.52+.28*sin(T*.55+4.),-.30+.16*cos(T*.6));w=1./(kubik(d)+.012);c+=lin(vec3(.03,.36,.24))*w;W+=w;
d=q-vec2(.05+.45*sin(T*.4+1.),.05+.30*cos(T*.45));w=1./(kubik(d)+.020);c+=lin(vec3(.08,.62,.60))*w;W+=w;
c/=W;
float a1=der(vec2(q.x*1.1+q.y*2.6,q.y*.9-q.x*.5)*1.25+vec2(T*.35,9.)),lipat=a1+der(q*2.1-vec2(T*.3,4.))*.35;              // lipatan sutra yang lebar: terang di satu sisi, teduh di sisi lain
c+=lin(vec3(.38,.86,.80))*smoothstep(.02,.52,lipat)*.24;c*=1.-.55*smoothstep(.05,-.50,lipat);
for(int i=0;i<2;i++){float k=float(i)*2.,y=q.y+(k-1.)*.30+.16*sin(q.x*(1.7+k*.5)+T*(1.1-k*.3)+k*2.1)+.10*der(q*1.6+k*5.+T*.2),kabur=mix(.05,.34,.5+.5*sin(q.x*1.9+k*2.4+T*.6));     // dua selendang cahaya: satu tepi tajam, satu tepi larut
float pita=smoothstep(-.012,.012+kabur*.12,y)*exp(-max(y,0.)/kabur*2.2);c+=mix(lin(vec3(.16,.78,.62)),lin(vec3(.46,.95,.92)),k*.5)*pita*(.30-.05*k);}
float gy=garis(v.x,t,asp),dy=(v.y-gy)*.5/sqrt(1.+pow((garis(v.x+.01,t,asp)-gy)/.01/asp,2.)),kb=mix(.05,.16,.5+.5*sin(v.x*2.1+T*1.3));                       // jarak tegak lurus ke garisnya
float pita=smoothstep(.007,-.007,dy)*exp(min(dy,0.)/kb*1.6);c+=lin(vec3(.44,.95,.92))*(pita*.26+exp(-dy*dy/.00016)*.10);
c=max(c,0.);c+=lin(vec3(.55,.97,.90))*min(sinar,1.)*.36*clamp(1.-c,0.,1.);                                                    // pijar di bawah jari, ditambahkan dengan cara "layar"
float k=berkas(v,dy,pita,fract(tb/14.+.10),t,asp)+berkas(v,dy,pita,fract(tb/23.+.63),t*1.3+4.,asp)*.5;
return mix(c,vec3(1.,.79,.17),min(k,.86));}                                                                                   // emas yang menggantikan warnanya, bukan menambah: tidak pernah terbakar putih
`;
const BUTIR = `float b=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);`;
export const SENI = [`attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,.9999,1.);}`, `varying vec2 v;uniform float t,asp;uniform vec2 geser;
${SENI_FUNGSI}void main(){vec3 c=seni(v-geser,t,asp);c*=mix(1.,.66,smoothstep(.55,1.,v.y))*(1.-.20*smoothstep(.7,1.5,length(v)));${BUTIR}gl_FragColor=vec4(sqrt(c)+(b-.5)/140.,1.);}`];

export class Seni {
  constructor(canvas) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); this.ada = false; if (!gl) return;
    const sh = (j, t) => { const x = gl.createShader(j); gl.shaderSource(x, t); gl.compileShader(x); gl.attachShader(this.pr, x); gl.deleteShader(x); }; this.pr = gl.createProgram();
    sh(gl.VERTEX_SHADER, SENI[0]); sh(gl.FRAGMENT_SHADER, 'precision highp float;' + SENI[1]); gl.bindAttribLocation(this.pr, 0, 'a'); gl.linkProgram(this.pr); if (!gl.getProgramParameter(this.pr, gl.LINK_STATUS)) { console.warn('seni', gl.getProgramInfoLog(this.pr)); return; }
    this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(this.pr); this.u = {}; for (const n of ['t', 'tb', 'asp', 'geser', 'jari']) this.u[n] = gl.getUniformLocation(this.pr, n); this.jari = new Float32Array(JARI * 4); this.layar = new Float32Array(JARI * 2); this.ke = 0; this.kini = 0; this.ada = true;
  }
  /** Sentuhan di lukisan: x, y dari tengah kanvas (-1..1, kanan dan atas positif). Cincinnya tetap di bawah jari walau lukisannya sedang bergeser. */
  sentuh(x, y, kuat = 1) { if (!this.ada) return; const i = this.ke % JARI; this.layar[i * 2] = x; this.layar[i * 2 + 1] = y; catatSentuh(this, x - (this.gx || 0), y - (this.gy || 0), this.kini, kuat); }
  get riak() { return masihRiak(this, this.kini); }
  ukuran(w, h) { this.canvas.width = Math.max(1, w | 0); this.canvas.height = Math.max(1, h | 0); }
  gambar(waktu, x = 0, y = 0) { const gl = this.gl, c = this.canvas; if (!this.ada || gl.isContextLost()) return; gl.viewport(0, 0, c.width, c.height); this.kini = waktu; this.gx = x; this.gy = y; for (let i = 0; i < JARI; i++) { this.jari[i * 4] = this.layar[i * 2] - x; this.jari[i * 4 + 1] = this.layar[i * 2 + 1] - y; } gl.uniform1f(this.u.t, waktu); gl.uniform1f(this.u.tb, waktu); gl.uniform1f(this.u.asp, c.width / c.height); gl.uniform2f(this.u.geser, x, y); if (this.u.jari) gl.uniform4fv(this.u.jari, this.jari); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  lepas() { const gl = this.gl; if (!this.ada) return; this.ada = false; gl.deleteBuffer(this.b); gl.deleteProgram(this.pr); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

/** Catat satu sentuhan di daftar berputar o.jari (Float32Array JARI×4) dengan penunjuk o.ke. Dipakai Seni dan langit dunia 3D (js/mata-jitu/dunia.js). */
export function catatSentuh(o, x, y, waktu, kuat = 1) { const i = (o.ke++ % JARI) * 4; o.jari[i] = x; o.jari[i + 1] = y; o.jari[i + 2] = waktu; o.jari[i + 3] = Math.max(0, Math.min(1, kuat)); }
export function masihRiak(o, waktu) { for (let i = 0; i < JARI; i++) if (o.jari[i * 4 + 3] > 0 && waktu - o.jari[i * 4 + 2] < UMUR_RIAK) return true; return false; }
