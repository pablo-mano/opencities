import sys
from geo import *;from PIL import Image,ImageDraw
a=dsm();t,_,_,_=asc('t.asc');print('dsm',np.nanmin(a),np.nanmax(a),'nan',np.isnan(a).sum())
W=osm()
ring=W[29702133][0];yard=W[25865132][0]
gz=[t[int(y+OY-488700),int(x+OX-637440)] for x,y in ring];print('ground at ring min/mean/max',min(gz),np.mean(gz),max(gz))
gz=[t[int(y+OY-488700),int(x+OX-637440)] for x,y in yard];print('yard',min(gz),np.mean(gz),max(gz))
K=5
g=a-111
gy,gx=np.gradient(a,0.5);sh=np.clip(0.55+0.35*(-gx*0.7+gy*-0.7)/np.sqrt(1+gx**2+gy**2)*1.4,0,1)
col=np.clip(g/28,0,1);rgb=np.stack([sh*(120+135*col),sh*(150+60*col),sh*(230-150*col)],-1).astype('uint8')
im=Image.fromarray(rgb[::-1]).resize((260*K,360*K),0);im.save(S+'laser/shade.png')
d=ImageDraw.Draw(im)
P=lambda p:((p[0]+OX-637440)*2*K,(180-(p[1]+OY-488700))*2*K)
for i,(r,g) in W.items():
    if any(k.startswith('building') for k in g) and i>0 and len(r)>2: d.line([P(p) for p in r],fill=(0,0,0),width=1)
d.line([P(p) for p in ring],fill=(255,0,0),width=2);d.line([P(p) for p in yard],fill=(255,0,0),width=2)
for v in range(-60,70,10):
    d.text(P((v,-85)),str(v),fill='white');d.text(P((-59,v)),str(v),fill='white')
im.save(S+'laser/plan.png');print(im.size)
