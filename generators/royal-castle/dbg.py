import sys;sys.argv=['x'];exec(open('build.py').read().split("if __name__")[0])
Z=dsm()-102.2
X,Y,H=raster()
best=min(((np.median(abs((np.roll(Z,(-dj,-di),(0,1))-H)[(H>14)&(H<26)])),di*.5,dj*.5) for di in range(-4,5) for dj in range(-4,5)))
print('best laser offset E,N',best)
def lz(x,y): return Z[int((y+OY-488700)*2),int((x+OX-637440)*2)]
def hz(x,y): return H[int((y+OY-488700)*2),int((x+OX-637440)*2)]
ox,oy=best[1],best[2]
for rng in ((-36,-8,2),(50,70,2)):
    print('s\\t',*['%5d'%t for t in range(18,48,2)])
    for s in range(*rng): print('%3d L'%s,*['%5.1f'%lz(*(P(s,t)+V(ox,oy))) for t in range(18,48,2)]);print('    M',*['%5.1f'%hz(*P(s,t)) for t in range(18,48,2)])
