import json,math,sys
la0,lo0=52.21478,21.03555;KX=111320*math.cos(math.radians(la0));KY=111200
OX,OY,TH=17.8,14.7,.0115;c,s=math.cos(TH),math.sin(TH)
WALL,STONE,GLASS,FRAME,COPPER,STAT,IRON='#e6dcc8','#d8cab0','#56636b','#f1ece0','#8fb3a3','#cdc6b6','#4f7468'
out=[]
def ll(u,v):
    x=OX+u*c-v*s;y=OY+u*s+v*c;return [round(la0+y/KY,7),round(lo0+x/KX,7)]
def poly(P,b,t,wall=WALL,roof=None,rh=0,rc=None,**k):
    d={'outline':[ll(*p) for p in P]}
    if b>0:d['base']=round(b,2)
    d['top']=round(t,2)
    if roof:d['roof']=roof;d['roofHeight']=round(rh,2)
    d['windows']='none';d['wall']=wall;d['roofColor']=rc or (COPPER if roof else wall);d.update(k);out.append(d)
def box(u0,u1,v0,v1,b,t,*a,**k):
    u0,u1=sorted((u0,u1));v0,v1=sorted((v0,v1));poly([(u0,v0),(u1,v0),(u1,v1),(u0,v1)],b,t,*a,**k)
def disc(u,v,r,b,t,n=12,col=STONE,**k):poly([(u+r*math.cos(2*math.pi*(i+.5)/n),v+r*math.sin(2*math.pi*(i+.5)/n)) for i in range(n)],b,t,col,**k)
def column(u,v,r,b,t,n=12):
    box(u-r*1.3,u+r*1.3,v-r*1.3,v+r*1.3,b,b+r*.6,STONE);disc(u,v,r,b+r*.6,t-r*1.6,n)
    disc(u,v,r*1.15,t-r*1.6,t-r*.5,n);box(u-r*1.4,u+r*1.4,v-r*1.4,v+r*1.4,t-r*.5,t,STONE)
def statue(u,v,b,h=2.0):
    box(u-.42,u+.42,v-.42,v+.42,b-1.35,b+.05,STONE)
    disc(u,v,.44,b+.05,b+h*.8,8,STAT,roof='pointed',rh=h*.74,rc=STAT)
    disc(u,v,.3,b+h*.48,b+h*.86,8,STAT,roof='pointed',rh=.16,rc=STAT);disc(u,v,.2,b+h*.8,b+h,8,STAT,roof='pointed',rh=.1,rc=STAT)
# a face: wall line at w, facing sign d, along axis 'u' (faces +-v) or 'v' (faces +-u)
def on(ax,w,d,a0,a1,b,t,dep,col):
    if ax=='u':box(a0,a1,w-d*.78,w+d*dep,b,t,col)
    else:box(w-d*.78,w+d*dep,a0,a1,b,t,col)
def window(ax,w,d,a,wd,b,t,cross=1):
    on(ax,w,d,a-wd/2-.16,a+wd/2+.16,b-.12,t+.16,.07,FRAME);on(ax,w,d,a-wd/2,a+wd/2,b,t,.1,GLASS)
    on(ax,w,d,a-.05,a+.05,b,t,.13,FRAME)
    for i in range(1,cross+1):z=b+(t-b)*i/(cross+1);on(ax,w,d,a-wd/2,a+wd/2,z-.04,z+.04,.13,FRAME)
def arch(ax,w,d,a,wd,b,spring,steps=10):
    r=wd/2
    if spring>b:on(ax,w,d,a-r-.16,a+r+.16,b,spring,.07,FRAME);on(ax,w,d,a-r,a+r,b,spring,.1,GLASS)
    for i in range(steps):
        for R,dep,col in((r+.16,.07,FRAME),(r,.1,GLASS)):
            z0,z1=R*math.sin(math.pi/2*i/steps),R*math.sin(math.pi/2*(i+1)/steps);h=R*math.cos(math.pi/2*(i+.5)/steps)
            on(ax,w,d,a-h,a+h,spring+z0,spring+z1,dep,col)
    on(ax,w,d,a-.05,a+.05,b,spring+r,.13,FRAME)
    if spring>b:on(ax,w,d,a-r,a+r,spring-.05,spring+.05,.13,FRAME)
def pilaster(ax,w,d,a,wd=.95):
    on(ax,w,d,a-wd/2,a+wd/2,.45,7.45,.22,STONE);on(ax,w,d,a-wd/2-.1,a+wd/2+.1,7.45,8.1,.32,STONE);on(ax,w,d,a-wd/2-.08,a+wd/2+.08,0,.45,.3,STONE)
