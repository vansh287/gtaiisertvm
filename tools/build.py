# Packs js/, css/ and data/ into one index.html that also works by double-clicking it.
# Run after changing any source file:  python tools\build.py
import hashlib, json, os, re
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rd = lambda p: open(p, encoding='utf-8').read()
safe = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
mods = {f[:-3]: re.sub(r"(from\s+['\"])\./([\w-]+)\.js(['\"])", r"\1mm/\2\3", rd('js/' + f)) for f in sorted(os.listdir('js')) if f.endswith('.js')}
for name, src in mods.items():
    left = re.findall(r"from\s+['\"]\.[^'\"]*['\"]", src)
    assert not left, (name, left)
page = rd('tools/page.html')
for k, v in {'/*CSS*/': rd('css/style.css'), '/*MODS*/': safe(mods), '/*DATA*/': safe(json.loads(rd('data/campus.json')))}.items():
    assert page.count(k) == 1, k
    page = page.replace(k, v)
# a new picture pack gets a new address, so returning players never see an old copy
tag = hashlib.md5(open('assets/pack.js', 'rb').read()).hexdigest()[:8]; assert page.count('assets/pack.js"') == 1; page = page.replace('assets/pack.js"', 'assets/pack.js?v=' + tag + '"')
open('index.html', 'w', encoding='utf-8', newline='\n').write(page)
print('index.html', len(page.encode()) // 1024, 'KB,', len(mods), 'modules')
