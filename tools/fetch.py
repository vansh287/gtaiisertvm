import json,math,sys,urllib.request,urllib.parse,io
sys_enc=None
UA={'User-Agent':'campus-map-demo/1.0'}
def get(u,d=None):
    return urllib.request.urlopen(urllib.request.Request(u,data=d,headers=UA),timeout=100).read()
q='[out:json][timeout:80];(way(around:1700,8.6810,77.1360);node(around:1700,8.6810,77.1360)[~"."~"."];relation(around:1700,8.6810,77.1360)[building];relation(around:1700,8.6810,77.1360)[amenity];);out geom;'
b=get('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':q}).encode())
open('osm.json','wb').write(b)
els=json.loads(b)['elements'];print(len(els))
for e in els:
    t=e.get('tags',{})
    if not t: continue
    g=e.get('geometry') or ([{'lat':e['lat'],'lon':e['lon']}] if 'lat' in e else [])
    if not g: 
        print('REL',e['id'],t);continue
    la=sum(p['lat'] for p in g)/len(g);lo=sum(p['lon'] for p in g)/len(g)
    x=(lo-77.136)*111320*math.cos(math.radians(8.681));z=-(la-8.681)*110574
    print(e['type'][0],e['id'],len(g),round(x),round(z),{k:v for k,v in t.items() if not k.startswith('addr')})
