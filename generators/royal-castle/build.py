import sys,json,os
from geo import *
SEC=[]
RED,OR,BRICK,CREAM,PINK='#cb7058','#c86c40','#a4563f','#ddd0b9','#e2d6cb'
STONE,TILE,COP,DARK,PALE,GOLD,CHIM='#d8cdb8','#b86046','#82aa97','#39434a','#a9bfb3','#d0a640','#ded7ca'
V=lambda *a:np.array(a,float)
def sec(o,top,base=0,roof=None,rh=0,wall=STONE,rc=None,w='none',toward=None):
    d={'outline':[ll(*p) for p in o]}
    if base>0: d['base']=round(base,2)
    d['top']=round(top,2)
    if roof: d['roof']=roof;d['roofHeight']=round(min(rh,top-base-.02),2)
    if toward is not None: d['slopeToward']=int(round(toward))%360
    d.update(windows=w,wall=wall,roofColor=rc or wall);d['_o']=[tuple(map(float,p)) for p in o];SEC.append(d)
def bearing(n): return np.degrees(np.arctan2(n[0],n[1]))
def quad(p,q,n,a,b): return [p+n*a,q+n*a,q+n*b,p+n*b]
class Wall:                       # p->q, building on the left, outside on the right
    def __init__(s,p,q):
        s.p,s.q=V(*p),V(*q);d=s.q-s.p;s.L=np.hypot(*d);s.d=d/s.L;s.n=V(s.d[1],-s.d[0])
    def box(s,t0,t1,z0,z1,out,col=STONE,back=-.3,**k):
        back=min(back,out-.088/max(.01,t1-t0));
        if z0<=.05: z0=0 if s.n[0]>.8 and s.p[0]>18 else .05
        sec(quad(s.p+s.d*t0,s.p+s.d*t1,s.n,back,out),z1,z0,wall=col,**k)
    def win(s,t,z0,z1,w=1.25,glass=DARK,hood=.35,frame=STONE):
        s.box(t-w/2-.24,t+w/2+.24,z0-.2,z1+.24,.09,frame)
        s.box(t-w/2,t+w/2,z0,z1,.13,glass,back=0,)
        if hood: s.box(t-w/2-.42,t+w/2+.42,z1+.4,z1+.4+.2,hood,frame)
    def belt(s,z,h=.25,out=.12,t0=0,t1=None,col=STONE): s.box(t0,s.L if t1 is None else t1,z,z+h,out,col)
def wing(o,out,eave,ridge,wall,roof=True):
    """outline walls; roof outline."""
    sec(o,eave-.3,wall=wall)
# ---------- wings: bodies follow the map's walls, roofs the laser scan
def gable(o,eave,ridge): sec(o,ridge,eave-.15,'gable',ridge-eave,TILE,TILE)
W0,W1=V(-45.2,-64.6),V(-41.9,29.6)
sec([(-45.2,-64.6),(-28,-49.9),(-27.8,11.8),(-41.9,29.6)],15.1,wall=RED)
sec([(-45.2,-64.6),(27.7,-63.8),(25,-49.3),(-28,-49.9)],15.1,wall=RED)
sec([(-41.9,29.6),(-27.8,11.8),(16.7,12.7),(8.8,30.7)],15.1,wall=PINK)
sec([(8.8,30.7),(16.7,12.7),(24.9,-4.3),(29.4,-13.8),(33,-14.5),(48.8,-9.5),(42,5.4),(34.8,22.6),(26.2,43.3),(19.3,60.2),(16,68),(11.2,74.2),(4,71.1),(-6.2,66.9)],15.1,wall=CREAM)
sec([(29.4,-13.8),(30.5,-22.7),(25,-49.3),(27.7,-63.8),(38.2,-57.3),(40.2,-53.1),(42.5,-42.1),(47.8,-16.6),(48.8,-9.5)],15.1,wall='#d9b6a4')
sec([(27.7,-63.8),(30.6,-72.6),(40.4,-71.7),(42.5,-71),(38.2,-57.3)],15.1,wall=RED)
# colour skins over the courtyard sides and the east side, where one wing has two colours
def skin(w,col,z0=0,z1=15.1,t0=0,t1=None): w.box(t0,w.L if t1 is None else t1,z0,z1,.04,col)
# walls, each with the outside on the right hand
Wn=Wall((-41.9,29.6),(-45.2,-64.6)); Wn.n=-Wn.n if Wn.n[0]>0 else Wn.n
So=Wall((-45.2,-64.6),(27.7,-63.8)); No=Wall((8.8,30.7),(-41.9,29.6))
Cn=Wall((-27.8,11.8),(16.7,12.7)); Cs=Wall((25,-49.3),(-28,-49.9)); Cw=Wall((-28,-49.9),(-27.8,11.8))
Ce1=Wall((16.7,12.7),(24.9,-4.3)); Ce2=Wall((24.5,-4.5),(29.4,-13.8)); Ce3=Wall((30.5,-22.7),(25,-49.3))
Sx=Wall((-6.2,66.9),(8.8,30.7)); Sx.n=V(-.924,-.383)
for w,o in ((So,(0,-1)),(No,(0,1)),(Cn,(0,-1)),(Cs,(0,1)),(Cw,(1,0)),(Ce1,(-1,-.4)),(Ce2,(-1,-.4)),(Ce3,(-1,.2))):
    if w.n@V(*o)<0: w.n=-w.n
