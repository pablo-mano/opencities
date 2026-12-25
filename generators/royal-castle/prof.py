import sys
from geo import *
a=dsm();G=102.2
def z(x,y,r=0):
    i=int((y+OY-488700)*2);j=int((x+OX-637440)*2);w=a[i-r:i+r+1,j-r:j+r+1];return np.median(w)-G
def line(p,q,step=.5):
    L=np.hypot(q[0]-p[0],q[1]-p[1]);return ' '.join('%.1f'%z(p[0]+(q[0]-p[0])*s/L,p[1]+(q[1]-p[1])*s/L) for s in np.arange(0,L,step))
print('W wing x-48..-26 y=-40',line((-48,-40),(-26,-40)))
print('W wing y=5',line((-46,5),(-26,5)))
print('S wing x=-10 y-66..-46',line((-10,-66),(-10,-46)))
print('N wing x=-14 y33..11',line((-14,33),(-14,11)))
u=np.array([.391,-.920])      # along Saxon wing southward
v=np.array([.920,.391])       # outward (ENE)
for c in [(4,50),(10,32),(14,20),(24,0)]:
    print('Saxon from',c,line(c,(c[0]+v[0]*34,c[1]+v[1]*34)))
print('SE wing',line((24,-38),(48,-33)))
print('SE wing2',line((27,-28),(50,-23)))
print('Grodzka E-W',line((27,-67),(44,-62)));print('Grodzka N-S',line((31,-52),(37,-78)))
for n,c in [('Zyg',(-40.5,-19)),('Wlad',(28.8,-18)),('NW',(-40.5,28)),('SW',(-43.5,-61.5)),('dome',(29,35)),('ris1',(43,-1)),('ris2',(15,68))]:
    print(n);i=int((c[1]+OY-488700)*2);j=int((c[0]+OX-637440)*2);w=a[i-12:i+13,j-12:j+13][::-1]-G
    print('\n'.join(' '.join('%4.0f'%q if n=='Zyg' else '%4.1f'%q for q in r) for r in w[::2]))
