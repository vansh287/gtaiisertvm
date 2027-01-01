# Small modelling kit for the vehicles: smooth shells with cut windows and wheel arches, tubes, lathes, rounded boxes,
# baked ambient occlusion. x: the vehicle's left, y: up, z: forward, metres, the ground at y = 0.
import math
import numpy as np

def hx(c): return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])

# name: colour, roughness, metalness, takes the paint colour, id (1 head lamp, 2 tail lamp, 3 left blinker,
# 4 right blinker, 5 turns with the steering wheel, 6 dial glow, 7 turns with the front fork)
class Mat:
    def __init__(s, c, r=.6, m=0., paint=0, i=0, uv='white', a=1.):
        s.c, s.r, s.m, s.paint, s.i, s.uv, s.a = hx(c), r, m, paint, i, uv, a
    def but(s, **k):
        o = Mat.__new__(Mat); o.__dict__.update(s.__dict__)
        for key, v in k.items(): setattr(o, key, hx(v) if key == 'c' else v)
        return o

FAR = [False]      # set while the light copy seen from far away is built: every solid gets fewer corners
PAINT = Mat('#ffffff', .24, .15, 1)
BLACKP = Mat('#121316', .22, .15)            # gloss black paint
CREAM = Mat('#efdfae', .3, .1)
CHROME = Mat('#d9dde0', .16, 1.)
STEEL = Mat('#8c9094', .38, .85)
DARKSTEEL = Mat('#3c3f43', .45, .7)
ALU = Mat('#b6babd', .34, .9)
TRIM = Mat('#18191c', .62, 0)
MATTE = Mat('#0d0e10', .92, 0)
SEAL = Mat('#0a0a0b', .75, 0)
TYRE = Mat('#242426', .9, 0)
TREAD = Mat('#2a2a2c', .93, 0, uv='tread')
RUBBER = Mat('#1c1c1e', .88, 0, uv='mat')
SEAT = Mat('#6e4f3a', .72, 0, uv='cloth')
SEATB = Mat('#33302e', .65, 0, uv='cloth')
REDSEAT = Mat('#7a2a24', .55, 0, uv='cloth')
CANVAS = Mat('#222327', .82, 0, uv='canvas')
LINER = Mat('#4b4640', .9, 0)
DASH = Mat('#2a2724', .6, 0)
GLASS = Mat('#31474f', .04, .6, a=.34)
CLEAR = Mat('#9fc0cc', .04, .4, a=.16)
LENS = Mat('#cfe0ea', .03, .3, i=1, a=.24)
HEAD = Mat('#e4e6e4', .1, .92, i=1)          # reflector bowl
TAIL = Mat('#a3140f', .14, .25, i=2)
INDL = Mat('#d9780f', .14, .25, i=3)
INDR = Mat('#d9780f', .14, .25, i=4)
REFL = Mat('#b01812', .2, .4)
DIAL = Mat('#ffffff', .4, 0, i=6, uv='dial')

# picture regions in the 1024 atlas, pixels x0, y0, x1, y1 (drawn by js/garage.js)
ATLAS = {'white': (4, 4, 28, 28), 'tread': (0, 224, 256, 352), 'mat': (0, 352, 256, 480), 'canvas': (256, 224, 512, 480),
         'cloth': (512, 224, 768, 480), 'grille': (768, 224, 1024, 352), 'dial': (768, 352, 896, 480), 'meter': (896, 352, 1024, 480),
         'grime': (0, 40, 1024, 220), 'pl_auto': (0, 512, 256, 576), 'pl_hatch': (0, 576, 256, 640), 'pl_saloon': (0, 640, 256, 704),
         'pl_jeep': (0, 704, 256, 768), 'pl_bike': (0, 768, 256, 832), 'pl_bus': (0, 832, 256, 896), 'slogan': (256, 512, 768, 672),
         'apron': (256, 672, 768, 736), 'flap': (256, 736, 384, 864), 'taxi': (768, 512, 1024, 576), 'decal': (768, 576, 1024, 672),
         'board': (0, 896, 1024, 1024), 'dhak': (768, 736, 1024, 800), 'name': (512, 736, 768, 800), 'charm': (384, 736, 448, 864), 'guard': (768, 672, 1024, 736)}
def region(name, u, v):  # u, v in 0..1 of a region, v up
    x0, y0, x1, y1 = ATLAS[name]
    return np.stack([(x0 + (x1 - x0) * u) / 1024, 1 - (y1 - (y1 - y0) * v) / 1024], -1)

def norm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

class Model:
    def __init__(s):
        s.parts = []   # (group, P, N, UV, F, col, rme(4), alpha)
    def add(s, P, N, F, mat, uv=None, group=None, alpha=None, col=None):
        P, F = np.asarray(P, float), np.asarray(F, int)
        if not len(F): return
        n = len(P)
        if uv is None:
            if mat.uv == 'white': uv = np.tile(region('white', .5, .5), (n, 1))
            else:                                         # planar: tile the region by position, one tile per 40 cm
                ax = np.abs(np.asarray(N)).argmax(1)
                a = np.where(ax == 0, P[:, 2], P[:, 0]); b = np.where(ax == 1, P[:, 2], P[:, 1])
                uv = region(mat.uv, np.clip((a + 5) / 10, 0, 1) if mat.uv in ('grime',) else tri(a / .4), tri(b / .4))
        c = np.tile(mat.c, (n, 1)) if col is None else col
        rme = np.tile([mat.r, mat.m, mat.paint, mat.i], (n, 1)).astype(float)
        al = np.full(n, mat.a) if alpha is None else np.asarray(alpha, float)
        g = group or ('glass' if mat.a < 1 else 'body')
        s.parts.append([g, P, np.asarray(N, float), np.asarray(uv, float), F, c.copy(), rme, al])
    def mirror(s, fr=0, sw=True):   # adds the x-mirrored copy of every part added since index fr
        for g, P, N, UV, F, c, rme, al in list(s.parts[fr:]):
            r = rme.copy()
            if sw:
                r[:, 3] = np.where(rme[:, 3] == 3, 4, np.where(rme[:, 3] == 4, 3, rme[:, 3]))
            s.parts.append([g, P * [-1, 1, 1], N * [-1, 1, 1], UV, F[:, ::-1], c.copy(), r, al])