E1=Wall((40.2,-53.1),(47.8,-16.6));E1.n=E1.n if E1.n[0]>0 else -E1.n
E2=Wall((47.8,-16.6),(48.8,-9.5));E2.n=E2.n if E2.n[0]>0 else -E2.n
def out(o,e): # grow a ring outward by e
    o=[V(*p) for p in o];A=sum(o[i-1][0]*o[i][1]-o[i][0]*o[i-1][1] for i in range(len(o)));s=1 if A>0 else -1;r=[]
    for i in range(len(o)):
        a,b,c=o[i-1],o[i],o[(i+1)%len(o)];d1=(b-a)/np.hypot(*(b-a));d2=(c-b)/np.hypot(*(c-b))
        n1,n2=V(d1[1],-d1[0])*s,V(d2[1],-d2[0])*s;m=n1+n2;r.append(b+m*e/(1+n1@n2))
    return r
# cornice under the eaves
for w in (Wn,So,No,Cn,Cs,Cw,Ce1,Ce2,Ce3,E1,E2,Sx): w.box(-.3 if w in(Wn,So,No) else 0,w.L+(.3 if w in(Wn,So,No) else 0),14.75,15.3,.42,STONE)
# roofs. West, south and north wings meet in mitres
EV,RG=15.3,23.1
rW0,rW1,rN1,rS1=V(-45.9,-65.2),V(-42.6,30.3),V(9.5,31.4),V(28.2,-64.5)
iSW,iNW=V(-27.4,-49.4),V(-27.2,11.2)
gable([rW0,iSW,iNW,rW1],EV,RG)
gable([rW0,rS1+V(3,0.03),V(33,-48.7),iSW],EV,RG)
gable([rW1,iNW,V(19,12.1),V(27,14),V(22,31.6)],EV,RG)
u,v=V(-.383,.924),V(.924,.383)
P=lambda s,t:u*s+v*t
# Saxon wing: gable to the north, hip at its south end
A0,A1,AM,SR=19.7,42.3,31.1,25.1
def slope(o,toward,base,top): sec(o,top,base-.15,'slope',top-base,TILE,TILE,toward=toward)
sA,sB=-19.35,56.25
for a,b,w0 in ((sA,-2,20.9),(-2,8,20.6),(8,32,A0),(32,sB,A0)):
    slope([P(a,w0),P(b,w0),P(b,AM),P(a,AM)],bearing(-v),EV,SR);slope([P(a,A1),P(a,AM),P(b,AM),P(b,A1)],bearing(v),EV,SR)
