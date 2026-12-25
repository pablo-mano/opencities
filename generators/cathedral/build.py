import json,math
from tm import fwd
X0,Y0=fwd(52.248870085,21.013669626);U=(.7602,.6497);V=(.6497,-.7602);C=(-24.75,-20.0)
def ll(u,v):
    x=X0+C[0]+u*U[0]+v*V[0];y=Y0+C[1]+u*U[1]+v*V[1];la,lo=52.2489,21.0137
    for _ in range(5):
        a,b=fwd(la,lo);e=1e-5;ax,ay=fwd(la+e,lo);bx,by=fwd(la,lo+e)
        p,q,r,s=(ax-a)/e,(bx-a)/e,(ay-b)/e,(by-b)/e;D=p*s-q*r;dx,dy=x-a,y-b
        la+=(dx*s-q*dy)/D;lo+=(p*dy-dx*r)/D
    return [round(la,7),round(lo,7)]
BRICK,DARK,WHITE,GLASS,STONE,COPPER,COPPER2,TILE,PLASTER,SALMON,GREY,GOLD='#a65f47','#8f4f3b','#e9e4da','#3d464e','#c9c0b0','#86a893','#7c9f8f','#b4583c','#ebe5d9','#cf9480','#7f8a88','#c9a24a'
out=[]
def bearing(du,dv):
    (a,b),(c,d)=ll(20,0),ll(20+du,dv);return round(math.degrees(math.atan2((d-b)*math.cos(math.radians(52.249)),c-a)))%360
def sec(pts,base,top,wall,roof=None,rh=None,roofc=None,toward=None,ridge=None):
    s={'outline':[ll(*p) for p in pts]}
    if base>0: s['base']=round(base,2)
    s['top']=round(top,2)
    if roof: s['roof']=roof;s['roofHeight']=round(rh,2)
    if toward is not None: s['slopeToward']=toward
    if ridge: s['ridge']=ridge
    s['windows']='none';s['wall']=wall;s['roofColor']=roofc or wall
    out.append(s)
def box(u0,u1,v0,v1,b,t,w,**k): sec([(u0,v0),(u1,v0),(u1,v1),(u0,v1)],b,t,w,**k)
def fan(poly,apex,eaves,top,color,base=None):
    for a,b in zip(poly,poly[1:]+poly[:1]):
        eu,ev=b[0]-a[0],b[1]-a[1];n=(ev,-eu)
        if n[0]*(a[0]-apex[0])+n[1]*(a[1]-apex[1])<0:n=(-n[0],-n[1])
        sec([apex,a,b],base if base is not None else eaves-.15,top,color,'slope',top-eaves,color,bearing(*n))
class Wall:
    "A flat wall: s runs along it from its middle, d stands out from it."
    def __init__(s,o,out_): s.o=o;L=math.hypot(*out_);s.n=(out_[0]/L,out_[1]/L);s.t=(-s.n[1],s.n[0])
    def at(s,a,d): return (s.o[0]+s.t[0]*a+s.n[0]*d,s.o[1]+s.t[1]*a+s.n[1]*d)
    def quad(s,a0,a1,d0,d1): return [s.at(a0,d0),s.at(a1,d0),s.at(a1,d1),s.at(a0,d1)]
    def box(s,a0,a1,d,b,t,c,back=-.2,**k):
        back=min(back,d-.092/abs(a1-a0));sec(s.quad(a0,a1,back,d),b,t,c,**k)
    def lancet(s,m,w,b,t,d,c):
        "A pointed arch: a straight body, then narrow strips with sloping tops that follow two arcs."
        z=t-.866*w;s.box(m-w/2,m+w/2,d,b,z,c)
        xs=(0,.2,.38,.5) if w>1.5 else (0,.27,.5)
        y=lambda x:math.sqrt(max(0,1-(.5+x)**2))
        for g in(1,-1):
            for i,j in zip(xs,xs[1:]):
                s.box(*sorted((m+g*i*w,m+g*j*w)),d,z-.05,z+y(i)*w,c,roof='slope',rh=(y(i)-y(j))*w,toward=bearing(g*s.t[0],g*s.t[1]))
    def window(s,m,w,b,t,surround=WHITE,frame=.45):
        s.lancet(m,w+2*frame,b-.35,t+frame*1.1,.07,surround);s.lancet(m,w,b,t,.14,GLASS)
        for i in(-1,1): s.box(m+i*w/6-.04,m+i*w/6+.04,.18,b,t-w*.75,DARK)
    def buttress(s,m,w,d,t,c=BRICK,cap=TILE):
        deep=bearing(*s.n)
        for b0,h,k in((0,t*.27,d+.35),(0,t*.6,d+.12),(0,t,d)):
            sec(s.quad(m-w/2,m+w/2,-.2,k),b0,h,c,'slope',.5 if h<t else min(1.6,d),cap if h<t else DARK,deep)