def tri(x):  # triangle wave 0..1, so that tiled patterns never jump
    return 1 - np.abs((x % 2) - 1)

# ---------- surfaces ----------
def grid(m, P, mat, flip=False, uv=None, group=None, crease=50, alpha=None, col=None):
    """P: (rows, cols, 3). Smooth normals, split where faces meet at more than `crease` degrees."""
    P = np.asarray(P, float); R, C = P.shape[:2]
    V = P.reshape(-1, 3); i = np.arange(R * C).reshape(R, C)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    F = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    if flip: F = F[:, ::-1]
    soup(m, V, F, mat, crease, uv=None if uv is None else np.asarray(uv).reshape(-1, 2), group=group, alpha=alpha, col=col)

def soup(m, V, F, mat, crease=50, uv=None, group=None, alpha=None, col=None):
    V = np.asarray(V, float); F = np.asarray(F, int)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    keep = np.linalg.norm(fn, axis=1) > 1e-10; F = F[keep]; fn = fn[keep]
    if not len(F): return
    un = norm(fn)
    key = {}; rep = np.empty(len(V), int)
    for k, p in enumerate(np.round(V * 2000).astype(int).tolist()):
        rep[k] = key.setdefault(tuple(p), len(key))
    around = {}
    for f, t in enumerate(F.tolist()):
        for v in t: around.setdefault(int(rep[v]), []).append(f)
    ct = math.cos(math.radians(crease))
    out = {}; P2 = []; N2 = []; U2 = []; A2 = []; C2 = []; F2 = np.empty_like(F)
    for f, t in enumerate(F.tolist()):
        for k, v in enumerate(t):
            L = around[int(rep[v])]
            sel = [g for g in L if un[g] @ un[f] > ct]
            n = fn[sel].sum(0); n = n / (np.linalg.norm(n) or 1)
            kk = (v, int(n[0] * 60), int(n[1] * 60), int(n[2] * 60))
            j = out.get(kk)
            if j is None:
                j = out[kk] = len(P2); P2.append(V[v]); N2.append(n)
                if uv is not None: U2.append(uv[v])
                if alpha is not None: A2.append(alpha[v])
                if col is not None: C2.append(col[v])
            F2[f, k] = j
    m.add(np.array(P2), np.array(N2), F2, mat, uv=np.array(U2) if uv is not None else None, group=group,
          alpha=A2 if alpha is not None else None, col=np.array(C2) if col is not None else None)

def clip(poly, a, b, inside):
    """Keeps the part of a polygon left of the line a->b (inside) or right of it."""
    e = (b[0] - a[0], b[1] - a[1])
    def d(p):
        v = e[0] * (p[1] - a[1]) - e[1] * (p[0] - a[0]); return v if inside else -v
    out = []; n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]; dp, dq = d(p), d(q)
        if dp >= 0: out.append(p)
        if (dp >= 0) != (dq >= 0):
            t = dp / (dp - dq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out

def area(p):
    return .5 * sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))

def lines(a, b, step, extra=()):
    n = max(1, int(math.ceil((b - a) / step)))
    L = sorted(set([round(a + (b - a) * i / n, 5) for i in range(n + 1)] + [round(e, 5) for e in extra if a < e < b]))
    out = [L[0]]
    for v in L[1:]:
        if v - out[-1] > .012: out.append(v)
    out[-1] = L[-1]
    return out

