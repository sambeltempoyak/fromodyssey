# bobot-pohon.py: bobot ayun pohon Mata Jitu dibuat bersambung (1.45.1). Sekali jalan sesudah bentuknya diekspor dari Blender:
#   python3 scripts/dunia/bobot-pohon.py masuk.bin keluar.bin      (numpy, scipy, pillow; sekitar 3 detik)
# Masukannya berkas lama (mata-jitu-2.bin, ada di riwayat git sebelum 1.45.1): 'tanah' tanpa bobot, 'daun' dengan bobot. Kulit satu batang bisa terbagi di kedua bagian itu,
# jadi separuhnya berayun dan separuhnya diam: batangnya terbelah. Di sini batang di kedua bagian dicari (irisan mendatar yang kecil), disambungkan, lalu bobotnya
# dihitung ulang sebagai satu bidang yang halus: 0 di tanah, sama dengan daunnya di tajuk. Keluarannya: 'tanah' juga punya saluran bobot.
import sys
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
MASUK,KELUAR=sys.argv[1:3];import os;ASET=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/mata-jitu/')
import gzip,json,struct,numpy as np
def load(f):
    b=open(f,'rb').read(); b=gzip.decompress(b) if b[0]==31 else b
    hl=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+hl]);u=np.frombuffer(b,np.uint8);R={}
    for p in H['parts']:
        o=4+hl+p['off'];st=o
        def baca(n,k):
            nonlocal o
            r=np.zeros(n,np.int64)
            for i in range(k): r|=u[o:o+n].astype(np.int64)<<(8*i); o+=n
            return r
        def delta(n,k):
            r=baca(n,k);return np.cumsum((r>>1)^-(r&1))
        P=np.stack([delta(p['nv'],3) for _ in range(3)],1);e=[]
        off=[]
        for k in p['extra']: off.append((o,k+1));e.append(delta(p['nv'],k+1))
        io=o;c=baca(p['ni'],3)
        # indices
        I=np.empty(p['ni'],np.int64);hw=0
        cl=c.tolist()
        for i,x in enumerate(cl):
            I[i]=hw-x
            if x==0:hw+=1
        R[p['name']]=dict(p=P/32767,pi=P,e=e,I=I.reshape(-1,3),off=off,meta=p,end=o)
    return b,H,R
b,H,R=load(MASUK)
def comps(r):
    U,inv=np.unique(r['pi'],axis=0,return_inverse=True);inv=inv.ravel();T=inv[r['I']];n=len(U)
    g=coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(n,n));k,l=connected_components(g,False);return l[inv],k
from scipy.spatial import cKDTree
from PIL import Image
t=R['tanah'];d=R['daun']
def weld(r):
    U,inv=np.unique(r['pi'],axis=0,return_inverse=True);inv=inv.ravel();T=inv[r['I']];E=np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0);return U/32767,inv,E[E[:,0]!=E[:,1]],T
def cc(n,E):
    return connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)),False)
def colour(r,f,inv,n):
    im=np.asarray(Image.open(ASET+f).convert('RGB')).astype(float);h,w=im.shape[:2]
    c=im[np.clip((r['e'][1]/65535*h).astype(int),0,h-1),np.clip((r['e'][0]/65535*w).astype(int),0,w-1)];o=np.zeros((n,3));k=np.zeros(n);np.add.at(o,inv,c);np.add.at(k,inv,1);return o/k[:,None]
Pt,it,Et,Tt=weld(t);Pd,id_,Ed,Td=weld(d)
wd=np.zeros(len(Pd));wd[id_]=d['e'][2]/255
Ct=colour(t,'tanah-2k.webp',it,len(Pt));Cd=colour(d,'daun-2k.webp',id_,len(Pd))
kt,lt=cc(len(Pt),Et);kd,ld=cc(len(Pd),Ed)
main=np.bincount(lt).argmax()
def batang(P,E,ok,maxd=.13,step=.024):
    """titik yang di irisan mendatarnya membentuk gumpalan kecil terpisah = batang/dahan"""
    hit=np.zeros(len(P),bool)
    for s in np.arange(P[:,1].min(),P[:,1].max(),step/2):
        k=np.where((P[:,1]>=s)&(P[:,1]<s+step)&ok)[0]
        if len(k)<3:continue
        pr=cKDTree(P[k]).query_pairs(.022,output_type='ndarray')
        m=-np.ones(len(P),int);m[k]=np.arange(len(k));e=m[E];e=e[(e>=0).all(1)]
        n,l=cc(len(k),np.r_[pr,e].reshape(-1,2))
        for c in range(n):
            q=k[l==c];x=np.ptp(P[q][:,[0,2]],axis=0)
            if x.max()<maxd:hit[q]=True
    return hit