def rail(p,q,b,t,step=.72,piers=()):
    # stone balustrade between two points on one axis
    (u0,v0),(u1,v1)=p,q;L=math.hypot(u1-u0,v1-v0);h=.17
    box(min(u0,u1)-h,max(u0,u1)+h,min(v0,v1)-h,max(v0,v1)+h,b,b+.3,STONE);box(min(u0,u1)-h,max(u0,u1)+h,min(v0,v1)-h,max(v0,v1)+h,t-.22,t,STONE)
    n=max(1,round(L/step))
    for i in range(n+1):
        k=i/n;u,v=u0+(u1-u0)*k,v0+(v1-v0)*k;r=.24 if i%5==0 or i==n else .145
        box(u-r,u+r,v-r,v+r,b+.3,t-.22,STONE)
def ring(P,g):  # cross-shaped outline pushed out by g (orthogonal, counterclockwise)
    n=len(P);o=[]
    for i in range(n):
        a,b,d=P[i-1],P[i],P[(i+1)%n];n1=(math.copysign(1,b[1]-a[1]) if a[0]==b[0] else 0,-math.copysign(1,b[0]-a[0]) if a[1]==b[1] else 0)
        n2=(math.copysign(1,d[1]-b[1]) if b[0]==d[0] else 0,-math.copysign(1,d[0]-b[0]) if b[1]==d[1] else 0)
        o.append((b[0]+g*(n1[0]+n2[0]),b[1]+g*(n1[1]+n2[1])))
    return o
W,SW,V1,V2=19.1,9.95,11.1,29.3;RE,RD=4.6,2.8
# ---- body: walls to 8.1, open recess in the south front, then entablature and cornice
box(-W,W,V1,V2,0,8.1);box(-SW,SW,RD,V1+.1,0,8.1);box(-SW,-RE,.2,RD,0,8.1);box(RE,SW,.2,RD,0,8.1)
T=[(-SW,.2),(SW,.2),(SW,V1),(W,V1),(W,V2),(-W,V2),(-W,V1),(-SW,V1)]
poly(ring(T,.12),8.1,8.95,WALL);poly(ring(T,.4),8.95,9.2,STONE);poly(ring(T,.72),9.2,9.5,STONE,rc=COPPER)
# roofs, read from the laser scan
box(-W+.5,W-.5,V1+.4,V2-.5,9.45,11.55,COPPER,roof='pointed',rh=2.0)
box(-SW+.5,SW-.5,.7,22.0,9.45,11.2,COPPER,roof='pointed',rh=1.7)
for q in(-1,1):box(q*4.7,q*10.6,18.2,22.8,10.9,12.25,'#9fb4b8',roof='pointed',rh=.5,rc='#8ba3ab')
# balustrade round the roof
b0,b1=9.5,10.85;A=T
for i in(0,1,2,3,5,6,7):rail(A[i],A[(i+1)%8],b0,b1)
for q in(-1,1):rail((q*5.1,V2),(q*W,V2),b0,b1);rail((q*5.0,V2),(q*5.0,32.2),b0,b1)
# ---- south front
for u in(-3.85,-1.28,1.28,3.85):column(u,.72,.46,.12,8.1)
box(-RE-.3,RE+.3,-.5,RD,0,.12,STONE)
for u in(-3.0,0,3.0):window('u',RD,-1,u,1.25,5.5,7.2)
for u in(-3.0,3.0):window('u',RD,-1,u,1.25,.7,3.7,2)
on('u',RD,-1,-.95,.95,.12,4.0,.07,STONE);on('u',RD,-1,-.75,.75,.12,3.8,.1,'#9c5a33')
for q in(-1,1):
    arch('u',.2,-1,q*6.95,1.9,.3,3.2);window('u',.2,-1,q*6.95,1.35,5.3,7.2)
    on('u',.2,-1,q*6.95-1.0,q*6.95+1.0,7.38,7.62,.3,STONE)
    box(q*6.95-1.6,q*6.95+1.6,-.75,.2,4.85,5.05,STONE)
    box(q*6.95-1.6,q*6.95+1.6,-.75,-.69,5.95,6.03,IRON)
    for i in (0,1):u=q*6.95-1.45+i*2.9;box(u-.145,u+.145,-.75,-.46,5.05,6.03,IRON)
    for z in(5.25,5.48,5.71):box(q*6.95-1.6,q*6.95+1.6,-.75,-.69,z,z+.05,IRON)
    for a in(5.1,9.4):pilaster('u',.2,-1,q*a)
    for a in(17.0,14.2,11.35):window('u',V1,-1,q*a,1.2,.7,3.9,2);window('u',V1,-1,q*a,1.2,5.6,7.2)
    for a in(18.6,15.6,12.75):pilaster('u',V1,-1,q*a)
    for v in(2.4,5.6,8.8):window('v',q*SW,q,v,1.2,.7,3.9,2);window('v',q*SW,q,v,1.2,5.6,7.2)
    for v in(.7,4.0,7.2,10.3):pilaster('v',q*SW,q,v)
    # east and west ends
    for v in(13.0,16.2,20.1,24.1,27.2):window('v',q*W,q,v,1.2,.7,3.9,2);window('v',q*W,q,v,1.2,6.0 if 17<v<23 else 5.6,7.2)
    for v in(11.6,14.6,17.6,22.7,25.65,28.8):pilaster('v',q*W,q,v)
    # ---- north front
    for a in(17.4,14.6,11.75,8.9,6.1):window('u',V2,1,q*a,1.2,.7,3.9,2);window('u',V2,1,q*a,1.2,5.6,7.2)
    for a in(18.6,16.0,13.15,10.3,7.5):pilaster('u',V2,1,q*a)
    pilaster('u',V2,1,q*4.6,.8)