def panel(m, fn, xs, ys, mat, cuts=(), flip=False, uvf=None, colf=None):
    """A sheet over the 2D grid xs x ys mapped to 3D by fn(s, y). Each cut is (convex polygon, material or None, depth):
    the part inside it is left out, or made of that material sunk `depth` metres below the surface."""
    cuts = [(p if area(p) > 0 else p[::-1], mt, dp) for p, mt, dp in cuts]
    boxes = [(min(q[0] for q in p), max(q[0] for q in p), min(q[1] for q in p), max(q[1] for q in p)) for p, _, _ in cuts]
    out = {}                      # (material id) -> [material, depth, list of polygons]
    def emit(mt, dp, poly):
        if len(poly) >= 3 and abs(area(poly)) > 2e-6: out.setdefault((id(mt), dp), [mt, dp, []])[2].append(poly)
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            todo = [[(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]
            for (p, mt, dp), bx in zip(cuts, boxes):
                if bx[0] >= x1 or bx[1] <= x0 or bx[2] >= y1 or bx[3] <= y0: continue
                rest = []
                for poly in todo:
                    cur = poly
                    for k in range(len(p)):
                        a, b = p[k], p[(k + 1) % len(p)]
                        o = clip(cur, a, b, False)
                        if len(o) >= 3 and abs(area(o)) > 2e-6: rest.append(o)
                        cur = clip(cur, a, b, True)
                        if len(cur) < 3: break
                    if len(cur) >= 3 and mt is not None: emit(mt, dp, cur)
                todo = rest
            for poly in todo: emit(mat, 0., poly)
    E = 2e-4
    for mt, dp, polys in out.values():
        pts = []; F = []; key = {}
        for poly in polys:
            cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
            ids = []
            for p in poly:
                n = (p[0] + (cx - p[0]) * .04, p[1] + (cy - p[1]) * .04)
                k = (round(p[0], 4), round(p[1], 4), round(n[0], 2), round(n[1], 2))
                if k not in key: key[k] = len(pts); pts.append((p, n))
                ids.append(key[k])
            for a in range(1, len(ids) - 1): F.append((ids[0], ids[a], ids[a + 1]))
        P = np.array([p for p, _ in pts]); Q = np.array([q for _, q in pts])
        V = fn(P[:, 0], P[:, 1])
        du = fn(Q[:, 0] + E, Q[:, 1]) - fn(Q[:, 0] - E, Q[:, 1]); dv = fn(Q[:, 0], Q[:, 1] + E) - fn(Q[:, 0], Q[:, 1] - E)
        N = norm(np.cross(du, dv))
        F = np.array(F)
        if flip: F = F[:, ::-1]; N = -N
        if dp: V = V - N * dp
        # merge what ended up identical
        uniq = {}; idx = np.empty(len(V), int); keep = []
        for k in range(len(V)):
            kk = tuple(np.round(V[k] * 2000).astype(int)) + tuple(np.round(N[k] * 25).astype(int))
            if kk not in uniq: uniq[kk] = len(keep); keep.append(k)
            idx[k] = uniq[kk]
        F = idx[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        V, N = V[keep], N[keep]
        m.add(V, N, F, mt, uv=uvf(V) if uvf and mt is mat else None, col=colf(V, mt) if colf and mt.a == 1 else None)

def rpoly(pts, r=.06, n=3):
    """Rounds the corners of a convex polygon."""
    out = []; L = len(pts)
    for i in range(L):
        p = np.array(pts[i], float); a = np.array(pts[i - 1], float) - p; b = np.array(pts[(i + 1) % L], float) - p
        ra = min(r, np.linalg.norm(a) * .45); rb = min(r, np.linalg.norm(b) * .45)
        A = p + a / (np.linalg.norm(a) or 1) * ra; B = p + b / (np.linalg.norm(b) or 1) * rb
        for k in range(n + 1):
            t = k / n; q = A * (1 - t) ** 2 + p * 2 * t * (1 - t) + B * t * t; out.append((float(q[0]), float(q[1])))
    return out

def smoothcurve(keys):
    """Monotone cubic through (t, v0, v1, ...) keys; returns f(array t) -> (len, columns)."""
    K = np.array(keys, float); t = K[:, 0]; V = K[:, 1:]
    d = np.diff(V, axis=0) / np.diff(t)[:, None]
    M = np.zeros_like(V); M[0] = d[0]; M[-1] = d[-1]
    for i in range(1, len(t) - 1):
        same = (d[i - 1] * d[i]) > 0
        M[i] = np.where(same, 2 * d[i - 1] * d[i] / np.where(same, d[i - 1] + d[i], 1), 0)
    def f(x):
        x = np.clip(np.asarray(x, float), t[0], t[-1]); i = np.clip(np.searchsorted(t, x, 'right') - 1, 0, len(t) - 2)
        h = (t[i + 1] - t[i])[..., None]; u = ((x - t[i]) / (t[i + 1] - t[i]))[..., None]; u2, u3 = u * u, u * u * u
        return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * M[i] + (-2 * u3 + 3 * u2) * V[i + 1] + (u3 - u2) * h * M[i + 1]
    return f

class Shell:
    """The walls of a body: a closed plan outline that changes with height. prof rows: y, front z, rear z, half width,
    front corner radius, rear corner radius. The outline's right half (x > 0) runs s = 0 at the rear centre, round the
    rear corner, along the side, round the front corner, to the front centre."""
    def __init__(s, prof, bowf=0., bowr=0., taper=None, ref=None, n=2.4, warp=None, swell=None):
        s.warp = warp; s.swell = swell
        s.f = smoothcurve(prof); s.y0, s.y1 = prof[0][0], prof[-1][0]; s.bowf, s.bowr = bowf, bowr; s.n = n
        s.taper = smoothcurve(taper) if taper else None
        zf, zr, hw, rf, rr = s.f(np.array(ref if ref is not None else (s.y0 + s.y1) / 2))
        s.L = [hw - rr, rr * 1.57, (zf - rf) - (zr + rr), rf * 1.57, hw - rf]
        s.cum = np.concatenate([[0], np.cumsum(s.L)]); s.S = float(s.cum[-1])
    def pos(s, q, y, off=0.):
        q = np.asarray(q, float); y = np.asarray(y, float)
        q, y = np.broadcast_arrays(q, y)
        sg = np.where(q < 0, -1., np.where(q > s.S, -1., 1.))       # past either centre line: the other half
        q = np.where(q < 0, -q, np.where(q > s.S, 2 * s.S - q, q))
        v = s.f(y); zf, zr, hw, rf, rr = [v[..., i] for i in range(5)]
        x = np.zeros_like(q); z = np.zeros_like(q)
        for k in range(5):
            m = (q >= s.cum[k] - (1e9 if k == 0 else 0)) & (q < s.cum[k + 1] + (1e9 if k == 4 else 0))
            u = np.clip((q - s.cum[k]) / max(s.L[k], 1e-6), 0, 1)
            if k == 0: X, Z = (hw - rr) * u, zr
            elif k == 2: X, Z = hw, (zr + rr) + ((zf - rf) - (zr + rr)) * u
            elif k == 4: X, Z = (hw - rf) * (1 - u), zf
            else:
                a = u * math.pi / 2; c = np.abs(np.cos(a)) ** (2 / s.n); sn = np.abs(np.sin(a)) ** (2 / s.n)
                if k == 1: X, Z = (hw - rr) + rr * sn, zr + rr - rr * c
                else: X, Z = (hw - rf) + rf * c, zf - rf + rf * sn
            x = np.where(m, X, x); z = np.where(m, Z, z)
        mid = (zf + zr) / 2; half = np.maximum((zf - zr) / 2, .1); w = (x / np.maximum(hw, .05)) ** 2
        z = z - s.bowf * w * np.clip((z - mid) / half, 0, 1) ** 4 + s.bowr * w * np.clip((mid - z) / half, 0, 1) ** 4
        if s.taper is not None: x = x * s.taper(z)[..., 0]
        if s.swell: x = x + s.swell(y, z) * np.clip(x / np.maximum(hw, .05), 0, 1) ** 4
        if s.warp: y = y + s.warp(y, z)
        return np.stack([x * sg, y, z], -1)
    def nrm(s, q, y):
        E = 1e-3; q = np.asarray(q, float); y = np.asarray(y, float)
        return norm(np.cross(s.pos(q, y + E) - s.pos(q, y - E), s.pos(q + E, y) - s.pos(q - E, y)))
    def out(s, q, y, off):
        return s.pos(q, y) + s.nrm(q, y) * off
    # where a point of the side (given z), the front face or rear face (given x) lies, as (s, y)
    def side(s, z, y):
        v = s.f(np.array(y)); zf, zr, hw, rf, rr = v
        return (float(s.cum[2] + s.L[2] * (z - (zr + rr)) / ((zf - rf) - (zr + rr))), y)
    def front(s, x, y):
        v = s.f(np.array(y)); hw, rf = v[2], v[3]; return (float(s.cum[4] + s.L[4] * (1 - x / (hw - rf))), y)
    def rear(s, x, y):
        v = s.f(np.array(y)); hw, rr = v[2], v[4]; return (float(s.L[0] * x / (hw - rr)), y)
    def build(s, m, mat, cuts=(), ds=.09, dy=.08, ys=(), s0=0, s1=None, y0=None, y1=None, colf=None, mirror=True):
        a, b = s0, s.S if s1 is None else s1
        xs = lines(a, b, ds, [c for c in s.cum])
        for k in (1, 3):   # corners need more steps
            xs = sorted(set(xs + [round(v, 5) for v in lines(float(s.cum[k]), float(s.cum[k + 1]), ds * .62) if a < v < b]))
        yy = lines(s.y0 if y0 is None else y0, s.y1 if y1 is None else y1, dy, ys)
        fr = len(m.parts)
        panel(m, s.pos, xs, yy, mat, cuts, flip=True, colf=colf)
        if mirror: m.mirror(fr, sw=True)
    def cap(s, m, mat, y, crown=.04, rows=6, ds=.11, inset=.18, colf=None, cuts=(), flip=False, mirror=True, s0=0, s1=None):
        a0, a1 = s0, s.S if s1 is None else s1
        q = np.array(lines(a0, a1, ds, [c for c in list(s.cum) + [float(s.cum[1] / 2 + s.cum[2] / 2), float(s.cum[3] / 2 + s.cum[4] / 2)] if a0 < c < a1]))
        edge = s.pos(q, np.full_like(q, y))
        v = s.f(np.array(y)); zf, zr = v[0], v[1]
        zz = np.clip(edge[:, 2], zr + inset, zf - inset)
        sy = np.full_like(q, y) + (s.warp(np.full_like(q, y), zz) if s.warp else 0)
        sp = np.stack([np.zeros_like(q), sy + crown, zz], -1)
        f = np.linspace(0, 1, rows + 1)[:, None, None]
        P = edge[None] + (sp - edge)[None] * f
        P[:, :, 1] = edge[None, :, 1] + (sy[None] - edge[None, :, 1]) * f[:, :, 0] + crown * (1 - (1 - f[:, :, 0]) ** 2)
        fr = len(m.parts)
        col = None if colf is None else colf(P.reshape(-1, 3), mat)
        grid(m, P, mat, flip=not flip, col=col)
        if mirror: m.mirror(fr)
    # a line drawn on the surface through (s, y) points: seals, shut lines, beading
    def path(s, pts, off, step=.07, closed=False):
        P = list(pts) + ([pts[0]] if closed else [])
        Q = []
        for a, b in zip(P, P[1:]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
            for k in range(n): Q.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
        Q.append(P[-1]); Q = np.array(Q)
        return s.out(Q[:, 0], Q[:, 1], off), s.nrm(Q[:, 0], Q[:, 1])
    def line(s, m, pts, mat, w=.008, off=.0025, closed=False, mirror=True, step=.07):
        P, N = s.path(pts, off, step, closed)
        ribbon(m, P, N, w, mat)
        if mirror: m.mirror(len(m.parts) - 1)
    def seal(s, m, pts, mat=SEAL, r=.014, off=.002, mirror=True, sides=4, step=.12, closed=True):
        """A rubber or chrome strip round a window, only on this half of the body."""
        P = list(pts) + ([pts[0]] if closed else [])
        runs = [[]]
        for a, b in zip(P, P[1:]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
            for k in range(n + 1):
                p = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)
                if -.004 <= p[0] <= s.S + .004:
                    if not runs[-1] or math.dist(runs[-1][-1], p) > .004: runs[-1].append(p)
                elif runs[-1]: runs.append([])
        fr = len(m.parts)
        for run in runs:
            if len(run) > 1:
                Q = np.array(run); tube(m, s.out(Q[:, 0], Q[:, 1], off), r, mat, sides, caps=False)
        if mirror: m.mirror(fr)

def ribbon(m, P, N, w, mat, group=None):
    P = np.asarray(P); N = np.asarray(N)
    T = norm(np.gradient(P, axis=0)); S = norm(np.cross(N, T)) * w / 2
    V = np.stack([P - S, P + S], 0)
    i = np.arange(len(P) * 2).reshape(2, len(P)); a, b, c, d = i[0, :-1], i[0, 1:], i[1, 1:], i[1, :-1]
    F = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    V = V.reshape(-1, 3)
    if np.dot(np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]]), N[0]) < 0: F = F[:, ::-1]
    m.add(V, np.concatenate([N, N]), F, mat, group=group)

# ---------- solids ----------
def spline(pts, step=.05):
    P = np.array(pts, float); out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        n = max(1, int(np.linalg.norm(p2 - p1) / step))
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1]); return np.array(out)

