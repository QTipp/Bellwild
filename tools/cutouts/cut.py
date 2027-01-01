"""Lifts painted figures from the brief's scene paintings. Each figure has a hand-traced outline; GrabCut settles the exact edge."""
import cv2, numpy as np, json, sys, os
HERE=os.path.dirname(os.path.abspath(__file__)); PDF=os.environ.get('BRIEF_IMAGES','brief-images'); TITLE=os.path.join(HERE,'..','..','art','paintings','title.jpg')
SRC={'orch':f'{PDF}/orch-000.jpg','court':f'{PDF}/orch-001.jpg','quay':f'{PDF}/quay-000.jpg','found':f'{PDF}/acts-000.jpg','arch':f'{PDF}/acts-001.jpg','title':TITLE}
F=json.load(open(os.path.join(HERE,'figs.json'))); want=sys.argv[1:] or list(F)
cache={}
def poly(m,p,v): cv2.fillPoly(m,[np.array(p,np.int32)],v)
for n in want:
    f=F[n]; s=f['src']; im=cache.setdefault(s,cv2.imread(SRC[s])); P=[np.array(p) for p in f['poly']]; a=np.concatenate(P); pad=f.get('pad',14); x0,y0=np.maximum(a.min(0)-pad,0); x1,y1=np.minimum(a.max(0)+pad,[im.shape[1],im.shape[0]]); c=im[y0:y1,x0:x1].copy(); sh=c.shape[:2]; off=np.array([x0,y0])
    ins=np.zeros(sh,np.uint8)
    for p in P: poly(ins,p-off,1)
    for p in f.get('hole',[]): poly(ins,np.array(p)-off,0)
    g=f.get('grow',2); k=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); big=cv2.dilate(ins,k(g)) if g else ins; core=cv2.erode(ins,k(f.get('core',4)))
    m=np.full(sh,cv2.GC_BGD,np.uint8); m[big>0]=cv2.GC_PR_BGD; m[ins>0]=cv2.GC_PR_FGD; m[core>0]=cv2.GC_FGD
    for p in f.get('bg',[]): t=np.zeros(sh,np.uint8); poly(t,np.array(p)-off,1); m[t>0]=cv2.GC_BGD
    for p in f.get('fg',[]): t=np.zeros(sh,np.uint8); poly(t,np.array(p)-off,1); m[t>0]=cv2.GC_FGD
    if f.get('raw'): r=((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD)).astype(np.uint8)
    else:
        b,q=np.zeros((1,65)),np.zeros((1,65)); cv2.grabCut(c,m,None,b,q,f.get('it',4),cv2.GC_INIT_WITH_MASK); r=((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD)).astype(np.uint8)
        # keep the outline: dark pixels touching the figure belong to it
        lum=c.max(2); near=cv2.dilate(r,k(1)); r[(near>0)&(lum<f.get('dark',46))&(big>0)]=1
        for p in f.get('bg',[]): t=np.zeros(sh,np.uint8); poly(t,np.array(p)-off,1); r[t>0]=0
    nl,lb,st,_=cv2.connectedComponentsWithStats(r,connectivity=4); keep=np.zeros_like(r)
    for i in range(1,nl):
        if st[i,4]>=f.get('min',60): keep[lb==i]=1
    inv=1-keep; nl,lb,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
    for i in range(1,nl):
        if st[i,4]<f.get('fill',14): keep[lb==i]=1
    out=np.dstack([c,keep*255]); cv2.imwrite(f'{n}.png',out); json.dump({'x':int(x0),'y':int(y0)},open(f'{n}.json','w')); print(n,out.shape)
# review sheet
from PIL import Image
S=int(os.environ.get('S','4')); T=[]
for n in want:
    i=Image.open(f'{n}.png'); i=i.resize((i.width*S,i.height*S),0)
    for col in ((92,120,96),(214,196,160)): b=Image.new('RGBA',i.size,col+(255,)); b.alpha_composite(i); T.append(b.convert('RGB'))
W=sum(t.width for t in T)+8*len(T); H=max(t.height for t in T); R=Image.new('RGB',(W,H)); x=0
for t in T: R.paste(t,(x,0)); x+=t.width+8
R.save('review.png'); print(R.size)
