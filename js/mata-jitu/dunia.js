// dunia.js — Mata Jitu: dunia air terjun tempat Ngunguk dan Cegu tinggal. WebGL1 tanpa pustaka; memakai konteks yang sama dengan bonekanya.
// Cahayanya sudah dihitung lebih dulu di Blender (ray traced) dan tersimpan di gambar, jadi ponsel cukup menempelkannya; yang bergerak hanya air, kabut, dan daun.
//
//   const d = new Dunia(canvas, { aset: nama => url, kecil: true });   // turunan PlushScene: add(), draw(), dispose() tetap sama
//   await d.muat(p => …);  d.bingkai({ W, T, U, TANAH });  d.mode('beranda' | 'main');  d.draw(poses, places);  d.cipratan(x, kuat);
//
// Gagasan teknik air (semuanya MIT, ditulis ulang): fase ganda peta arus dari three.js Water2; riak yang membiaskan dasar dan helai air berpacu gravitasi
// dari iamtechartist/water-world; cincin riak dan buih dari boona13/threejs-grass-water-shaders.
import { PlushScene } from '../../lib/ngunguk-cegu/gl.js';
import { SENI, SENI_FUNGSI, JARI, catatSentuh } from './seni.js';

const FOV = 0.42, LV = [0, .1655, -.258, -.326, -.4155, -.4905], AIR = LV[5], JANGKAR = [.035, AIR, .70], SKALA = .74 / 333, TILT = 20 * Math.PI / 180;
const L = (v => { const l = Math.hypot(...v); return v.map(x => x / l); })([-.38, .79, .485]);           // arah matahari, sama dengan waktu cahayanya dihitung
const KE_KOLAM = [.7797, -.5498, .2999], SATU = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);      // boneka: arah ke kolam yang memantulkan cahaya (kanan, bawah, sedikit ke depan)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const NOISE = `uniform sampler2D N;`;
const UM = `uniform float t,tkab;uniform vec3 eye;uniform vec4 kabut,bg1,bg2;      // kabut: x, y, pekat, lebar · bg1: ranting, tepi lembut, ukuran, lebat · bg2: batas kanan (x dunia), -, jam angin, lapis jauh yang kabur
vec3 ke(vec3 c){return pow(max(c,0.),vec3(1./2.2));}vec3 dari(vec3 c){return pow(c,vec3(2.2));}
vec3 udara(vec3 c,vec3 w){float d=length(eye-w)-JAUH;float f=clamp(d*.24,0.,.26);c=mix(c,vec3(.40,.68,.66),f);      // udara lembap: yang jauh memucat
vec3 dk=(w-vec3(kabut.x,kabut.y,-.24))*vec3(2.6,3.4,4.)/kabut.w;float m=exp(-dot(dk,dk));      // 1.38 · kabut di kaki air terjun: letak, lebar, dan pekatnya bisa diatur, dan gumpalannya hanyut (tkab = jamnya sendiri)
float gum=texture2D(N,vec2(w.x*.33+w.z*.2-tkab*.021,w.y*.45+tkab*.007)).a*.65+texture2D(N,vec2(w.x*.9+w.z*.3+tkab*.034,w.y*.8-tkab*.011)).a*.35;
return mix(c,vec3(.74,.85,.85),clamp(m*kabut.z*(.30+1.5*gum),0.,.88));}
// 1.38 · bayangan daun yang bergerak, tajam: titiknya digeser searah matahari sampai setinggi tajuk, jadi bayangannya jatuh miring dan patah di tiap undakan seperti bayangan sungguhan.
// Bayangannya bukan noda derau, melainkan helai daun sungguhan: empat lapis petak, tiap petak satu ranting berdaun tiga (bentuk daun runcing dari persamaan), tepinya tegas. Satu bacaan derau
// (tajuk) hanya menentukan di mana daunnya lebat: di tengah tajuk hampir rapat dengan celah-celah matahari, di luar tajuk tinggal satu dua helai. Tiap ranting bergoyang sendiri ditiup angin. 0 = teduh, 1 = kena matahari.
float acak1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float helai(vec2 p,float a,float e){float c=cos(a),s=sin(a);p=vec2(c*p.x+s*p.y,c*p.y-s*p.x);p.x-=.225;float x=p.x/.235;return smoothstep(-e,.030+e,.125*(1.-x*x)*(1.-.35*x)-abs(p.y));}
float ranting(vec2 q,float k,float lebat,float angin,float e){vec2 u=q*k,c=floor(u),p=fract(u)-.5;float h=acak1(c+k*1.7);if(fract(h*17.3)>lebat)return 0.;
float a=h*61.+(.16+.34*angin)*sin(bg2.z*(1.0+h)+h*40.);return max(helai(p,a,e),max(helai(p,a+2.15,e),helai(p,a+4.25,e)));}
float rimbun(vec3 w,float rinci){float sisi=1.-smoothstep(bg2.x-.30,bg2.x+.04,w.x);if(sisi<=0.)return 1.;      // hanya sisi kiri: air terjun dan tempat Ngunguk & Cegu tetap terang
float ta=bg2.z,e=bg1.y,k=1./bg1.z;vec2 q=w.xz+LMATA.xz*((.9-w.y)/LMATA.y);float g=.5+.5*sin(ta*.41+q.x*1.7+2.*sin(ta*.17));
vec2 s=vec2(sin(ta*.93+q.y*5.3),cos(ta*.71+q.x*4.4))*(.003+.006*g);
float tajuk=texture2D(N,q*.21+vec2(.31,.17+.012*sin(ta*.23))).a+.19*smoothstep(-.15,-1.05,q.x)-.08,lebat=(.07+.93*smoothstep(.36,.60,tajuk))*bg1.w,cab=0.;
if(bg1.x>0.){vec2 qb=vec2(q.x*.40-q.y*.917,q.x*.917+q.y*.40);float x=qb.x+1.65,yy=qb.y+.07*sin(x*4.6+qb.y*1.3)-.13*x*sin(qb.y*1.1+1.)+.016*g*x*sin(ta*.8+qb.y*2.),fi=floor((yy+.9)/.5),dy=mod(yy+.9,.5)-.25,th=mix(.050,.010,clamp(x/1.6,0.,1.));      // dahan-dahan searah jatuhnya cahaya (matahari di kiri depan, jadi dari kiri bawah ke kanan atas layar), berjarak setengah satuan, melengkung, makin ke ujung makin ramping dan makin bergoyang
cab=1.-smoothstep(th-.002,th+e*.22+.004,abs(dy));
float xs=x+fi*.07,u=mod(xs,.24),sg=mod(floor(xs/.24)+fi,2.)*2.-1.,dr=abs(dy*sg-u*1.1)*.67;cab=max(cab,(1.-smoothstep(.006,.013+e*.18,dr))*step(0.,dy*sg));      // ranting kecil, berselang kiri kanan
lebat=mix(lebat,(1.-smoothstep(.03,.24,abs(dy)))*bg1.w,bg1.x);cab*=bg1.x;}                                                                       // daunnya berkumpul di sepanjang dahan
vec2 q2=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6),q3=vec2(q.x*.5-q.y*.866,q.y*.5+q.x*.866);
float d=max(max(ranting(q+s,6.3*k,lebat,g,e),ranting(q2-s,9.1*k,lebat,g,e)),max(ranting(q3+s*1.5,13.7*k,lebat*.9,g,e),ranting(q2*1.9+s*2.+.37,10.3*k,lebat*.8*rinci,g,e)));
d=max(d,cab);if(bg2.w>0.)d=max(d,bg2.w*.62*smoothstep(.50,.74,texture2D(N,q*.85+s*3.+.61).a+.10*smoothstep(-.2,-1.1,q.x)));      // tajuk yang jauh di atas: bayangannya kabur dan lebih muda
return 1.-d*sisi;}
// 1.38 · cahaya sian yang dipantulkan kolam di kanan bawah ke kiri atas: beriak seperti jaring cahaya di bawah jembatan, makin lemah makin tinggi dari air
const vec3 SIAN=vec3(.16,.93,.90),KE_KOLAM=vec3(.6247,-.5844,.5180);
float jaring(vec3 w){vec2 q=vec2(w.x+w.z*.6,w.y*1.3-w.z*.4)*1.7;return min(texture2D(N,q+vec2(t*.021,t*.034)).b,texture2D(N,q*1.23+vec2(-t*.027,t*.019)+.41).b);}`;
const S = {
  langit: SENI,                                                                                          // laptop: lukisan cahaya, lihat seni.js
  // HP: lukisan cahaya di balik hutan, hutannya di balik miniatur: empat lapis dari hutan.webp (jauh, tengah, dekat, bingkai), makin jauh makin muda (sian), makin dekat makin toska tua
  hutan: [`attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,.9999,1.);}`,
    `varying vec2 v;uniform sampler2D N,H;uniform float t,asp;uniform vec2 geser;
${SENI_FUNGSI}float lapis(vec2 q,vec2 o){q.x=abs(mod(q.x+1.,2.)-1.);q=clamp(q,vec2(.004,.008),vec2(.996,.992));return texture2D(H,(q+o)*.5).r;}
void main(){float h=v.y*.5+.5;vec2 k=vec2(min(asp*.27,max(asp*.27,.24)),.5),u=vec2(.5+v.x*k.x,1.-h),gs=geser*k*vec2(-1.,1.);
vec3 sian=vec3(.66,.97,.95),muda=vec3(.36,.78,.78),tua=vec3(.030,.170,.172);
vec2 pc=(v-vec2(-.05,.42))*vec2(min(asp,1.)*1.1,1.);float inti=exp(-dot(pc,pc)*1.15);
vec3 c=sqrt(seni(v-geser,t,asp));c+=sian*inti*.10*h;
float kabut=texture2D(N,vec2(v.x*asp*.10+t*.0045,h*.22-t*.0012)).b;
float a=lapis(u+gs*.85+vec2(0.,.02),vec2(0.,0.)),g=smoothstep(.07,.24,a);a=max(a,.37);c=mix(c,mix(vec3(.10,.42,.43),vec3(.42,.80,.77),smoothstep(.2,.85,a)*.75+inti*.30)*(.55+.55*h),g*.62);
c=mix(c,sian*(.55+.5*h),clamp(kabut*1.1-.18,0.,1.)*smoothstep(.95,.25,h)*.24);
a=lapis(u+gs*.70+vec2(sin(t*.23+h*3.)*.0010,0.),vec2(1.,0.));g=smoothstep(.07,.24,a);a=max(a,.37);c=mix(c,mix(vec3(.035,.225,.225),vec3(.16,.52,.48),smoothstep(.22,.85,a))*(.55+.60*h)+inti*vec3(.05,.12,.11),g*.93);
c=mix(c,vec3(.22,.58,.57),clamp(kabut-.25,0.,1.)*(1.-h)*.45);
float sn=texture2D(N,vec2((v.x*asp+v.y*.55)*.17+t*.004,.31)).b*texture2D(N,vec2((v.x*asp+v.y*.5)*.41-t*.006,.7)).b;c+=vec3(.42,.52,.40)*smoothstep(.12,.48,sn)*smoothstep(.15,.95,h)*(.25+inti)*.34;
a=lapis(u+gs*.50+vec2(sin(t*.31+h*4.)*.0022,sin(t*.4+v.x*3.)*.0012),vec2(0.,1.));g=smoothstep(.07,.24,a);a=max(a,.37);c=mix(c,mix(vec3(.010,.085,.088),vec3(.045,.255,.235),smoothstep(.22,.85,a))*(.6+.55*h),g*.97);
c*=mix(.62,1.,smoothstep(0.,.35,h))*(1.-.22*smoothstep(.5,1.5,length(v*vec2(.9,.8))));gl_FragColor=vec4(c,1.);}`],
  // daun besar yang kabur di sudut layar, di depan segalanya
  bingkai: [`attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`,
    `varying vec2 v;uniform sampler2D H;uniform float t,asp,kuat;uniform vec2 geser;void main(){vec2 s=sign(v),d=(1.-abs(v))*vec2(max(asp*.34,.45),asp<1.?1.2:.75);vec2 q=vec2(s.x>0.?1.-d.x:d.x,s.y>0.?d.y:1.-d.y)+geser*vec2(.10,.08)*vec2(1.,1.)+vec2(sin(t*.7+s.x)*.004,sin(t*.9+s.y*2.)*.005);q=clamp(q,vec2(.004,.008),vec2(.996,.992));
float a=texture2D(H,(q+1.)*.5).r,g=smoothstep(.03,.30,a)*kuat;gl_FragColor=vec4(mix(vec3(.008,.07,.072),vec3(.03,.20,.185),smoothstep(.3,.75,a))*g,g);}`],
  padat: [`attribute vec4 p;attribute vec2 u;uniform mat4 VP;uniform float t,ayun;varying vec2 vu;varying vec3 w;
void main(){w=p.xyz;float a=max(p.w,0.);a=a*a*ayun;w.x+=a*(sin(t*1.15+w.x*4.+w.z*5.)*.017+sin(t*2.9+w.x*19.+w.y*15.)*.0035);w.z+=a*sin(t*.9+w.x*6.)*.009;w.y+=a*sin(t*2.3+w.z*21.+w.x*9.)*.0025;vu=u;gl_Position=VP*vec4(w,1.);}`,
    `varying vec2 vu;varying vec3 w;uniform sampler2D T;uniform float klip,teduh,sian;${NOISE}UMUM
void main(){
#ifdef PANTUL
if(w.y<klip)discard;
#endif
vec3 c=dari(texture2D(T,vu).rgb);
#ifndef PANTUL
#ifndef DAUN
if(w.z>.895&&w.y<-.485&&w.y>-.72){float b=smoothstep(.0,.16,c.b-c.r)*smoothstep(.44,.26,abs(w.x-.05));if(b>0.){vec2 q=w.xy*vec2(4.6,3.4);float k=min(texture2D(N,q+vec2(t*.020,t*.013)).b,texture2D(N,q*1.21-vec2(t*.017,-t*.02)).b);c*=1.+b*(pow(k,4.)*2.4-.10);}}    // kaca akuarium di depan ikut berkilau
#else
c*=.94+.18*smoothstep(.35,.7,texture2D(N,w.xz*.55+vec2(t*.012,t*.004)).b);                                          // bayangan awan yang lewat pelan
#endif
float lum=dot(c,vec3(.30,.55,.15)),alas=smoothstep(.90,.84,w.z)+step(-.44,w.y),arah=.55;alas=min(alas,1.);                // alas kayu dan kaca di depan tidak ikut
#ifdef TURUNAN
vec3 nn=normalize(cross(dFdx(w),dFdy(w)));if(dot(nn,eye-w)<0.)nn=-nn;arah=clamp(dot(nn,KE_KOLAM)*.75+.42,0.,1.);
#endif
float tinggi=mix(.30,1.,exp(-max(w.y-(AIRY),0.)*1.35));
#ifdef DAUN
#define KUAT_SIAN .95
#else
#define KUAT_SIAN .42
#endif
c+=(mix(c,vec3(lum),.72)+vec3(.004,.010,.011))*vec3(.30,.90,.95)*arah*arah*(.50+1.5*pow(jaring(w),3.))*tinggi*alas*sian*KUAT_SIAN/(.34+lum);      // sebagian besar dari terangnya, bukan warnanya: daun kuning tetap menerima sian, bukan hijau neon
#ifdef DAUN
c*=mix(vec3(1.),mix(vec3(.62,.74,.70),vec3(1.03,1.02,.99),rimbun(w,1.)),teduh*.45);
#else
c*=mix(vec3(1.),mix(vec3(.27,.40,.52),vec3(1.05,1.03,.97),rimbun(w,1.)),teduh*alas*smoothstep(.015,.16,lum));
#endif
c=udara(c,w);
#endif
gl_FragColor=vec4(ke(c),1.);}`],
  air: [`attribute vec4 p;uniform mat4 VP;varying vec3 w;varying float k;void main(){w=p.xyz;k=floor(p.w*32767./64.+.5);gl_Position=VP*vec4(w,1.);}`,
    `varying vec3 w;varying float k;uniform sampler2D T,A,K,R;uniform vec2 res;uniform vec4 C[6];uniform float CY[6];uniform vec4 bayang;uniform float pantul,mendung,teduh;${NOISE}UMUM
vec2 lereng(vec2 q){return texture2D(N,q).rg*2.-1.;}
void main(){vec2 m=(w.xz+vec2(.962,.922))/1.92;vec4 a=texture2D(A,m);float kaki=clamp(texture2D(K,m).r*1.9,0.,1.);vec2 f=a.rg*2.-1.;float dlm=a.b;vec3 v=normalize(eye-w);
float laju=mix(1.,2.6,1.-kaki);f*=laju;
float p0=fract(t*.22),p1=fract(p0+.5),b=abs(p0*2.-1.);vec2 q=w.xz*3.1;                                               // dua fase arus saling menutupi, jadi tidak pernah kelihatan melompat
vec2 s=mix(lereng(q-f*p0*.34),lereng(q-f*p1*.34+.37),b);s+=.6*mix(lereng(q*2.7-f*p0*.8+.11),lereng(q*2.7-f*p1*.8+.71),b);s+=.35*lereng(q*1.3+vec2(t*.021,-t*.017));
float bergolak=1.+2.4*pow(1.-kaki,2.);s*=.42*bergolak;float jarak=length(eye-w);
float busa=0.,bibir=1.-smoothstep(.03,.22,dlm);                                                                          // riak hanya di kolam tempat ia lahir (setinggi permukaannya), mereda di bibir batu dan berdecak di sana
for(int i=0;i<6;i++){vec4 c=C[i];float u=t-c.z;if(u>0.&&u<3.2&&abs(w.y-CY[i])<.03){vec2 d=w.xz-c.xy;float r=length(d)+1e-4,x=r-u*.19;float g=exp(-x*x*900.)*exp(-u*1.25)*c.w;s+=d/r*sin(x*105.)*g*2.6*(1.-bibir*.9);busa+=g*g*.35*step(u,.7)+g*bibir*.55*smoothstep(.1,.5,u);}}
float dalam=smoothstep(0.,.7,dlm);vec2 bias=s*.0125*(.25+dalam);vec3 dasar=dari(texture2D(T,(w.xz+bias+.92)/1.84).rgb);
vec2 cq=(w.xz+bias*2.)*2.6;float ks=min(texture2D(N,cq+vec2(t*.023,t*.016)).b,texture2D(N,cq*1.17+vec2(-t*.019,t*.022)+.43).b);
float terang=smoothstep(.12,.45,dot(dasar,vec3(.33)));                                                              // kaustik hanya di dasar yang kena matahari
vec3 c=dasar*mix(vec3(1.),vec3(.34,.80,.84),dalam*.72);c+=vec3(.55,.80,.66)*pow(ks,4.)*2.3*terang*(1.-.45*dalam);
float by=1.-bayang.w*smoothstep(1.,.25,length((w.xz-bayang.xy)*vec2(1.,1.7))/bayang.z);float lit=rimbun(vec3(w.x+bias.x*3.,w.y,w.z+bias.y*3.),1.);c*=by*mix(1.,mix(.60,1.03,lit),teduh);
vec3 n=normalize(vec3(-s.x*.30,1.,-s.y*.30));float F=.035+.965*pow(1.-max(dot(n,v),0.),5.);F=clamp(F*1.9+.05,0.,.85);
vec3 r=vec3(.62,.74,.62);if(pantul>.5){r=dari(texture2D(R,clamp(gl_FragCoord.xy/res+vec2(s.x*.022,-abs(s.y)*.030),.002,.998)).rgb);}c=mix(c,r*vec3(.92,1.,.98),F);
vec3 h=normalize(LMATA+v);vec2 s2=s+1.3*lereng(q*6.3+vec2(t*.05,-t*.04));vec3 n2=normalize(vec3(-s2.x*.24,1.,-s2.y*.24));c+=vec3(1.,.93,.74)*pow(max(dot(n2,h),0.),520.)*1.25*by*terang*(1.-smoothstep(3.6,4.4,jarak)*.6)*mix(1.,.25+.85*lit,teduh);
float bz=mix(texture2D(N,q*2.1-f*p0*.6).a,texture2D(N,q*2.1-f*p1*.6+.29).a,b),bh=texture2D(N,q*5.3-f*t*.03).a;
float tepi=(1.-smoothstep(.0,.17,dlm))*.42,jatuh=pow(1.-kaki,1.9)*1.02;busa+=smoothstep(.70,1.12,bz*.52+bh*.26+max(tepi*.75,jatuh)*.66)*clamp(.25+jatuh,0.,.95);
c=mix(c,vec3(.86,.94,.92)*(.55+.45*terang),clamp(busa,0.,.94));gl_FragColor=vec4(ke(udara(c,w)),1.);}`],
  jatuh: [`attribute vec3 p;attribute vec4 n;uniform mat4 VP;uniform float lapis;varying vec3 w,vn;varying float tp;void main(){vn=normalize(n.xyz*2.-1.);tp=n.w;w=p+vn*lapis*.011;gl_Position=VP*vec4(w,1.);}`,
    `varying vec3 w,vn;varying float tp;uniform float lapis;${NOISE}UMUM
void main(){float atas=w.y>.168?.575:w.y>-.262?.172:w.y>-.33?-.25:w.y>-.42?-.318:-.41;float jt=max(atas-w.y,0.),lurus=1.-smoothstep(.45,.9,vn.y);
float a=w.x+w.z*.30,v=sqrt(jt+.006)*2.15-t*(.62+.10*lapis);                      // akar jarak = waktu jatuh, jadi air makin cepat ke bawah
float ge=texture2D(N,vec2(a*.9+lapis*.31,t*.045)).b-.5;a+=ge*.012*jt*4.;
float tali=texture2D(N,vec2(a*2.3+lapis*.37,v*.34)).a,benang=texture2D(N,vec2(a*7.9+lapis*.13,v*.72+.3)).a,serat=texture2D(N,vec2(a*19.,v*1.1+.6)).a;
float gelora=texture2D(N,vec2(a*.8,v*.22-t*.05)).b;float d=tali*.52+benang*.34+serat*.20+gelora*.28;
float pecah=smoothstep(.0,.42,jt);float al=smoothstep(mix(.56,.70,lapis),mix(.96,1.06,lapis),d+pecah*.06+(1.-lurus)*.05);
al=mix(al*.86+.10*lurus,al*.62,lapis);float teduh=.60+.40*smoothstep(-.2,.7,dot(vn,LMATA));
vec3 c=mix(vec3(.20,.38,.41),vec3(.86,.93,.92),smoothstep(.52,1.02,d+.10*lapis))*mix(.45,1.05,teduh);c+=vec3(.3,.25,.12)*pow(max(serat*benang*2.,0.),4.)*.4;
al*=smoothstep(0.,.55,tp+(d-.75)*.9);gl_FragColor=vec4(ke(udara(c,w))*al,al);}`],
  butir: [`attribute vec4 o;attribute vec2 c;attribute vec4 s;uniform mat4 VP;uniform vec3 kanan,atas;uniform float t;uniform vec4 B[4];uniform float BY[4];uniform float jenis;varying vec2 q;varying float al,jn;
void main(){float j=o.w,u;vec3 w=o.xyz;float z=s.z;q=c;jn=j;vec3 X=kanan,Y=atas;
if(j<.5){u=fract(t*s.y+s.x);w+=vec3(sin(s.x*40.+u*2.)*.05,u*.20*(.5+s.w),u*.13);z*=.45+u*1.1;al=sin(3.1416*u);al*=al*.17;}
else if(j<1.5){u=fract(t*s.y*3.+s.x);float d=u*.55;w+=vec3((s.w-.5)*.22*d*2.,.34*d*(.5+s.x*.8)-.9*d*d,.16*d*2.*s.w);al=(1.-u)*.8;}
else if(j<2.5){u=fract(t*s.y*.35+s.x);w+=vec3(sin(t*.31+s.x*50.)*.09,sin(t*.23+s.w*40.)*.06,cos(t*.27+s.w*30.)*.07);al=sin(3.1416*u)*(.45+.55*sin(t*1.7+s.x*60.));}
else{int i=int(s.w*3.99);vec4 b=B[0];float yb=BY[0];if(i==1){b=B[1];yb=BY[1];}else if(i==2){b=B[2];yb=BY[2];}else if(i==3){b=B[3];yb=BY[3];}u=t-b.w;float e=abs(b.z);if(u<0.||u>.95||e<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
float an=s.x*6.283,vx=.05+.13*s.y;w=vec3(b.x,yb,b.y)+vec3(cos(an)*vx*u,(.30+.34*s.y)*e*u-.86*u*u,sin(an)*vx*u*.8);if(w.y<yb-.004){gl_Position=vec4(2.,2.,2.,1.);return;}z*=.6+.7*e;al=1.-u*.7;}
w+=(X*c.x+Y*c.y)*z;gl_Position=VP*vec4(w,1.);}`,
    `precision mediump float;varying vec2 q;varying float al,jn;void main(){float r=dot(q,q);if(r>1.)discard;float a=jn<.5?pow(1.-r,1.5):smoothstep(1.,.25,r);vec3 c=jn>1.5&&jn<2.5?vec3(1.,.93,.62):vec3(.95,.99,.97);a*=al;float tambah=jn>1.5&&jn<2.5?0.:1.;gl_FragColor=vec4(c*a,a*tambah);}`],
  sinar: [`attribute vec3 p;attribute vec2 u;uniform mat4 VP;varying vec2 v;void main(){v=u;gl_Position=VP*vec4(p,1.);}`,
    // 1.38 · beberapa berkas ramping, bukan satu pita lebar: bergeser pelan, bernapas, dan berkedip waktu daun lewat di celahnya. Cahayanya sebagian menggantikan
    // warna di bawahnya (alfa > 0), jadi air terjun yang sudah putih tidak ikut terbakar.
    `precision mediump float;varying vec2 v;uniform sampler2D N;uniform float ts,ks;void main(){float x=v.x+(v.y-.5)*(v.x-.5)*.12;
float pita=texture2D(N,vec2(x*.37+ts*.0042,.52+ts*.0031)).a*1.15-texture2D(N,vec2(x*1.9-ts*.011,.21+ts*.002)).a*.38;
float celah=texture2D(N,vec2(x*.9+.3,ts*.023+v.y*.05)).b,napas=.62+.38*sin(ts*.29+x*4.)*sin(ts*.17+1.3);
float a=smoothstep(.40,.72,pita)*(1.-.78*smoothstep(.42,.86,celah))*napas;
a*=smoothstep(0.,.3,v.y)*smoothstep(1.,.35,v.y)*smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x)*.24*ks;
gl_FragColor=vec4(mix(vec3(1.,.90,.64),vec3(.70,.96,.86),v.y)*a,a*.7);}`],
  // 1.38 · lapisan kedua di atas boneka (pustakanya sendiri tidak diubah): cahaya sian dari kolam di kanan bawah, dan bayangan daun yang lewat di badan mereka.
  // Keluarannya: rgb = cahaya yang ditambahkan, a = seberapa teduh; dicampur dengan (ONE, SRC_ALPHA).
  kain: [`attribute vec3 p,n;attribute vec4 c;uniform mat4 M,VP,KD;uniform mat3 NM;varying vec3 vn,vw,w;varying vec4 vc;void main(){vec4 q=M*vec4(p,1.);vw=q.xyz;w=(KD*q).xyz;vn=NM*n;vc=c;gl_Position=VP*q;}`,
    `varying vec3 vn,vw,w;varying vec4 vc;uniform vec3 mata,arahSian;uniform float teduh,sian,teduhB;${NOISE}UMUM
void main(){vec3 n=normalize(vn),v=normalize(mata-vw);if(dot(n,v)<-.2)n=-n;vec3 b=pow(vc.rgb,vec3(2.2));
float d=dot(n,arahSian),k=max((d+.12)/1.12,0.);k*=k*k;float rim=pow(1.-max(dot(n,v),0.),2.0)*smoothstep(-.35,.45,d);
vec3 tambah=(b*.40+vec3(.07,.10,.11))*vec3(.22,.90,.96)*(k*(.55+.5*pow(jaring(w*.8),2.))+rim*1.8)*sian;
gl_FragColor=vec4(tambah,teduhB>0.?mix(1.,mix(.79,1.,rimbun(w,0.)),teduh*teduhB):1.);}      // teduhB 0 (bawaan): bayangan daun tidak jatuh ke boneka`],
  // 1.38 · pelangi tipis di kabut kaki air terjun (mataharinya di belakang kita, di kiri atas, jadi busurnya naik dari kanan bawah) dan tepi layar yang meneduh
  pelangi: [`attribute vec2 a;uniform mat4 VP;varying vec2 v;varying vec3 w;void main(){v=a;w=vec3(-.02+a.x*.62,-.10+a.y*.42,-.12);gl_Position=VP*vec4(w,1.);}`,
    `precision mediump float;varying vec2 v;varying vec3 w;uniform sampler2D N;uniform float t,kuat;void main(){float r=length(w.xy-vec2(.46,-.78)),u=(r-.62)/.085;if(u<0.||u>1.)discard;
vec3 c=clamp(vec3(abs(u*6.-3.)-1.,2.-abs(u*6.-2.),2.-abs(u*6.-4.)),0.,1.).bgr;float a=sin(u*3.1416);a*=a*smoothstep(1.,.35,length(v))*(.55+.45*texture2D(N,vec2(w.x*.4+t*.012,w.y*.4-t*.008)).a)*kuat*.34;gl_FragColor=vec4(c*a,0.);}`],
  tepi: [`attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`, `precision mediump float;varying vec2 v;uniform float kuat;void main(){float r=smoothstep(.55,1.45,length(v*vec2(.92,.80)));gl_FragColor=vec4(mix(vec3(1.),vec3(.16,.34,.36),r*kuat),1.);}`],
  noda: [`attribute vec2 a;uniform mat4 VP;uniform vec4 o;varying vec2 v;void main(){v=a;gl_Position=VP*vec4(o.x+a.x*o.w,o.y,o.z+a.y*o.w*.8,1.);}`, `precision mediump float;varying vec2 v;uniform float gelap;void main(){float r=dot(v,v);gl_FragColor=vec4(.01,.07,.06,1.)*gelap*smoothstep(1.,.1,r);}`],
  papan: [`attribute vec3 p;attribute vec2 u;uniform mat4 VP;varying vec2 v;void main(){v=u;gl_Position=VP*vec4(p,1.);}`, `precision mediump float;varying vec2 v;uniform sampler2D T;void main(){gl_FragColor=texture2D(T,v);}`],
};
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rot = (x, y, z, a, b, c, s) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return new Float32Array([cb * cc * s, (ca * sc + sa * sb * cc) * s, (sa * sc - ca * sb * cc) * s, 0, -cb * sc * s, (ca * cc - sa * sb * sc) * s, (sa * cc + ca * sb * sc) * s, 0, sb * s, -sa * cb * s, ca * cb * s, 0, x, y, z, 1]); };

