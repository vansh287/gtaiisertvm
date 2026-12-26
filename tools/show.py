import json,math,sys
sys.stdout.reconfigure(encoding='utf-8')
els=json.load(open('osm.json',encoding='utf-8'))['elements']
rows=[]
for e in els:
    t=e.get('tags',{})
    g=e.get('geometry') or ([{'lat':e['lat'],'lon':e['lon']}] if 'lat' in e else [])
    if not t or not g: continue
    P=[((p['lon']-77.136)*111320*math.cos(math.radians(8.681)),-(p['lat']-8.681)*110574) for p in g]
    x=[p[0] for p in P];z=[p[1] for p in P]
    keep={k:v for k,v in t.items() if k in('name','building','building:levels','highway','amenity','leisure','natural','waterway','landuse','sport','surface','barrier','shop','bridge','height')}
    rows.append((round(sum(x)/len(x)),round(sum(z)/len(z)),round(max(x)-min(x)),round(max(z)-min(z)),e['type'][0],len(g),keep))
for r in sorted(rows,key=lambda r:(r[4],str(list(r[6])[:1]),r[0])): print(*r[:4],r[4],r[5],' '.join(f'{k}={v}' for k,v in r[6].items()))