def tube(m, path, r, mat, sides=8, caps=True, closed=False, crease=60, group=None, squash=1.):
    """A tube along a path; r may change along it. squash flattens the cross-section."""
    if FAR[0]: sides = 3; caps = False
    P = np.asarray(path, float)
    if closed: P = np.vstack([P, P[:1]])
    n = len(P)
    if n < 2: return
    R = np.full(n, r, float) if np.isscalar(r) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r)
    T = norm(np.gradient(P, axis=0))
    if closed: T[0] = T[-1] = norm(P[1] - P[-2])
    up = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1, 0, 0.])
    A = norm(np.cross(up, T[0])); rows = []
    ang = np.linspace(0, 2 * math.pi, sides + 1) + math.pi / sides
    for k in range(n):
        A = norm(A - T[k] * np.dot(A, T[k])); B = np.cross(T[k], A)
        rows.append(P[k] + R[k] * (np.cos(ang)[:, None] * A + np.sin(ang)[:, None] * B * squash))
    rows = np.array(rows)
    if caps and not closed:
        rows = np.concatenate([np.tile(P[0], (1, sides + 1, 1)), rows[:1], rows, rows[-1:], np.tile(P[-1], (1, sides + 1, 1))], 0)
    grid(m, rows, mat, crease=crease, group=group)

