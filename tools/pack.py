# Packs assets/src (models, motion, photos) into assets/pack.js so the game also works from a double-clicked file.
# Phones download this file, so JPEG pictures go in as WebP and model shapes as 16-bit numbers; assets/src keeps the originals.
import array, base64, glob, io, json, os
from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = {'img': {}, 'models': [], 'clips': []}; T = {'.jpg': 'jpeg', '.png': 'png', '.webp': 'webp'}
def small(n, e, b):
    if e != '.jpg': return e, b
    out = io.BytesIO(); q = 88 if '_nor' in n or '_arm' in n else 84 if n.startswith('sky') or n.endswith('_head') else 80
    Image.open(io.BytesIO(b)).convert('RGB').save(out, 'WEBP', quality=q, method=6)
    return ('.webp', out.getvalue()) if out.tell() < len(b) * .95 else (e, b)
def pack16(m):   # positions and picture co-ordinates: two bytes a number is far finer than the eye
    f = lambda k: array.array('f', base64.b64decode(m[k]))
    p, u = f('p'), f('u'); m['ps'] = max(map(abs, p)) / 32767
    for k, a, s in (('p', p, m['ps']), ('u', u, 1 / 30000)): m[k] = base64.b64encode(array.array('h', [round(v / s) for v in a]).tobytes()).decode()
    return m
for f in sorted(glob.glob('assets/src/*')):
    n, e = os.path.splitext(os.path.basename(f))
    if e in T:
        e, b = small(n, e, open(f, 'rb').read()); P['img'][n] = f'data:image/{T[e]};base64,' + base64.b64encode(b).decode()
    elif e == '.json':
        if n.startswith('clip_'): P['clips'].append(json.load(open(f)))
        else: P['models'].append(pack16(json.load(open(f))))
open('assets/pack.js', 'w', newline='\n').write('window.MM_PACK=' + json.dumps(P, separators=(',', ':')) + ';')
print('assets/pack.js', round(os.path.getsize('assets/pack.js') / 1e6, 2), 'MB', len(P['img']), 'images', len(P['models']), 'models', len(P['clips']), 'clips')
