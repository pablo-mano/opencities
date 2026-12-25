import json,urllib.request,urllib.parse,sys
H={'User-Agent':'opencities-research/1.0'}
def q(**p):
    p.update(format='json',action='query');return json.load(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p),headers=H)))
for c in sys.argv[1:]:
    print('##',c)
    r=q(list='categorymembers',cmtitle='Category:'+c,cmtype='subcat|file',cmlimit=200)
    for m in r['query']['categorymembers']: print('  ',m['title'])