def lathe(m, prof, mat, c=(0, 0, 0), axis=(1, 0, 0), seg=24, crease=40, a0=0, a1=2 * math.pi, group=None, uvf=None, squash=(1, 1)):
    """prof: (radius, height along axis) points."""
    if FAR[0]: seg = min(seg, 7)
    ax = norm(np.array(axis, float)); up = np.array([0, 1, 0.]) if abs(ax[1]) < .9 else np.array([0, 0, 1.])
    A = norm(np.cross(ax, up)); B = np.cross(ax, A)
    ang = np.linspace(a0, a1, seg + 1); pr = np.array(prof, float)
    ring = np.cos(ang)[None, :, None] * A * squash[0] + np.sin(ang)[None, :, None] * B * squash[1]
    P = np.array(c, float) + pr[:, 0, None, None] * ring + pr[:, 1, None, None] * ax
    uv = None
    if uvf: uv = uvf(np.repeat(np.linspace(0, 1, len(pr))[:, None], seg + 1, 1), np.repeat(np.linspace(0, 1, seg + 1)[None], len(pr), 0))
    grid(m, P, mat, crease=crease, group=group, uv=uv)

def disc(m, c, axis, r, mat, seg=16, dome=0., group=None, squash=(1, 1)):
    lathe(m, [(r, 0), (r * .8, dome * .36), (r * .5, dome * .75), (.001, dome)], mat, c, axis, seg, group=group, squash=squash)

def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return X @ Y @ Z

def rbox(m, c, size, r, mat, ro=(0, 0, 0), seg=2, group=None, top=1., uvname=None):
    """A box with rounded edges; top < 1 narrows it upwards."""
    if FAR[0]: return box(m, c, size, mat, ro, group, top)
    h = np.array(size) / 2; r = min(r, h.min() * .98); inner = h - r; R = rot(*ro)
    for ax in range(3):
        for sg in (-1, 1):
            u, v = [k for k in range(3) if k != ax]
            def steps(k):
                e = [-h[k]] + [-inner[k] - r * math.cos(math.pi / 2 * i / seg) + 0 for i in range(1, seg)] + [-inner[k]]
                e += [inner[k]] + [inner[k] + r * math.sin(math.pi / 2 * i / seg) for i in range(1, seg + 1)]
                return sorted(set(np.round(e, 5)))
            U, V = np.meshgrid(steps(u), steps(v))
            P = np.zeros(U.shape + (3,)); P[..., ax] = sg * h[ax]; P[..., u] = U; P[..., v] = V
            q = np.clip(P, -inner, inner); d = P - q
            N = norm(d); P = q + N * r
            if top != 1:
                k = 1 - (1 - top) * (P[..., 1] + h[1]) / (2 * h[1]); P[..., 0] *= k
            n, k = U.shape; i = np.arange(n * k).reshape(n, k)
            a, b, cc, dd = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
            F = np.concatenate([np.stack([a, b, cc], 1), np.stack([a, cc, dd], 1)])
            V3 = P.reshape(-1, 3) @ R.T + c; N3 = N.reshape(-1, 3) @ R.T
            f0 = np.cross(V3[F[:, 1]] - V3[F[:, 0]], V3[F[:, 2]] - V3[F[:, 0]])
            if (f0 * N3[F[:, 0]]).sum() < 0: F = F[:, ::-1]
            m.add(V3, N3, F, mat, group=group)

def box(m, c, size, mat, ro=(0, 0, 0), group=None, top=1.):
    h = np.array(size) / 2; R = rot(*ro)
    V = np.array([[x * (1 if y < 0 else top), y, z] for x in (-h[0], h[0]) for y in (-h[1], h[1]) for z in (-h[2], h[2])])
    F = [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]
    soup(m, V @ R.T + c, F, mat, 30, group=group)

def quad(m, c, w, h, mat, ro=(0, 0, 0), uvname=None, group=None):
    """A flat card facing +z before rotation, for plates and signs."""
    R = rot(*ro)
    P = np.array([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]]) @ R.T + c
    N = np.tile(R @ [0, 0, 1], (4, 1))
    uv = region(uvname or mat.uv, np.array([0, 1, 1, 0.]), np.array([0, 0, 1, 1.]))
    m.add(P, N, [[0, 1, 2], [0, 2, 3]], mat, uv=uv, group=group)

SIGN = Mat('#ffffff', .45, 0)
def plate(m, c, w, h, name, ro=(0, 0, 0), frame=True):
    R = rot(*ro)
    if frame: rbox(m, np.array(c) - R @ [0, 0, .008], (w + .025, h + .025, .014), .006, TRIM, ro, seg=1)
    quad(m, np.array(c) + R @ [0, 0, .001], w, h, SIGN, ro, name)

def extrude(m, poly, x0, x1, mat, bevel=.012, axis=0, group=None):
    """A flat convex shape (pairs of z, y for axis 0) given thickness along an axis, edges chamfered."""
    p = np.array(poly if area(poly) > 0 else poly[::-1], float); c = p.mean(0)
    inner = p + (c - p) * np.minimum(1, bevel / np.maximum(np.linalg.norm(c - p, axis=1), 1e-6))[:, None]
    def to3(q, w):
        if axis == 0: return np.stack([np.full(len(q), w), q[:, 1], q[:, 0]], 1)
        if axis == 1: return np.stack([q[:, 0], np.full(len(q), w), q[:, 1]], 1)
        return np.stack([q[:, 0], q[:, 1], np.full(len(q), w)], 1)
    rings = [to3(inner, x0), to3(p, x0 + bevel), to3(p, x1 - bevel), to3(inner, x1)]
    n = len(p); V = np.vstack(rings); F = []
    for k in range(3):
        for i in range(n):
            a, b, d, e = k * n + i, k * n + (i + 1) % n, (k + 1) * n + i, (k + 1) * n + (i + 1) % n
            F += [(a, b, e), (a, e, d)]
    for i in range(1, n - 1): F += [(0, i + 1, i), (3 * n, 3 * n + i, 3 * n + i + 1)]
    F = np.array(F)
    # turn every face outwards
    mid = V.mean(0); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    flip = ((V[F].mean(1) - mid) * fn).sum(1) < 0; F[flip] = F[flip][:, ::-1]
    soup(m, V, F, mat, 45, group=group)