# ---- nave
R=41.2;S=1.757;HW=13.3;MID=.1;E=R-HW*S
box(-2.2,-.1,MID-13.0,MID+13.2,0,19.9,BRICK)
sec([(-.2,MID-HW),(39.4,MID-HW),(39.4,MID+HW),(-.2,MID+HW)],0,R,BRICK,'gable',R-E,COPPER)
box(-.4,39.2,MID-.09,MID+.09,R-.1,R+.35,COPPER2)            # crest along the ridge
SO=Wall((19,MID+HW),(0,1));NO=Wall((19,MID-HW),(0,-1))
for w in(SO,NO):
    sgn=1 if w is NO else -1
    lo,hi=(sorted((sgn*(5.6-19),sgn*(39.2-19))) if w is SO else sorted((sgn*(-1-19),sgn*(39.2-19))))
    w.box(lo,hi,.12,E-1.05,E-.35,STONE);w.box(lo,hi,.22,E-.35,E-.02,DARK)
p=lambda w,u:(u-19)*(1 if w is NO else -1)
# t = (-n.v, n.u): for the south wall n=(0,1) t=(-1,0); for the north wall n=(0,-1) t=(1,0)
for u in(9.15,16.35,23.9,31.45): SO.buttress(p(SO,u),1.15,1.75,16.4)
for u in(7.1,12.75,20.1,27.65): SO.window(p(SO,u),1.75 if u>8 else 1.3,5.2,14.6)
for u in(34.3,):SO.window(p(SO,u),1.75,8.6,14.6)
for u in(7.9,15.6,23.0,30.3,37.8): NO.buttress(p(NO,u),1.15,1.0,16.6)
for u in(11.75,19.3,26.65,34.05): NO.window(p(NO,u),1.75,(9.6 if u in(19.3,26.65) else 13.2)-0,15.2 if u in(19.3,26.65) else 16.2) if u in(19.3,26.65) else None
for side in(1,-1):                                             # small vents in the roof
    for k,(v,us) in enumerate(((3.4,(6,14,22,30,37)),(7.2,(10,18,26,34)))):
        for u in us:
            z=R-v*S;box(u-.3,u+.3,MID+side*(v)-.35,MID+side*(v)+.35,z-.6,z+.85,COPPER2,roof='pointed',rh=.3,roofc=COPPER)
# ---- front
F=Wall((-2.2,.3),(-1,0));f=lambda v:v                         # t=(0,-1): s runs to the left
FR=lambda v:-v
F.box(-13.05,13.0,.1,18.1,19.35,STONE)
for i in range(24):
    m=-12.5+i*25/23;F.box(m-.38,m+.38,.17,18.3,19.15,'#b9af9e')
    F.box(m+.46,m+.62,.2,18.1,19.35,'#d8d0c1')
F.box(-13.4,13.35,.4,19.35,19.75,DARK,back=-1.2);F.box(-13.5,13.45,.55,19.75,20.3,DARK,back=-1.2)
for m in(-5,5): F.buttress(m,2.0,1.35,15.8)
for m in(-8.9,8.9):
    F.lancet(m,3.1,4.2,15.3,.08,WHITE);F.lancet(m+(.25 if m<0 else -.25),1.85,4.7,14.1,.16,GLASS)
    F.box(m-1.7,m+1.7,.35,3.8,4.25,TILE)
    for i in(-1,1): F.box(m+(.25 if m<0 else -.25)+i*.31-.04,m+(.25 if m<0 else -.25)+i*.31+.04,.21,4.7,12.7,DARK)
