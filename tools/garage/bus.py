# The campus shuttle: a red Kerala-style bus with barred windows, a two-leaf door at the front left and a roof carrier.
import math
import numpy as np
from lib import *

ALUM = Mat('#c3c6c8', .35, .85)
BAND = Mat('#f0d98a', .3, .1)
ROOF = Mat('#d6d8d6', .35, .3)
CLOTHB = Mat('#2f5c8c', .8, 0, uv='cloth')
AMBER = Mat('#d99018', .35, .2)
BOARD = Mat('#ffffff', .4, 0, i=6)
FLOOR = Mat('#4d4d52', .85, 0, uv='mat')
FZ, RZ = 2.45, -2.7

def build(far=False):
    m = Model(); K = 4. if far else 1.; paint = PAINT
    sh = Shell([(.50, 4.70, -4.70, 1.18, .30, .18), (1.2, 4.74, -4.72, 1.215, .34, .20), (2.0, 4.70, -4.72, 1.215, .36, .20), (2.5, 4.64, -4.70, 1.20, .38, .20),
                (2.72, 4.56, -4.66, 1.17, .38, .20), (2.80, 4.46, -4.60, 1.13, .36, .18)], bowf=.06, bowr=.02, ref=1.5, n=2.6)
    S = sh.S; dy, ds = .21 * K, .30 * K
    C = lambda f, y: (float(sh.cum[3] + f * sh.L[3]), y)
    sz = lambda z, y: sh.side(z, y)
    def rect(z0, z1, y0, y1, r=.05):
        q = [sz(z0, y0), sz(z1, y0), sz(z1, y1), sz(z0, y1)]; return q if far else rpoly(q, r, 2)
    pillars = [-4.38, -3.40, -2.38, -1.36, -.34, .68, 1.70, 2.72]
    win = [rect(a + .045, b - .045, 1.52, 2.36, .09) for a, b in zip(pillars, pillars[1:])]
    door = [sz(3.19, .5), sz(4.37, .5), sz(4.37, 2.45), sz(3.19, 2.45)]
    rightwin = win + [rect(2.80, 3.52, 1.50, 2.36, .08), rect(3.60, 4.34, 1.50, 2.36, .10)]
    wsx = sh.front(.02, 2.0)[0]
    wc, wt = C(.42, 1.46)[0], C(.40, 2.42)[0]
    wind = rpoly([(wc, 1.46), (2 * S - wc, 1.46), (2 * S - wt, 2.42), (wt, 2.42)], .14)
    rw = sh.rear(.90, 1.9)[0]
    back = rpoly([(-rw, 1.55), (rw, 1.55), (rw - .04, 2.34), (-rw + .04, 2.34)], .16)
    gl = CLEAR.but(c='#7fa7b8', a=.18) if not far else GLASS
    arches = [arch_cut(sh, z, .50, .60, 10, .02) for z in (FZ, RZ)]
    common = [(a, None, 0) for a in arches]
    for side in (1, -1):
        cuts = list(common)
        cuts += [(w, gl, .02) for w in (win if side > 0 else rightwin)]
        if side > 0: cuts += [(door, None, 0), (rect(4.44, 4.62, 1.55, 2.34, .05), gl, .02)]
        cuts += [(wind, gl, .02), (back, gl, .02)]
        fr = len(m.parts)
        sh.build(m, paint, cuts, ds=ds, dy=dy, ys=(.5, 1.2, 1.46, 1.52, 2.36, 2.45), mirror=False)
        if side < 0:
            flipped(m, fr)
    sh.cap(m, ROOF, 2.80, crown=.14, rows=1 if far else 4, ds=.34 * K, inset=.55)
    # ---------- the painted bands, mouldings and seals ----------
    stripe = [(door, None, 0)]
    for side in (1, -1):
        fr = len(m.parts)
        cut = common + (stripe if side > 0 else [])
        band(m, sh, BAND, 0, S, 1.34, 1.47, .012, ds=.3, n=2, mirror=False, cuts=cut)
        if not far: band(m, sh, BAND, 0, S, 1.17, 1.24, .012, ds=.3, n=2, mirror=False, cuts=cut)
        if not far: band(m, sh, ALUM, 0, S, .76, .82, .014, ds=.3, n=2, mirror=False, cuts=cut)
        band(m, sh, MATTE, 0, S, .40, .60, .035, ds=.3, n=3, mirror=False, cuts=cut)
        if side < 0:
            flipped(m, fr)
    if not far:
        for side, lst in ((1, win), (-1, rightwin)):
            fr = len(m.parts)
            for w in lst: sh.seal(m, w, ALUM, r=.022, off=.004, mirror=False, step=.25)
            # two guard rails across each open window
            for w in lst:
                xs = [p[0] for p in w]; a, b = min(xs), max(xs)
                for y in (1.66, 1.82):
                    P = [sh.out(q, y, .012) for q in np.linspace(a, b, 4)]; tube(m, P, .011, ALUM, 4, caps=False)
            if side < 0:
                flipped(m, fr)
        sh.seal(m, wind, SEAL, r=.03, off=.004, step=.2); sh.seal(m, back, SEAL, r=.03, off=.004, step=.2)
        sh.line(m, [(0, 2.52), (S, 2.52)], SEAL, w=.02, off=.006, step=.2)
        tube(m, [sh.out(S, y, .012) for y in (1.47, 1.95, 2.41)], .022, SEAL, 4, caps=False)
    for z in (FZ, RZ):
        for sx in (-1, 1):
            fender(m, sx * .72, sx * 1.17, z, .50, .585, -.02, math.pi + .02, MATTE, .01, 8 if far else 14, 0, False)
            rbox(m, (sx * .72, .88, z), (.04, .72, 1.18), .01, MATTE, seg=1)
        for sx in (-1, 1):
            if not far: tube(m, [(sx * 1.222, .50 + .64 * math.sin(a), z + .64 * math.cos(a)) for a in np.linspace(0, math.pi, 13)], .035, MATTE, 5)
    # ---------- front and back ----------
    zf = float(sh.pos(S, .9)[2]); zr = float(sh.pos(0, .9)[2])
    rbox(m, (0, .52, zf + .04), (2.20, .22, .16), .06, MATTE, seg=1); rbox(m, (0, .52, zr - .04), (2.24, .22, .14), .06, MATTE, seg=1)
    for sx in (-1, 1):
        x = sx * .82
        z = float(sh.pos(*sh.front(.82, .95))[2])
        if far: disc(m, (x, .95, z + .02), (0, 0, 1), .13, HEAD, 8)
        else:
            lathe(m, [(.165, -.08), (.16, .02), (.135, .038)], CHROME, (x, .95, z), (0, 0, 1), 18)
            lathe(m, [(.135, .038), (.09, .012), (.001, .002)], HEAD, (x, .95, z), (0, 0, 1), 18)
            disc(m, (x, .95, z + .008), (0, 0, 1), .025, Mat('#fff6d8', .2, 0, i=1), 8, dome=.018)
            disc(m, (x, .95, z + .042), (0, 0, 1), .135, LENS, 18, dome=.03)
        rbox(m, (sx * .55, .95, float(sh.pos(*sh.front(.55, .95))[2]) + .012), (.16, .10, .05), .022, INDL if sx > 0 else INDR, seg=1)
        zb = float(sh.pos(*sh.rear(.92, 1.05))[2])
        rbox(m, (sx * .92, 1.02, zb - .012), (.17, .30, .06), .035, TAIL, seg=1)
        rbox(m, (sx * .92, 1.28, zb - .012), (.17, .11, .055), .03, INDL if sx > 0 else INDR, seg=1)
    if not far:
        rbox(m, (0, .90, zf + .006), (1.0, .30, .03), .012, MATTE, seg=1)
        for k in range(5): rbox(m, (0, .78 + k * .06, zf + .024), (.94, .018, .012), .006, CHROME, seg=1)
        plate(m, (0, .58, zf + .135), .52, .13, 'pl_bus')
        plate(m, (0, .78, zr - .014), .52, .13, 'pl_bus', (0, math.pi, 0))
        for k in range(6): rbox(m, (0, 1.06 + k * .05, zr - .008), (1.2, .02, .014), .006, MATTE, seg=1)
        # wipers
        for x0, x1 in ((-.72, -.18), (.12, .66)):
            def on(x, y):
                q = sh.front(abs(x), y)[0]; p = sh.out(q, y, .05); return (p[0] * (1 if x >= 0 else -1), p[1], p[2])
            tube(m, [on(x0, 1.50), on(x1, 1.78)], .014, TRIM, 4); tube(m, [on(x1 - .10, 1.62), on(x1 + .14, 2.0)], .02, MATTE, 4)
    # destination boards: front, back and along both sides
    for (x, y, z, ry, w) in ((0, 2.60, float(sh.pos(S, 2.6)[2]) + .045, 0, 1.70), (0, 2.60, float(sh.pos(0, 2.6)[2]) - .045, math.pi, 1.70),
                             (1.238, 2.58, -.4, math.pi / 2, 4.0), (-1.238, 2.58, -.4, -math.pi / 2, 4.0)):
        rbox(m, np.array((x, y, z)) - rot(0, ry) @ [0, 0, .022], (w + .08, w / 8 + .06 if w < 2 else .30, .04), .012, TRIM, (0, ry, 0), seg=1)
        quad(m, (x, y, z), w, w / 8 if w < 2 else .26, BOARD, (0, ry, 0), 'board')
    # mirrors on long arms, like elephant's ears
    for sx in (-1, 1):
        tube(m, [(sx * 1.06, 2.35, 4.50), (sx * 1.34, 2.38, 4.84), (sx * 1.52, 2.18, 4.94), (sx * 1.52, 2.05, 4.94)], .022, TRIM, 5)
        rbox(m, (sx * 1.52, 1.86, 4.94), (.13, .44, .21), .055, TRIM, seg=1)
        if not far: quad(m, (sx * 1.52, 1.86, 4.831), .095, .38, CHROME.but(r=.04), (0, math.pi, 0))
    # roof carrier and ladder
    if not far:
        for x in (-.86, .86):
            tube(m, [(x, 3.08, -3.9), (x, 3.08, 1.9)], .024, ALUM, 6)
            for z in np.linspace(-3.9, 1.9, 6): tube(m, [(x, 2.88, z), (x, 3.08, z)], .018, ALUM, 4)
        for z in np.linspace(-3.9, 1.9, 9): tube(m, [(-.86, 3.08, z), (.86, 3.08, z)], .014, ALUM, 4)
        for x in (.48, .82): tube(m, [(x, .62, zr - .12), (x, 2.70, zr - .11), (x, 2.98, zr + .18)], .018, ALUM, 5)
        for k in range(8): tube(m, [(.48, .86 + k * .24, zr - .115), (.82, .86 + k * .24, zr - .115)], .012, ALUM, 4)
        rbox(m, (-.5, 3.03, -2.6), (.62, .22, .82), .08, Mat('#8a6a3c', .7, 0, uv='canvas'), seg=1)
        rbox(m, (.3, 3.00, -2.9), (.72, .16, .6), .06, Mat('#2f4a6a', .7, 0, uv='canvas'), seg=1)
        for sx in (-1, 1): rbox(m, (sx * .94, .30, -3.45), (.34, .40, .025), .008, MATTE, seg=1)
    # ---------- floor, steps, seats ----------
    def slab(z0, z1, w, x=0, mat=FLOOR): rbox(m, (x, .68, (z0 + z1) / 2), (w, .08, z1 - z0), .008, mat, seg=1)
    slab(-4.62, 3.2, 2.32); slab(3.2, 4.60, 1.90, -.22); slab(4.36, 4.60, .42, .93)
    rbox(m, (.98, .42, 3.78), (.36, .08, 1.14), .012, ALUM, seg=1); rbox(m, (1.16, .47, 3.78), (.04, .05, 1.14), .012, AMBER, seg=1)
    rbox(m, (0, .50, -.2), (1.6, .22, 8.4), .04, MATTE, seg=1)
    seats = []
    rows = [1.75, .8, -.15, -1.1, -2.05, -3.0, -3.95]
    for z in rows:
        for s in (1, -1):
            rbox(m, (s * .68, 1.12, z), (.90, .13, .46), .055, CLOTHB, seg=1)
            if far: continue
            rbox(m, (s * .68, 1.50, z - .27), (.90, .68, .11), .05, CLOTHB, (-.07, 0, 0), seg=1)
            tube(m, [(s * .26, 1.72, z - .30), (s * .28, 1.90, z - .31), (s * 1.08, 1.90, z - .31), (s * 1.10, 1.72, z - .30)], .022, ALUM, 5)
            rbox(m, (s * .68, .90, z), (.07, .34, .32), .01, DARKSTEEL, seg=1)
    if not far:
        for z in (3.05, 0, -3): tube(m, [(.34 if z > 2 else .2, .72, z), (.34 if z > 2 else .2, 2.74, z)], .024, AMBER, 7)
        for x in (-.5, .5): tube(m, [(x, 2.42, -4.3), (x, 2.42, 3.0)], .020, AMBER, 6)
        # the driver's corner
        rbox(m, (-.66, 1.10, 3.50), (.60, .15, .50), .06, SEAT, seg=1); rbox(m, (-.66, 1.52, 3.18), (.60, .74, .13), .06, SEAT, (-.08, 0, 0), seg=1)
        rbox(m, (-.66, .88, 3.50), (.30, .36, .34), .04, DARKSTEEL, seg=1)
        rbox(m, (0, 1.38, 4.48), (2.24, .34, .30), .10, DASH); rbox(m, (-.66, 1.60, 4.38), (.54, .12, .18), .05, BLACKP, seg=1)
        rbox(m, (-.08, .92, 4.18), (.56, .36, .72), .10, DASH)
        for x in (-.82, -.66, -.50): disc(m, (x, 1.605, 4.28), (0, .3, -1), .05, DIAL, 10)
        tube(m, [(-.22, 1.02, 3.95), (-.30, 1.36, 3.82)], .016, CHROME, 6); disc(m, (-.30, 1.36, 3.82), (0, 1, 0), .038, TRIM, 8, dome=.04)
    steering_wheel(m, (-.66, 1.64, 4.0), .23)
    # two folding leaves that swing inwards
    doors = []
    for d, at in ((1, 3.21), (-1, 4.35)):
        leaf = Model()
        rbox(leaf, (.015, 1.00, d * .283), (.05, .98, .555), .012, paint, seg=1)
        rbox(leaf, (.034, 1.40, d * .283), (.02, .12, .55), .006, BAND, seg=1)
        for k in (-.255, .255): rbox(leaf, (.012, 1.98, d * .283 + k), (.05, .98, .05), .012, paint, seg=1)
        rbox(leaf, (.012, 2.45, d * .283), (.05, .07, .555), .012, paint, seg=1)
        quad(leaf, (.012, 1.96, d * .283), .47, .94, CLEAR.but(a=.18), (0, math.pi / 2, 0))
        tube(leaf, [(.06, 1.20, d * .47), (.065, 1.75, d * .47)], .018, CHROME, 6)
        tube(leaf, [(-.04, 1.20, d * .45), (-.045, 1.75, d * .45)], .018, CHROME, 6)
        doors.append(((1.16, 0, at), leaf))
    wheels = [(x, .5, z, .5, int(st)) for x, z, st in ((1.05, FZ, 1), (-1.05, FZ, 1), (1.05, RZ, 0), (-1.05, RZ, 0))]
    return dict(body=m, wheels=wheels, wheel=car_wheel(.5, .32, cap=STEEL.but(c='#b9bcbd'), rim=Mat('#a9a79c', .45, .6), seg=18, lugs=8, far=far), doors=doors, shadow=(3.0, 10.4, 0.),
                pivot=dict(wheel=(-.66, 1.64, 4.0)))
