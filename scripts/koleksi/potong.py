"""Gunting ikan atau buah dari fotonya (latar dihapus) → <folder>/<nama>.png, paling lebar 640 px.

  python3 potong.py isnet.onnx <folder> < daftar.txt        tiap baris: nama foto.jpg [x0,y0,x1,y1 | -] [balik 0/1] [putar derajat] [semua]
  kotaknya pecahan 0..1; "semua" = ambil semua bendanya, bukan hanya yang terbesar. Butuh: pip install onnxruntime scipy pillow numpy
"""
import sys,numpy as np,onnxruntime as ort
from PIL import Image,ImageOps
from scipy import ndimage as nd
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession(sys.argv[1],so,providers=['CPUExecutionProvider']); N=S.get_inputs()[0].name
def mask(im):
    a=np.asarray(im.resize((1024,1024),Image.LANCZOS),np.float32)/255-.5
    m=S.run(None,{N:a.transpose(2,0,1)[None]})[0][0,0]; m=(m-m.min())/(m.max()-m.min()+1e-6)
    return Image.fromarray((m*255).astype(np.uint8)).resize(im.size,Image.LANCZOS)
for l in sys.stdin:
    p=l.split()
    if not p: continue
    n,f=p[:2]; box=p[2] if len(p)>2 else '-'; flip=len(p)>3 and p[3]=='1'; rot=float(p[4]) if len(p)>4 else 0; semua=len(p)>5
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    if box!='-':
        b=[float(v) for v in box.split(',')]; W,H=im.size; im=im.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H)))
    im.thumbnail((1200,1200)); m=np.asarray(mask(im)).copy()
    lb,k=nd.label(m>110)
    if k==0: print(n,'KOSONG'); continue
    if not semua:
        s=nd.sum(m>110,lb,range(1,k+1)); keep=nd.binary_dilation(lb==1+int(np.argmax(s)),iterations=5); m=m*keep
    m=np.clip((m.astype(np.float32)-40)*255/175,0,255)
    m=nd.gaussian_filter(nd.grey_erosion(m,3),.6)
    # warna tepi diambil dari dalam supaya latarnya tidak berbekas
    a=np.asarray(im,np.float32); inti=m>235; idx=nd.distance_transform_edt(~inti,return_distances=False,return_indices=True)
    w=(m/255)[...,None]; a=a*w+a[idx[0],idx[1]]*(1-w)
    o=Image.fromarray(np.dstack([a,m]).astype(np.uint8),'RGBA')
    if rot: o=o.rotate(rot,Image.BICUBIC,expand=True)
    if flip: o=ImageOps.mirror(o)
    bb=o.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox(); o=o.crop(bb); o.thumbnail((640,640),Image.LANCZOS); o.save(f'{sys.argv[2]}/{n}.png'); print(n,o.size)
