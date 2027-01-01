"""Splits lifted figures into parts that can move on their own. Hidden areas behind a moving part are filled from the pixels around them."""
import cv2, numpy as np, json, os, sys
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')); OUT=ROOT+'/art/cutouts/parts/'; os.makedirs(OUT,exist_ok=True); RIG={}
def load(n): i=cv2.imread(f'{n}.png',cv2.IMREAD_UNCHANGED); o=json.load(open(f'{n}.json')); return i,o['x'],o['y']
def pm(sh,ps,ox,oy):
    m=np.zeros(sh,np.uint8)
    for p in ps: cv2.fillPoly(m,[np.array(p,np.int32)-[ox,oy]],1)
    return m>0
def split(n,parts,order,fillin=(),foot=None,name=None):
    im,ox,oy=load(n); sh=im.shape[:2]; a=im[...,3]>0; used=np.zeros(sh,bool); R={}
    for pn,pp in parts.items():
        m=pm(sh,pp['poly'],ox,oy)&a&~used
        if pp.get('rule'): m&=pp['rule'](im.astype(int),ox,oy)
        if pp.get('also') is not None: m|=(pp['also'](im.astype(int),ox,oy)&a&~used)
        used|=m; R[pn]=m
    body=a&~used; src=im.copy(); fb=body.copy()
    for pn in fillin: # the torso continues under these parts
        k=pp=parts[pn]; grow=cv2.dilate(body.astype(np.uint8),np.ones((3,3),np.uint8),iterations=k.get('under',9))>0; hole=R[pn]&grow
        if 'inside' in k: hole&=pm(sh,k['inside'],ox,oy)
        c=np.array(k.get('fill',(24,20,20))[::-1],float); yy,xx=np.where(hole); nz=0.7+0.6*(((xx*7+yy*13)//5*2654435761%97)/97.0); src[yy,xx,:3]=np.clip(c[None,:]*nz[:,None],0,255).astype(np.uint8); fb|=hole
    nl,lb,st,_=cv2.connectedComponentsWithStats(fb.astype(np.uint8),connectivity=8)
    for i in range(1,nl):
        if st[i,4]<70: fb[lb==i]=False
    R['body']=fb; src[...,3]=0; rig={'parts':[]}
    for pn in order:
        m=R[pn]; o=(src if pn=='body' else im).copy(); o[...,3]=np.where(m,255,0); ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; cv2.imwrite(f'{OUT}{name or n}-{pn}.png',o[y0:y1,x0:x1]); p=parts.get(pn,{}).get('pivot',None); rig['parts'].append({'n':pn,'x':int(x0+ox),'y':int(y0+oy),'px':p[0] if p else None,'py':p[1] if p else None})
    rig['foot']=foot; RIG[name or n]=rig
def whole(n,foot,name=None,edit=None):
    im,ox,oy=load(n)
    if edit: im=edit(im,ox,oy)
    m=im[...,3]>0; ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; cv2.imwrite(f'{OUT}{name or n}-body.png',im[y0:y1,x0:x1]); RIG[name or n]={'parts':[{'n':'body','x':int(x0+ox),'y':int(y0+oy),'px':None,'py':None}],'foot':foot}
# --- pickers
split('pa',{'arm':{'poly':[[[1054,262],[1054,279],[1042,283],[1042,290],[1015,290],[1010,283],[1003,288],[1002,300],[1008,314],[985,314],[985,285],[1000,266],[1040,266],[1046,262]]],'pivot':[1052,271]},'legf':{'poly':[[[1060,311],[1076,311],[1076,330],[1072,358],[1044,360],[1044,350],[1060,338]]],'pivot':[1067,313]},'legb':{'poly':[[[1120,314],[1142,314],[1143,342],[1122,342],[1125,330],[1120,322]]],'pivot':[1127,314]}},['legb','legf','arm','body'],foot=[1092,352])
split('pb',{'arm':{'poly':[[[1380,286],[1381,298],[1372,306],[1372,314],[1350,320],[1340,314],[1330,326],[1338,354],[1312,354],[1312,320],[1345,300],[1362,292]]],'pivot':[1378,291]},'legf':{'poly':[[[1392,334],[1405,334],[1406,362],[1390,369],[1376,369],[1376,360],[1392,350]]],'pivot':[1399,333]},'legb':{'poly':[[[1455,326],[1468,328],[1473,353],[1454,353],[1459,342]]],'pivot':[1461,327]}},['legb','legf','arm','body'],foot=[1424,361])
split('pc',{'arm':{'poly':[[[1284,449],[1286,457],[1270,464],[1276,473],[1250,474],[1240,468],[1232,480],[1238,499],[1214,499],[1214,470],[1230,452],[1260,458],[1274,447]]],'pivot':[1282,451]},'legf':{'poly':[[[1291,482],[1311,492],[1314,536],[1284,541],[1284,532],[1302,520],[1294,500]]],'pivot':[1302,485]},'legb':{'poly':[[[1353,484],[1378,486],[1380,512],[1358,512],[1364,500]]],'pivot':[1357,487]}},['legb','legf','arm','body'],foot=[1330,533])
whole('ph',[925,574])
# --- bellhand
split('b1',{'head':{'poly':[[[630,46],[658,46],[660,66],[674,74],[686,104],[684,111],[676,119],[640,124],[632,118],[620,107],[626,84]]],'pivot':[656,120],'under':14,'inside':[[[640,104],[680,104],[678,122],[644,126]]],'fill':(16,12,12)},'mallet':{'poly':[[[652,168],[664,169],[688,184],[700,193],[735,208],[754,203],[776,226],[772,256],[718,246],[718,222],[690,206],[660,190],[648,179]]],'pivot':[663,178],'under':7,'fill':(30,22,20),'inside':[[[640,160],[690,168],[690,205],[640,200]]]},'legf':{'poly':[[[618,222],[652,222],[652,274],[616,274]]],'pivot':[636,222]},'legb':{'poly':[[[596,204],[620,204],[619,240],[596,240]]],'pivot':[611,206]}},['legb','legf','body','head','mallet'],fillin=['head','mallet'],foot=[636,262])
whole('b2',[950,540]); whole('b3',[1416,384])
# --- scribes
warm=lambda im,ox,oy: (im[...,2]-im[...,0]>4)&(im[...,:3].max(2)>84)
split('s3',{'wing':{'poly':[[[1362,398],[1395,360],[1440,348],[1552,380],[1552,506],[1475,506],[1440,497],[1436,462],[1400,476],[1380,428],[1368,419],[1346,421],[1348,406]]],'pivot':[1368,404],'under':22,'inside':[[[1340,404],[1376,402],[1402,430],[1424,470],[1420,500],[1380,500]]],'fill':(22,17,34)},'arm':{'poly':[[[1236,430],[1288,430],[1290,444],[1286,447],[1262,468],[1236,468]]],'pivot':[1289,438]}},['arm','wing','body'],fillin=['wing'],foot=[1352,560])
whole('s1',[470,470]); whole('s2',[1060,310])
# --- the Hollow Hart
im,ox,oy=load('hart'); body=[[[1215,300],[1215,262],[1290,215],[1330,190],[1395,186],[1420,165],[1480,152],[1530,158],[1545,215],[1690,215],[1690,484],[1175,484],[1175,372],[1185,330],[1192,290]]]
red=lambda im,ox,oy: (im[...,2]-im[...,0]>84)&(im[...,2]>118)&pm(im.shape[:2],[[[1246,212],[1352,185],[1352,272],[1300,268],[1270,262],[1268,340],[1248,340]]],ox,oy)
FF=[[1208,322],[1203,332],[1190,338],[1180,343],[1173,349],[1166,360],[1158,372],[1148,385],[1135,396],[1124,407],[1112,414],[1106,424],[1092,433],[1096,440],[1135,440],[1148,428],[1160,404],[1185,372],[1200,363],[1222,352],[1236,348],[1240,330]]
FN=[[1256,352],[1248,365],[1243,385],[1233,405],[1212,430],[1206,447],[1188,470],[1196,477],[1230,477],[1247,452],[1258,410],[1284,388],[1290,370],[1310,358],[1335,346],[1345,330],[1332,306],[1300,322],[1276,340]]
split('hart',{'legff':{'poly':[FF],'pivot':[1226,336]},'legfn':{'poly':[FN],'pivot':[1328,326],'under':16,'fill':(26,22,22)},'leghn':{'poly':[[[1444,332],[1472,330],[1472,398],[1440,398]]],'pivot':[1457,330]},'leghf':{'poly':[[[1588,336],[1614,330],[1646,392],[1642,412],[1610,412]]],'pivot':[1602,334]},'head':{'poly':[[[960,0],[1695,0],[1695,214],[1547,214],[1547,171],[1527,171],[1527,157],[1480,151],[1424,160],[1424,172],[1411,191],[1396,191],[1384,180],[1330,189],[1290,214],[1215,261],[1215,300],[1192,300],[1185,332],[1150,352],[1138,376],[960,376]]],'also':red,'pivot':[1200,268],'under':11,'fill':(30,25,25),'inside':[[[1212,266],[1290,222],[1332,200],[1395,190],[1424,176],[1470,166],[1528,172],[1528,335],[1212,335]]]}},['leghf','legff','leghn','body','legfn','head'],fillin=['legfn','head'],foot=[1360,440])
# --- townspeople
def paint(im,ox,oy,polys):
    for p,c in polys: m=pm(im.shape[:2],[p],ox,oy); im[m,:3]=c[::-1]; im[m,3]=255
    return im
def mara(im,ox,oy): # the loaf and hem were hidden behind another figure and a cloth
    im=paint(im,ox,oy,[([[806,361],[823,357],[821,363],[815,366],[806,367]],(196,104,34)),([[806,366],[816,365],[806,368]],(70,30,14)),([[714,424],[722,426],[727,437],[717,433]],(96,28,26))]); return im
def recol(im,ox,oy,poly,f):
    m=pm(im.shape[:2],[poly],ox,oy)&(im[...,3]>0); px=im[m,:3][:,::-1].astype(float); im[m,:3]=np.clip(f(px),0,255)[:,::-1].astype(np.uint8); return im
ramp=lambda stops: (lambda t: np.stack([np.interp(t,np.linspace(0,1,len(stops)),[s[k] for s in stops]) for k in range(3)],1))
def oren(im,ox,oy): # ginger hair, brass goggles and a blue apron, as in his portrait
    lum=lambda p: (p.max(1)*0.6+p.mean(1)*0.4)/255
    G=ramp([(30,10,8),(94,34,14),(168,68,22),(226,112,38),(255,186,96)]); skin=lambda p: (p[:,0]>168)&(p[:,1]>92)&(p[:,1]<176)&(p[:,0]-p[:,2]>50)
    def hair(p): o=G(np.clip(lum(p)*1.75,0,1)); k=skin(p); o[k]=p[k]; return o
    for q in ([[1520,274],[1568,274],[1568,308],[1558,308],[1556,296],[1548,291],[1542,296],[1538,303],[1534,294],[1528,293],[1524,300],[1518,298]],[[1528,300],[1536,312],[1546,310],[1552,312],[1552,328],[1546,334],[1538,330],[1530,322],[1527,310]]): im=recol(im,ox,oy,q,hair)
    B=ramp([(10,12,24),(26,34,58),(46,60,92),(80,98,134),(130,150,182)]); ap=lambda p: np.where(((p[:,0]<150)&(p.max(1)-p.min(1)<74))[:,None],B(np.clip(lum(p)*1.5,0,1)),p)
    for q in ([[1510,322],[1522,326],[1536,330],[1552,326],[1549,346],[1530,354],[1514,350]],[[1492,352],[1512,352],[1512,366],[1530,372],[1546,370],[1552,378],[1520,382],[1518,392],[1536,402],[1490,402]]): im=recol(im,ox,oy,q,ap)
    return paint(im,ox,oy,[([[1530,287],[1558,283],[1560,287],[1532,292]],(66,38,20)),([[1538,283],[1545,281],[1548,285],[1546,290],[1540,290]],(214,168,74)),([[1540,284],[1544,283],[1546,286],[1543,289],[1540,288]],(142,204,206)),([[1550,281],[1556,281],[1559,285],[1556,289],[1551,288]],(214,168,74)),([[1552,283],[1555,283],[1557,286],[1553,287]],(142,204,206))])
whole('mara',[750,441],edit=mara); whole('oren',[1520,430],edit=oren); whole('lio',[334,454]); whole('harl',[1076,602]); whole('kids',[1010,690]); whole('cat',[950,474]); whole('duck',[1464,728]); whole('duckling',[1418,744]); whole('pip',[404,646])
def wenna(im,ox,oy): # a skirt below the counter line, hidden by her stall in play
    H=44; im=np.vstack([im,np.zeros((H,im.shape[1],4),np.uint8)]); return paint(im,ox,oy,[([[180,549],[210,550],[216,590],[174,590]],(44,40,44))])
whole('wenna',[196,588],edit=wenna)
json.dump(RIG,open(ROOT+'/art/cutouts/rigs.json','w'),indent=1); print({k:[p['n'] for p in v['parts']] for k,v in RIG.items()})