from scipy.sparse import csr_matrix,diags
from scipy.sparse.linalg import spsolve
from scipy.sparse.csgraph import dijkstra
nt,nd=len(Pt),len(Pd);N=nt+nd;P=np.r_[Pt,Pd];w0=np.r_[np.zeros(nt),wd]
bt=batang(Pt,Et,np.ones(nt,bool));e=Et[bt[Et].all(1)];_,l=cc(nt,e);dt=cKDTree(Pd[wd>.3])
bebas=np.zeros(N,bool)
for c in np.unique(l[bt]):
    s=np.where((l==c)&bt)[0]
    if lt[s[0]]!=main or len(s)<12:continue
    q=Pt[s];near=(dt.query(q)[0]<.02).sum()
    if near and near/len(s)>.02 and q[:,1].min()>-.31:bebas[s]=True
Dnear=cKDTree(Pd[wd>.05])
for c in range(kt):                       # potongan lepas di 'tanah' yang sebenarnya bagian pohon
    s=np.where(lt==c)[0]
    if c!=main and (Dnear.query(Pt[s])[0]<.02).any():bebas[s]=True
# pulau kecil di 'tanah' yang sekarang hanya tersambung lewat batang = bagian batangnya juga (misalnya percabangan)
s_=~bebas[:nt];_,li=cc(nt,Et[s_[Et].all(1)]);bs=np.bincount(li[s_],minlength=li.max()+1);pulau=s_&(bs[li]<400)&(lt==main)
tet=np.zeros(nt,bool);np.logical_or.at(tet,li[Et[:,0]],bebas[Et[:,1]]);np.logical_or.at(tet,li[Et[:,1]],bebas[Et[:,0]]);pulau&=tet[li];print('pulau',pulau.sum());bebas[:nt]|=pulau
E=np.r_[Et,Ed+nt]
lab=np.r_[lt,ld+kt]
pr=cKDTree(P).query_pairs(.012,output_type='ndarray');pr=pr[lab[pr[:,0]]!=lab[pr[:,1]]]
kayu=np.r_[np.ones(nt,bool),(Cd[:,0]>Cd[:,1]*1.0)&batang(Pd,Ed,Cd[:,0]>Cd[:,1]*1.0)]
A=np.r_[E,pr];L=np.linalg.norm(P[A[:,0]]-P[A[:,1]],axis=1)+1e-4
G=coo_matrix((L,(A[:,0],A[:,1])),(N,N)).tocsr()
# kulit kayu di 'daun' yang bersambung dengan batang di 'tanah': ikut dihitung ulang
ks=np.where(kayu)[0];m=-np.ones(N,int);m[ks]=np.arange(len(ks));src=m[np.where(bebas&kayu)[0]]
D=dijkstra(G[ks][:,ks],directed=False,indices=src,min_only=True,limit=.16);bebas[ks[np.isfinite(D)&(ks>=nt)]]=True
# ujung batang di 'daun' yang bobot lamanya hampir nol padahal menempel pada batang yang berayun
q=np.r_[pr,pr[:,::-1]];q=q[bebas[q[:,0]]&(q[:,0]<nt)&(q[:,1]>=nt)];q=q[w0[q[:,1]]<.6][:,1]
if len(q):
    D=dijkstra(G,directed=False,indices=np.unique(q),min_only=True,limit=.10);bebas|=np.isfinite(D)&(np.arange(N)>=nt)&(w0<.97)
