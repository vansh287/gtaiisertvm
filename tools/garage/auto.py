# The campus auto-rickshaw: black lower body, yellow upper panels, black canvas hood.
import math
import numpy as np
from lib import *

def build(far=False):
    m = Model()
    K = 4. if far else 1.
    black, yel = BLACKP, PAINT
    # ---------- nose: a rounded apron, black below, yellow above ----------
    #          y    zf     zr   hw    rf    rr
    nose = Shell([(.34, .96, .62, .30, .22, .02), (.44, 1.09, .62, .43, .30, .02), (.62, 1.125, .62, .50, .33, .02), (.78, 1.11, .62, .535, .33, .02),
                  (.93, 1.065, .66, .55, .30, .02), (1.0, 1.02, .70, .55, .27, .02), (1.035, .975, .74, .535, .24, .02)], bowf=.07, ref=.8)
    s0 = float(nose.cum[2]); dy = .055 * K; ds = .07 * K
    nose.build(m, black, ds=ds, dy=dy, s0=s0, y1=.74, cuts=[])
    nose.build(m, yel, ds=ds, dy=dy, s0=s0, y0=.74, y1=1.035)
    nose.cap(m, black, 1.035, crown=.012, rows=2 if far else 4, ds=.12 * K, inset=.24)
    if not far:
        nose.line(m, [(s0, .74), (nose.S, .74)], CHROME, w=.014, off=.004)
        nose.line(m, [(s0, .70), (nose.S, .70)], yel, w=.018, off=.003)
        nose.line(m, [(s0, 1.015), (nose.S, 1.015)], SEAL, w=.014)
        # speaker slots and the painted crest on the apron
        for k in range(4): nose.line(m, [nose.front(.1, .50 + k * .03), nose.front(-.001, .50 + k * .03)], MATTE, w=.012, off=.004)
        quad(m, (0, .87, 1.165), .34, .085, SIGN.but(r=.3), (-.17, 0, 0), 'apron')
    # headlamps and blinkers
    for sx in (-1, 1):
        x = sx * .30
        z = float(nose.pos(*nose.front(.30, .66))[2]) + .016
        if far:
            disc(m, (x, .66, z + .02), (0, 0, 1), .085, HEAD, 8); continue
        lathe(m, [(.096, -.06), (.094, .012), (.082, .026)], CHROME, (x, .66, z), (0, 0, 1), 20)
        lathe(m, [(.082, .026), (.062, .012), (.035, .004), (.001, .001)], HEAD, (x, .66, z), (0, 0, 1), 20)
        disc(m, (x, .66, z + .024), (0, 0, 1), .082, LENS, 20, dome=.018)
        bx = sx * .43; p = nose.out(*nose.front(.43, .80), .012)
        rbox(m, (bx, float(p[1]), float(p[2]) - .004), (.10, .058, .05), .024, INDL if sx > 0 else INDR, (0, sx * .45, 0))
    # ---------- windscreen in its frame ----------
    zw0, zw1, yw0, yw1 = .975, .90, 1.04, 1.52
    def zw(y): return zw0 + (zw1 - zw0) * (y - yw0) / (yw1 - yw0)
    for sx in (-1, 1):
        tube(m, [(sx * .535, .97, zw(.97)), (sx * .535, yw1 + .03, zw(yw1 + .03)), (sx * .52, yw1 + .07, zw1 - .04)], .032, yel, 6 if not far else 3)
    tube(m, [(-.535, yw0, zw0), (.535, yw0, zw0)], .02, yel, 6 if not far else 3)
    rbox(m, (0, 1.575, .925), (1.12, .13, .075), .03, yel, (-.08, 0, 0), seg=1)
    if not far:
        quad(m, (0, 1.575, .966), .86, .105, SIGN.but(r=.35), (-.08, 0, 0), 'name')
        rbox(m, (0, 1.65, .90), (1.16, .03, .11), .012, BLACKP, (.1, 0, 0), seg=1)
        w = .50
        pane = [(-w, yw0 + .025), (w, yw0 + .025), (w, yw1 - .01), (-w, yw1 - .01)]
        P = np.array([[[x, y, zw(y) + .004] for x in np.linspace(-w, w, 7)] for y in np.linspace(yw0 + .025, yw1 - .01, 4)])
        grid(m, P, CLEAR, group='glass')
        loop = rpoly(pane, .07)
        tube(m, [(x, y, zw(y) + .006) for x, y in loop], .014, SEAL, 5, closed=True, crease=70)
        tube(m, [(0, yw0 + .03, zw(yw0) + .008), (0, yw1 - .01, zw(yw1) + .008)], .007, SEAL, 4)
        # wiper
        tube(m, [(.12, yw0 + .03, zw(yw0) + .03), (.14, yw0 + .06, zw(yw0) + .03), (.31, 1.27, zw(1.27) + .022)], .006, TRIM, 4)
        tube(m, [(.255, 1.20, zw(1.2) + .022), (.37, 1.35, zw(1.35) + .02)], .008, MATTE, 4)
        # mirrors on stalks
        for sx in (-1, 1):
            tube(m, [(sx * .555, 1.12, zw(1.12)), (sx * .65, 1.14, .99), (sx * .685, 1.20, .99)], .009, CHROME, 5)
            rbox(m, (sx * .69, 1.25, .99), (.085, .13, .045), .03, BLACKP, (0, -sx * .2, 0))
            quad(m, (sx * .69 - sx * .004, 1.25, .963), .065, .105, CHROME.but(r=.05), (0, math.pi, 0))
        # lemon and chillies on a thread, for luck
        tube(m, [(-.42, 1.51, .93), (-.42, 1.36, .955)], .0025, TRIM, 3)
        lathe(m, [(.001, -.032), (.022, -.022), (.03, 0), (.022, .022), (.001, .034)], Mat('#d8c62c', .45), (-.42, 1.335, .957), (0, 1, 0), 10)
        for k in range(5):
            a = k * 1.25
            tube(m, [(-.42, 1.298 - k * .004, .957), (-.42 + .022 * math.cos(a), 1.255 - k * .003, .957 + .02 * math.sin(a))], [.009, .002], Mat('#2f7d24', .4), 5)
    # ---------- floor, sills ----------
    rbox(m, (0, .275, -.25), (1.18, .05, 1.9), .015, RUBBER if not far else TRIM, seg=1)
    rbox(m, (0, .31, .74), (.72, .06, .36), .02, RUBBER if not far else TRIM, (-.25, 0, 0), seg=1)
    for sx in (-1, 1):
        rbox(m, (sx * .575, .285, .24), (.07, .09, .84), .028, black, seg=1)
        if not far:
            rbox(m, (sx * .612, .30, .24), (.012, .022, .80), .005, yel, seg=1)
            tube(m, [(sx * .54, .31, .68), (sx * .535, .58, .78), (sx * .52, .76, .86)], .022, black, 5)
    for sx in (-1, 1):   # the driver's foot boards, a step below the floor
        rbox(m, (sx * .19, .075, .68), (.17, .025, .24), .01, RUBBER if not far else TRIM, seg=1)
        if not far:
            tube(m, [(sx * .27, .08, .60), (sx * .30, .29, .52)], .012, black, 5)
            tube(m, [(sx * .27, .08, .77), (sx * .30, .36, .72)], .012, black, 5)
    # ---------- rear body ----------
    tub = Shell([(.23, -.10, -1.215, .59, .03, .16), (.34, -.10, -1.265, .635, .03, .19), (.62, -.10, -1.28, .65, .03, .20), (.86, -.10, -1.265, .645, .03, .19),
                 (.96, -.10, -1.235, .625, .03, .17), (.99, -.10, -1.21, .605, .03, .15)], bowr=.03, ref=.6)
    s1 = float(tub.cum[3])
    wz, wy, wr = -.72, .235, .295
    arch = [tub.side(z, y) for z, y in arc(wz, wy, wr, -.35, math.pi + .35, 6 if far else 14)]
    door = rpoly([tub.side(-.06, .52), tub.side(-.06, 1.1), tub.side(-.74, 1.1), tub.side(-.64, .52)], .10)
    cuts = [(arch, None, 0), (door, None, 0)]
    tub.build(m, black, cuts, ds=ds, dy=.065 * K, s1=s1, y1=.50)
    tub.build(m, yel, cuts, ds=ds, dy=.065 * K, s1=s1, y0=.50)
    # closing strip behind the driver, each side of the doorway
    if not far:
        tub.line(m, [(0, .50), (tub.side(-.69, .50)[0], .50)], CHROME, w=.016, off=.004)
        tub.line(m, [(0, .44), (tub.side(-.44, .44)[0], .44)], yel, w=.022, off=.003)
        tub.seal(m, door, CHROME, r=.013, off=.004, closed=False)
        tub.seal(m, arch, black, r=.018, off=.004, closed=False)
        tub.line(m, [(0, .975), (tub.side(-.80, .975)[0], .975)], CHROME, w=.018, off=.004)
    for sx in (-1, 1) if not far else ():     # wheel wells
        fender(m, sx * .36, sx * .635, wz, wy, .285, -.25, math.pi + .25, MATTE, .008, 8 if far else 16, 0, False)
    # the painted back: slogan, engine louvres, lamps, plate, guard and mud flaps
    zb = float(tub.pos(0, .7)[2])
    quad(m, (0, .75, zb - .012), .80, .25, SIGN.but(r=.25), (0, math.pi, 0), 'slogan')
    if not far:
        rbox(m, (0, .75, zb - .002), (.84, .29, .012), .006, black, seg=1)
        for k in range(5): rbox(m, (0, .33 + k * .036, -1.275), (.46, .016, .018), .007, MATTE, seg=1)
        plate(m, (0, .545, -1.297), .34, .085, 'pl_auto', (0, math.pi, 0))
        tube(m, [(-.60, .30, -1.17), (-.52, .27, -1.31), (.52, .27, -1.31), (.60, .30, -1.17)], .022, CHROME, 8)
        tube(m, [(.30, .22, -.95), (.30, .215, -1.24), (.30, .22, -1.33)], .024, DARKSTEEL, 8)
        disc(m, (.30, .22, -1.331), (0, 0, -1), .017, MATTE, 8)
    for sx in (-1, 1):
        x = sx * .52
        z = float(tub.pos(*tub.rear(.44, .74))[2])
        if far: rbox(m, (x, .74, z - .005), (.08, .18, .03), .01, TAIL, seg=1); continue
        rbox(m, (x, .745, z - .006), (.095, .20, .035), .016, TRIM, (0, -sx * .35, 0))
        rbox(m, (x, .765, z - .022), (.07, .095, .03), .022, TAIL, (0, -sx * .35, 0))
        rbox(m, (x, .685, z - .022), (.07, .05, .03), .016, INDL if sx > 0 else INDR, (0, -sx * .35, 0))
        rbox(m, (sx * .52, .215, -1.0), (.18, .19, .012), .005, MATTE, seg=1)
        disc(m, (sx * .52, .19, -1.009), (0, 0, -1), .022, REFL, 10)
    # ---------- canvas hood ----------
    def hood_section(z, n=8):
        # half cross-section from the eaves to the crown, as (x, y)
        t = np.clip((z + 1.27) / 2.17, 0, 1)
        crown = np.interp(z, [-1.27, -1.15, -.9, -.2, .6, .9], [1.52, 1.66, 1.735, 1.76, 1.73, 1.68])
        w = np.interp(z, [-1.27, -1.0, .2, .9], [.60, .655, .65, .575])
        eave = np.interp(z, [-1.27, -.8, .9], [1.40, 1.52, 1.575])
        h = crown - eave
        return [(w * math.cos(a) ** .42 if a < math.pi / 2 - 1e-6 else 0, eave + h * math.sin(a) ** .8) for a in np.linspace(0, math.pi / 2, n)]
    nz = 7 if far else 22; na = 5 if far else 9
    zs = np.linspace(-1.27, .90, nz)
    half = np.array([[[x, y, z] for x, y in hood_section(z, na)] for z in zs])
    full = np.concatenate([half, half[:, ::-1][:, 1:] * [-1, 1, 1]], 1)
    grid(m, full, CANVAS, crease=55)
    # front lip, eaves binding and the ribs that show through the cloth
    if not far:
        for sx in (-1, 1): tube(m, [(sx * hood_section(z)[0][0], hood_section(z)[0][1], z) for z in np.linspace(-1.27, .90, 14)], .017, TRIM, 6)
        for z in (-.86, -.24, .38):
            pts = [(x, y + .004, z) for x, y in hood_section(z, 9)]
            tube(m, [(x, y, z) for x, y, z in pts] + [(-x, y, z) for x, y, z in pts[::-1][1:]], .012, CANVAS.but(c='#17181b'), 5)
        for dz in (-.035, .035):
            for z in (-.86, -.24, .38):
                tube(m, [(x, y + .009, z + dz) for x, y in hood_section(z + dz, 9)] + [(-x, y + .009, z + dz) for x, y in hood_section(z + dz, 9)[::-1][1:]], .0022, CANVAS.but(c='#6d6a5c'), 3, caps=False)
    tube(m, [(x, y, .90) for x, y in hood_section(.90, na)] + [(-x, y, .90) for x, y in hood_section(.90, na)[::-1][1:]], .02, yel, 5 if not far else 3)
    # the back of the hood comes down to the body, with a small window
    back = hood_section(-1.27, na)
    def bp(s, y):
        s = np.asarray(s, float); y = np.asarray(y, float)
        ww = np.interp(y, [.98, 1.12, 1.28, 1.40], [.60, .615, .615, .60]); zz = np.interp(y, [.98, 1.12, 1.28, 1.40], [-1.205, -1.245, -1.268, -1.27])
        x = s * ww
        return np.stack([x, y, zz - .02 * (1 - s * s)], -1)
    win = rpoly([(-.52, 1.12), (.52, 1.12), (.52, 1.31), (-.52, 1.31)], .06)
    panel(m, bp, lines(-1, 1, .16 * K), lines(.98, 1.40, .07 * K), CANVAS, [(win, CLEAR, .004)] if not far else [], flip=True)
    if not far:
        tube(m, [tuple(bp(x, y) + [0, 0, -.006]) for x, y in win], .013, TRIM, 5, closed=True)
    # upper closing strip of the back, and the arch of cloth above it
    rows = [[[x, 1.40, -1.27 - .02 * (1 - (x / .60) ** 2)] for x in np.linspace(.60, -.60, 2 * na - 1)],
            [[x, y, -1.27] for x, y in back] + [[-x, y, -1.27] for x, y in back[::-1][1:]]]
    grid(m, np.array(rows), CANVAS, flip=False, crease=40)
    # rear quarter curtains, and rolled-up flaps by the doorway
    for sx in (-1, 1):
        def q(z, y, sx=sx):
            z = np.asarray(z, float); y = np.asarray(y, float)
            x = np.interp(y, [.97, 1.2, 1.53], [.608, .645, .65])
            return np.stack([np.full_like(y, 1) * x * sx, y, z], -1)
        shape = [(-1.25, .975), (-.80, .975), (-.72, 1.52), (-1.25, 1.44)]
        P = np.array([[q(shape[0][0] + (shape[1][0] - shape[0][0]) * a, .975) * 1 for a in np.linspace(0, 1, 4)],
                      [q(-1.25 + (.50) * a, 1.21) for a in np.linspace(0, 1, 4)],
                      [q(-1.25 + .53 * a, 1.44 + .08 * a) for a in np.linspace(0, 1, 4)]])
        grid(m, P, CANVAS, flip=sx > 0)
        if not far:
            tube(m, [(sx * .612, .98, -.80), (sx * .652, 1.25, -.755), (sx * .655, 1.53, -.72)], .016, TRIM, 6)
            tube(m, [(sx * .65, 1.50, -.70), (sx * .65, 1.525, .60)], .03, CANVAS.but(c='#2b2c31'), 7)
            for z in (-.45, .05, .45): tube(m, [(sx * .655, 1.475, z), (sx * .655, 1.555, z)], .034, Mat('#77736a', .8), 6, caps=False, crease=80)
            disc(m, (sx * .66, 1.17, -1.03), (sx, 0, 0), .001, TRIM)
        # hood posts
        tube(m, [(sx * .615, .96, -.76), (sx * .635, 1.54, -.72)], .017, black, 5 if not far else 3)
        tube(m, [(sx * .59, .97, -1.18), (sx * .60, 1.42, -1.23)], .016, black, 4 if not far else 3)
    # roof luggage rail
    if not far:
        grey = STEEL.but(r=.45)
        tube(m, [(-.42, 1.795, -.88), (.42, 1.795, -.88), (.42, 1.80, -.02), (-.42, 1.80, -.02)], .012, grey, 6, closed=True, crease=80)
        for z in (-.59, -.31): tube(m, [(-.42, 1.795, z), (.42, 1.795, z)], .007, grey, 4)
        for x in (-.38, .38):
            for z in (-.84, -.45, -.06): tube(m, [(x, 1.70, z), (x, 1.795, z)], .008, grey, 4)
    # ---------- inside ----------
    rbox(m, (0, .58, -.70), (1.06, .13, .36), .055, REDSEAT, seg=1 if far else 2)
    rbox(m, (0, .87, -.93), (1.08, .46, .11), .05, REDSEAT, (-.10, 0, 0), seg=1 if far else 2)
    rbox(m, (0, .40, -.74), (1.0, .24, .30), .02, SEATB, seg=1)
    rbox(m, (0, .50, .19), (.40, .12, .36), .055, SEATB, seg=1 if far else 2)
    rbox(m, (0, .38, .16), (.28, .16, .26), .02, DARKSTEEL, seg=1)
    rbox(m, (0, .76, -.07), (.44, .30, .08), .035, SEATB, (-.08, 0, 0), seg=1)
    if not far:
        for i in range(-3, 4): tube(m, [(i * .14, .66, -.872), (i * .14, 1.07, -.918)], .003, Mat('#c9a04a', .6), 3, caps=False)
        # partition behind the driver: chrome rails
        for y in (.80, 1.06): tube(m, [(-.60, y, -.11), (.60, y, -.11)], .017, CHROME, 7)
        for x in (-.60, -.24, .24, .60): tube(m, [(x, .30, -.11), (x, 1.06, -.11)], .016, CHROME, 7)
        rbox(m, (0, .62, -.135), (1.16, .34, .025), .01, BLACKP, seg=1)
        for sx in (-1, 1): tube(m, [(sx * .615, .52, -.08), (sx * .64, .98, -.12), (sx * .635, 1.52, -.16)], .015, CHROME, 7)
        # scuttle behind the apron, fare meter, fuel knob
        rbox(m, (0, .955, .82), (.98, .10, .16), .035, DASH)
        rbox(m, (.31, 1.065, .80), (.17, .115, .09), .025, BLACKP)
        quad(m, (.31, 1.065, .752), .145, .092, DIAL.but(uv='meter'), (.0, math.pi, 0), 'meter')
        tube(m, [(.31, .99, .82), (.31, 1.02, .81)], .02, CHROME, 8)
        disc(m, (-.28, .955, .736), (0, 0, -1), .03, CHROME, 10, dome=.015)
    # handlebar: turns with the driver's hands
    steer = [tube, ]
    bar = TRIM.but(i=5); chrome5 = CHROME.but(i=5)
    tube(m, [(0, .72, .80), (0, .93, .64), (0, 1.015, .545)], .026, DARKSTEEL.but(i=5), 7 if not far else 3)
    tube(m, [(-.20, 1.02, .50), (-.10, 1.025, .545), (0, 1.02, .555), (.10, 1.025, .545), (.20, 1.02, .50)], .015, chrome5, 7 if not far else 3)
    if not far:
        for sx in (-1, 1):
            tube(m, [(sx * .145, 1.021, .528), (sx * .255, 1.02, .487)], .023, bar, 8)
            tube(m, [(sx * .15, 1.035, .575), (sx * .255, 1.03, .535)], .006, CHROME.but(i=5), 4)
        rbox(m, (0, 1.045, .56), (.12, .07, .075), .028, BLACKP.but(i=5))
        tube(m, [(.05, .33, .62), (.06, .45, .66)], .012, DARKSTEEL, 5)
        rbox(m, (.06, .46, .67), (.07, .02, .05), .008, MATTE, seg=1)
        rbox(m, (-.10, .35, .68), (.09, .02, .12), .008, MATTE, (-.3, 0, 0), seg=1)
        # underneath: engine, exhaust can, axle
        rbox(m, (0, .22, -1.0), (.5, .2, .3), .06, DARKSTEEL)
        for k in range(5): rbox(m, (-.17, .155 + k * .03, -1.0), (.16, .012, .26), .005, STEEL, seg=1)
    tube(m, [(-.5, .235, -.72), (.5, .235, -.72)], .035, DARKSTEEL, 6 if not far else 3)
    # ---------- front fork and mudguard: turn with the front wheel ----------
    f = len(m.parts)
    fender(m, -.085, .085, .98, .23, .262, .45, math.pi * .93, BLACKP.but(i=7), .018, 6 if far else 16, .02, not far)
    for sx in (-1, 1):
        tube(m, [(sx * .085, .23, .98), (sx * .085, .40, .935), (sx * .07, .56, .90)], .022, DARKSTEEL.but(i=7), 6 if not far else 3)
        if not far: tube(m, [(sx * .085, .29, .965), (sx * .085, .45, .925)], .034, CHROME.but(i=7), 8, crease=40)
    wheels = [(0, .23, .98, .23, 1), (.52, .23, -.72, .23, 0), (-.52, .23, -.72, .23, 0)]
    wheel = car_wheel(.23, .11, cap=CHROME, rim=Mat('#c9c6bd', .35, .5), seg=20, lugs=3, far=far)
    return dict(body=m, wheels=wheels, wheel=wheel, hubs=[0, 0, 0], shadow=(1.62, 2.95, 0.),
                pivot=dict(wheel=(0, 1.02, .52), fork=(0, .23, .98), forkaxis=(0, 1, 0)))
