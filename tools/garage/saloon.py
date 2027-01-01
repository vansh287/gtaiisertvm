# The campus taxi: a rounded old-style saloon with swelling wings, round lamps and plenty of chrome. No real make.
import math
import numpy as np
from lib import *

def ramp(y, a, b):
    return np.clip((np.asarray(y) - a) / (b - a), 0, 1)
def lift(y, z):        # bonnet and boot fall away from the waist
    return np.interp(z, [-2.1, -1.75, -1.35, -.9, .9, 1.4, 1.8, 2.1], [-.19, -.085, -.02, 0, 0, -.04, -.11, -.2]) * ramp(y, .55, .98) * ramp(-np.asarray(y), -1.55, -1.08)
def wings(y, z):       # the swell of the front and rear wings
    y, z = np.asarray(y), np.asarray(z)
    up = np.exp(-((y - .64) / .22) ** 2)
    return up * (.055 * np.exp(-((z - 1.36) / .42) ** 2) + .05 * np.exp(-((z + 1.34) / .45) ** 2)) - .012 * np.exp(-((z - .2) / .6) ** 2)

GRILLE = Mat('#c5c9cd', .25, .9, uv='grille')
SIGNY = Mat('#ffffff', .35, 0, i=8)

def dome_in(poly, d):      # the same outline moved in (or, if negative, out) by d metres
    c = np.mean(poly, 0); return [tuple(c + (np.array(p) - c) * (1 - d / max(np.linalg.norm(np.array(p) - c), .2))) for p in poly]