F.lancet(0,3.4,6.7,15.9,.08,DARK);F.lancet(0,2.9,6.8,15.4,.14,BRICK);F.lancet(0,2.15,6.9,14.6,.2,GLASS)
for i in(-1,1): F.box(i*.36-.04,i*.36+.04,.25,6.9,13,DARK)
F.box(-1.75,1.75,.4,6.3,6.75,DARK)
for w,t,d,c in((5.0,6.2,.1,DARK),(4.4,5.9,.18,BRICK),(3.8,5.55,.26,DARK),(3.2,5.2,.34,BRICK),(2.7,4.9,.42,'#33302e')): F.lancet(0,w,0,t,d,c)
for m in(-5,5): F.lancet(m,1.45,4.6,7.7,1.55,WHITE)
F.box(-13.0,-6.1,.12,0,.6,GREY);F.box(6.1,13,.12,0,.6,GREY)
# corner buttress on the left, set at an angle
K=Wall((-1.9,MID-12.6),(-1,-1));K.buttress(0,1.7,2.2,15.1)
# stepped gable: 12 piers 2.16 m apart, 11 white bays
G=Wall((-1.05,.3),(-1,0));P=2.16
tops=[45.8,41.8,38,34,30,26.1]
pier=lambda i:tops[int(abs(i)-.5)]
for i in range(12):
    j=i-5.5;t=pier(j);m=j*P
    G.box(m-.36,m+.36,.62,20.3,t-.45,BRICK,back=-1.15,roof='slope',rh=.9,roofc=DARK,toward=bearing(-1,0))
    G.box(m-.2,m+.2,.8,20.3,t-1.6,DARK)
    G.box(m-.4,m+.4,-.25,t-1.3,t,DARK,back=-1.2,roof='pointed',rh=.75,roofc=STONE)
for i in range(11):
    j=i-5;m=j*P;t=[43.9,40.9,36.95,33,29,25.1][abs(j)]
    G.box(m-P/2,m+P/2,0,20.3,t,BRICK,back=-1.1,roofc=DARK);G.box(m-P/2+.3,m+P/2-.3,.14,t-.3,t+.12,DARK,back=-1.15)
    G.lancet(m,1.12,20.5,t-.75,.1,WHITE)
    for z in(24.35,28.25,32.25,36.2,40.1):
        if z<t-1.5: G.box(m-.75,m+.75,.24,z,z+.2,BRICK)
for m,z in((0,29.5),(P,25.8),(-P,25.8)): G.box(m-.45,m+.45,.2,z,z+1.7,STONE)
# eagle and cross
g0=(-.75,.3)
def pole(c,r,b,t,col,**k):
    r=max(r,.176);sec([(c[0]+r*math.cos(a*math.pi/4),c[1]+r*math.sin(a*math.pi/4)) for a in range(8)],b,t,col,**k)
pole(g0,.3,43.9,44.6,GREY);pole(g0,.4,44.6,45.8,GOLD,roof='dome',rh=.8);pole(g0,.12,45.8,48.6,'#3a3a3a')
box(-.83,-.67,.3-1.1,.3+1.1,47.35,47.65,'#3a3a3a');
# ---- back gable
W=39.2
sec([(W,-13.3),(W+1.15,-13.3),(W+1.15,13.4),(W,13.4)],0,42.6,BRICK,'gable',42.6-18.9,DARK,None,'short')
box(W+.1,W+1.05,-.55,.6,41,43,DARK,roof='pointed',rh=.4);pole((W+.55,.0),.1,43,44.6,'#3a3a3a');box(W+.47,W+.63,-.35,.4,43.9,44.06,'#3a3a3a')
B=Wall((W+1.15,0),(1,0))
for m,z0,z1 in((1.35,25,37.6),(4.15,18,32.4),(6.95,14.3,27.8),(9.7,13.5,23.4)):
    for q in(1,-1): B.lancet(q*m,1.25,z0,z1,.09,WHITE)
# ---- chancel
AX=-.45;H=6.25;N=54.15;EV=14.45;TOP=25.75;k=H*math.tan(math.pi/8);Q=[(N+k,AX-H),(N+H,AX-k),(N+H,AX+k),(N+k,AX+H)]
sec([(40,AX-H),*Q,(40,AX+H)],0,EV,BRICK)
sec([(40.2,AX-H-.2),(N,AX-H-.2),(N,AX+H+.2),(40.2,AX+H+.2)],EV-.05,TOP,DARK,'gable',TOP-EV,COPPER2)
k2=(H+.2)*math.tan(math.pi/8);Q2=[(N,AX-H-.2),(N+k2,AX-H-.2),(N+H+.2,AX-k2),(N+H+.2,AX+k2),(N+k2,AX+H+.2),(N,AX+H+.2)]
for a,b in zip(Q2,Q2[1:]):
    m=((a[0]+b[0])/2-N,(a[1]+b[1])/2-AX)
    n=(0,-1) if b[1]==a[1] and a[1]<AX else (0,1) if a[1]==b[1] else (1,0) if a[0]==b[0] else (1,-1) if a[1]<AX else (1,1)
    sec([(N,AX),a,b],EV-.05,TOP,DARK,'slope',TOP-EV,COPPER2,bearing(*n))
