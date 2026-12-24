// Lukisan cahaya yang mengalir, seluruhnya dari kode. Lima noda warna (hijau, toska, sian) mengembara dan saling melebur, dibengkokkan gelombang
// supaya tepinya seperti tinta di air; satu garis sian melintang, dan di sepanjang garis itu seberkas cahaya kuning yang ramping melintas dari kanan ke kiri.
// Gagasan noda berbobot jarak: paper-design/shaders (mesh gradient); tepi yang kaburnya berubah-ubah: alexharri.com/blog/webgl-gradients. Ditulis sendiri.
// Dipakai dunia.js sebagai langit, dan bisa berdiri sendiri tanpa memuat dunia 3D:
//   const s = new Seni(canvas);  s.ukuran(lebar, tinggi);  s.gambar(detik, x, y);  s.lepas();      // s.ada = false kalau WebGL tidak tersedia
// x, y: geseran latar dalam ukuran layar (1 = setengah layar, ke kanan dan ke atas), supaya ikut bergeser bersama benda di depannya. Boleh dikosongkan.
// SENI_FUNGSI: hanya fungsi seni(titik, waktu, asp) untuk dirangkai ke shader lain (HP: di balik hutan).
// Warnanya lembut, jadi kanvas kecil (mis. seperempat layar) yang direntangkan CSS sudah cukup.
export const SENI_FUNGSI = `vec3 lin(vec3 c){return c*c;}
float der(vec2 q){return .5*(sin(q.x*2.3+1.3*sin(q.y*1.9+.7))*.5+sin(q.y*2.7-q.x*1.1+1.6*sin(q.x*1.5+2.1))*.32+sin(q.x*3.7+q.y*3.1+1.2*sin(q.y*2.9-q.x))*.18);}   // gelombang, bukan petak derau: tidak ada sambungan
float kubik(vec2 d){float r=dot(d,d);return r*sqrt(r);}
float garis(float x,float t,float asp){float a=(x+.46)/.30,b=(x-.75)/.22,c=(x-.22)/.15;return mix(.72+.09*sin(x*2.6+2.2),.50+.48*exp(-a*a)+.12*exp(-b*b)-.07*exp(-c*c),smoothstep(.65,1.25,asp))+.022*sin(x*3.1+t*.22)+.012*sin(x*7.-t*.31);}      // jalur cahaya: goresan tangan Ejak di layar lebar; di HP lebih landai, lewat celah pohon
vec3 seni(vec2 v,float t,float asp){vec2 p=v*vec2(asp,1.)*.5;float T=t*.16;
vec2 g1=vec2(der(p*1.5+vec2(T*.55,3.)),der(p*1.5+vec2(7.,-T*.48))),q=p+g1*.50;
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
float s=1.35-3.8*fract(t/13.+.10),dx=v.x-s,ekor=exp(-max(dx,0.)*3.),r=length(vec2(min(dx,0.)*asp*.5,dy)),tebal=mix(.0018,.0068,ekor);                              // kepala bulat kecil di kiri, ekor panjang menipis ke kanan
float inti=exp(-r*r/(tebal*tebal))*ekor,pijar=(exp(-r/.016)*.55+exp(-r/.055)*.20)*ekor,sapu=pita*exp(-dx*dx*7.);
c+=vec3(1.,.84,.03)*(pijar+sapu*.13);c=mix(c,vec3(1.,.95,.22),clamp(inti*1.3,0.,1.));
return max(c,0.);}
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
    gl.useProgram(this.pr); this.u = {}; for (const n of ['t', 'asp', 'geser']) this.u[n] = gl.getUniformLocation(this.pr, n); this.ada = true;
  }
  ukuran(w, h) { this.canvas.width = Math.max(1, w | 0); this.canvas.height = Math.max(1, h | 0); }
  gambar(waktu, x = 0, y = 0) { const gl = this.gl, c = this.canvas; if (!this.ada || gl.isContextLost()) return; gl.viewport(0, 0, c.width, c.height); gl.uniform1f(this.u.t, waktu); gl.uniform1f(this.u.asp, c.width / c.height); gl.uniform2f(this.u.geser, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  lepas() { const gl = this.gl; if (!this.ada) return; this.ada = false; gl.deleteBuffer(this.b); gl.deleteProgram(this.pr); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