for u in(-2.75,0,2.75):arch('u',V2,1,u,1.6,.3,3.3);window('u',V2,1,u,1.2,5.6,7.2)
for u in(-4.15,-1.4,1.4,4.15):column(u,32.05,.5,.12,8.1)
box(-4.95,4.95,V2,32.8,0,.12,STONE)
box(-4.8,4.8,V2,32.65,8.1,8.95);box(-5.05,5.05,V2,32.9,8.95,9.2,STONE);box(-5.35,5.35,V2,33.2,9.2,9.5,STONE,rc=COPPER)
box(-4.75,4.75,21.5,32.7,9.45,11.35,WALL,roof='gable',rh=1.75);
# pediment: a stone frame with the panel set in front of it
box(-5.35,5.35,31.9,33.05,9.5,11.8,STONE,roof='gable',rh=2.0,rc=COPPER,ridge='short')
box(-4.1,4.1,32.0,33.12,9.72,11.3,WALL,roof='gable',rh=1.5,rc=STONE,ridge='short')
# ---- belvedere
BW,B0,B1=4.1,9.3,17.5;BC=(B0+B1)/2
box(-BW,BW,B0,B1,9.5,13.5);box(-BW-.12,BW+.12,B0-.12,B1+.12,13.05,13.3,STONE);box(-BW-.45,BW+.45,B0-.45,B1+.45,13.5,13.95,STONE,rc=COPPER)
box(-BW+.4,BW-.4,B0+.4,B1-.4,13.9,14.8,COPPER,roof='pointed',rh=.8)
Q=[(-BW+.1,B0+.1),(BW-.1,B0+.1),(BW-.1,B1-.1),(-BW+.1,B1-.1)]
for i in range(4):rail(Q[i],Q[(i+1)%4],13.95,15.35)
arch('u',B0,-1,0,3.2,11.25,11.25,12);arch('u',B1,1,0,3.2,11.25,11.25,12);arch('v',BW,1,BC,3.2,11.25,11.25,12);arch('v',-BW,-1,BC,3.2,11.25,11.25,12)
# ---- statues: seasons on the south front, elements on the belvedere, the rest on the corners
for u,v in Q:statue(u,v,15.35,1.95)
for u in(-SW,-3.9,3.9,SW):statue(u,.2,10.85,1.95)
for q in(-1,1):statue(q*W,V1,10.85,1.95);statue(q*W,V2,10.85,1.95);statue(q*5.0,32.2,10.85,1.95)
# ---- colonnades and side pavilions
VC=20.1
for q in(-1,1):
    G0,G1=q*W,q*32.6
    box(G0,G1,VC-3.0,VC+3.0,0,.15,STONE)
    for i in range(8):
        u=q*(20.75+i*1.59)
        for e in(-1,1):
            column(u,VC+e*2.35,.36,.15,4.45,10)
            box(u-.2,u+.2,VC+e*2.7-.2,VC+e*2.7+.2,5.55,6.35,STONE)
            if i%2==0:disc(u,VC+e*2.7,.2,6.35,6.5,8,STAT);disc(u,VC+e*2.7,.4,6.5,6.8,8,STAT)
    for e in(-1,1):box(G0,G1,VC+e*2.35-.42,VC+e*2.35+.42,4.45,5.2,STONE)
    box(G0,G1,VC-2.8,VC+2.8,4.95,5.25,STONE);box(G0,G1,VC-3.05,VC+3.05,5.25,5.55,STONE,rc=COPPER)
    for e in(-1,1):
        box(G0,G1,VC+e*2.7-.04,VC+e*2.7+.04,6.2,6.28,IRON)
        for z in(5.72,5.96):box(G0,G1,VC+e*2.7-.03,VC+e*2.7+.03,z,z+.05,IRON)
    M=q*42.2
    box(M-3.6,M+3.6,VC-5.4,VC+5.4,0,7.45);box(M-3.95,M+3.95,VC-5.75,VC+5.75,7.45,7.95,STONE,rc=COPPER)
    box(M-3.7,M+3.7,VC-5.5,VC+5.5,7.9,9.2,COPPER,roof='pointed',rh=1.2)
    box(M-3.68,M+3.68,VC-5.48,VC+5.48,4.65,4.85,STONE)
    for e in(-1,1):
        window('u',VC+e*5.4,e,M,1.3,1.0,3.7,2);window('u',VC+e*5.4,e,M,1.3,5.5,6.9)
        a,b=M+e*3.6,M+e*9.5;m=(a+b)/2
        for o in(-1,1):box(b-e*1.35,b,VC+o*3.0,VC+o*1.75,0,4.05);box(a,a+e*1.35,VC+o*3.0,VC+o*2.3,0,4.05)
        box(a,b,VC-3.0,VC+3.0,4.05,7.45);box(a,b+e*.08,VC-3.08,VC+3.08,4.05,4.3,STONE)
        box(a,b+e*.35,VC-3.35,VC+3.35,7.45,7.95,STONE,rc=COPPER)
        box(a-e*1.5,b+e*.1,VC-3.1,VC+3.1,7.9,8.95,COPPER,roof='pointed',rh=.95)
        for o in(-1,1):arch('u',VC+o*3.0,o,m,2.7,5.0,5.0,10)
        if e==q:arch('v',b,e,VC,2.7,5.0,5.0,10)
