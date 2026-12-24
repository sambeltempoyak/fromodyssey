// Laptop: lukisan cahaya yang mengalir, seluruhnya dari kode. Lima noda warna (hijau, toska, sian) mengembara dan saling melebur, dibengkokkan derau
// supaya tepinya seperti tinta di air; satu cahaya jingga-kuning kecil melintas. Gagasan noda berbobot jarak: paper-design/shaders (mesh gradient);
// tepi yang kaburnya berubah-ubah: alexharri.com/blog/webgl-gradients. Ditulis sendiri.
// Dipakai dunia.js sebagai langit, dan bisa berdiri sendiri tanpa memuat dunia 3D:
//   const s = new Seni(canvas);  s.ukuran(lebar, tinggi);  s.gambar(detik);  s.lepas();      // s.ada = false kalau WebGL tidak tersedia
// Warnanya lembut, jadi kanvas kecil (mis. seperempat layar) yang direntangkan CSS sudah cukup.
export const SENI = [`attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,.9999,1.);}`, `varying vec2 v;uniform float t,asp;uniform vec2 geser;
vec3 lin(vec3 c){return c*c;}
float der(vec2 q){return .5*(sin(q.x*2.3+1.3*sin(q.y*1.9+.7))*.5+sin(q.y*2.7-q.x*1.1+1.6*sin(q.x*1.5+2.1))*.32+sin(q.x*3.7+q.y*3.1+1.2*sin(q.y*2.9-q.x))*.18);}   // gelombang, bukan petak derau: tidak ada sambungan
void main(){vec2 p=v*vec2(asp,1.)*.5+geser*.05;float T=t*.16;
vec2 g1=vec2(der(p*1.5+vec2(T*.55,3.)),der(p*1.5+vec2(7.,-T*.48))),q=p+g1*.50;
q+=vec2(sin(T*1.1+q.y*3.1),cos(T*.9+q.x*2.6+1.))*.11;
vec3 c=vec3(0.);float W=0.,w;vec2 d;
d=q-vec2(-.62+.22*sin(T*.7),.34+.16*cos(T*.9));w=1./(pow(dot(d,d),1.5)+.012);c+=lin(vec3(.015,.20,.14))*w;W+=w;
d=q-vec2(.66+.20*cos(T*.6),.30+.20*sin(T*.8+1.));w=1./(pow(dot(d,d),1.5)+.012);c+=lin(vec3(.03,.50,.47))*w;W+=w;
d=q-vec2(-.44+.30*cos(T*.5+2.),-.20+.18*sin(T*.7));w=1./(pow(dot(d,d),1.5)+.012);c+=lin(vec3(.20,.80,.82))*w;W+=w;
d=q-vec2(.52+.28*sin(T*.55+4.),-.30+.16*cos(T*.6));w=1./(pow(dot(d,d),1.5)+.012);c+=lin(vec3(.03,.36,.24))*w;W+=w;
d=q-vec2(.05+.45*sin(T*.4+1.),.05+.30*cos(T*.45));w=1./(pow(dot(d,d),1.5)+.020);c+=lin(vec3(.08,.62,.60))*w;W+=w;
c/=W;
float a1=der(vec2(q.x*1.1+q.y*2.6,q.y*.9-q.x*.5)*1.25+vec2(T*.35,9.)),lipat=a1+der(q*2.1-vec2(T*.3,4.))*.35;              // lipatan sutra yang lebar: terang di satu sisi, teduh di sisi lain
c+=lin(vec3(.38,.86,.80))*smoothstep(.02,.52,lipat)*.24;c*=1.-.55*smoothstep(.05,-.50,lipat);
for(int i=0;i<3;i++){float k=float(i),y=q.y+(k-1.)*.30+.16*sin(q.x*(1.7+k*.5)+T*(1.1-k*.3)+k*2.1)+.10*der(q*1.6+k*5.+T*.2),kabur=mix(.05,.34,.5+.5*sin(q.x*1.9+k*2.4+T*.6));     // tiga selendang cahaya: satu tepi tajam, satu tepi larut
float pita=smoothstep(-.012,.012+kabur*.12,y)*exp(-max(y,0.)/kabur*2.2);c+=mix(lin(vec3(.16,.78,.62)),lin(vec3(.46,.95,.92)),k*.5)*pita*(.30-.05*k);}
float A=T*.62;vec2 l=vec2(.74*cos(A)+.10*sin(A*2.3),.30*sin(A*1.37)-.02);vec2 h=p+g1*.20;d=(h-l)*vec2(1.,1.25);float r=length(d);      // cahaya kecil yang berkelana, lebih sering di kiri-kanan miniatur
float g=exp(-r*r*30.),inti=exp(-r*r*130.),ekor=exp(-pow(length((q-l-vec2(.16*sin(A),-.05))*vec2(.8,2.2)),2.)*16.);
c=mix(c,lin(vec3(1.,.62,.20)),g*.60);c=mix(c,lin(vec3(1.,.87,.48)),inti*.72);c+=lin(vec3(.95,.55,.22))*ekor*.16;
c*=mix(1.,.62,smoothstep(.45,1.,v.y))*(1.-.20*smoothstep(.7,1.5,length(v)));
float b=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
gl_FragColor=vec4(sqrt(max(c,0.))+(b-.5)/140.,1.);}`];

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
