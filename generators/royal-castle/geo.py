import json,numpy as np,pyproj
import os;S=os.path.dirname(os.path.abspath(__file__))+'/'
T=pyproj.Transformer.from_crs(4326,2180,always_xy=True);I=pyproj.Transformer.from_crs(2180,4326,always_xy=True)
OX,OY=637500.,488786.
def asc(f):
    L=open(S+'laser/'+f).read().split('\n');h={};i=0
    while L[i].split() and L[i].split()[0][0].isalpha(): k,v=L[i].split();h[k.lower()]=float(v);i+=1
    a=np.array(' '.join(L[i:]).split(),float).reshape(int(h['nrows']),int(h['ncols']))[::-1]
    return a,h['xllcorner'],h['yllcorner'],h['cellsize']
def dsm():
    o=np.full((360,260),np.nan)
    for f in ('s1.asc','s2.asc','s3.asc'):
        a,x,y,c=asc(f);i=int((y-488700)*2);j=int((x-637440)*2);o[i:i+a.shape[0],j:j+a.shape[1]]=a
    return o   # row i -> y=488700+(i+.5)/2 ; local = -OY
def xy(lat,lon): x,y=T.transform(lon,lat);return x-OX,y-OY
def ll(x,y): lo,la=I.transform(x+OX,y+OY);return [round(la,7),round(lo,7)]
def osm():
    d=json.load(open(S+'osm/map.json'));N={e['id']:xy(e['lat'],e['lon']) for e in d['elements'] if e['type']=='node'}
    return {e['id']:([N[n] for n in e['nodes'] if n in N],e.get('tags') or {}) for e in d['elements'] if e['type']=='way'}