D='2026-12-25';Z='https://zabytek.pl/pl/obiekty/palac-na-wodzie-warszawa'
LAS='https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=DSM_PL-EVRF2007-NH&FORMAT=image/x-aaigrid&CRS=EPSG:2180&BBOX=638985,485152,639095,485195&WIDTH=220&HEIGHT=86'
C='https://commons.wikimedia.org/wiki/File:'
f=lambda v,u:{'value':v,'source':u,'checked':D}
M='https://lazienki-krolewskie.pl/en/architektura/palac-na-wyspie'
d={'id':'w1325609735','name':'Palace on the Isle','by':'pablo-mano','facts':{'height':f(17.3,LAS),'floors':f(2,Z),'year':f('1793',Z),'architect':f('Tylman van Gameren, Domenico Merlini, Johann Christian Kammsetzer',M),'style':f('Neoclassical',M),'use':f('Museum',M),'material':f('Plastered brick',Z),'renovated':f('2012–2015',M)},
'shapeSources':['https://www.openstreetmap.org/way/1325609735',LAS,C+'Pa%C5%82ac_Na_Wyspie_w_Warszawie,_widok_na_elewacj%C4%99_po%C5%82udniow%C4%85.jpg',C+'Pa%C5%82ac_Na_Wyspie_w_Warszawie_2023.jpg',C+'Pa%C5%82ac_Na_Wyspie_-_widok_od_zachodu.jpg',C+'Lazienki-Palac_na_Wodzie.jpg',C+'Bridge,_Palace_on_the_water,_Lazienski_park,_Warsaw,_Poland.jpg',C+'Pa%C5%82ac_na_Wodzie_-_wschodnia_oficyna_z_boku_od_wschodu.JPG'],
'notes':'Height is measured to the statues on the belvedere in the survey office\'s laser scan, 0.5 m grid. Roofs, balustrades, colonnades and pavilions follow the same scan, and the plan follows OpenStreetMap. 1793 is when the last parts, the two side pavilions, were finished. The palace began as a bathhouse before 1700, burned in 1944 and reopened from 1960. Windows, columns, statues, the depth of the south portico and all colors are estimated from photos.','sections':out}
t=json.dumps({k:v for k,v in d.items() if k!='sections'},ensure_ascii=False,indent=2)[:-2]+',\n  "sections": [\n'+',\n'.join('    '+json.dumps(x,separators=(',',':')) for x in out)+'\n  ]\n}\n'
json.loads(t);open(sys.argv[1],'w').write(t);print(len(out),'sections',len(t)//1024,'KB','notes',len(d['notes']),'max',max(x['top'] for x in out))