faces=[Wall((N+H,AX),(1,0)),Wall((N+(H+k)/2,AX+(H+k)/2),(1,1)),Wall((N+(H+k)/2,AX-(H+k)/2),(1,-1))]
for w in faces:
    w.window(0,1.9,3.6,12.4);w.box(-k,k,.1,13.2,13.95,STONE);w.box(-k,k,.2,13.95,14.4,DARK)
SC=Wall((48,AX+H),(0,1));SC.window(-6.9,1.7,8.9,12.6)
for (u,v),n in((Q[1],(2.414,-1)),(Q[2],(2.414,1)),(Q[3],(1,2.414))): Wall((u,v),n).buttress(0,.95,1.35,12.6)
# statue of Mary on a pedestal
o=(N+H+.75,AX);pole(o,.95,0,3.1,STONE);pole(o,.3,3.1,4.7,STONE,roof='pointed',rh=.5);pole(o,.17,4.6,5.0,STONE,roof='dome',rh=.2)
# turret
t=(52.85,-.5)
pole(t,1.3,23.4,27.0,COPPER);pole(t,1.42,27.0,27.25,COPPER2);pole(t,.45,27.2,29,'#39463f')
for a in range(8): 
    c=(t[0]+1.1*math.cos(a*math.pi/4),t[1]+1.1*math.sin(a*math.pi/4));box(c[0]-.15,c[0]+.15,c[1]-.15,c[1]+.15,27.2,29,COPPER)
pole(t,1.45,28.9,32.0,COPPER,roof='pointed',rh=2.85);pole(t,.27,31.8,32.4,GOLD,roof='dome',rh=.3);pole(t,.08,32.3,34,'#3a3a3a');box(t[0]-.07,t[0]+.07,t[1]-.42,t[1]+.42,33.2,33.35,'#3a3a3a')
# ---- sacristy, north
J=[(42.8,-6.8),(42.8,-19.4),(46.1,-22.3),(57.4,-22.3),(60.0,-19.2),(60.0,-6.8)]
sec(J,0,12.2,PLASTER);fan(J,(51.2,-13.4),12.35,18.3,GREY,12.1)
box(50.2,52.4,-14.5,-12.2,17,20.1,PLASTER,roof='pointed',rh=.8,roofc=GREY)
box(39.9,42.9,-17.9,-6.6,0,7.4,PLASTER,roof='slope',rh=.9,roofc=GREY,toward=bearing(0,-1))
for (a,b),c in zip(zip(J[1:],J[2:]),((-1,-1),(0,-1),(1,-1),(1,0))):
    L=math.dist(a,b);nn=(b[1]-a[1],-(b[0]-a[0]));m=((a[0]+b[0])/2,(a[1]+b[1])/2)
    if nn[0]*(m[0]-51)+nn[1]*(m[1]+13)<0: nn=(-nn[0],-nn[1])
    w=Wall(m,nn)
    w.box(-L/2,L/2,.22,11.6,12.2,'#d9d2c4');w.box(-L/2,L/2,.14,6.2,6.6,'#d9d2c4');w.box(-L/2,L/2,.1,0,.8,'#c9c2b4')
    for s in ([-.33*L,0,.33*L] if L>8 else [0]):
        blank=s==0
        for z0,z1 in((1.9,4.9),(7.7,10.1)):
            w.box(s-.85,s+.85,.07,z0-.25,z1+.3,'#d9d2c4');w.box(s-.55,s+.55,.13,z0,z1,PLASTER if blank else GLASS)
# ---- chapel with the copper dome, south
box(40.2,51.5,5.7,13.5,0,13.3,SALMON,roof='slope',rh=.75,roofc=COPPER,toward=bearing(0,1))
def ring(c,r): return [(c[0]+r*math.cos((a+.5)*math.pi/4),c[1]+r*math.sin((a+.5)*math.pi/4)) for a in range(8)]
c=(46.9,9.2);sec(ring(c,2.9),12.4,14.2,SALMON);sec(ring(c,3.05),14.1,16.6,COPPER,'dome',2.35,COPPER)
pole(c,.55,16.3,17.5,COPPER,roof='dome',rh=.5);pole(c,.06,17.4,18.6,GOLD);box(c[0]-.1,c[0]+.1,c[1]-.35,c[1]+.35,18.1,18.22,GOLD)
CH=Wall((46,13.5),(0,1))
CH.box(-5.5,5.8,.15,12,12.5,PLASTER)
for m in(-3,0,3): CH.box(m-.5,m+.5,.06,9.6,11.4,GLASS)
# white wings toward Dziekania street and the castle
box(36.6,51.9,13.4,16.7,0,8.75,PLASTER,roof='slope',rh=1.95,roofc=TILE,toward=bearing(0,1))
box(51.7,54.7,7.4,21.6,0,7.9,PLASTER,roof='gable',rh=1.0,roofc=TILE)
LW=Wall((44.2,16.7),(0,1));PE=Wall((54.7,14.5),(1,0))
for w,sp in((LW,(-5.6,-2.8,0,2.8,5.6)),(PE,(-5,-2.5,0,2.5,5))):
    for m in sp:
        w.box(m-.55,m+.55,.06,4.3,6.0,'#cfc7b8');w.box(m-.38,m+.38,.12,4.5,5.8,GLASS)
        w.box(m-.5,m+.5,.06,1.4,2.8,'#cfc7b8');w.box(m-.34,m+.34,.12,1.55,2.65,GLASS)
