# Packs assets/src (models, motion, photos) into assets/pack.js so the game also works from a double-clicked file.
import base64, glob, json, os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = {'img': {}, 'models': [], 'clips': []}; T = {'.jpg': 'jpeg', '.png': 'png', '.webp': 'webp'}
for f in sorted(glob.glob('assets/src/*')):
    n, e = os.path.splitext(os.path.basename(f))
    if e in T: P['img'][n] = f'data:image/{T[e]};base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    elif e == '.json': P['clips' if n.startswith('clip_') else 'models'].append(json.load(open(f)))
open('assets/pack.js', 'w', newline='\n').write('window.MM_PACK=' + json.dumps(P, separators=(',', ':')) + ';')
print('assets/pack.js', os.path.getsize('assets/pack.js') // 1000000, 'MB', len(P['img']), 'images', len(P['models']), 'models', len(P['clips']), 'clips')