slope([P(sB,A0),P(64.4,A0),P(64.4,29.6),P(sB,29.6)],bearing(-v),EV,RG);slope([P(sB,39.4),P(sB,29.6),P(64.4,29.6),P(64.4,39.4)],bearing(v),EV,RG)
sec([P(64.2,A0+.2),P(64.5,A0+.2),P(64.5,39.2),P(64.2,39.2)],RG-.15,EV-.2,'gable',RG-EV,CREAM,TILE);SEC[-1]['ridge']='short'
q=(V(47.8,-16.6)-V(40.2,-53.1));q/=np.hypot(*q);nq=V(q[1],-q[0]);
def seP(s,t): return V(25.2,-49.4)+q*s+nq*t
a=(V(40.2,-53.1)-V(25.2,-49.4))@nq
def cut(t0,t1): return seP((t1-seP(0,t0)@v)/(q@v),t0)     # where a line of this wing meets the Saxon wing's
IW,OE=cut(-.6,20.9),cut(a+.5,39.9)
gable([seP(-9,-.6),seP(-9,a+.5),OE,IW],EV,RG)
MM=(IW+OE)/2;mt=MM@v
slope([IW,P(sA,20.9),P(sA,mt),MM],bearing(-v),EV,RG);slope([OE,MM,P(sA,mt),P(sA,39.9)],bearing(v),EV,RG)
# Grodzka block
g=V(4.3,-13.7);g/=np.hypot(*g);ng=V(-g[1],g[0])
G=lambda s,t:V(27.7,-63.8)+g*s+ng*t
gw=(V(40.4,-64.5)-V(27.7,-63.8))@ng
ge,gm=11.6,(gw-.1)/2
slope([G(-9,-.6),G(-9,gm),G(5.6,gm),G(ge,-.6)],bearing(-ng),EV,RG);slope([G(-9,gw+.5),G(-9,gm),G(5.6,gm),G(ge,gw+.5)],bearing(ng),EV,RG)
slope([G(ge,-.6),G(5.6,gm),G(ge,gw+.5)],bearing(g),EV,RG)
# low round-roofed tower at its foot
T=[V(31.4,-72.5),V(33.9,-78),V(41.7,-76),V(40.4,-71.2)]
T=[G(10,3.6),G(15.3,3.6),G(15.3,11.0),G(10,11.0)]
sec(T,9.0,wall=RED);sec(out(T,.3),9.4,9,wall=STONE);sec(out(T,.15),11.4,9.4,'dome',2,COP,COP)
c=G(12.8,7.3)
def ngon(c,r,n=8,ph=np.pi/8): return [V(c[0]+r*np.cos(ph+2*np.pi*k/n),c[1]+r*np.sin(ph+2*np.pi*k/n)) for k in range(n)]
sec(ngon(c,1.15),12.9,10.8,wall=RED);sec(ngon(c,1.35),13.5,12.9,'dome',.6,COP,COP)
# ---------- risalits on the Vistula side
def risalit(s0,s1):
    f,b=45.95,40.5;m=(s0+s1)/2
    sec([P(s0,b),P(s0,f),P(s1,f),P(s1,b)],15.1,wall=CREAM)
    w=Wall(P(s0,f),P(s1,f));w.n=v
    sL,sR=Wall(P(s0,b),P(s0,f)),Wall(P(s1,b),P(s1,f));sL.n,sR.n=-u,u
    for x in (w,sL,sR): x.box(-.2,x.L+.2,14.7,15.3,.4);x.belt(4.3,.4);x.box(0,x.L,0,4.3,.05,'#cfb79c')
    A,B=P(s0-.5,f+.5),P(s1+.5,f+.5);h=(s1-s0+1)/2;ap,bk=P(m,f+.5-h),P(m,AM)
    slope([A,ap,B],bearing(v),EV,SR)
    slope([A,P(s0-.5,A1-.5),P(m-.0,AM),ap] if 0 else [A,P(s0-.5,AM),bk,ap],bearing(-u),EV,SR)
    slope([B,ap,bk,P(s1+.5,AM)],bearing(u),EV,SR)
    w.box(-.3,w.L+.3,15.3,18.75,.42,STONE,back=-1.2,roof='gable',rh=3.3,rc=STONE);SEC[-1]['ridge']='short'
    w.box(1.6,w.L-1.6,15.55,18.2,.5,'#b9ad98',back=-1,roof='gable',rh=2.55);SEC[-1]['ridge']='short'
    w.box(w.L/2-.5,w.L/2+.5,18.4,20.6,.2,'#a79f91',back=-.7)
    for t in (.4,w.L-.4): w.box(t-.4,t+.4,15.3,17.6,.2,'#a79f91',back=-.6)
    for t in (w.L*.2,w.L*.5,w.L*.8):
        w.win(t,.4,2.7,glass=DARK);w.win(t,5.3,8.7,1.4,PALE);w.win(t,11.6,13.7,1.35,PALE)
    for t in (0.35,w.L*.35,w.L*.65,w.L-.35): w.box(t-.35,t+.35,4.7,14.7,.12,'#e4d9c5')
    for x in (sL,sR): x.win(3.2,5.3,8.7,1.3,PALE);x.win(3.2,11.6,13.7,1.3,PALE)
risalit(-27.6,-11.1);risalit(48.1,64.4)
# central bay with its copper roof
cen=[P(7.55,40.5),P(7.55,42.4),P(7.9,43.9),P(9.6,46),P(11.6,46.9),P(17.8,47),P(24.4,46.9),P(26.4,46),P(28.6,43.9),P(29.0,42.4),P(29.0,40.5)]
cen=[P(7.6,40),P(7.6,44.3),P(9.0,46.3),P(11.6,47.0),P(24.9,47.0),P(27.4,46.3),P(28.8,44.3),P(28.8,40)]
sec(cen,16.9,wall=CREAM);sec(out(cen,.12),4.7,4.2);sec(out(cen,.05),4.2,wall='#cfb79c');sec(out(cen,.5),17.4,16.8)
def attic(e): return [P(7.6+e,31)]+[p for p in out(cen,-e)[1:-1]]+[P(28.8-e,31)]
for k,(e,z) in enumerate(((.5,18.2),(.7,19),(1.0,19.8),(1.4,20.5),(1.9,21.1),(2.4,21.4))): sec(attic(e),z,17.2,wall=COP)
r=attic(2.4);top=P(18.2,31);
for i in range(1,len(r)-2):
    p,q2=r[i],r[i+1];n=V((q2-p)[1],-(q2-p)[0]);n=n if n@(p-top)>0 else -n
    sec([p,q2,top],24.9,21.2,'slope',3.6,COP,COP,toward=bearing(n))