# ---- chapels along the north side
A=[(8.1,-13.4),(8.1,-17.6),(15.4,-17.6),(15.4,-13.4)];sec(A,0,8.6,BRICK);fan(A,(11.8,-15.0),8.7,15.9,COPPER,8.5)
box(15.4,30.8,-17.4,-13.2,0,7.6,BRICK,roof='slope',rh=1.9,roofc=COPPER,toward=bearing(0,-1))
D=[(30.8,-13.4),(30.8,-18.5),(37.9,-18.5),(37.9,-13.4)];sec(D,0,8.3,BRICK);fan(D,(33.9,-15.0),8.4,15.0,COPPER,8.2)
box(37.8,39.5,-17.8,-13.2,0,7.8,BRICK,roof='slope',rh=.8,roofc=COPPER,toward=bearing(0,-1))
CN=Wall((23,-17.4),(0,-1))
for m in(-5.5,-1.8,1.8,5.5): CN.window(m,1.1,1.8,4.6,WHITE,.25)
Wall((11.8,-17.6),(0,-1)).window(0,1.4,2.4,6.6,WHITE,.3);Wall((34.3,-18.5),(0,-1)).window(0,1.4,2.4,6.6,WHITE,.3)

com='https://commons.wikimedia.org/wiki/File:'
from urllib.parse import quote
DSM='https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=DSM_PL-EVRF2007-NH&CRS=EPSG:2180&BBOX=637373,488841,637473,488941&WIDTH=200&HEIGHT=200&FORMAT=image/x-aaigrid'
day='2026-12-25';H_='https://katedra.mkw.pl/historia/'
F_=lambda v,s:{'value':v,'source':s,'checked':day}
doc={'id':'w404052334','name':"St. John's Archcathedral",'by':'pablo-mano','facts':{
 'height':F_(48.6,DSM),'architect':F_('Jan Zachwatowicz (postwar reconstruction)',H_),'style':F_('Masovian Gothic',H_),'material':F_('Brick','https://zabytek.pl/pl/obiekty/warszawa-katedra-pw-sw-jana')},
 'shapeSources':['https://www.openstreetmap.org/way/404052334',DSM]+[com+quote(x.replace(' ','_'),safe="(),'_") for x in(
 'Bazylika archikatedralna św. Jana Chrzciciela w Warszawie 2020.jpg','Kanonia Warszawa (01).jpg','Church of Saint John in Warsaw (8121468359).jpg','Kanonia Street in Warsaw - the link between the Royal Castle and the Cathedral - 02.JPG','Ulica Dziekania w Warszawie 5.jpg','2023 Warszawa bazylika archikatedralna św. Jana Chrzciciela, wieża, 1.jpg',"Top of St. John's Cathedral in Warsaw (22408).jpg",'Plac Zamkowy Warszawa 09.jpg')],
 'notes':"Height is to the cross on the front gable. Roofs, gables, chapels and the sacristy follow the survey office's laser scan, 0.5 m grid, and the plan follows OpenStreetMap. The scan sees thin tops poorly, so the crosses and the turret's tip are partly estimated. The church was blown up in 1944 and rebuilt, and consecrated in 1960. Windows, niches, the frieze and all colors are estimated from photos. No photo showed the low chapels on the north side, so their walls and windows are guesses.",
 'sections':out}
import sys
print(len(out),len(doc['notes']))
p=sys.argv[1]
head=json.dumps({k:v for k,v in doc.items() if k!='sections'},ensure_ascii=False,indent=2)
open(p,'w').write(head[:-2]+',\n  "sections": [\n'+',\n'.join('    '+json.dumps(s,ensure_ascii=False) for s in out)+'\n  ]\n}\n')