print('free tanah',bebas[:nt].sum(),'free daun',bebas[nt:].sum())
k=bebas[pr].any(1)
C=np.r_[1/(np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)+1e-3),np.full(k.sum(),400.)];A=np.r_[E,pr[k]]
W=coo_matrix((np.r_[C,C],(np.r_[A[:,0],A[:,1]],np.r_[A[:,1],A[:,0]])),(N,N)).tocsr()
Lp=diags(np.asarray(W.sum(1)).ravel())-W;f=np.where(bebas)[0];x=np.where(~bebas)[0]
_,cl=connected_components(W,False);ok=np.isin(cl[f],np.unique(cl[x]));f=f[ok]
w=w0.copy()
# yang diselesaikan w^2 = simpangannya sendiri
a=w0**2;a[f]=spsolve((Lp[f][:,f]).tocsc(),-(Lp[f][:,x]@a[x]));a=np.clip(a,0,1)
# tidak ada yang melonjak: simpangan paling banyak tumbuh sejauh jaraknya (menyusuri kulit kayu) dari tanah yang diam
G2=coo_matrix((np.linalg.norm(P[A[:,0]]-P[A[:,1]],axis=1)+1e-5,(A[:,0],A[:,1])),(N,N)).tocsr()
diam=np.where(~bebas[:nt])[0];ukur=dijkstra(G2,directed=False,indices=diam,min_only=True)
b4=a.copy();a=np.minimum(a,np.where(np.isfinite(ukur),ukur/.14,1))
# potongan tanah dan batu yang terbawa ke 'daun' (tepi kanan miniatur): di garis potongnya ia diam bersama tanahnya
kn=lambda p:np.round(p*32767).astype(np.int64)@np.array([1<<40,1<<20,1]);potong=nt+np.where(np.isin(kn(Pd),kn(Pt[~bebas[:nt]])))[0]
G3=coo_matrix((np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)+1e-5,(E[:,0],E[:,1])),(N,N)).tocsr();u3=dijkstra(G3,directed=False,indices=potong,min_only=True)
a=np.minimum(a,np.where(np.isfinite(u3),u3/.14,1));turun=(b4-a>1e-6)&(np.arange(N)>=nt);bebas|=turun;print('capped daun',turun.sum())
w=np.sqrt(a)
def lapor(v,nm):
    # kulit kayu yang bertemu kulit kayu
    q=pr[kayu[pr].all(1)&k_];g=abs(v[q[:,0]]**2-v[q[:,1]]**2)*.0205;print(nm,'pairs',len(q),'max gap',g.max().round(4),'pairs >.001',(g>.001).sum(),'>.003',(g>.003).sum());return q,g
k_=k;lapor(w0,'before');q,g=lapor(w,'after')
for i in np.argsort(-g)[:8]:print(P[q[i,0]].round(3),w[q[i]].round(2),q[i]<nt,lab[q[i]])
ee=E[bebas[E].any(1)];g=abs(w[ee[:,0]]**2-w[ee[:,1]]**2)*.0205;print('edges max step',g.max());i=np.argsort(-g)[:4];print(P[ee[i,0]].round(3),np.linalg.norm(P[ee[i,0]]-P[ee[i,1]],axis=1))
# tulis berkas: tanah dapat saluran ketiga
import gzip,json as J,struct
wt=np.round(w[:nt][it]*255).astype(np.int64);wo=d['e'][2].copy();wn=np.round(w[nt:][id_]*255).astype(np.int64);u=np.unique(id_);fd=bebas[nt:][id_];wo[fd]=wn[fd]
zz=lambda v:(lambda q:((q<<1)^(q>>63)))(np.diff(v,prepend=0))
def enc(v,k):
    r=zz(v);assert r.max()<256**k,r.max();return b''.join(((r>>(8*i))&255).astype(np.uint8).tobytes() for i in range(k))
raw=b;hl=struct.unpack('<I',raw[:4])[0];parts=J.loads(raw[4:4+hl])['parts'];out=[];off=0
for p in parts:
    r=R[p['name']];s=4+hl+p['off'];blob=raw[s:r['end']]
    if p['name']=='tanah':
        o,kk=r['off'][1];j=o+kk*p['nv']-s;blob=blob[:j]+enc(wt,2)+blob[j:];p={**p,'extra':[2,2,1]}
    if p['name']=='daun':
        o,kk=r['off'][2];j=o-s;blob=blob[:j]+enc(wo,kk)+blob[j+kk*p['nv']:]
    out.append(({**p,'off':off},blob));off+=len(blob)
h=J.dumps({'parts':[p for p,_ in out]}).encode();z=struct.pack('<I',len(h))+h+b''.join(x for _,x in out)
open(KELUAR,'wb').write(gzip.compress(z,9,mtime=0));print(KELUAR)