def arc(cz, cy, r, a0, a1, n):
    return [(cz + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

def fender(m, x0, x1, cz, cy, r, a0, a1, mat, thick=.02, n=16, flare=.02, lip=True):
    """A mudguard: a curved band over a wheel, from angle a0 to a1 (0 = forward, pi/2 = up)."""
    xs = np.linspace(x0, x1, 5)
    def surf(rad):
        rows = []
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            rows.append([[x, cy + (rad - flare * (2 * (k / 4) - 1) ** 2) * math.sin(a), cz + (rad - flare * (2 * (k / 4) - 1) ** 2) * math.cos(a)] for k, x in enumerate(xs)])
        return np.array(rows)
    A, B = surf(r + thick), surf(r)
    grid(m, A, mat, flip=x1 < x0, crease=60); grid(m, B, mat, flip=x1 >= x0, crease=60)
    for e in (0, -1):
        grid(m, np.stack([A[:, e], B[:, e]]), mat, flip=False); grid(m, np.stack([B[:, e], A[:, e]]), mat, flip=False)
    if lip:
        for e in (0, -1): tube(m, (A[:, e] + B[:, e]) / 2, thick * .6, mat, 5)

# ---------- wheels ----------
def car_wheel(r, w, cap=CHROME, rim=STEEL, seg=18, white=False, lugs=4, far=False, hubcap=False):
    """A wheel centred on the origin, turning about x."""
    m = Model()
    if far:
        lathe(m, [(.001, -w / 2), (r, -w * .35), (r, w * .35), (.001, w / 2)], TYRE, seg=8)
        for s in (-1, 1): lathe(m, [(r * .55, 0), (.001, .002)], cap.but(r=.35), (s * (w * .44), 0, 0), (s, 0, 0), 6)
        return m
    h = w / 2; ri = r * .64
    lathe(m, [(ri, -h * .78), (r * .74, -h * .98), (r * .86, -h * 1.04), (r * .93, -h * .96), (r * .975, -h * .8)], TYRE, seg=seg, crease=50)
    for a, b in ((-.8, -.42), (-.3, .3), (.42, .8)):        # three tread ribs with grooves between
        u = lambda i, j: region('tread', tri(j * 14), tri(i * 2))
        lathe(m, [(r * .975, h * a), (r, h * (a + .04)), (r, h * (b - .04)), (r * .975, h * b)], TREAD, seg=seg, crease=30, uvf=u)
    for a, b in ((-.42, -.3), (.3, .42)): lathe(m, [(r * .955, h * a), (r * .955, h * b)], MATTE, seg=seg)
    for s in (-.42, -.3, .3, .42): lathe(m, [(r * .955, h * s), (r * .975, h * s)], MATTE, seg=seg, crease=1)
    lathe(m, [(r * .975, h * .8), (r * .93, h * .96), (r * .86, h * 1.04), (r * .74, h * .98), (ri, h * .78)], TYRE, seg=seg, crease=50)
    for s in (-1, 1):
        a = (s, 0, 0)
        if white: lathe(m, [(r * .84, h * 1.045), (r * .72, h * 1.0)], Mat('#d9d6cc', .7), (0, 0, 0), a, seg)
        else: lathe(m, [(r * .8, h * 1.055), (r * .79, h * 1.05)], Mat('#4a4a4c', .8), (0, 0, 0), a, seg)
        # rim lip, dish and centre cap
        lathe(m, [(ri * 1.04, h * .76), (ri, h * .92), (ri * .93, h * .9), (ri * .88, h * .62), (ri * .62, h * .55), (ri * .55, h * .7), (ri * .4, h * .74)], rim, (0, 0, 0), a, seg, 35)
        if hubcap:
            lathe(m, [(ri * .86, h * .62), (ri * .84, h * .9), (ri * .7, h * .96), (ri * .5, h * 1.0), (ri * .46, h * 1.1), (ri * .25, h * 1.2), (.001, h * 1.23)], cap, (0, 0, 0), a, seg, 45)
            continue
        lathe(m, [(ri * .4, h * .74), (ri * .36, h * .92), (ri * .26, h * 1.0), (ri * .12, h * 1.04), (.001, h * 1.05)], cap, (0, 0, 0), a, 10, 50)
        for i in range(6):        # cooling slots
            t = i / 6 * 2 * math.pi
            lathe(m, [(ri * .11, 0), (.001, .001)], MATTE, (s * h * .6, ri * .74 * math.sin(t), ri * .74 * math.cos(t)), a, 6)
        for i in range(lugs):
            t = (i + .5) / lugs * 2 * math.pi
            lathe(m, [(ri * .075, h * .56), (ri * .06, h * .84), (.001, h * .86)], CHROME, (0, ri * .47 * math.sin(t), ri * .47 * math.cos(t)), a, 5, 70)
    return m

def spoke_wheel(r, tyre, rimw=.022, spokes=28, seg=40, hub=.028, hubw=.09, drum=0., sprocket=0., disc_r=0., far=False, side=1):
    m = Model()
    if far:
        lathe(m, [(r - tyre * 2, 0), (r - tyre, -tyre), (r, 0), (r - tyre, tyre), (r - tyre * 2, 0)], TYRE, seg=12)
        for i in range(6):
            t = i / 6 * math.pi * 2; tube(m, [(0, 0, 0), (0, (r - tyre * 2) * math.sin(t), (r - tyre * 2) * math.cos(t))], .006, STEEL, 3, caps=False)
        return m
    rr = r - tyre          # tyre centre
    ring = [(rr + tyre * math.cos(a), tyre * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 9)]
    u = lambda i, j: region('tread', tri(j * 30), tri(i * 3))
    lathe(m, ring, TREAD, seg=seg, crease=70, uvf=u)
    ri = r - tyre * 2 - .004
    for s in (-1, 1):
        flank = [(ri + .018, s * rimw * .55), (ri + .012, s * rimw), (ri - .012, s * rimw * .8), (ri - .016, 0)]
        lathe(m, flank[::s], CHROME, seg=seg, crease=60)
    for i in range(spokes):
        t = i / spokes * math.pi * 2; s = 1 if i % 2 else -1; t2 = t + (.55 if (i // 2) % 2 else -.55)
        tube(m, [(s * hubw / 2, hub * 1.1 * math.sin(t2), hub * 1.1 * math.cos(t2)), (s * .004, (ri - .012) * math.sin(t), (ri - .012) * math.cos(t))], .0026, CHROME, 3, caps=False)
    lathe(m, [(.001, -hubw / 2 - .02), (hub * .5, -hubw / 2 - .01), (hub * 1.25, -hubw / 2), (hub * .75, -hubw / 4), (hub * .75, hubw / 4), (hub * 1.25, hubw / 2), (hub * .5, hubw / 2 + .01), (.001, hubw / 2 + .02)], ALU, seg=12)
    tube(m, [(-hubw / 2 - .045, 0, 0), (hubw / 2 + .045, 0, 0)], .008, STEEL, 6)
    if drum: lathe(m, [(.001, -hubw * .55), (drum * .8, -hubw * .55), (drum, -hubw * .4), (drum, hubw * .4), (drum * .8, hubw * .55), (.001, hubw * .55)], ALU.but(r=.45), seg=18)
    if sprocket:
        x = side * hubw * .75
        T = 20
        pts = [(x, (sprocket + (.007 if i % 2 == 0 else -.004)) * math.sin(i / (T * 2) * 2 * math.pi), (sprocket + (.007 if i % 2 == 0 else -.004)) * math.cos(i / (T * 2) * 2 * math.pi)) for i in range(T * 2)]
        tube(m, pts, .006, DARKSTEEL, 4, closed=True, caps=False)
        for i in range(4):
            t = i / 4 * math.pi * 2; tube(m, [(x, 0, 0), (x, sprocket * math.sin(t), sprocket * math.cos(t))], .006, DARKSTEEL, 4)
    return m

# ---------- baked shade ----------
def bake(groups, others=(), strength=.85, reach=.55, vox=.028, ground=0.):
    """Darkens vertex colours where the sky is hidden. groups: the models to shade; others: extra occluders."""
    tris = []
    for M in list(groups) + list(others):
        for g, P, N, UV, F, c, rme, al in M.parts:
            if g != 'glass': tris.append(P[F])
    T = np.vstack(tris)
    lo = T.reshape(-1, 3).min(0) - .1; hi = T.reshape(-1, 3).max(0) + .1
    dim = ((hi - lo) / vox).astype(int) + 2
    G = np.zeros(dim, bool)
    e1 = T[:, 1] - T[:, 0]; e2 = T[:, 2] - T[:, 0]
    rng = np.random.default_rng(1)
    A = np.linalg.norm(np.cross(e1, e2), axis=1) / 2
    n = np.minimum((A / (vox * vox) * 5).astype(int) + 3, 4000)
    idx = np.repeat(np.arange(len(T)), n)
    u = rng.random(len(idx)); v = rng.random(len(idx)); over = u + v > 1; u[over] = 1 - u[over]; v[over] = 1 - v[over]
    S = T[idx, 0] + e1[idx] * u[:, None] + e2[idx] * v[:, None]
    ij = ((S - lo) / vox).astype(int); G[ij[:, 0], ij[:, 1], ij[:, 2]] = True
    K = 28
    i = np.arange(K) + .5; phi = i * 2.399963; ct = np.sqrt(1 - i / K); st = np.sqrt(i / K)     # cosine weighted
    D = np.stack([st * np.cos(phi), st * np.sin(phi), ct], 1)
    dist = np.arange(vox * 1.6, reach, vox * .9)
    for M in groups:
        for part in M.parts:
            g, P, N = part[0], part[1], part[2]
            if g == 'glass': continue
            occ = np.zeros(len(P))
            up = np.where(np.abs(N[:, 2:3]) < .9, np.array([0, 0, 1.]), np.array([1, 0, 0.]))
            X = norm(np.cross(up, N)); Y = np.cross(N, X)
            O = P + N * vox * 1.35
            for k in range(K):
                d = X * D[k, 0] + Y * D[k, 1] + N * D[k, 2]
                hit = np.zeros(len(P))
                for t in dist:
                    Q = O + d * t
                    ij = np.clip(((Q - lo) / vox).astype(int), 0, np.array(G.shape) - 1)
                    h = (G[ij[:, 0], ij[:, 1], ij[:, 2]] | (Q[:, 1] < ground)) & (hit == 0)
                    hit[h] = 1 - .75 * t / reach
                occ += hit
            ao = 1 - strength * np.clip(occ / K * 1.15, 0, 1)
            # road dust and grime low down
            low = np.clip((.5 - P[:, 1]) / .45, 0, 1) ** 1.5 * (.4 + .6 * rng.random(len(P)))
            paint = part[6][:, 2] > .5
            lum = part[5] @ [.3, .6, .1]
            dust = np.where((part[6][:, 3] == 0) & (P[:, 1] > .02), low * np.where(paint, .3, .16), 0)
            col = part[5] * np.clip(ao, .18, 1)[:, None]
            tint = np.where(paint[:, None], np.array([.62, .5, .38]), np.array([.34, .27, .2]))
            part[5] = col * (1 - dust[:, None]) + tint * dust[:, None] * np.clip(ao, .4, 1)[:, None] * np.where((lum < .25) | paint, 1, .6)[:, None]

# ---------- parts shared by the cars ----------
def band(m, sh, mat, s0, s1, y0, y1, bulge, ds=.07, n=6, mirror=True, cuts=()):
    """A moulding that follows the walls: a bumper or a trim strip standing proud by up to `bulge` metres."""
    def fn(q, y):
        q = np.asarray(q, float); y = np.asarray(y, float); t = np.clip((y - y0) / (y1 - y0), 0, 1)
        h = bulge * (1 - np.abs(2 * t - 1) ** 3)
        return sh.pos(q, y) + sh.nrm(q, y) * h[..., None]
    if FAR[0]: ds, n = ds * 3.5, 2
    fr = len(m.parts)
    xs = lines(s0, s1, ds, [c for c in sh.cum])
    panel(m, fn, xs, [y0 + (y1 - y0) * t for t in (np.linspace(0, 1, n + 1))], mat, cuts, flip=True)
    # close the ends
    for q in (s0, s1):
        if .02 < q < sh.S - .02:
            ys = np.linspace(y0, y1, n + 1)
            P = np.stack([sh.pos(np.full(n + 1, q), ys), fn(np.full(n + 1, q), ys)])
            grid(m, P, mat, flip=q == s0); grid(m, P, mat, flip=q != s0)
    if mirror: m.mirror(fr)

def patch(m, sh, mat, poly, off=.004, mirror=True, sw=True, step=.05, uvf=None):
    """A piece of the wall's own shape (a lamp, a reflector, a lens) laid `off` metres above it."""
    p = np.array(poly); x0, y0 = p.min(0); x1, y1 = p.max(0)
    x0, x1 = max(x0, 0), min(x1, sh.S)
    p2 = [tuple(v) for v in p]
    if area(p2) < 0: p2 = p2[::-1]
    xs = lines(x0, x1, step, [c for c in sh.cum]); ys = lines(y0, y1, step)
    pts = []; F = []; key = {}
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            cell = [(xs[i], ys[j]), (xs[i + 1], ys[j]), (xs[i + 1], ys[j + 1]), (xs[i], ys[j + 1])]
            for k in range(len(p2)):
                cell = clip(cell, p2[k], p2[(k + 1) % len(p2)], True)
                if len(cell) < 3: break
            if len(cell) < 3 or abs(area(cell)) < 2e-6: continue
            ids = []
            for v in cell:
                kk = (round(v[0], 4), round(v[1], 4))
                if kk not in key: key[kk] = len(pts); pts.append(v)
                ids.append(key[kk])
            for a in range(1, len(ids) - 1): F.append((ids[0], ids[a + 1], ids[a]))
    if not F: return
    P = np.array(pts); V = sh.out(P[:, 0], P[:, 1], off); N = sh.nrm(P[:, 0], P[:, 1])
    fr = len(m.parts)
    m.add(V, N, F, mat)
    if mirror: m.mirror(fr, sw)

def dome(poly, k):
    """The same outline pulled in towards its middle by the fraction k."""
    c = np.mean(poly, 0); return [tuple(c + (np.array(p) - c) * (1 - k)) for p in poly]

def steering_wheel(m, c, r=.17, mat=TRIM):
    ax = np.array([0, .4078, .9131]); u = np.array([1., 0, 0]); v = np.cross(ax, u)
    w = mat.but(i=5)
    ring = [np.array(c) + r * (math.cos(t) * u + math.sin(t) * v) for t in np.linspace(0, 2 * math.pi, 21)[:-1]]
    tube(m, ring, .019, w, 6, closed=True, caps=False)
    for t in (0, math.pi, math.pi * 1.5):
        a = t if t < 4 else -math.pi / 2
        tube(m, [c, np.array(c) + r * .97 * (math.cos(a) * u + math.sin(a) * v)], .012, w, 5)
    disc(m, np.array(c) - ax * .012, -ax, .052, DARKSTEEL.but(i=5), 12, dome=.018)
    tube(m, [np.array(c) + ax * .02, np.array(c) + ax * .24], .028, TRIM, 7)

def seat(m, x, y, z, mat=SEATB, trimm=SEAT, w=.46, head=True, back=.52, tilt=-.17):
    rbox(m, (x, y, z), (w, .13, .46), .06, trimm, seg=1)
    rbox(m, (x, y - .07, z - .02), (w + .04, .09, .46), .025, mat, seg=1)
    R = rot(tilt)
    base = np.array((x, y + .05, z - .22))
    rbox(m, base + R @ [0, back / 2, 0], (w * .96, back, .12), .055, trimm, (tilt, 0, 0), seg=1)
    for sx in (-1, 1):
        rbox(m, base + R @ [sx * w * .43, back * .46, .035], (.08, back * .82, .11), .038, mat, (tilt, 0, 0), seg=1)
    if head:
        for sx in (-.07, .07): tube(m, [base + R @ [sx, back - .02, 0], base + R @ [sx, back + .08, 0]], .008, CHROME, 5)
        rbox(m, base + R @ [0, back + .13, 0], (.24, .15, .09), .042, trimm, (tilt, 0, 0), seg=1)

def well(m, x0, x1, cz, cy, r):
    """The dark hollow behind a wheel arch."""
    if FAR[0]: return
    for sx in (-1, 1):
        fender(m, sx * x0, sx * x1, cz, cy, r - .012, -.28, math.pi + .28, MATTE, .006, 8, 0, False)
        rbox(m, (sx * x0, cy + .06, cz), (.03, r * 1.5, r * 1.9), .01, MATTE, seg=1)

def arch_cut(sh, cz, cy, r, n=14, a=.35):
    return [sh.side(z, y) for z, y in arc(cz, cy, r, -a, math.pi + a, 6 if FAR[0] else n)]

def loft(m, secs, mat, n=20, steps=None, crease=50, caps=True, group=None, half=None):
    """A rounded solid along z. secs rows: z, half width, bottom, top, squareness (2 = ellipse, 6 = nearly a box)."""
    f = smoothcurve(secs); z0, z1 = secs[0][0], secs[-1][0]
    steps = steps or max(4, int(abs(z1 - z0) / .06))
    if FAR[0]: n, steps = 8, max(2, steps // 3)
    a = np.linspace(0, 2 * math.pi, n + 1) if half is None else np.linspace(half[0], half[1], n + 1)
    rows = []
    for z in np.linspace(z0, z1, steps + 1):
        w, yb, yt, e = f(np.array(z))
        c, sn = np.cos(a), np.sin(a)
        rows.append(np.stack([w * np.sign(c) * np.abs(c) ** (2 / e), (yt + yb) / 2 + (yt - yb) / 2 * np.sign(sn) * np.abs(sn) ** (2 / e), np.full(n + 1, z)], 1))
    rows = np.array(rows)
    if caps and half is None:
        def mid(r): c = r[:-1].mean(0); return np.tile(c, (n + 1, 1))
        rows = np.concatenate([mid(rows[0])[None], rows[:1] + (mid(rows[0]) - rows[:1]) * .0, rows, rows[-1:], mid(rows[-1])[None]], 0)
    grid(m, rows, mat, crease=crease, group=group)

def spring(m, a, b, r, turns, wire, mat, n=10):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = norm(d); u = norm(np.cross(t, [1, 0, 0] if abs(t[0]) < .9 else [0, 1, 0])); v = np.cross(t, u)
    k = int(turns * (4 if FAR[0] else n))
    pts = [a + d * i / k + r * (math.cos(i / k * turns * 2 * math.pi) * u + math.sin(i / k * turns * 2 * math.pi) * v) for i in range(k + 1)]
    tube(m, pts, wire, mat, 4, caps=False)

def flipped(m, fr):
    """Moves every part added since fr to the other side of the body."""
    for p in m.parts[fr:]:
        p[1] = p[1] * [-1, 1, 1]; p[2] = p[2] * [-1, 1, 1]; p[4] = p[4][:, ::-1]
