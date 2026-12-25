import urllib.error,json,urllib.request,urllib.parse,sys,re,time
H={'User-Agent':'opencities-research/1.0'}
def g(u):
    for k in range(4):
        try: time.sleep(2);return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            time.sleep(float(e.headers.get('retry-after') or 12))
    raise SystemExit('still 429')
def api(**p): return json.loads(g('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(p,action='query',format='json'))))
if sys.argv[1]=='cat':
    for c in sys.argv[2:]:
        print('##',c)
        for m in api(list='categorymembers',cmtitle='Category:'+c,cmtype='subcat|file',cmlimit=300)['query']['categorymembers']: print('  ',m['title'])
else:
    w=sys.argv[1]
    for a in sys.argv[2:]:
        n,t=a.split('=',1)
        for p in api(titles='File:'+t,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=w)['query']['pages'].values():
            if 'imageinfo' not in p: print('MISSING',t);continue
            i=p['imageinfo'][0];m=i['extmetadata']
            open(f'photos/{n}.jpg','wb').write(g(i['thumburl']));print(n,i['width'],i['height'],m['LicenseShortName']['value'],m.get('DateTimeOriginal',{}).get('value','')[:20],i['descriptionurl'])
            time.sleep(1)