sec([r[0],r[1],top],24.9,21.2,'slope',3.6,COP,COP,toward=bearing(-u));sec([r[-2],r[-1],top],24.9,21.2,'slope',3.6,COP,COP,toward=bearing(u))
sec(ngon(P(18.2,31.5),.8),26.2,24.3,wall=STONE);sec(ngon(P(18.2,31.5),.45),27.4,26.2,'dome',.8,'#a79f91')
for i in range(1,len(cen)-2):
    w=Wall(cen[i],cen[i+1]);w.n=w.n if w.n@(cen[i]-P(18.2,31))>0 else -w.n
    if w.L>10:
        for t in (w.L*.17,w.L*.5,w.L*.83):
            w.win(t,.4,2.9);w.win(t,5.4,9.6,1.5,PALE)
            for h,z0,z1 in ((.75,12.6,14.6),(1.05,12.95,14.25)): w.box(t-h-.2,t+h+.2,z0-.2,z1+.2,.08+.01*h)
            for h,z0,z1 in ((.6,12.6,14.6),(1.0,13,14.2)): w.box(t-h,t+h,z0,z1,.14+.01*h,PALE)
        w.box(w.L/2-3,w.L/2+3,17.4,19.6,.3,STONE,back=-1.2);w.box(w.L/2-1.7,w.L/2+1.7,19.6,21.6,.2,'#a79f91',back=-.9)
        for t in (0.5,w.L-.5): w.box(t-.6,t+.6,17.4,19.4,.2,'#a79f91',back=-.9)
        for t in (.3,w.L*.335,w.L*.665,w.L-.3): w.box(t-.35,t+.35,4.7,16.8,.12,'#e4d9c5')
    elif w.L>2: 
        w.win(w.L/2,.4,2.9,1.1);w.win(w.L/2,5.4,9.6,1.2,PALE);w.box(w.L/2-.6,w.L/2+.6,12.7,14.5,.12,PALE)
# recessed parts with arcades and terraces
for s0,s1 in ((-11.1,7.6),(28.8,48.1)):
    w=Wall(P(s0,40.9),P(s1,40.9));w.n=v;n=4;f=Wall(P(s0,44.4),P(s1,44.4));f.n=v
    w.box(0,w.L,14.75,15.3,.42)
    sec([P(s0,40),P(s0,44.4),P(s1,44.4),P(s1,40)],4.6,wall=CREAM);f.box(0,f.L,4.5,4.9,.25)
    f.box(0,f.L,5.75,5.95,.1,back=-.25);f.box(0,f.L,4.9,5.75,-.02,'#b9b09f',back=-.12)
    for k in range(n):
        t=f.L*(k+.5)/n
        w.win(t,5.4,8.2,1.35,PALE);w.win(t,11.5,13.6,1.35)
        for h,z in ((1.65,2.0),(1.5,2.6),(1.2,3.1),(.8,3.45),(.4,3.6)): f.box(t-h-.22,t+h+.22,0,z+.22,.06+.005*z)
        for h,z in ((1.65,2.0),(1.5,2.6),(1.2,3.1),(.8,3.45),(.4,3.6)): f.box(t-h,t+h,0,z,.1+.005*z,'#5b4b41')
    for t in np.arange(0,n+1)*f.L/n: f.box(max(0,t-.3),min(f.L,t+.3),4.9,6.0,.12)
    for t in (f.L*.27,f.L*.73):   # dormers
        c=P(s0+t,38.6);sec([c-u*.8-v*2.4,c-u*.8,c+u*.8,c+u*.8-v*2.4],19.9,16.5,'gable',.6,'#4c5a55',COP)
        d=Wall(c-u*.45,c+u*.45);d.n=v;d.box(0,.9,17.4,18.9,.06,PALE)
# ---------- windows
def rowW(x): return [94.3-(1535-i)/(.01078*i+13.07) for i in x]
def three(w,ts,lo=(2.2,4.0),mid=(5.9,8.4),up=(11.65,13.4),g=DARK,wm=1.35,hl=.35):
    for t in ts:
        if lo: w.win(t,*lo,1.15,DARK,hl)
        w.win(t,*mid,wm,g);w.win(t,*up,1.15,g,0)
def strings(w,zs=(5.4,11.2),**k):
    for z in zs: w.belt(z,.22,.1,**k)
three(Wn,rowW([1430,1313,1208,1095,1008,929,855])+rowW([512,467,426,376,334,294,249,211,180]))
for t in rowW([777,721]): Wn.win(t,2.2,3.8,1);Wn.win(t,6.9,8.4,1);Wn.win(t,12.3,13.1,1)
strings(Wn);Wn.belt(.05,.5,.12)
sx=lambda xs:[(x-232)/653*72.9 for x in xs]
three(So,sx([251,291,333,395,457,526,668,725,798,870]));strings(So);So.belt(.05,.5,.12)
for x in (589,631): So.win(sx([x])[0],5.9,8.4,1.35);So.win(sx([x])[0],11.65,13.4,1.15)
def gate(w,t,top=4.6,half=1.7,col=STONE):
    w.box(t-half-1,t+half+1,0,top+.9,.3,col)
    for h,z in ((half,top-1.5),(half*.9,top-.9),(half*.7,top-.4),(half*.4,top-.1)): w.box(t-h,t+h,0,z,.33+.01*z,'#3a302b')
gate(So,41.1)
for t in (38.9,43.3): So.box(t-.35,t+.35,5.5,7.6,.45,STONE,roof='pointed',rh=1.7)
def quoins(w,t):
    for k in range(13):
        e=1.5 if k%2 else 1.05;w.box(t if t==0 else t-e,t+e if t==0 else t,.5+k*1.09,.5+k*1.09+.8,.14)
