// Menyeret boneka dan buah dengan jari (Playwright, Android tiruan).   python3 -m http.server 8123 & node tests/sentuh.cjs
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader']});
const c=await b.newContext({...devices['Pixel 7']});const p=await c.newPage();let gagal=0;const er=[];p.on('pageerror',e=>er.push(e.stack));
const cdp=await c.newCDPSession(p);const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const pos=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]},s);
async function drag(nama,s,hold=0,lift=true){await p.waitForTimeout(300);const [x,y]=await pos(s);
 await p.evaluate(()=>{window.__e=[];if(!window.__p){window.__p=1;for(const n of ['pointercancel','lostpointercapture','contextmenu'])addEventListener(n,e=>__e.push(n+':'+(e.target.className&&e.target.className.baseVal===undefined?e.target.tagName+'.'+e.target.className:'')),true)}});
 await T('touchStart',x,y);if(hold)await p.waitForTimeout(hold);const s0=await p.evaluate(()=>scrollY);
 for(let i=1;i<=12;i++){await T('touchMove',x+(x>200?-1:1)*i*12,y-i*14);await p.waitForTimeout(16)}await p.waitForTimeout(120);
 const m=await pos(s),held=await p.evaluate(()=>!!document.querySelector('.dipegang'));if(lift)await T('touchEnd');
 if(!m&&nama==='buah'){console.log('buah dimakan di jalan (jarinya lewat di depan mulut mereka)');return}
 if(!held||Math.hypot(m[0]-(x+(x>200?-1:1)*144),m[1]-(y-168))>60)gagal++;console.log(nama,'awal',[x,y],'jari',[x+(x>200?-1:1)*144,y-168],'boneka',m,'dipegang',held,'scroll',await p.evaluate(()=>scrollY)-s0,await p.evaluate(()=>__e));}
// Rimba (#/home) disimpan dulu sejak 1.32, jadi bagiannya dilewati. Saat Rimba dikembalikan (js/ruang.js), tambahkan lagi:
//   ['#/home',['.asisten .as-stage','.rm-kawan .as-stage']]
for(const [h,ss] of [['#/files',['.asisten .as-stage']]]){
 await p.goto('http://localhost:8123/'+h);await p.waitForTimeout(6000);
 for(const s of ss){try{await drag(h+' '+s,s);await p.waitForTimeout(9500);await drag(h+' tahan dulu '+s,s,900);await p.waitForTimeout(500);console.log('menu',await p.evaluate(()=>[...document.querySelectorAll('[role=menu],dialog[open],.modal')].map(e=>e.className)));await p.keyboard.press('Escape');await p.waitForTimeout(9000)}catch(e){console.log(h,s,e.message.slice(0,200))}}
 if(h==='#/home'){await p.locator('.rm-keranjang').evaluate(e=>e.click());await p.waitForTimeout(2500);console.log('buah',await p.locator('.rm-buah').count());if(await p.locator('.rm-buah').count())await drag('buah','.rm-buah')}
 if(h==='#/files'){await p.locator('.asisten .as-stage').tap();await p.waitForTimeout(500);console.log('ketuk: gelembung',await p.locator('.as-bubble').first().isVisible());
  const s0=await p.evaluate(()=>scrollY);await T('touchStart',150,500);for(let i=1;i<12;i++){await T('touchMove',150,500-i*20);await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(300);console.log('gulir halaman',await p.evaluate(()=>scrollY)-s0)}
}
console.log(er,'gagal',gagal);await b.close();process.exit(gagal||er.length?1:0)})()
