# Builds assets/cars.js: every vehicle's shapes, made by the scripts in this folder.  python tools/garage/build.py
import base64, gzip, hashlib, importlib, json, os, re, sys, time
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
from lib import *
ROOT = os.path.dirname(os.path.dirname(here))
KINDS = ['auto']      # the kinds that are finished; others keep the old shapes until they are (or name them on the command line)

blob = bytearray()
def put(a):
    while len(blob) % 4: blob.append(0)
    at = len(blob); blob.extend(np.ascontiguousarray(a).tobytes()); return at

def pack(models, group, offset=(0, 0, 0)):
    parts = [p for M in models for p in M.parts if p[0] == group]
    if not parts: return None
    P = np.vstack([p[1] for p in parts]); N = np.vstack([p[2] for p in parts]); UV = np.vstack([p[3] for p in parts])
    C = np.vstack([p[5] for p in parts]); R = np.vstack([p[6] for p in parts]); A = np.concatenate([p[7] for p in parts])
    F = []; base = 0
    for p in parts: F.append(p[4] + base); base += len(p[1])
    F = np.vstack(F)
    ext = float(np.abs(P).max()) or 1
    q = np.round(P / ext * 32767).astype(np.int16)
    n8 = np.round(norm(N) * 127).astype(np.int8)
    u16 = np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)
    # colour is kept as its square root so that dark paints keep their steps
    c8 = np.round(np.sqrt(np.clip(np.c_[C ** 2.2, A ** 2], 0, 1)) * 255).astype(np.uint8)
    m8 = np.round(np.c_[R[:, 0] * 255, R[:, 1] * 255, R[:, 2] * 255, R[:, 3]]).astype(np.uint8)
    # weld vertices that quantise to the same thing
    key = np.concatenate([q.view(np.uint8).reshape(len(q), -1), n8.view(np.uint8), u16.view(np.uint8).reshape(len(q), -1), c8, m8], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); first = first[order]; inv = rank[inv.ravel()]
    F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    nv = len(first); wide = nv > 65535
    return dict(nv=nv, ni=int(F.size), s=ext, w=int(wide), p=put(q[first]), n=put(n8[first]), u=put(u16[first]), c=put(c8[first]), m=put(m8[first]),
                i=put(F.astype(np.uint32 if wide else np.uint16)))

def translate(M, at):
    T = Model()
    for g, P, N, UV, F, c, rme, al in M.parts: T.parts.append([g, P + at, N, UV, F, c.copy(), rme, al])
    return T

def main():
    head = {}
    for kind in sys.argv[1:] or KINDS:
        if not os.path.exists(os.path.join(here, kind + '.py')): continue
        t = time.time()
        mod = importlib.import_module(kind)
        FAR[0] = False; near = mod.build(False); FAR[0] = True; far = mod.build(True); FAR[0] = False
        wheels = near['wheels']
        occ = [translate(near['wheel2'] if near.get('wheel2') and i == 1 else near['wheel'], (w[0], w[1], w[2])) for i, w in enumerate(wheels)]
        bake([near['body']], occ, ground=0.)
        wl = [near['wheel']] + ([near['wheel2']] if near.get('wheel2') else [])
        for w in wl: bake([w], strength=.55, reach=.12, vox=.012, ground=-9)
        fw = [translate(far['wheel2'] if far.get('wheel2') and i == 1 else far['wheel'], (w[0], w[1], w[2])) for i, w in enumerate(far['wheels'])]
        bake([far['body']], fw, strength=.7, vox=.05, ground=0.)
        # far copy: one mesh with its wheels, the glass made solid and dark
        merged = [far['body']] + fw
        for M in merged:
            for p in M.parts:
                if p[0] == 'glass': p[0] = 'body'; p[5] = p[5] * .35 + .02; p[6][:, 0] = .12; p[6][:, 1] = .6
        e = dict(body=pack([near['body']], 'body'), glass=pack([near['body']], 'glass'), far=pack(merged, 'body'), wheel=pack([near['wheel']], 'body'))
        if near.get('wheel2'): e['wheel2'] = pack([near['wheel2']], 'body')
        if near.get('doors'):
            e['doors'] = [dict(at=at, body=pack([d], 'body'), glass=pack([d], 'glass')) for at, d in near['doors']]
        e.update(wheels=[list(map(float, w)) for w in wheels], shadow=near['shadow'], pivot=near.get('pivot', {}))
        head[kind] = e
        tri = lambda k: 0 if not e.get(k) else e[k]['ni'] // 3
        print('%-7s near %5d + glass %4d, wheel %4d x%d, far %4d triangles  (%.0f s)' % (kind, tri('body'), tri('glass'), tri('wheel'), len(wheels), tri('far'), time.time() - t))
    gz = gzip.compress(bytes(blob), 9, mtime=0)
    js = 'window.MM_CARS={h:' + json.dumps(head, separators=(',', ':')) + ',b:"' + base64.b64encode(gz).decode() + '"};\n'
    open(os.path.join(ROOT, 'assets', 'cars.js'), 'w', newline='\n').write(js)
    tag = hashlib.md5(js.encode()).hexdigest()[:8]
    p = os.path.join(ROOT, 'js', 'garage.js'); s = open(p, encoding='utf-8').read()
    open(p, 'w', encoding='utf-8', newline='\n').write(re.sub(r"cars\.js(\?v=\w*)?'", "cars.js?v=" + tag + "'", s))
    print('assets/cars.js %.2f MB' % (len(js) / 1e6))

if __name__ == '__main__': main()
