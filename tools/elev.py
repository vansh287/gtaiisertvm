import math,io,json,urllib.request,sys
import numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
LAT,LON=8.681,77.136
MX=111320*math.cos(math.radians(LAT));MZ=110574
cache={}
def tile(z,x,y):
    if (z,x,y) not in cache:
        b=urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',headers={'User-Agent':'campus-map-demo/1.0'}),timeout=60).read()
        a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float)
        cache[(z,x,y)]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return cache[(z,x,y)]
def px(z,xi,yi): return tile(z,xi//256,yi//256)[yi%256,xi%256]
def h(z,x,zz):
    lon=LON+x/MX;lat=LAT-zz/MZ;n=256*2**z
    fx=(lon+180)/360*n-.5;fy=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-.5
    x0,y0=math.floor(fx),math.floor(fy);u,v=fx-x0,fy-y0
    return (px(z,x0,y0)*(1-u)+px(z,x0+1,y0)*u)*(1-v)+(px(z,x0,y0+1)*(1-u)+px(z,x0+1,y0+1)*u)*v
def grid(z,x0,z0,step,n): return np.array([[h(z,x0+i*step,z0+j*step) for i in range(n)] for j in range(n)])
def blur(a,k):
    for _ in range(k):
        p=np.pad(a,1,mode='edge');a=(p[1:-1,1:-1]*4+(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])*2+p[:-2,:-2]+p[:-2,2:]+p[2:,:-2]+p[2:,2:])/16
    return a
near=blur(grid(14,-1400,-1400,20,141),2)   # 2800 m square, 20 m cells
far=grid(11,-16000,-16000,250,129)
print('near',near.min(),near.max(),'far',far.min(),far.max())
j,i=np.unravel_index(far.argmax(),far.shape);print('peak at',-16000+i*250,-16000+j*250)
for n,x,z in [('gate',-225,223),('LHC',-129,-287),('Bio',118,-83),('CDH1',58,44),('Anamudi',20,309),('Lib',-231,-87),('Shop',-372,-341),('foot',-619,-637),('road',-271,405),('dir',-866,-601)]: print(n,round(h(14,x,z),1))
els=json.load(open('osm.json',encoding='utf-8'))['elements']
R=lambda v:round(v,1)
out=dict(near=dict(x0=-1400,z0=-1400,step=20,n=141,h=[R(v) for v in near.ravel()]),far=dict(x0=-16000,z0=-16000,step=250,n=129,h=[round(v) for v in far.ravel()]),buildings=[],roads=[],pitches=[],water=[],bridges=[])
for e in els:
    t=e.get('tags',{});g=e.get('geometry')
    if e['type']!='way' or not g: continue
    P=[[R((p['lon']-LON)*MX),R(-(p['lat']-LAT)*MZ)] for p in g];n=t.get('name')
    cx=sum(p[0] for p in P)/len(P);cz=sum(p[1] for p in P)/len(P)
    if t.get('bridge')=='covered': out['bridges'].append(dict(p=P))
    elif 'building' in t and t.get('building')!='no':
        if abs(cx)<1350 and abs(cz)<1350: out['buildings'].append(dict(n=n,l=int(t['building:levels']) if 'building:levels' in t else None,p=P[:-1]))
    elif 'highway' in t:
        P=[p for p in P if abs(p[0])<1390 and abs(p[1])<1390]
        if len(P)>1: out['roads'].append(dict(k=t['highway'],n=n,p=P))
    elif t.get('sport') or t.get('leisure'): out['pitches'].append(dict(n=n,s=t.get('sport'),p=P[:-1]))
    elif t.get('natural')=='water': out['water'].append(dict(p=P[:-1]))
    elif 'waterway' in t: out['water'].append(dict(n='dam',p=P))
    elif t.get('amenity')=='university': out['campus']=P
    elif t.get('amenity')=='parking': out['pitches'].append(dict(n='Parking',s='parking',p=P[:-1]))
print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in out.items()})
print([ (b['n'],b['p']) for b in out['buildings'] if b['n'] and ('Hall Complex' in b['n'] or 'Anamudi' in b['n'] or 'Biology' in b['n'] or 'Water' in b['n'])]); print([w for w in out['water'] if w.get('n')])
s=json.dumps(out,separators=(',',':'),ensure_ascii=False);open('../game/data/campus.json','w',encoding='utf-8').write(s);print(len(s))