def build(far=False):
    m = Model(); K = 4. if far else 1.; paint = PAINT
    ds, dy = .115 * K, .082 * K
    low = Shell([(.30, 1.86, -1.84, .69, .34, .24), (.42, 2.00, -2.00, .755, .46, .34), (.60, 2.065, -2.07, .79, .52, .40), (.76, 2.045, -2.07, .795, .52, .42),
                 (.88, 1.955, -2.015, .785, .52, .42), (.95, 1.85, -1.93, .765, .50, .40), (.98, 1.76, -1.85, .742, .46, .36)], bowf=.08, bowr=.07, ref=.65, n=2.1, warp=lift, swell=wings)
    top = Shell([(.975, .93, -1.40, .74, .38, .36), (1.14, .78, -1.34, .72, .36, .36), (1.32, .60, -1.24, .692, .34, .34), (1.47, .42, -1.09, .656, .32, .32),
                 (1.55, .29, -.96, .618, .29, .29), (1.595, .15, -.85, .568, .26, .26)], bowf=.10, bowr=.09, ref=1.2, n=2.1, warp=lift)
    S = top.S
    C = lambda sh, f, y: (float(sh.cum[3] + f * sh.L[3]), y)
    wc = C(top, .40, 1.03)[0]; wt = C(top, .22, 1.515)[0]
    wind = rpoly([(wc, 1.03), (2 * S - wc, 1.03), (2 * S - wt, 1.515), (wt, 1.515)], .10)
    d1 = rpoly([top.side(-.36, 1.035), top.side(.50, 1.035), C(top, .10, 1.07), top.side(.12, 1.50), top.side(-.36, 1.515)], .08)
    d2 = rpoly([top.side(-.90, 1.035), top.side(-.47, 1.035), top.side(-.47, 1.515), top.side(-.76, 1.50)], .10)
    rw = top.rear(.34, 1.1)[0]
    back = rpoly([(-rw - .04, 1.10), (rw + .04, 1.10), (rw - .03, 1.44), (-rw + .03, 1.44)], .13)
    wins = [wind, d1, d2, back]
    gl = CLEAR.but(c='#42606a', a=.28) if not far else GLASS
    top.build(m, paint, [(w, gl, .007) for w in wins], ds=ds, dy=dy)
    top.cap(m, paint, 1.595, crown=.07, rows=2 if far else 5, ds=.13 * K, inset=.30)
    az = (1.36, -1.32); ar, ay = .41, .33
    arches = [arch_cut(low, z, ay, ar) for z in az]
    low.build(m, paint, [(a, None, 0) for a in arches], ds=ds, dy=dy)
    # rounded bonnet and boot
    low.cap(m, paint, .98, crown=.085, rows=2 if far else 6, ds=.12 * K, inset=.42, s0=low.side(.90, .98)[0])
    low.cap(m, paint, .98, crown=.06, rows=2 if far else 4, ds=.14 * K, inset=.36, s1=low.side(-1.34, .98)[0])
    low.cap(m, paint, .98, crown=0, rows=1, ds=.3 * K, inset=.07, s0=low.side(-1.34, .98)[0], s1=low.side(.90, .98)[0])
    rbox(m, (0, .93, .96), (1.40, .06, .14), .02, DASH, seg=1)
    for z in az: well(m, .44, .77, z, ay, ar)
    # wing lips
    for a in arches:
        low.seal(m, a, paint, r=.034, off=.006, closed=False, sides=6, step=.10 * K)
    # ---------- the face: a wide chrome grille, round lamps in the wings ----------
    zg = float(low.pos(low.S, .70)[2])
    def oval(w, h, cx=0, cy=.70, n=28, p=2.8):
        return [(cx + w * np.sign(math.cos(t)) * abs(math.cos(t)) ** (2 / p), cy + h * np.sign(math.sin(t)) * abs(math.sin(t)) ** (2 / p)) for t in np.linspace(0, 2 * math.pi, n + 1)[:-1]]
    ring = oval(.33, .155, n=12 if far else 28)
    extrude(m, ring, zg - .10, zg + .022, CHROME.but(r=.2), .02, axis=2)
    if not far:
        quad(m, (0, .70, zg + .0235), .54, .22, GRILLE)
        tube(m, [(x, y, zg + .03) for x, y in ring], .02, CHROME, 7, closed=True, crease=80)
        for y in (.635, .70, .765): tube(m, [(-.30, y, zg + .028), (.30, y, zg + .028)], .008, CHROME, 5)
        tube(m, [(0, .56, zg + .03), (0, .84, zg + .03)], .012, CHROME, 5)
    for sx in (-1, 1):
        x = sx * .565; z = float(low.pos(*low.front(.40, .74))[2])
        z = max(z, zg - .10)
        if far:
            disc(m, (x, .74, z + .03), (0, 0, 1), .11, HEAD, 8)
        else:
            lathe(m, [(.15, -.16), (.138, -.01), (.122, .045), (.105, .058)], paint, (x, .74, z), (0, 0, 1), 18, 45)
            lathe(m, [(.122, .045), (.112, .066), (.098, .056)], CHROME, (x, .74, z), (0, 0, 1), 18)
            lathe(m, [(.098, .056), (.075, .032), (.04, .02), (.001, .016)], HEAD, (x, .74, z), (0, 0, 1), 18)
            disc(m, (x, .74, z + .058), (0, 0, 1), .098, LENS, 18, dome=.028)
            zi = float(low.pos(*low.front(.55, .555))[2])
            lathe(m, [(.05, -.03), (.048, .012), (.038, .022)], CHROME, (x, .555, zi + .012), (0, 0, 1), 12)
            disc(m, (x, .555, zi + .03), (0, 0, 1), .039, INDL if sx > 0 else INDR, 12, dome=.022)
    # ---------- chrome bumpers with over-riders ----------
    for front in (True, False):
        pts = []
        for x in np.linspace(-.80, .80, 5 if far else 13):
            ax = abs(x)
            p = low.pos(*(low.front if front else low.rear)(min(ax, .36), .46))
            z0 = float(low.pos(low.S if front else 0, .46)[2])
            z = z0 + (.085 if front else -.085) - (1 if front else -1) * .33 * max(0, ax - .3) ** 2 / .25
            pts.append((x, .455, z))
        tube(m, pts, .052, CHROME, 8, squash=.6, crease=70)
        if not far:
            for sx in (-1, 1):
                i = int(np.argmin([abs(p[0] - sx * .36) for p in pts])); p = pts[i]
                rbox(m, (sx * .36, .49, p[2] + (.028 if front else -.028)), (.065, .19, .07), .032, CHROME, seg=1)
            for sx in (-1, 1):
                p = pts[-1 if sx > 0 else 0]
                tube(m, [(sx * .80, .455, p[2]), (sx * .815, .455, p[2] - (.16 if front else -.16))], .045, CHROME, 7, squash=.6)
    zf = float(low.pos(low.S, .46)[2]); zr = float(low.pos(0, .46)[2])
    plate(m, (0, .45, zf + .155), .42, .10, 'pl_saloon')
    plate(m, (0, .66, float(low.pos(0, .66)[2]) - .016), .42, .10, 'pl_saloon', (0, math.pi, 0))
    # tail lamps standing on the rear wings
    for sx in (-1, 1):
        p = low.pos(*low.rear(.40, .72)); z = float(p[2])
        if far: rbox(m, (sx * .58, .73, z - .01), (.09, .2, .05), .02, TAIL); continue
        z = float(low.pos(*low.rear(.43, .74))[2])
        rbox(m, (sx * .61, .735, z + .005), (.13, .27, .07), .05, CHROME, (.0, -sx * .42, 0), seg=1)
        rbox(m, (sx * .617, .775, z - .025), (.09, .11, .045), .04, TAIL, (0, -sx * .42, 0))
        rbox(m, (sx * .617, .675, z - .025), (.09, .07, .045), .03, INDL if sx > 0 else INDR, (0, -sx * .42, 0))
    if not far:
        # window surrounds, waist chrome, door and boot shut lines, handles
        for w in wins:
            top.seal(m, w, SEAL, r=.017, off=.002)
            top.seal(m, dome_in(w, -.035), CHROME, r=.0085, off=.006)
        top.line(m, [(float(top.cum[1]), 1.56), C(top, .15, 1.556)], CHROME, w=.014, off=.005)
        low.line(m, [(float(low.cum[0]) + .05, .82), (float(low.cum[4] + low.L[4] * .2), .82)], CHROME, w=.022, off=.006)
        low.line(m, [low.side(-.86, .36), low.side(.86, .36)], CHROME, w=.05, off=.008)
        low.line(m, [(float(low.cum[1]), .965), (float(low.cum[4]), .965)], SEAL, w=.011, off=.008)
        door = lambda pts: low.line(m, [low.side(z, y) for z, y in pts], SEAL, w=.007, off=.0035)
        door([(.86, .975), (.90, .80), (.90, .46), (.83, .39), (-.36, .39), (-.42, .45), (-.42, .975)])
        door([(-.46, .39), (-.86, .39), (-.90, .50), (-.90, .62), (-1.02, .74), (-1.10, .82), (-1.10, .975)])
        top.line(m, [top.side(-.42, .99), top.side(-.42, 1.53)], SEAL, w=.007, off=.004)
        for z in (-.30, -1.0):
            x = float(low.pos(*low.side(z, .89))[0])
            tube(m, [(x + .022, .895, z - .08), (x + .028, .895, z + .07)], .014, CHROME, 6)
            for dz in (-.075, .06): tube(m, [(x - .01, .895, z + dz), (x + .024, .895, z + dz)], .01, CHROME, 5)
            m.mirror(len(m.parts) - 3)
        tube(m, [(-.11, .80, float(low.pos(0, .80)[2]) - .03), (.11, .80, float(low.pos(0, .80)[2]) - .03)], .016, CHROME, 6)
        # round mirrors on the front wings
        for sx in (-1, 1):
            p = low.pos(*low.side(1.30, .94))
            bx = sx * .66
            tube(m, [(bx, .93, 1.34), (bx + sx * .05, 1.07, 1.33)], .014, CHROME, 6)
            lathe(m, [(.075, -.012), (.07, .012), (.04, .04), (.001, .05)], CHROME, (bx + sx * .055, 1.105, 1.33), (0, 0, 1), 14)
            disc(m, (bx + sx * .055, 1.105, 1.317), (0, 0, -1), .072, CHROME.but(r=.03), 14)
        # bonnet crease and mascot
        yb = lambda z: float(low.pos(low.S, .98)[1])
        tube(m, [(0, 1.048, .95), (0, 1.052, 1.30), (0, .995, 1.70)], .007, CHROME, 5)
        # wipers
        for a, b, c in (((-.44, 1.05), (.0, 1.11), (.26, 1.13)), ((.12, 1.05), (.52, 1.10), (.64, 1.14))):
            def on(x, y):
                q = top.front(abs(x), y)[0]; p = top.out(q, y, .025); return (p[0] * (1 if x >= 0 else -1), p[1], p[2])
            tube(m, [on(*a), on(*b), on(*c)], .007, CHROME, 4)
            tube(m, [on(a[0] + .15, a[1] + .045), on(c[0] + .03, c[1] + .012)], .011, MATTE, 4)
        tube(m, [(.60, .24, -1.6), (.60, .24, -2.06)], .032, DARKSTEEL, 8); disc(m, (.60, .24, -2.062), (0, 0, -1), .022, MATTE, 8)
        for sx in (-1, 1): rbox(m, (sx * .66, .25, -1.76), (.18, .22, .012), .005, MATTE, seg=1)
        # ---------- inside ----------
        rbox(m, (0, .33, -.15), (1.50, .05, 2.2), .02, RUBBER, seg=1)
        for sx in (-1, 1): seat(m, sx * .34, .69, -.35, head=False, w=.54, back=.56)
        rbox(m, (0, .68, -.94), (1.24, .15, .38), .06, SEAT, seg=1); rbox(m, (0, .95, -1.10), (1.20, .46, .12), .055, SEAT, (-.16, 0, 0), seg=1)
        rbox(m, (0, .52, -.96), (1.30, .22, .40), .03, SEATB, seg=1)
        rbox(m, (0, .91, .70), (1.46, .16, .34), .06, Mat('#b9a98a', .5, .1))
        rbox(m, (0, .995, .72), (1.44, .035, .36), .016, DASH)
        rbox(m, (-.34, 1.045, .53), (.40, .12, .13), .055, DASH)
        rbox(m, (.30, .92, .525), (.34, .11, .02), .008, CHROME, seg=1)
        tube(m, [(-.06, .80, .35), (-.14, .92, .22)], .012, CHROME, 6); disc(m, (-.14, .92, .22), (0, 1, 0), .03, TRIM, 10, dome=.03)
        steering_wheel(m, (-.34, 1.05, .20), .18, Mat('#d8cfb8', .4))
        rbox(m, (0, 1.47, .30), (.18, .06, .03), .014, CHROME)
        # garland on the inside mirror
        tube(m, [(0, 1.44, .30), (-.05, 1.34, .31), (0, 1.28, .31), (.05, 1.34, .31), (0, 1.44, .30)], .014, Mat('#e8861a', .6), 5)
    rbox(m, (0, .25, -.02), (1.08, .08, 3.0), .02, MATTE, seg=1)
    # the taxi sign, not on the official white car
    rbox(m, (0, 1.71, -.28), (.46, .11, .17), .04, Mat('#f6c61b', .35, 0, i=8), seg=1)
    if not far:
        for dz, ry in ((.0875, 0), (-.0875, math.pi)):
            quad(m, (0, 1.712, -.28 + dz), .30, .075, SIGNY, (0, ry, 0), 'taxi')
    wheels = [(.70, .33, az[0], .33, 1), (-.70, .33, az[0], .33, 1), (.70, .33, az[1], .33, 0), (-.70, .33, az[1], .33, 0)]
    return dict(body=m, wheels=wheels, wheel=car_wheel(.33, .19, cap=CHROME, rim=Mat('#d9d4c4', .35, .4), far=far, hubcap=True), shadow=(2.08, 4.6, 0.),
                pivot=dict(wheel=(-.34, 1.05, .20)))