quoins(Wn,0);quoins(Wn,Wn.L);quoins(So,0)
three(No,[4+i*4.2 for i in range(12) if abs(4+i*4.2-14.2)>2],hl=0);gate(No,14.2);strings(No,(4.5,9.2))
skin(Sx,'#dfd5c6');three(Sx,[3.2+i*4.1 for i in range(9)],hl=0);strings(Sx,(4.5,))
# courtyard, north and south sides
cx=[180,270,358,445,530,670,798,920,1053,1134,1213,1293,1375]
for w,mir in ((Cn,0),(Cs,1)):
    skin(w,PINK);w.box(0,w.L,0,4.4,.07,'#dcc6b6')
    for i,x in enumerate(cx):
        t=(x-140)/1268*w.L;t=w.L-t if mir else t
        if i!=6: w.win(t,1.8,3.5,1.25,PALE,0)
        w.win(t,5.5,8.1,1.5,PALE);w.win(t,10.5,13.4,1.5,PALE,0)
    c=(798-140)/1268*w.L;c=w.L-c if mir else c;w.belt(4.4,.3,.15);gate(w,c,3.9,1.5)
    w.box(c-7.7,c+7.7,4.7,14.8,.12,'#e8dfd6') if 0 else None
    for t in (c-7.4,c-2.4,c+2.4,c+7.4): w.box(t-.4,t+.4,4.7,14.8,.16,'#e8dfd6')
    b=(0,w.L) if mir else (c-3,c+3);w.box(*b,4.75,5.0,1.1);w.box(*b,5.0,5.9,1.1,'#4a4a48',back=1.03)
    w.box(c-7.7,c+7.7,14.7,15.6,.5)                       # attic with volutes
    for h,z in ((4.4,15.9),(3.9,16.4),(3.5,17.1),(3.2,18.9)): w.box(c-h,c+h,15.5,z,.1+h*.01,'#e8dfd6',back=-1)
    w.box(c-3.5,c+3.5,18.9,19.3,.35,back=-1.2);w.box(c-1.8,c+1.8,19.3,20.4,.1,'#a79f91',back=-.8);w.box(c-.9,c+.9,20.4,21,.1,'#a79f91',back=-.8);w.win(c,16.1,18,1,PALE,0)
    p0=w.p+w.d*(c-3.2);p1=w.p+w.d*(c+3.2);sec(quad(p0,p1,w.n,-1,-5.5),18.9,16,'gable',.5,PINK,TILE)
    for t in (c-7,c+7): w.box(t-.55,t+.55,15.6,17.7,.2,'#a79f91',back=-.7)
    for x in (-20.6,-16.6,-12.7,10.0,13.9,17.8):             # dormers
        t=c+(x if not mir else -x*.98);p0=w.p+w.d*(t-.85);p1=w.p+w.d*(t+.85)
        if t>w.L-1.2: continue
        sec(quad(p0,p1,w.n,-1.6,-5),18.7,15.8,'gable',.6,'#4c5a55','#5f7a70');dd=Wall(p0-w.n*1.6,p1-w.n*1.6);dd.n=w.n;dd.box(.35,1.35,16.4,18,.06,PALE)
# courtyard, west and east sides
sec([V(-35,-24.6),V(-27.3,-24.6),V(-27.3,-14.8),V(-35,-14.8)],22.1,15,'slope',2.9,OR,TILE,toward=90)
skin(Cw,OR);three(Cw,[2.6+i*4.7 for i in range(13) if i!=6],hl=0);strings(Cw,(11.2,));gate(Cw,30.8,4.2,1.5)
skin(Ce1,OR);skin(Ce2,OR);skin(Ce3,OR,9.7);skin(Ce3,BRICK,0,9.7)
gr='#7f9a62'
three(Ce1,[1.7,6.2,12,16.6],g=gr);three(Ce2,[2.6,6.3],g=gr);three(Ce3,[1.6,10.6,20.5]);
for t in (6,15.4,24.6): Ce3.win(t,11.65,13.4,1.15);Ce3.win(t,2.2,3.8,1.15)
for w in (Ce1,Ce2,Ce3): strings(w,(11.2,));w.belt(.05,.5,.1)
for t in (1.7,6.2): Ce1.box(t-1.2,t+1.2,5.3,5.55,1);Ce1.box(t-1.2,t+1.2,5.55,6.4,1,'#4a4a48',back=.94)
for t in (4.2,7.6,16.3):    # blind gothic arches in the brick
    for h,z in ((.95,8.0),(.7,8.6),(.4,9.0),(.15,9.3)): Ce3.box(t-h,t+h,4.6,z,.09+.005*z,'#8c4634')
# east side below the Saxon risalit
skin(E1,'#d8b7a6',4.6);skin(E1,'#b06a55',0,4.6);skin(E2,'#d8b7a6')
for k in range(11):
    t=2.2+k*3.35;E1.win(t,5.4,8.4,1.35,PALE);E1.win(t,11.6,13.4,1.2,DARK);E1.win(t,1.2,2.5,.9,DARK,0)
