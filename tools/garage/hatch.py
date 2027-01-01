# A small Indian hatchback: rounded bonnet, upright tail, swept lamps. No real make.
import math
import numpy as np
from lib import *

def ramp(y, a, b):
    return np.clip((np.asarray(y) - a) / (b - a), 0, 1)
def lift(y, z):      # the waist line falls to the nose and rises a little to the tail
    return np.interp(z, [-1.75, -1.0, -.1, .85, 1.25, 1.55, 1.8], [.075, .055, 0, .02, -.035, -.085, -.15]) * ramp(y, .52, .92) * ramp(-np.asarray(y), -1.5, -1.0)

GRILLE = Mat('#9a9ea3', .35, .8, uv='grille')

def build(far=False):
    m = Model(); K = 4. if far else 1.; paint = PAINT
    ds, dy = .11 * K, .08 * K
    low = Shell([(.27, 1.62, -1.61, .70, .30, .17), (.36, 1.73, -1.69, .752, .38, .21), (.54, 1.775, -1.735, .785, .42, .23), (.72, 1.75, -1.735, .787, .42, .23),
                 (.83, 1.705, -1.725, .777, .42, .23), (.895, 1.63, -1.71, .762, .42, .22), (.925, 1.55, -1.70, .752, .40, .21)], bowf=.10, bowr=.05, ref=.65, warp=lift)
    top = Shell([(.92, .99, -1.70, .752, .36, .21), (1.08, .81, -1.665, .73, .32, .20), (1.28, .57, -1.59, .697, .28, .18), (1.45, .35, -1.485, .668, .25, .17),
                 (1.52, .24, -1.42, .648, .24, .18), (1.565, .12, -1.34, .612, .22, .18)], bowf=.09, bowr=.05, ref=1.15, warp=lift)
    S = top.S
    C = lambda sh, f, y: (float(sh.cum[3] + f * sh.L[3]), y)        # along the front corner
    Rr = lambda sh, f, y: (float(sh.cum[1] + f * sh.L[1]), y)       # along the rear corner
    # ---------- glass openings ----------
    wind = [C(top, .42, .975), (2 * S - C(top, .42, .975)[0], .975), (2 * S - C(top, .25, 1.485)[0], 1.485), C(top, .25, 1.485)]
    wind = rpoly(wind, .07)
    d1 = rpoly([top.side(-.42, .975), top.side(.52, .975), C(top, .14, 1.0), top.side(.09, 1.47), top.side(-.42, 1.48)], .05)
    d2 = rpoly([top.side(-1.08, .975), top.side(-.53, .975), top.side(-.53, 1.48), top.side(-.96, 1.47)], .05)
    d3 = rpoly([top.side(-1.40, 1.04), top.side(-1.17, 1.01), top.side(-1.09, 1.41), top.side(-1.15, 1.42)], .04)
    rw = top.rear(.50, 1.05)[0]
    back = rpoly([(-rw - .05, 1.04), (rw + .05, 1.04), (rw - .02, 1.43), (-rw + .02, 1.43)], .09)
    wins = [wind, d1, d2, d3, back]
    pillar = [top.side(-.53, .93), top.side(-.42, .93), top.side(-.42, 1.505), top.side(-.53, 1.505)]
    gl = CLEAR.but(c='#3d5660', a=.3) if not far else GLASS
    top.build(m, paint, [(w, gl, .006) for w in wins] + [(pillar, BLACKP, 0)], ds=ds, dy=dy)
    top.cap(m, paint, 1.565, crown=.05, rows=2 if far else 5, ds=.12 * K, inset=.28)
    # ---------- lower body ----------
    az = (1.15, -1.14); ar, ay = .372, .31
    arches = [arch_cut(low, z, ay, ar) for z in az]
    gr = rpoly([low.front(.27, .625), (2 * low.S - low.front(.27, .625)[0], .625), (2 * low.S - low.front(.33, .715)[0], .715), low.front(.33, .715)], .03)
    lampz = [(float(low.cum[3] + .30 * low.L[3]), .70), (float(low.cum[4] + .40 * low.L[4]), .665), (float(low.cum[4] + .36 * low.L[4]), .755), (float(low.cum[3] + .12 * low.L[3]), .815)]
    cuts = [(a, None, 0) for a in arches]
    if not far: cuts += [(gr, GRILLE, .028), (lampz, HEAD, .022)]
    low.build(m, paint, cuts, ds=ds, dy=dy)
    # bonnet, and the ledge at the tail
    sz = low.side(.98, .92)[0]
    low.cap(m, paint, .925, crown=.045, rows=2 if far else 6, ds=.11 * K, inset=.34, s0=sz)
    low.cap(m, paint, .925, crown=0, rows=1, ds=.2 * K, inset=.06, s1=float(low.cum[2]) + .06)
    # roof of the engine bay and parcel shelf, seen through the glass
    rbox(m, (0, .87, .93), (1.44, .06, .14), .02, DASH, seg=1)
    rbox(m, (0, .93, -1.50), (1.38, .04, .34), .015, DASH, seg=1)
    # ---------- bumpers ----------
    for s0, s1, mirror_ok in ((float(low.cum[2] + low.L[2] * .90), low.S, 1), (0, float(low.cum[2] + low.L[2] * .10), 0)):
        band(m, low, paint, s0, s1, .36, .565, .045)
        band(m, low, TRIM, s0, s1, .27, .385, .04, n=3)
    if not far:
        front = (2 * low.S - low.front(.40, .50)[0])
        mouth = rpoly([low.front(.36, .415), (2 * low.S - low.front(.36, .415)[0], .415), (2 * low.S - low.front(.28, .52)[0], .52), low.front(.28, .52)], .04)
        patch(m, low, GRILLE.but(c='#45484c'), [p for p in mouth], .052)
        low.seal(m, mouth, SEAL, r=.012, off=.053)
        for f in (.40,):
            fx = float(low.cum[3] + f * low.L[3])
            p = low.out(fx, .46, .06)
            disc(m, tuple(p), low.nrm(fx, .46), .05, LENS.but(c='#ffffff'), 12, dome=.012)
            disc(m, tuple(p - low.nrm(fx, .46) * .008), low.nrm(fx, .46), .055, CHROME, 12)
            m.mirror(len(m.parts) - 2)
        # grille frame, lamp glass, blinker
        low.seal(m, gr, CHROME, r=.014, off=.004)
        for v in (.650, .682):
            low.line(m, [low.front(.28, v), low.front(0, v)], CHROME, w=.009, off=-.012)
        disc(m, (0, .672, float(low.pos(low.S, .672)[2]) + .005), (0, 0, 1), .045, CHROME, 14, dome=.014)
        patch(m, low, LENS, lampz, .005)
        low.seal(m, lampz, TRIM, r=.009, off=.004)
        ind = [(float(low.cum[3] + .05 * low.L[3]), .745), (float(low.cum[3] + .28 * low.L[3]), .712), (float(low.cum[3] + .14 * low.L[3]), .800), (float(low.cum[3] + .02 * low.L[3]), .825)]
        patch(m, low, INDL, ind, .009, sw=True)
        for sx in (-1, 1):       # projector eyes inside the lamps
            q = float(low.cum[3] + .62 * low.L[3]); p = low.out(q, .737, -.012) * [sx, 1, 1]; n = low.nrm(q, .737) * [sx, 1, 1]
            disc(m, tuple(p), n, .036, HEAD.but(c='#ffffff', m=.6), 12, dome=.014)
            lathe(m, [(.05, 0), (.036, .012)], CHROME, tuple(p), n, 12)
    # tail lamps up the rear corners
    tl = [(float(low.cum[1] + .05 * low.L[1]), .66), (float(low.cum[1] + .95 * low.L[1]), .66), (float(low.cum[1] + .85 * low.L[1]), .895), (float(low.cum[1] + .15 * low.L[1]), .895)]
    patch(m, low, TAIL, tl, .012, step=.04 * K)
    if not far:
        low.seal(m, tl, TRIM, r=.01, off=.01)
        patch(m, low, INDL, [(tl[0][0] + .02, .70), (tl[1][0] - .02, .70), (tl[1][0] - .025, .745), (tl[0][0] + .025, .745)], .016)
        patch(m, low, LENS.but(c='#ffffff', a=.7, i=0), [(tl[0][0] + .03, .755), (tl[1][0] - .04, .755), (tl[1][0] - .045, .79), (tl[0][0] + .035, .79)], .016)
        rbox(m, (0, 1.525, -1.47), (.20, .022, .03), .01, TAIL, (.5, 0, 0), seg=1)
        # window rubbers, waist line, door shut lines
        for w in (d1, d2, d3): top.seal(m, w, SEAL, r=.016, off=.003)
        top.seal(m, wind, SEAL, r=.017, off=.003); top.seal(m, back, SEAL, r=.018, off=.003)
        low.line(m, [(float(low.cum[1]), .915), (float(low.cum[4] - .02), .915)], SEAL, w=.014)
        # rain gutter along the roof
        top.line(m, [(float(top.cum[1]), 1.535), C(top, .2, 1.53)], SEAL, w=.012, off=.004)
        door = lambda pts: low.line(m, [low.side(z, y) for z, y in pts], SEAL, w=.007, off=.003)
        door([(.66, .915), (.70, .78), (.70, .40), (.64, .345), (-.40, .345), (-.46, .40), (-.47, .915)])
        door([(-.52, .345), (-.80, .345), (-.80, .40), (-.76, .56), (-.90, .69), (-1.10, .73), (-1.22, .80), (-1.22, .915)])
        door([(-.47, .915), (-.52, .345)])
        top.line(m, [top.side(-.475, .93), top.side(-.475, 1.50)], SEAL, w=.007, off=.004)
        for z in (-.33, -1.03):
            x = float(low.pos(low.side(z, .81)[0], .81 + 0)[0])
            rbox(m, (x + .004, .815, z), (.022, .035, .15), .011, CHROME)
            rbox(m, (x - .002, .813, z), (.012, .062, .19), .006, TRIM, seg=1)
            fr = len(m.parts) - 12
            m.mirror(fr)
        # black rubbing strip
        band(m, low, TRIM, float(low.side(-.72, .52)[0]), float(low.side(.74, .52)[0]), .475, .535, .022, n=3)
        band(m, low, TRIM, float(low.cum[2]), float(low.cum[3] - .02), .255, .345, .012, n=2, cuts=[(a, None, 0) for a in arches])
        # fuel flap
        low.line(m, [low.side(-1.38 + .075 * math.cos(t), .80 + .075 * math.sin(t)) for t in np.linspace(0, 6.283, 14)], SEAL, w=.007, off=.004, mirror=False, closed=True)
    # arch lips in paint
    for a in arches:
        low.seal(m, a, paint, r=.026 if not far else .03, off=.004, closed=False, sides=6, step=.09 * K)
        if not far: low.seal(m, a, SEAL, r=.012, off=.022, closed=False, sides=4)
    for z in az: well(m, .44, .755, z, ay, ar)
    # ---------- mirrors, wipers, aerial, plates, exhaust ----------
    for sx in (-1, 1):
        tube(m, [(sx * .73, .99, .58), (sx * .83, 1.025, .56)], .024, TRIM, 6, squash=.5)
        rbox(m, (sx * .885, 1.055, .55), (.17, .115, .10), .048, paint, (0, sx * .12, 0))
        if not far: quad(m, (sx * .885 - sx * .002, 1.055, .494), .135, .083, CHROME.but(r=.04), (0, math.pi + sx * .12, 0))
    if not far:
        for a, b, c in (((-.40, .995), (.06, 1.045), (.30, 1.06)), ((.14, .995), (.54, 1.03), (.70, 1.065))):
            def on(x, y):
                q = top.front(abs(x), y)[0]; p = top.out(q, y, .022)
                return (p[0] * (1 if x >= 0 else -1), p[1], p[2])
            tube(m, [on(a[0], a[1]), on(b[0], b[1]), on(c[0], c[1])], .007, TRIM, 4)
            tube(m, [on(a[0] + .14, a[1] + .035), on(c[0] + .02, c[1] + .012)], .011, MATTE, 4)
        tube(m, [(0, 1.44, -1.555), (.18, 1.30, -1.63), (.36, 1.22, -1.66)], .006, TRIM, 4)
        tube(m, [(-.32, 1.59, -.95), (-.32, 1.80, -1.14)], [.012, .003], TRIM, 5)
        plate(m, (0, .47, float(low.pos(low.S, .47)[2]) + .06), .42, .105, 'pl_hatch')
        plate(m, (0, .73, float(low.pos(0, .73)[2]) - .012), .40, .10, 'pl_hatch', (0, math.pi, 0))
        tube(m, [(-.42, .27, -1.40), (-.42, .26, -1.745)], .03, DARKSTEEL, 8)
        disc(m, (-.42, .26, -1.747), (0, 0, -1), .021, MATTE, 8)
        for sx in (-1, 1): rbox(m, (sx * .66, .24, -1.52), (.16, .20, .012), .005, MATTE, seg=1)
        # ---------- inside ----------
        rbox(m, (0, .30, -.15), (1.46, .05, 2.1), .02, RUBBER, seg=1)
        for sx in (-1, 1): seat(m, sx * .34, .66, -.33)
        rbox(m, (0, .66, -1.12), (1.28, .14, .42), .06, SEAT); rbox(m, (0, .95, -1.35), (1.30, .50, .13), .06, SEAT, (-.16, 0, 0))
        rbox(m, (0, .50, -1.14), (1.36, .22, .44), .03, SEATB, seg=1)
        for x in (-.4, .4): rbox(m, (x, 1.25, -1.42), (.22, .12, .09), .04, SEAT, (-.16, 0, 0))
        rbox(m, (0, .87, .66), (1.46, .19, .36), .07, DASH)
        rbox(m, (-.34, 1.035, .50), (.38, .13, .13), .055, DASH.but(c='#1c1a18'))
        rbox(m, (.02, .87, .475), (.26, .17, .02), .008, BLACKP, seg=1)
        quad(m, (.02, .90, .462), .18, .07, DIAL.but(c='#5fb4d0', uv='white'), (0, math.pi, 0), 'white')
        for x in (-.66, -.06, .10, .66):
            rbox(m, (x, .955, .475), (.11, .055, .02), .008, MATTE, seg=1)
        steering_wheel(m, (-.34, 1.02, .22))
        tube(m, [(-.03, .42, .15), (-.02, .66, .10)], .014, CHROME, 6); disc(m, (-.02, .66, .10), (0, 1, 0), .032, TRIM, 10, dome=.03)
        tube(m, [(.06, .42, -.08), (.06, .53, -.22)], .018, TRIM, 6)
        rbox(m, (-.005, .37, .05), (.14, .12, .6), .03, DASH, seg=1)
        # inside mirror
        rbox(m, (0, 1.44, .25), (.18, .06, .03), .014, TRIM)
    rbox(m, (0, .24, -.02), (1.1, .07, 2.5), .02, MATTE, seg=1)
    wheels = [(.69, .31, az[0], .31, 1), (-.69, .31, az[0], .31, 1), (.69, .31, az[1], .31, 0), (-.69, .31, az[1], .31, 0)]
    return dict(body=m, wheels=wheels, wheel=car_wheel(.31, .18, cap=ALU, rim=ALU.but(c='#c3c7ca'), far=far), shadow=(2.0, 3.95, 0.),
                pivot=dict(wheel=(-.34, 1.02, .22)))