export { AIR, LV, JANGKAR, SKALA };
export class Dunia extends PlushScene {
  constructor(canvas, { aset, kecil = false, reduksi = false, ...o } = {}) {
    super(canvas, { maxDpr: 2, ...o }); const gl = this.gl; this.aset = aset; this.kecil = kecil; this.reduksi = reduksi; this.waktu = 0; this.lalu = 0; this.siap = false; this.P = {}; this.G = {}; this.X = {};
    this.jauh = 3.4; this.cam = { yaw: 0, pitch: TILT, dist: 4, ke: [0, 0, 0] }; this.m = 0; this.mKe = 0; this.dekat = 0; this.dekatKe = 0; this.turun = 0; this.turunKe = 0; this.tenang = 0; this.goyang = { x: 0, y: 0, tx: 0, ty: 0 }; this.C = new Float32Array(24).fill(-9); this.CY = new Float32Array(6).fill(AIR); this.iC = 0; this.B = new Float32Array(16).fill(-9); this.iB = 0; this.BY = new Float32Array(4).fill(AIR); this.bayang = [0, JANGKAR[2], .12, 0];
    this.teduh = 1.16; this.sian = .675;
    // 1.38 · yang bisa diatur (dan dicoba di penampil "Mata Jitu: bayangan, berkas, kabut"). bay: ranting 0..1 (dahan dan ranting ikut tergambar), tepi 0 tajam … .2 kabur, ukuran daun, lebat, batas = x dunia tempat
    // bayangannya berhenti (kiri negatif), jauh = lapis tajuk jauh yang kabur, angin = laju goyangnya, boneka = jatuh ke Ngunguk & Cegu atau tidak. kab: kabut di kaki air terjun. sinarLaju/sinarKuat: berkas cahaya
    // di antara pohon. berkasLaju: berkas emas di lukisan langit. pelangi dan tepiGelap: 0 = tidak ada.
    this.bay = { ranting: 0, tepi: .13, ukuran: 1.6, lebat: 1.064, batas: -.243, jauh: 1, angin: .58, boneka: 0 }; this.kab = { x: .256, y: -.206, pekat: .162, lebar: 1.31, laju: 4.08 }; this.sinarLaju = 3.44; this.sinarKuat = 1.288; this.berkasLaju = 3.52; this.pelangi = .743; this.tepiGelap = .47; /* pilihan Ejak dari penampil percobaan, 24 Des 2026 */ this.jam = { angin: 0, kab: 0, sinar: 0, berkas: 0 }; this.fr = { W: 333, T: 720, U: 63, TANAH: 96 }; this.pantulan = true; this.hitung = 0; this.jari = new Float32Array(JARI * 4); this.ke = 0;
    if (!this.u32 || gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < 6) throw new Error('GPU terlalu sederhana');
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision > 0 ? 'highp' : 'mediump', v3 = a => `vec3(${a.map(x => x.toFixed(4))})`;
    this.prog_ = (nama, def = '', dasar = nama) => {
      const [a, b] = S[dasar], um = UM.replace('JAUH', '3.55'), rapikan = s => s.replace('UMUM', um).replaceAll('LMATA', v3(L)).replaceAll('AIRY', AIR.toFixed(4)), fs = rapikan(b), pr = gl.createProgram();
      for (const [ty, s] of [[gl.VERTEX_SHADER, def + 'precision highp float;' + rapikan(a)], [gl.FRAGMENT_SHADER, def + (fs.startsWith('precision') ? '' : `precision ${hp} float;`) + fs]]) { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(nama + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(nama + ': ' + gl.getProgramInfoLog(pr));
      const u = {}, at = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(pr, n); } for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(pr, i).name; at[n] = gl.getAttribLocation(pr, n); } return this.P[nama] = { pr, u, at };
    };
    this.prog_('langit'); this.prog_('hutan'); this.prog_('bingkai'); const tur = gl.getExtension('OES_standard_derivatives') ? '#extension GL_OES_standard_derivatives : enable\n#define TURUNAN\n' : '';      // arah permukaan dari turunan, untuk cahaya pantulan kolam
    this.prog_('tanah', tur, 'padat'); this.prog_('daun', tur + '#define DAUN\n', 'padat'); this.prog_('kain'); this.prog_('pantul', '#define PANTUL\n', 'padat'); for (const n of ['air', 'jatuh', 'butir', 'sinar', 'papan', 'noda', 'pelangi', 'tepi']) this.prog_(n);
    this.G.petak = this.buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])); this.G.layar = { a: this.buf(new Float32Array([-1, -1, 3, -1, -1, 3])) }; { const v = [], x = .62, y = .55; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const a = sx, b = sx * (1 - x), c = sy, d = sy * (1 - y); v.push(a, c, b, c, b, d, a, c, b, d, a, d); } this.G.sudut = this.buf(new Float32Array(v)); } this.arahKam = [0, 0]; this.geserLangit = [0, 0]; this.kuatBingkai = 1; this.derau(); this.rakitRakit(); this.papanNama(); this.berkasSinar();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.hilang = true; this.padaHilang?.(); });
  }
  buf(d, t = this.gl.ARRAY_BUFFER) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); if (d.byteLength > 2e5) gl.getError(); return b; }      // yang besar ditunggu diterima dulu (lihat kirim())
  tex(src, { mip = true, ulang = false, w, h } = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    this.saring(mip, ulang); return t;
  }
  saring(mip, ulang, aniso = 2) {
    const gl = this.gl, T = gl.TEXTURE_2D; if (mip) { gl.generateMipmap(T); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, aniso); }
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const q = ulang ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, q); gl.texParameteri(T, gl.TEXTURE_WRAP_T, q);
  }
  /** Gambar besar dikirim ke kartu grafis sepotong demi sepotong (256 baris), bukan sekaligus: Chrome menyimpan penampung kirimannya selama halaman terbuka, sebesar potongan
   *  terbesarnya (sampai 16 MB). jeda = ms di antara dua potong, supaya gerak yang sedang jalan tidak tersendat. → tekstur, atau null kalau dunianya sudah tidak ada */
  async kirim(im, { mip = true, aniso = 2, jeda = 0 } = {}) {
    const gl = this.gl, w = im.width, h = im.height, POT = 256, T = gl.TEXTURE_2D; if (h <= POT) return this.tex(im, { mip });
    const t = gl.createTexture(), ikat = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
    ikat(); gl.texImage2D(T, 0, gl.RGB, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    for (let y = 0; y < h; y += POT) {
      let p; try { p = await createImageBitmap(im, 0, y, w, Math.min(POT, h - y), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (_) { gl.deleteTexture(t); return this.tex(im, { mip }); }      // peramban yang tidak bisa memotong: sekaligus saja
      if (this.mati || gl.isContextLost()) { p.close(); return null; } ikat(); gl.texSubImage2D(T, 0, 0, y, gl.RGB, gl.UNSIGNED_BYTE, p); p.close(); gl.getError();      // menunggu potongannya diterima: kalau tidak, penampungnya ikut membesar
      if (jeda) await new Promise(r => setTimeout(r, jeda));
    }
    if (this.mati || gl.isContextLost()) return null; ikat(); this.saring(mip, false, aniso); return t;
  }
  /** Satu gambar derau berulang 256²: RG lereng riak, B awan dan jaring kaustik, A helai. */
  derau() {
    const n = 256, F = (seed, f) => { const g = new Float32Array(f * f); let s = seed * 7919 + 13; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; g[i] = (s & 0xffff) / 0xffff; } return (x, y) => { x = x * f / n; y = y * f / n; const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => g[(j % f) * f + (i % f)]; return lerp(lerp(q(X, Y), q(X + 1, Y), a), lerp(q(X, Y + 1), q(X + 1, Y + 1), a), b); }; };
    const o = [F(1, 8), F(2, 16), F(3, 32), F(4, 64)], fb = (x, y) => o[0](x, y) * .5 + o[1](x, y) * .27 + o[2](x, y) * .15 + o[3](x, y) * .08, H = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = fb(x, y);
    // jaring kaustik: jarak ke titik terdekat kedua dikurangi yang pertama, berulang
    const sel = 9, pt = []; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < sel * sel; i++) pt.push([r(), r()]);
    const p2 = [F(5, 16), F(6, 32), F(7, 64), F(8, 128)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4, h = (a, b) => H[((b + n) % n) * n + (a + n) % n]; d[i] = clamp(.5 + (h(x + 1, y) - h(x - 1, y)) * 7.5) * 255; d[i + 1] = clamp(.5 + (h(x, y + 1) - h(x, y - 1)) * 7.5) * 255;
      const wx = x / n * sel + (o[1](x, y) - .5) * .9, wy = y / n * sel + (o[1](y, x) - .5) * .9, cx = Math.floor(wx), cy = Math.floor(wy); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const q = pt[((cy + j + sel) % sel) * sel + (cx + k + sel) % sel], e = Math.hypot(cx + k + q[0] - wx, cy + j + q[1] - wy); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
      d[i + 2] = clamp(1 - (b - a) * 1.5) * 255; d[i + 3] = clamp((p2[0](x, y) * .36 + p2[1](x, y) * .30 + p2[2](x, y) * .20 + p2[3](x, y) * .14 - .5) * 1.7 + .5) * 255;
    }
    this.X.N = this.tex(d, { w: n, h: n, ulang: true });
  }
  rakitRakit() {                                                                                       // rakit bambu kecil untuk Cegu, digambar dengan cara yang sama seperti bonekanya
    const pos = [], nrm = [], col = [], idx = [], tabung = (cx, cy, cz, r, l, ax, c, k = 9, ruas = 5) => { for (let i = 0; i <= ruas * 2; i++) { const u = i / (ruas * 2), b = i % 2 ? 1 : 1.07, q = (u - .5) * l, dasar = pos.length / 3; for (let j = 0; j < k; j++) { const a = j / k * 6.2832, y = Math.cos(a), z = Math.sin(a), sh = (i % 2 ? 1 : .72) * (.9 + .1 * Math.sin(cx * 9 + cz * 23)); pos.push(...(ax ? [cx + z * r * b, cy + y * r * b, cz + q] : [cx + q, cy + y * r * b, cz + z * r * b])); nrm.push(...(ax ? [z, y, 0] : [0, y, z])); col.push(c[0] * sh, c[1] * sh, c[2] * sh, 0); if (i) { const p = dasar - k + j, n = dasar - k + (j + 1) % k; idx.push(p, n, dasar + j, n, dasar + (j + 1) % k, dasar + j); } } } };
    for (let i = 0; i < 7; i++) tabung((i % 2 ? .03 : -.03), -.07, (i - 3) * .148, .078, 2.2 + (i % 3) * .07, 0, i % 2 ? [.80, .69, .36] : [.72, .64, .33]); for (const x of [-.78, .78]) tabung(x, -.005, 0, .035, 1.05, 1, [.48, .35, .19], 7, 3);
    this.rakit = { name: 'rakit', center: [0, 0, 0], height: .2, nodes: [{ name: 'rakit', pivot: [0, 0, 0], mesh: { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col), idx: new Uint16Array(idx) } }] }; this.rakitB = this._upload(this.rakit);
  }
  papanNama() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 134; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 134); gr.addColorStop(0, '#d9b777'); gr.addColorStop(.5, '#b98f4c'); gr.addColorStop(1, '#94692f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 134); g.strokeStyle = 'rgba(70,42,14,.55)'; g.lineWidth = 5; g.strokeRect(9, 9, 494, 116); g.fillStyle = '#3a2410'; g.font = '600 62px Newsreader, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '9px'; } catch (_) {} g.fillText('MATA JITU', 260, 71);
    const t = this.X.papan; if (t) this.gl.deleteTexture(t); this.X.papan = this.tex(c, { mip: false }); const x = .178, y0 = -.808, y1 = -.714, z = .940; this.G.papan ||= { p: this.buf(new Float32Array([-x, y0, z, 0, 1, x, y0, z, 1, 1, x, y1, z, 1, 0, -x, y0, z, 0, 1, x, y1, z, 1, 0, -x, y1, z, 0, 0])), n: 6 };
  }
  berkasSinar() { const v = []; for (const [x, z, l] of [[-.30, -.10, .85], [.22, .18, .6]]) { const A = [x - .55, .95, z], B = [x - .55 + l, .95, z], C = [x + l, -.42, z + .25], D = [x, -.42, z + .25]; for (const [p, u, w] of [[A, 0, 0], [B, 1, 0], [C, 1, 1], [A, 0, 0], [C, 1, 1], [D, 0, 1]]) v.push(...p, u, w); } this.G.sinar = { p: this.buf(new Float32Array(v)), n: v.length / 5 }; }

  async gambar(f) { const r = await fetch(this.aset(f)); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.blob(); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (_) { const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im; } }
  async muat(maju = () => {}) {
    const k = this.kecil ? '-1k' : '-2k', daftar = [['tanah', `tanah${k}.webp`], ['daun', `daun${k}.webp`], ['atas', 'atas.webp'], ['air', 'air.png'], ['kaki', 'kaki.png']]; if (this.hutan) daftar.push(['hutan', 'hutan.webp']); let n = 0; const total = daftar.length + 2, naik = () => maju(++n / total);
    const gambar = async f => { const im = await this.gambar(f); naik(); return im; };
    const geo = async () => { const r = await fetch(this.aset('mata-jitu-3.bin')); if (!r.ok) throw new Error('mata-jitu ' + r.status); let a = await r.arrayBuffer(); if (new Uint8Array(a, 0, 1)[0] === 31) a = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); naik(); return a; };
    const kaki = fetch(this.aset('kaki.json')).then(r => r.json()).then(j => { naik(); return j; });
    const [g, titik, ...im] = await Promise.all([geo(), kaki, ...daftar.map(d => gambar(d[1]))]); if (this.mati) return; const t0 = performance.now(); this.urai(g); this.butiran(titik);
    for (let i = 0; i < im.length; i++) { this.X[daftar[i][0]] = await this.kirim(im[i], { mip: i < 3 || i === 5 }); im[i].close?.(); if (performance.now() - t0 > 30) await new Promise(r => setTimeout(r)); if (this.mati) return; }
    this.siap = true;
  }
  /** HP memakai hutan, laptop memakai lukisan cahaya. Gambar hutannya baru diunduh kalau perlu. */
  async latarHutan(ya) { this.hutan = ya; if (ya && this.siap && !this.X.hutan) { const im = await this.gambar('hutan.webp'); if (!this.mati && !this.X.hutan) this.X.hutan = await this.kirim(im); im.close?.(); } }
  /** Tukar satu tekstur dengan yang lebih rinci sesudah adegannya jalan, satu potong per gambar. */
  async rincikan(nama, berkas) {
    const gl = this.gl, im = await this.gambar(berkas); if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < im.width || this.mati) { im.close?.(); return false; }
    const t = await this.kirim(im, { aniso: 4, jeda: 34 }); im.close?.(); if (!t) return false; if (!this.siap) { gl.deleteTexture(t); return false; }      // dilepas di tengah jalan (js/latar.js: lepas)
    const lama = this.X[nama]; this.X[nama] = t; if (lama) gl.deleteTexture(lama); return true;
  }
  urai(ab) {                                                                                            // kebalikan t/export.py
    const u = new Uint8Array(ab), hl = new DataView(ab).getUint32(0, true), kepala = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl))), gl = this.gl;
    for (const p of kepala.parts) {
      let o = 4 + hl + p.off; const baca = (n, k) => { const r = new Uint32Array(n); for (let b = 0; b < k; b++) for (let i = 0; i < n; i++) r[i] |= u[o++] << (8 * b); return r; }, delta = (n, k) => { const r = baca(n, k), q = new Int32Array(n); let a = 0; for (let i = 0; i < n; i++) q[i] = a += (r[i] >>> 1) ^ -(r[i] & 1); return q; };
      const x = delta(p.nv, 3), y = delta(p.nv, 3), z = delta(p.nv, 3), e = p.extra.map(k => delta(p.nv, k + 1)), c = baca(p.ni, 3), P = new Int16Array(p.nv * 4), I = new Uint32Array(p.ni); let hw = 0; for (let i = 0; i < p.ni; i++) { I[i] = hw - c[i]; if (!c[i]) hw++; }
      for (let i = 0; i < p.nv; i++) { P[i * 4] = x[i]; P[i * 4 + 1] = y[i]; P[i * 4 + 2] = z[i]; P[i * 4 + 3] = p.name === 'daun' || p.name === 'tanah' ? e[2][i] * 128 : p.name === 'kolam' ? e[0][i] * 64 : 0; }
      const G = this.G[p.name] = { p: this.buf(P), i: this.buf(I, gl.ELEMENT_ARRAY_BUFFER), n: p.ni }; if (p.extra[0] === 2) { const U = new Uint16Array(p.nv * 2); for (let i = 0; i < p.nv; i++) { U[i * 2] = e[0][i]; U[i * 2 + 1] = e[1][i]; } G.u = this.buf(U); } if (p.name === 'jatuh') { const N = new Uint8Array(p.nv * 4); for (let i = 0; i < p.nv; i++) for (let j = 0; j < 4; j++) N[i * 4 + j] = e[j][i]; G.nr = this.buf(N); }
    }
  }
  butiran(titik) {                                                                                      // kabut di kaki air terjun, percik, serbuk cahaya, dan cadangan untuk cipratan
    const v = [], tambah = (o, j, s) => { for (const c of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) v.push(...o, j, ...c, ...s); }, R = Math.random, ak = a => a[Math.floor(R() * a.length)], besar = titik.filter(q => q[3] === 2 || q[3] === 1);
    const nk = this.kecil ? 34 : 54, np = this.kecil ? 90 : 170; for (let i = 0; i < nk; i++) { const q = i % 5 ? ak(besar) : ak(titik); tambah([q[0], q[1] + .01, q[2] + .01], 0, [R(), .10 + R() * .09, (q[3] === 2 ? .075 : .045) + R() * .05, R()]); }
    for (let i = 0; i < np; i++) { const q = i % 3 ? ak(besar) : ak(titik); tambah([q[0], q[1], q[2]], 1, [R(), .35 + R() * .3, .0018 + R() * .0022, R()]); } for (let i = 0; i < 26; i++) tambah([R() * 1.3 - .65, -.3 + R() * .8, R() * .9 - .1], 2, [R(), .3 + R() * .3, .003 + R() * .0025, R()]); this.G.butir = { p: this.buf(new Float32Array(v)), n: v.length / 10 };
    const w = v.length; v.length = 0; for (let i = 0; i < 160; i++) tambah([0, 0, 0], 3, [R(), R(), .003 + R() * .0045, (i % 4 + .5) / 4]); this.G.cipratan = { p: this.buf(new Float32Array(v)), n: v.length / 10 };
  }

  /* ---------- kamera: bidang permainan sejajar layar, garis airnya jatuh tepat di permukaan kolam depan ---------- */
  bingkai(o) { Object.assign(this.fr, o); }
  mode(m, cepat) { this.mKe = m === 'main' ? 1 : 0; if (cepat) this.m = this.mKe; }
  sumbu(yaw, pitch) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return { r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], b: [sy * cp, sp, cy * cp] }; }
  hitungKamera(dt) {
    const f = this.fr, g = this.goyang; this.m += (this.mKe - this.m) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(this.mKe - this.m) < .0005) this.m = this.mKe; g.x += (g.tx - g.x) * (1 - Math.exp(-dt * 4)); g.y += (g.ty - g.y) * (1 - Math.exp(-dt * 4));
    this.dekat += (this.dekatKe - this.dekat) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(this.dekatKe - this.dekat) < .0005) this.dekat = this.dekatKe; this.turun += (this.turunKe - this.turun) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(this.turunKe - this.turun) < .0004) this.turun = this.turunKe; const dk = this.dekat; const m = this.m, e = m * m * (3 - 2 * m), asp = this.canvas.width / this.canvas.height, tn = Math.tan(FOV / 2), Hm = f.T * SKALA, A = this.sumbu(0, TILT), na = (f.T / 2 - f.TANAH) * SKALA, ker = JANGKAR.map((v, i) => v + A.u[i] * na);
    this.main_ = { ...A, k: SKALA, O: JANGKAR }; const Hb = lerp(Math.max(2.25, 1.22 / asp), Math.max(1.12, .70 / asp), dk), diam = (this.reduksi ? 0 : 1) * (1 - .8 * dk), yb = -.16 + Math.sin(this.waktu * .11) * .13 * diam + g.x * .55 * (1 - .6 * dk), pb = .30 + Math.sin(this.waktu * .083) * .025 * diam + g.y * .22;
    const yaw = lerp(yb, 0, e), pitch = lerp(pb, TILT, e), H = lerp(Hb, Hm, e), D = H / 2 / tn, kb = [lerp(0, JANGKAR[0], dk), lerp(lerp(-.20, -.27, clamp((1 - asp) * 1.6)), -.27 - .11 * clamp((1 - asp) * 2), dk), lerp(.16, .62, dk)], S = this.sumbu(yaw, pitch), gs = this.turun * H * (1 - e), ke = kb.map((v, i) => lerp(v, ker[i], e) + S.u[i] * gs), eye = ke.map((v, i) => v + S.b[i] * D);
    const n = Math.max(.3, D - 2.2), fr = D + 3, V = new Float32Array([S.r[0], S.u[0], S.b[0], 0, S.r[1], S.u[1], S.b[1], 0, S.r[2], S.u[2], S.b[2], 0, -dot(S.r, eye), -dot(S.u, eye), -dot(S.b, eye), 1]), P = new Float32Array(16); P[0] = 1 / tn / asp; P[5] = 1 / tn; P[10] = (fr + n) / (n - fr); P[11] = -1; P[14] = 2 * fr * n / (n - fr); this.S = S; this.mata = eye; this.D = D; this.arahKam = [yaw, pitch - .3]; { const J = 2; this.geserLangit = [J * Math.sin(yaw) / (tn * asp * (D + J)), J * (Math.sin(pitch) - Math.sin(.3)) / (tn * (D + J))]; } this.kuatBingkai = (1 - e) * (1 - dk * .6); this.VP = mul(P, V);
  }
  /** Titik panggung (satuan permainan; y dari permukaan air) → dunia. */
  keDunia(x, y = 0) { const A = this.main_ || { ...this.sumbu(0, TILT), k: SKALA, O: JANGKAR }, a = (x - this.fr.W / 2) * A.k, b = y * A.k; return [0, 1, 2].map(i => A.O[i] + A.r[i] * a + A.u[i] * b); }
  cipratan(x, kuat = 1) { const [a, , c] = this.keDunia(x), i = this.iC++ % 6; this.CY[i] = AIR; this.C.set([a, c, this.waktu, kuat], i * 4); if (kuat > .45) this.semprot(a, AIR, c, kuat); }
  semprot(x, y, z, kuat) { const i = this.iB++ % 4; this.BY[i] = y; this.B.set([x, z, clamp(kuat), this.waktu], i * 4); }
  /** Riak (dan percik kalau kuat) di titik dunia mana pun. */
  percik(x, y, z, kuat = 1) { const i = this.iC++ % 6; this.CY[i] = y; this.C.set([x, z, this.waktu, kuat], i * 4); if (kuat > .45) this.semprot(x, y, z, kuat); if (kuat >= .5) this.padaPercik?.(kuat, x, y, z); }
  /** Titik dunia -> piksel di layar (relatif ke kanvas), dan berapa piksel satu satuan dunia di situ. */
  proyeksi(p) { const V = this.VP, k = this.canvas, w = k.clientWidth, h = k.clientHeight; if (!V) return null; const c = [0, 1, 3].map(i => V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i]); return { x: (c[0] / c[2] * .5 + .5) * w, y: (.5 - c[1] / c[2] * .5) * h, px: h / 2 / Math.tan(FOV / 2) / c[2] }; }

  /** Jarak sebuah titik dunia dari mata, diukur sepanjang arah pandang. */
  kedalaman(p) { const b = this.S.b, m = this.mata; return (m[0] - p[0]) * b[0] + (m[1] - p[1]) * b[1] + (m[2] - p[2]) * b[2]; }
  /** Kebalikan proyeksi(): piksel di layar (relatif ke kanvas) pada kedalaman tertentu → titik dunia. Untuk boneka yang sedang dipegang atau dilempar (js/mata-jitu/ulah.js). */
  diKedalaman(x, y, dalam) { const k = this.canvas, w = k.clientWidth, h = k.clientHeight, tn = Math.tan(FOV / 2) * dalam, a = (x / w * 2 - 1) * tn * w / h, b = (1 - y / h * 2) * tn, S = this.S, m = this.mata; return [0, 1, 2].map(i => m[i] + S.r[i] * a + S.u[i] * b - S.b[i] * dalam); }

  /** Sentuhan di layar → riak di kolam depan. Mengembalikan true kalau jarinya memang mengenai air. */
  sentuh(cx, cy) { if (!this.mata) return; const r = this.canvas.getBoundingClientRect(), tn = Math.tan(FOV / 2), x = ((cx - r.left) / r.width * 2 - 1) * tn * r.width / r.height, y = (1 - (cy - r.top) / r.height * 2) * tn, S = this.S, d = [0, 1, 2].map(i => S.r[i] * x + S.u[i] * y - S.b[i]); for (let k = 5; k > 0; k--) { const u = (LV[k] - this.mata[1]) / d[1], px = this.mata[0] + d[0] * u, pz = this.mata[2] + d[2] * u; if (u > 0 && (k === 5 ? pz > .5 && pz < .92 : k === 4 ? pz > .2 && pz <= .6 : k === 3 ? pz > -.15 && pz < .4 : false) && Math.abs(px) < .6) { const i = this.iC++ % 6; this.CY[i] = LV[k]; this.C.set([px, pz, this.waktu, .8], i * 4); return true; } } return false; }
  /** Sentuhan di layar → cincin riak di lukisan cahaya di belakang miniaturnya (js/mata-jitu/seni.js). */
  sentuhLangit(cx, cy, kuat = 1) { if (this.reduksi || !this.mata) return; const r = this.canvas.getBoundingClientRect(); catatSentuh(this, (cx - r.left) / r.width * 2 - 1 - this.geserLangit[0], 1 - (cy - r.top) / r.height * 2 - this.geserLangit[1], this.waktu, kuat); }
  tengok(x, y) { this.goyang.tx = x; this.goyang.ty = y; }

  /* ---------- menggambar ---------- */
  pakai(nama, VP) { const p = this.P[nama], gl = this.gl, u = p.u; gl.useProgram(p.pr); if (u.VP) gl.uniformMatrix4fv(u.VP, false, VP); if (u.t) gl.uniform1f(u.t, this.waktu); this.atur_(u); if (p.u.eye) gl.uniform3fv(p.u.eye, this.mataUdara); this.unit = 0; return p; }
  /** Uniform yang bisa diatur (bayangan daun, kabut, jam berkas), untuk program mana pun yang memakainya. */
  atur_(u) { const gl = this.gl, b = this.bay, k = this.kab, j = this.jam; if (u.bg1) { gl.uniform4f(u.bg1, b.ranting, b.tepi, b.ukuran, b.lebat); gl.uniform4f(u.bg2, b.batas, 0, j.angin, b.jauh); } if (u.kabut) { gl.uniform4f(u.kabut, k.x, k.y, k.pekat, k.lebar); gl.uniform1f(u.tkab, j.kab); } if (u.ts) { gl.uniform1f(u.ts, j.sinar); gl.uniform1f(u.ks, this.sinarKuat); } if (u.tb) gl.uniform1f(u.tb, this.reduksi ? 5 : j.berkas); if (u.teduhB) gl.uniform1f(u.teduhB, b.boneka); }
  ikat(p, n, t) { const gl = this.gl; if (!p.u[n]) return; gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], this.unit++); }
  atr(p, daftar) { const gl = this.gl, on = new Set(); for (const [n, b, sz, ty, norm, st = 0, of = 0] of daftar) { const l = p.at[n]; if (l == null) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, ty, norm, st, of); on.add(l); } for (let i = 0; i < 8; i++) if (!on.has(i)) gl.disableVertexAttribArray(i); }
  padat(prog, nama, VP, ayun, klip) { const gl = this.gl, p = this.pakai(prog, VP), G = this.G[nama]; this.ikat(p, 'T', this.X[nama]); this.ikat(p, 'N', this.X.N); gl.uniform1f(p.u.ayun, ayun); if (p.u.klip) gl.uniform1f(p.u.klip, klip); if (p.u.teduh) gl.uniform1f(p.u.teduh, this.teduh); if (p.u.sian) gl.uniform1f(p.u.sian, this.sian); this.atr(p, [['p', G.p, 4, gl.SHORT, true], ['u', G.u, 2, gl.UNSIGNED_SHORT, true]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_INT, 0); }
  boneka(VP, poses, places, kain = false) {
    const gl = this.gl, A = this.main_, s = this.fr.U * A.k, d = i => (this.mata[i] - A.O[i]), e = ['r', 'u', 'b'].map(k => (d(0) * A[k][0] + d(1) * A[k][1] + d(2) * A[k][2]) / s), M = new Float32Array([...A.r.map(v => v * s), 0, ...A.u.map(v => v * s), 0, ...A.b.map(v => v * s), 0, ...A.O, 1]), asli = this.loc, lo = kain ? this.kain_(mul(VP, M), e, M, A) : asli; this.loc = lo;
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); if (!kain) gl.useProgram(this.prog); gl.uniformMatrix4fv(lo.VP, false, mul(VP, M)); gl.uniform3fv(lo.eye, e); gl.uniform3fv(lo.L, ['r', 'u', 'b'].map(k => dot(L, A[k]))); gl.uniform3fv(lo.sky, [.50, .58, .54]); gl.uniform3fv(lo.gnd, [.22, .30, .25]); gl.uniform3fv(lo.key, [1.02, .92, .74]); gl.uniform4f(lo.Pb, 0, 0, 0, 0);
    const c = places.cegu || {}, r = places.rakit || {}, t = this.waktu, ay = Math.sin(t * 1.5) * .018, tl = TILT * .62; gl.uniform1f(lo.floorY, -.6); this._drawItems(this.rakitB, {}, rot(r.x ?? c.x ?? 0, ay + (r.py || 0), 0, TILT + .04 * Math.sin(t * 1.1), 0, .025 * Math.sin(t * .9) + (r.rz || 0), 1));
    for (const a of this.actors) { const pl = places[a.name] || {}, y = pl.py || 0, pose = poses[a.name] || {}; gl.uniform1f(lo.floorY, y + (pose[a.model.name]?.py || 0) * a.scale); this._drawItems(a.items, pose, rot(pl.x || 0, y + (pl.air ? 0 : ay + (r.py || 0)), (pl.z || 0) + Math.min(Math.max(y, 0), 1.5) * Math.sin(tl), tl, pl.ry || 0, pl.rz || 0, a.scale)); } this.loc = asli;
  }
  /** Boneka yang berdiri di dalam dunia (places[w].dunia = [x, y, z] telapak kakinya): tegak, ikut kedalaman, jadi bisa di balik pohon atau terendam air. */
  diDunia(VP, poses, places, atas = false, kain = false) {
    const gl = this.gl, asli = this.loc, lo = kain ? this.kain_(VP, this.mata, SATU) : asli, sat = 63 * SKALA; this.loc = lo; for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); if (!kain) gl.useProgram(this.prog); gl.uniformMatrix4fv(lo.VP, false, VP); gl.uniform3fv(lo.eye, this.mata); gl.uniform3fv(lo.L, L); gl.uniform3fv(lo.sky, [.50, .60, .58]); gl.uniform3fv(lo.gnd, [.20, .31, .28]); gl.uniform3fv(lo.key, [1.02, .92, .74]); gl.uniform4f(lo.Pb, 0, 0, 0, 0);
    const taruh = (items, pose, pl, sk) => { const [x, y, z] = pl.dunia; gl.uniform1f(lo.floorY, y - .1); this._drawItems(items, pose, rot(x, y, z, pl.rx || 0, pl.ry || 0, pl.rz || 0, sat * sk)); };
    if (!atas && places.rakit?.dunia) taruh(this.rakitB, {}, places.rakit, places.rakit.s || 1); for (const a of this.actors) { const pl = places[a.name]; if (pl?.dunia && !pl.atas === !atas) taruh(a.items, poses[a.name] || {}, pl, a.scale * (pl.s || 1)); } this.loc = asli;
  }
  /** Lapisan cahaya boneka (shader `kain`): memasang programnya dan mengembalikan letak-letak yang dipakai _drawItems() milik pustaka. KD: dari ruang gambarnya ke dunia. */
  kain_(VP, mata, KD, sumbu) {
    const gl = this.gl, P = this.P.kain, u = P.u; gl.useProgram(P.pr); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.KD, false, KD); gl.uniform3fv(u.mata, mata); gl.uniform3fv(u.arahSian, sumbu ? ['r', 'u', 'b'].map(k => dot(KE_KOLAM, sumbu[k])) : KE_KOLAM);
    gl.uniform1f(u.t, this.waktu); gl.uniform1f(u.teduh, this.teduh); gl.uniform1f(u.sian, this.sian); this.atur_(u); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.X.N); gl.uniform1i(u.N, 0); return { p: P.at.p, n: P.at.n, c: P.at.c, M: u.M, NM: u.NM, VP: u.VP };
  }
  /** Sesudah boneka digambar: gambar sekali lagi dengan lapisan cahayanya, ditambah (sian) dan dikali (teduh) di atas warna yang sudah ada. */
  lapisKain(gambar) {
    const gl = this.gl; if (!(this.sian || this.teduh)) return; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2);
    gambar(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND);
  }
  draw(poses = {}, places = {}) {
    if (this.hilang) return; const gl = this.gl, kini = performance.now() / 1000, dt = Math.min(.05, this.lalu ? kini - this.lalu : .016); this.lalu = kini; this.waktu += dt; { const j = this.jam; const sd = v => this.reduksi ? Math.min(1, v) : v; j.angin += dt * sd(this.bay.angin); j.kab += dt * sd(this.kab.laju); j.sinar += dt * sd(this.sinarLaju); j.berkas += dt * sd(this.berkasLaju);      /* gerak dikurangi: tidak lebih cepat dari 1× */ } this.resize(); this.hitungKamera(dt); const w = this.canvas.width, h = this.canvas.height, VP = this.VP; this.hitung++;
    this.mataUdara = [0, 1, 2].map(i => this.mata[i] - this.S.b[i] * (this.D - 3.6));                    // kabut dihitung dari jarak yang tetap, supaya kedua kamera sama jernihnya
    const alam = !!(places.cegu?.dunia || places.rakit?.dunia), cx = places.cegu && !alam ? this.keDunia(this.fr.W / 2 + (places.cegu.x || 0) * this.fr.U) : JANGKAR; this.bayang = [cx[0] + .015, cx[2] + .02, this.fr.U * SKALA * 1.15, places.cegu && !alam ? .62 : 0]; this.alam = alam;
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(0, 0, 0, 0);
    if (this.siap && this.pantulan && !this.hemat && (this.hitung % 2 || this.m !== this.mKe || this.dekat !== this.dekatKe)) this.gambarPantulan(w, h, VP, poses, places);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!this.siap) return;
    const ay = this.reduksi ? .25 : 1; this.padat('tanah', 'tanah', VP, ay); this.padat('daun', 'daun', VP, ay);      /* batang dan akarnya sebagian ada di 'tanah': bobotnya bersambung dengan yang di 'daun', jadi ikut berayun bersama (yang bukan pohon bobotnya 0) */
    let p = this.pakai('air', VP), G = this.G.kolam; this.ikat(p, 'T', this.X.atas); this.ikat(p, 'A', this.X.air); this.ikat(p, 'K', this.X.kaki); this.ikat(p, 'N', this.X.N); this.ikat(p, 'R', this.rt ? this.rt.t : this.X.N); gl.uniform2f(p.u.res, w, h); gl.uniform4fv(p.u.C, this.C); gl.uniform1fv(p.u.CY, this.CY); gl.uniform4fv(p.u.bayang, this.bayang); gl.uniform1f(p.u.teduh, this.teduh); gl.uniform1f(p.u.pantul, this.rt && this.pantulan && !this.hemat ? 1 : 0); this.atr(p, [['p', G.p, 4, gl.SHORT, true]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_INT, 0);
    const hutan = this.hutan && this.X.hutan; p = this.pakai(hutan ? 'hutan' : 'langit'); if (hutan) { this.ikat(p, 'N', this.X.N); this.ikat(p, 'H', this.X.hutan); } if (this.reduksi) gl.uniform1f(p.u.t, 5); else if (p.u.jari) gl.uniform4fv(p.u.jari, this.jari); gl.uniform2f(p.u.geser, this.geserLangit[0], this.geserLangit[1]); gl.uniform1f(p.u.asp, w / h); this.atr(p, [['a', this.G.layar.a, 2, gl.FLOAT, false]]); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    p = this.pakai('papan', VP); this.ikat(p, 'T', this.X.papan); this.atr(p, [['p', this.G.papan.p, 3, gl.FLOAT, false, 20, 0], ['u', this.G.papan.p, 2, gl.FLOAT, false, 20, 12]]); gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (alam) { this.diDunia(VP, poses, places); this.lapisKain(() => this.diDunia(VP, poses, places, false, true)); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (alam && places.noda) { p = this.pakai('noda', VP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -40); this.atr(p, [['a', this.G.petak, 2, gl.FLOAT, false]]); for (const n of places.noda) { gl.uniform4f(p.u.o, n[0], n[1] + .005, n[2], n[3]); gl.uniform1f(p.u.gelap, n[4]); gl.drawArrays(gl.TRIANGLES, 0, 6); } gl.disable(gl.POLYGON_OFFSET_FILL); }
    p = this.pakai('jatuh', VP); G = this.G.jatuh; this.ikat(p, 'N', this.X.N); this.atr(p, [['p', G.p, 3, gl.SHORT, true, 8, 0], ['n', G.nr, 4, gl.UNSIGNED_BYTE, true, 4, 0]]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); for (let i = 0; i < 2; i++) { gl.uniform1f(p.u.lapis, i); gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_INT, 0); }
    this.butir_('butir', VP); if (this.pelangi > 0) { p = this.pakai('pelangi', VP); this.ikat(p, 'N', this.X.N); gl.uniform1f(p.u.kuat, this.pelangi); this.atr(p, [['a', this.G.petak, 2, gl.FLOAT, false]]); gl.drawArrays(gl.TRIANGLES, 0, 6); } p = this.pakai('sinar', VP); this.ikat(p, 'N', this.X.N); this.atr(p, [['p', this.G.sinar.p, 3, gl.FLOAT, false, 20, 0], ['u', this.G.sinar.p, 2, gl.FLOAT, false, 20, 12]]); gl.drawArrays(gl.TRIANGLES, 0, this.G.sinar.n);
    gl.disable(gl.BLEND); gl.depthMask(true); if (!alam && this.actors.length && places.cegu) { gl.clear(gl.DEPTH_BUFFER_BIT); this.boneka(VP, poses, places); this.lapisKain(() => this.boneka(VP, poses, places, true)); } gl.enable(gl.BLEND); gl.depthMask(false); this.butir_('cipratan', VP);
    if (alam && (places.ngunguk?.atas || places.cegu?.atas)) { gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); this.diDunia(VP, poses, places, true); this.lapisKain(() => this.diDunia(VP, poses, places, true, true)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }      // yang sedang dipegang atau dilempar: di depan air, kabut, dan pepohonan
    if (hutan && this.kuatBingkai > .01) { p = this.pakai('bingkai'); this.ikat(p, 'H', this.X.hutan); gl.uniform1f(p.u.asp, w / h); gl.uniform1f(p.u.kuat, this.kuatBingkai); gl.uniform2f(p.u.geser, -this.arahKam[0], this.arahKam[1]); gl.disable(gl.DEPTH_TEST); this.atr(p, [['a', this.G.sudut, 2, gl.FLOAT, false]]); gl.drawArrays(gl.TRIANGLES, 0, 24); gl.enable(gl.DEPTH_TEST); }
    if (this.tepiGelap > 0) { p = this.pakai('tepi'); gl.uniform1f(p.u.kuat, this.tepiGelap); gl.disable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); this.atr(p, [['a', this.G.layar.a, 2, gl.FLOAT, false]]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  butir_(nama, VP) { const gl = this.gl, G = this.G[nama], p = this.pakai('butir', VP); gl.uniform3fv(p.u.kanan, this.S.r); gl.uniform3fv(p.u.atas, this.S.u); gl.uniform4fv(p.u.B, this.B); gl.uniform1fv(p.u.BY, this.BY); this.atr(p, [['o', G.p, 4, gl.FLOAT, false, 40, 0], ['c', G.p, 2, gl.FLOAT, false, 40, 16], ['s', G.p, 4, gl.FLOAT, false, 40, 24]]); gl.drawArrays(gl.TRIANGLES, 0, G.n); }
  gambarPantulan(w, h, VP, poses, places) {                                                             // dunia terbalik di permukaan air, seperempat ukuran layar
    const gl = this.gl, k = this.kecil ? .3 : .4, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); let r = this.rt;
    if (!r || r.W !== W || r.H !== H) { if (r) { gl.deleteTexture(r.t); gl.deleteRenderbuffer(r.d); gl.deleteFramebuffer(r.f); } r = this.rt = { W, H, f: gl.createFramebuffer(), d: gl.createRenderbuffer(), t: this.tex(null, { w: W, h: H, mip: false }) }; gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, r.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r.d); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.f); gl.viewport(0, 0, W, H); gl.clearColor(.50, .80, .78, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.clearColor(0, 0, 0, 0); const y = -.44, V = mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * y, 0, 1])); this.padat('pantul', 'tanah', V, .7, y + .012); this.padat('pantul', 'daun', V, .7, y + .012);
    const V5 = mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * AIR, 0, 1])); if (this.alam) { for (const w of ['rakit', 'cegu', 'ngunguk']) { const q = places[w]; if (q?.dunia && !q.atas) this.diDunia(mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * (q.muka ?? AIR), 0, 1])), poses, { [w]: q }); } } else if (this.actors.length && places.cegu) { gl.clear(gl.DEPTH_BUFFER_BIT); this.boneka(V5, poses, places); }
  }
  dispose() { this.mati = true; super.dispose(); }
}