E1.belt(4.6,.25,.5)
# Grodzka block
g1=Wall((38.2,-57.3),(42.5,-71));g1.n=g1.n if g1.n[0]>0 else -g1.n
g2=Wall((27.7,-63.8),(30.6,-72.6));g2.n=g2.n if g2.n[0]<0 else -g2.n
g3=Wall((30.6,-72.6),(42.5,-71));g3.n=g3.n if g3.n[1]<0 else -g3.n
for w in (g1,g2,g3): w.box(-.2,w.L+.2,14.75,15.3,.42)
for w in (g1,g2): skin(w,BRICK,0,9.6)
for t in (3,7,11): g1.win(t,11.4,13.3,1.15);g1.win(t,6.4,8.8,1.4,PALE)
for t in (2.4,6.4): g2.win(t,11.4,13.3,1.1);g2.win(t,6.4,8.6,1.2,PALE)
tw=Wall(T[1],T[2]);tw.n=g;tw.win(tw.L*.5,5.4,6.7,1,DARK,0)
# dormers on the square side
for y in (14,-7,-31,-49.5):
    t=(29.6-y)*1.0006;p0=Wn.p+Wn.d*(t-1);p1=Wn.p+Wn.d*(t+1)
    sec(quad(p0,p1,Wn.n,-1.2,-5.2),18.6,15.7,'gable',1,RED,TILE);d=Wall(p0-Wn.n*1.2,p1-Wn.n*1.2);d.n=Wn.n;d.win(1,16.2,17.2,.7,DARK,0)
# ---------- towers
def lathe(c,prof,n=8,ph=np.pi/8,col=COP,step=.25):
    for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
        k=1 if abs(r1-r0)<.03 else max(1,int(np.ceil((z1-z0)/step)))
        for i in range(k):
            a,b=z0+(z1-z0)*i/k,z0+(z1-z0)*(i+1)/k;f=(i+.5)/k;sec(ngon(c,max(.175,r0+(r1-r0)*f)/np.cos(np.pi/n),n,ph),b+.02,a,wall=col)
def cone(c,z0,r0,z1,n=8,ph=np.pi/8,col=COP): sec(ngon(c,r0/np.cos(np.pi/n),n,ph),z1,z0,'pointed',z1-z0,col,col)
def sq(c,h): return [c+V(a*h,b*h) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
def faces(c,h):
    q=sq(c,h);r=[]
    for i in range(4):
        w=Wall(q[i],q[(i+1)%4]);r.append(w)
    return r
z=V(-40.1,-19.5)
sec([z+V(-4.95,-4.75),z+V(4.9,-4.75),z+V(4.9,4.75),z+V(-4.95,4.75)],25.0,wall=RED)
sec(sq(z,5.3),25.9,25,wall=STONE);sec(sq(z,5.05),15.5,14.7,wall=STONE)
for w in faces(z,5.35): w.box(0,w.L,26.75,26.85,.0,'#4a4a48',back=-.08);[w.box(t-.09,t+.09,25.9,26.8,0,'#4a4a48',back=-.15) for t in np.linspace(.1,w.L-.1,5)]
sec(sq(z,4.55),27.3,25.9,wall=STONE);sec(sq(z,4.35),34,27.3,wall=RED);sec(sq(z,4.6),34.4,34,wall=STONE);sec(sq(z,4.95),35,34.4,wall=STONE)
sec(sq(z,4.6),36.1,35,'pointed',1.0,COP,COP)
for w in faces(z,4.35):
    m=w.L/2
    for t in (.4,1.75,w.L-1.75,w.L-.4): w.box(t-.4,t+.4,27.3,34,.12,'#d68468')
    w.win(m,28,29.7,1,DARK,.25);w.box(m-1.4,m+1.4,30.5,33.4,.14,'#38393a')
    for k in range(12):
        a=2*np.pi*k/12;x,y=m+1.12*np.sin(a),31.95+1.12*np.cos(a);w.box(x-.13,x+.13,y-.13,y+.13,.2,GOLD,back=0)
    w.box(m-.06,m+.06,31.95,32.95,.21,GOLD,back=0);w.box(m-.75,m,31.89,32.01,.21,GOLD,back=0);w.box(m-.2,m+.2,31.75,32.15,.22,GOLD,back=0)
for w in faces(z,4.9)[0::2]+faces(z,4.95)[3:]:
    m=w.L/2
    for t in (.6,w.L-.6): w.box(t-.55,t+.55,15.5,24.5,.1,'#d68468')
w=Wall(z+V(-4.95,4.75),z+V(-4.95,-4.75))
w.win(4.75,5.9,8.4,1.2);w.win(4.75,11.5,13.2,1.1);w.win(4.75,16.2,18,1);w.box(4.3,5.2,19.8,22.8,.25,'#e6dcc6')
w.box(0,9.5,0,5.2,.12);gate(w,4.75,4.5,1.25);w.belt(9.6,.9,.2);
lathe(z,[(36.0,3.9),(36.6,3.3),(37.0,3.3),(37.4,3.75),(37.8,3.75),(38.2,3.4),(38.6,3.75),(39.4,3.95),(40.2,3.85),(41.0,3.55),(41.6,3.3)])
cone(z,41.6,3.3,47.4)
lathe(z,[(46,.62),(46.8,.62),(47.3,1.1),(47.7,1.1),(48.4,.55),(49.2,.65),(49.6,.5),(50.4,.75),(51,.65),(51.4,.32),(52.4,.45),(53.6,.25),(54,.36),(54.3,.2),(56,.15)])
lathe(z,[(56,.18),(56.35,.36),(56.7,.15)],col=GOLD,step=.18);sec(ngon(z,.215,4,0),60,56.7,wall='#5a5a52');sec([z+V(.1,-.05),z+V(1.1,-.05),z+V(1.1,.05),z+V(.1,.05)],58.6,57.9,wall='#5a5a52')
for w in faces(z,3.95): w.box(w.L/2-.95,w.L/2+.95,39,40.8,.15,COP,back=-1.5,roof='gable',rh=.45,rc='#5f7a70');w.box(w.L/2-.65,w.L/2+.65,39.2,40.3,.2,'#33403c')
# corner turrets
for c,t in ((V(-43.1,-62.2),30.6),(V(-39.9,27.6),30.2)):
    sec(sq(c,2.05),19.5,14.9,wall=RED);sec(sq(c,2.4),20,19.5);
    for w in faces(c,2.05): w.box(1.4,2.7,17.2,18.4,.05,DARK)
    lathe(c,[(20,1.75),(21,1.75),(21.3,2.05),(21.7,2.0),(22.0,1.5),(22.4,1.6),(22.8,1.95),(23.3,2.0),(23.7,1.8),(24.0,1.35),(24.3,.7),(24.8,.45),(25.2,.7),(25.7,.55),(26,.35),(26.4,.42),(26.8,.22),(28.4,.14)],step=.2)
    lathe(c,[(28.4,.15),(28.7,.32),(29,.15)],col=GOLD,step=.15);sec(ngon(c,.215,4,0),t,29,wall='#5a5a52')
    for w in faces(c,1.62): w.box(.7,1.4,20.2,20.8,.18,DARK);w.box(1.85,2.55,20.2,20.8,.18,DARK)
# Ladislaus tower in the courtyard
o=[V(*p) for p in ((27.8,-15.2),(26.2,-16.7),(26.2,-21.3),(27.8,-22.8),(32.3,-22.7),(33.8,-21.3),(33.8,-16.7),(32.3,-15.3))];c=V(30,-19)
sec(o,20.2,wall=OR);sec(out(o,.25),20.5,20.2);sec(out(o,.5),20.9,20.5)
for zz in (5.4,11.2,16.4): sec(out(o,.1),zz+.22,zz)
w=Wall(o[1],o[2]);w.n=V(-1,0)
for a,b in ((6.2,8.8),(11.7,13.5),(17.2,18.8)): w.win(w.L/2,a,b,1.15)
w.box(w.L/2-1.35,w.L/2+1.35,0,4.2,.3);w.box(w.L/2-.75,w.L/2+.75,0,2.9,.35,'#2f2b28');w.box(w.L/2-.45,w.L/2+.45,4.2,5.6,.3)
lathe(c,[(20.9,4.0),(21.3,4.2),(22.2,4.3),(22.8,4.05),(23.3,3.5),(23.7,2.7),(24,2.5),(24.3,2.6)],step=.2)
sec(ngon(c,2.3),27.6,24.3,wall='#6f8f82')
for k in range(8):
    p=ngon(c,2.3);w=Wall(p[k],p[(k+1)%8]);w.box(w.L/2-.5,w.L/2+.5,25,27,.08,DARK)
sec(ngon(c,2.8),28.3,27.6,wall=COP);cone(c,28.3,2.7,30.4)
lathe(c,[(29.9,.4),(30.3,.55),(30.9,.75),(31.3,.35),(32,.45),(32.5,.25),(33.3,.32),(33.8,.18),(35.4,.13)]);lathe(c,[(35.4,.15),(35.6,.28),(35.9,.15)],col=GOLD,step=.15);sec(ngon(c,.215,4,0),37,35.9,wall='#5a5a52')
# ---------- evaluate against the laser scan
from PIL import Image,ImageDraw
def inside(o,X,Y):
    r=np.zeros(X.shape,bool);n=len(o)
    for i in range(n):
        (a,b),(c,d)=o[i],o[(i+1)%n]
        if b!=d: r^=((b>Y)!=(d>Y))&(X<(c-a)*(Y-b)/(d-b)+a)
    return r
def raster():
    X,Y=np.meshgrid(np.arange(260)*.5+.25+637440-OX,np.arange(360)*.5+.25+488700-OY);H=np.full(X.shape,-99.)
    for s in SEC:
        o=np.array(s['_o']);m=inside(s['_o'],X,Y)
        if not m.any(): continue
        x,y=X[m],Y[m];t,rh=s['top'],s.get('roofHeight',0);e=t-rh;k=s.get('roof')
        if k=='slope':
            b=np.radians(s['slopeToward']);D=V(np.sin(b),np.cos(b));q=o@D;h=e+rh*(q.max()-(x*D[0]+y*D[1]))/(q.max()-q.min())
        elif k in('gable','pointed'):
            L=np.roll(o,-1,0)-o;i=np.hypot(*L.T).argmax();D=L[i]/np.hypot(*L[i]);N=V(-D[1],D[0])
            if (np.ptp(o@N)>np.ptp(o@D))!=(s.get('ridge')=='short'): D,N=N,D
            q=o@N;c0,hw=(q.max()+q.min())/2,np.ptp(q)/2;off=abs(x*N[0]+y*N[1]-c0)/hw
            if k=='pointed':
                q=o@D;c1,hl=(q.max()+q.min())/2,np.ptp(q)/2;rid=max(0,hl-hw) if hl>hw*1.4 else 0
                off=np.maximum(off,(abs(x*D[0]+y*D[1]-c1)-rid)/(hl-rid))
            h=e+rh*(1-np.clip(off,0,1))
        else: h=np.full(x.shape,e if k=='dome' else t)
        H[m]=np.maximum(H[m],h)
    return X,Y,H
if __name__=='__main__':
    X,Y,H=raster();Z=np.roll(dsm()-102.2,(-1,1),(0,1));m=(H>10)&(Z>10);d=(Z-H)
    class nd:
        @staticmethod
        def label(m):
            lab=np.zeros(m.shape,int);n=0
            for i,j in np.argwhere(m):
                if lab[i,j]: continue
                n+=1;st=[(i,j)];lab[i,j]=n
                while st:
                    a,b=st.pop()
                    for c,e in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                        if 0<=c<m.shape[0] and 0<=e<m.shape[1] and m[c,e] and not lab[c,e]: lab[c,e]=n;st.append((c,e))
            return lab,n
    res=[]
    lab,n=nd.label(m&(d>.9)&(H>15)&(H<26))
    for i in range(1,n+1):
        q=lab==i;a=q.sum()
        if 2<=a<=20:
            x,y=X[q].mean(),Y[q].mean();zt=np.percentile(Z[q],90)
            if np.hypot(*(V(x,y)-z))<8 or np.hypot(*(V(x,y)-V(30,-19)))<6 or min(np.hypot(x+43,y+62),np.hypot(x+40,y-27.6))<4: continue
            if zt>20: res.append((x,y,zt,a))
    print('chimneys',len(res))
    big=[]
    for r in sorted(res,key=lambda r:-r[3]):
        if r[3]>=3 and r[2]>21.5 and all(np.hypot(r[0]-k[0],r[1]-k[1])>2.5 for k in big): big.append(r)
    print([tuple(round(float(i),1) for i in r) for r in big])
    for x,y,zt,a in big:
        c=V(x,y);D=q if False else (u if x>12 and y>-12 else V(1,0));N=V(-D[1],D[0]);f=lambda e:[c-D*e-N*e,c+D*e-N*e,c+D*e+N*e,c-D*e+N*e]
        sec(f(.5),zt,zt-5,wall=CHIM);sec(f(.62),zt-.15,zt-.45,wall=CHIM)
    X,Y,H=raster();d=Z-H
    print('sections',len(SEC),'roof cells',m.sum(),'median abs',np.median(abs(d[m])),'p90',np.percentile(abs(d[m]),90))
    im=np.zeros(H.shape+(3,),'uint8')+40;k=(H>0)|(Z>8)
    im[k]=np.stack([np.clip(128+d*40,0,255)]*3,-1).astype('uint8')[k];im[k&(d>2)]=(255,60,60);im[k&(d<-2)]=(60,60,255)
    Image.fromarray(im[::-1]).resize((780,1080),0).save(S+'laser/diff.png')
    import subprocess
    json.dump(SEC,open(S+'sections.json','w'))
    REPO=os.environ['REPO'].rstrip('/')+'/'
    o=subprocess.run(['node','--no-warnings','--experimental-strip-types',S+'ground.mjs',S+'sections.json'],cwd=REPO,capture_output=True,text=True).stdout
    mean=float(o.split('mean')[1].split()[0]);sh=round(30.15-mean,2);print('map ground mean',mean,'shift',sh)
    out_=[]
    for s in SEC:
        d={k:v for k,v in s.items() if k!='_o'};d['top']=round(d['top']+sh,2)
        if 'base' in d: d['base']=round(d['base']+sh,2)
        out_.append(d)
    F=REPO+'places/pl/warsaw/buildings/r64436.json';b=json.load(open(F));meta=json.load(open(S+'meta.json'));b['facts'].update(meta['facts']);b['shapeSources']=meta['shapeSources'];b['notes']=meta['notes'];b['sections']=[]
    t=json.dumps(b,ensure_ascii=False,indent=2);t=t.replace('"sections": []','"sections": [\n'+',\n'.join('    '+json.dumps(d,separators=(',',':')) for d in out_)+'\n  ]')
    open(F,'w').write(t+'\n');print('notes',len(b['notes']),'top',max(d['top'] for d in out_),'KB',len(t)//1024)
