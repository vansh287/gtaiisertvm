# The open jeep: flat bonnet, slotted grille, flat wings, folding windscreen, canvas top on hoops, spare wheel behind.
import math
import numpy as np
from lib import *

CANVAS_G = CANVAS.but(c='#5a5f45')
OLIVE = Mat('#9a9776', .7, 0, uv='canvas')

def build(far=False):
    m = Model(); paint = PAINT; g = 1 if far else 2; n = 3 if far else 8
    def bx(c, size, mat=paint, r=.03, ro=(0, 0, 0), top=1.): rbox(m, c, size, r, mat, ro, seg=1, top=top)
    def both(f):
        for sx in (-1, 1): f(sx)
    # ---------- bonnet and front ----------
    loft(m, [(.52, .49, .70, 1.17, 8), (1.0, .47, .72, 1.13, 8), (1.50, .43, .74, 1.07, 7), (1.68, .40, .76, 1.02, 7)], paint, 24, 8, crease=40)
    extrude(m, [(-.43, .56), (.43, .56), (.44, 1.00), (.38, 1.05), (-.38, 1.05), (-.44, 1.00)], 1.66, 1.74, paint, .018, axis=2)
    if not far:
        for k in range(-3, 4):
            bx((k * .058, .80, 1.742), (.028, .34, .012), MATTE, .01)
        tube(m, [(0, 1.135, 1.1), (0, 1.185, 1.0)], .01, CHROME, 5)
        for sx in (-1, 1):
            tube(m, [(sx * .452, 1.09, .56), (sx * .415, 1.035, 1.62)], .006, SEAL, 4)
            rbox(m, (sx * .45, 1.06, 1.25), (.03, .07, .10), .012, DARKSTEEL, seg=1)        # bonnet catch
    for sx in (-1, 1):
        x = sx * .335
        if far: disc(m, (x, .84, 1.745), (0, 0, 1), .085, HEAD, 8); continue
        lathe(m, [(.108, -.005), (.102, .03), (.086, .036)], CHROME, (x, .84, 1.74), (0, 0, 1), 18)
        lathe(m, [(.086, .036), (.06, .016), (.001, .008)], HEAD, (x, .84, 1.74), (0, 0, 1), 18)
        disc(m, (x, .84, 1.762), (0, 0, 1), .017, Mat('#fff6d8', .2, 0, i=1), 8, dome=.012)
        disc(m, (x, .84, 1.776), (0, 0, 1), .086, LENS, 18, dome=.02)
    # ---------- wings: flat tops with turned-down ends ----------
    for sx in (-1, 1):
        x0, x1 = sx * .44, sx * .88
        def strip(pts, wx0=x0, wx1=x1):
            for a, b in zip(pts, pts[1:]):
                dz, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dz, dy)
                bx(((wx0 + wx1) / 2, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2), (abs(wx1 - wx0), .038, L + .03), paint, .014, (-math.atan2(dy, dz), 0, 0))
        strip([(.66, .62), (.84, .88), (1.56, .90), (1.76, .74)])
        strip([(-1.52, .74), (-1.33, .89), (-.77, .89), (-.58, .62)], sx * .70, sx * .90)
        rbox(m, (sx * .60, .70, 1.15), (.30, .36, .9), .02, MATTE, seg=1)
        # blinker on the wing, side lamp
        if not far:
            bx((sx * .72, .945, 1.50), (.10, .06, .07), INDL if sx > 0 else INDR, .025)
            disc(m, (sx * .885, .87, 1.34), (sx, 0, 0), .025, INDL if sx > 0 else INDR, 8, dome=.012)
    # ---------- the tub: sides with a scooped doorway ----------
    def side(sx):
        x0, x1 = (.72, .80) if sx > 0 else (-.80, -.72)
        extrude(m, [(.30, .55), (.60, .55), (.60, 1.15), (.44, 1.17), (.34, 1.02)], x0, x1, paint, .016)
        extrude(m, [(-.42, .55), (.30, .55), (.30, .74), (-.42, .74)], x0, x1, paint, .016)
        extrude(m, [(-.74, .55), (-.42, .55), (-.42, .95), (-.52, 1.15), (-.74, 1.17)], x0, x1, paint, .016)
        # behind the rear wheel arch
        extrude(m, [(-1.86, .62), (-1.50, .62), (-1.35, .94), (-1.35, 1.17), (-1.86, 1.17)], x0, x1, paint, .016)
        extrude(m, [(-1.35, .93), (-.74, .93), (-.74, 1.17), (-1.35, 1.17)], x0, x1, paint, .016)
        if not far:
            tube(m, [(sx * .775, 1.185, -1.84), (sx * .775, 1.185, -.56), (sx * .775, .99, -.43), (sx * .775, .755, -.34), (sx * .775, .755, .24), (sx * .775, 1.04, .35), (sx * .775, 1.185, .46), (sx * .775, 1.17, .60)], .022, BLACKP, 6, crease=70)
            bx((sx * .80, .45, -.06), (.20, .035, .82), DARKSTEEL, .012)
            for z in (-.36, .24): tube(m, [(sx * .72, .55, z), (sx * .84, .455, z)], .014, DARKSTEEL, 5)
            for k in range(6): tube(m, [(sx * .73, .47, -.39 + k * .13), (sx * .885, .47, -.39 + k * .13)], .006, STEEL, 4)
            quad(m, (sx * .802, .88, -1.60), .34, .128, SIGN.but(r=.35), (0, sx * math.pi / 2, 0), 'decal')
    both(side)
    bx((0, .54, -.62), (1.52, .07, 2.50), DARKSTEEL, .02)
    bx((0, .56, .02), (1.44, .05, 1.20), RUBBER if not far else TRIM, .015)
    # cowl and firewall
    bx((0, 1.02, .54), (1.58, .30, .13), paint, .04)
    bx((0, .72, .56), (1.50, .40, .07), paint, .02)
    # tailgate, spare wheel, jerry can, lamps
    bx((0, .89, -1.86), (1.58, .58, .07), paint, .025)
    if not far:
        for y in (.72, .89, 1.06): bx((0, y, -1.898), (1.36, .03, .012), paint, .008)
        bx((-.48, .93, -1.99), (.26, .38, .14), Mat('#8a1c14', .35, .2), .045)
        tube(m, [(-.58, 1.13, -1.99), (-.38, 1.13, -1.99)], .015, DARKSTEEL, 6)
        for sx in (-1, 1): tube(m, [(-.48 + sx * .1, .76, -1.92), (-.48 - sx * .1, 1.10, -2.065)], .006, BLACKP, 4)
        plate(m, (-.48, .70, -1.90), .36, .09, 'pl_jeep', (0, math.pi, 0))
        tube(m, [(-.55, .36, -1.5), (-.55, .36, -1.98)], .035, DARKSTEEL, 8); disc(m, (-.55, .36, -1.982), (0, 0, -1), .024, MATTE, 8)
    for sx in (-1, 1):
        bx((sx * .68, .86, -1.90), (.11, .18, .05), TRIM, .02)
        bx((sx * .68, .89, -1.925), (.075, .08, .03), TAIL, .025); bx((sx * .68, .81, -1.925), (.075, .055, .03), INDL if sx > 0 else INDR, .02)
        bx((sx * .58, .40, -1.70), (.24, .32, .02), MATTE, .005)
    # ---------- steel bumpers ----------
    bx((0, .50, 1.86), (1.66, .16, .10), DARKSTEEL, .03); bx((0, .50, -1.98), (1.66, .13, .10), DARKSTEEL, .03)
    if not far:
        for sx in (-1, 1):
            tube(m, [(sx * .40, .50, 1.92), (sx * .42, .66, 1.94), (sx * .42, .80, 1.90)], .022, CHROME, 7)
            tube(m, [(sx * .55, .44, 1.91), (sx * .55, .41, 1.96), (sx * .55, .47, 1.975)], .016, Mat('#b3221c', .4, .3), 6)
        tube(m, [(-.42, .80, 1.90), (.42, .80, 1.90)], .022, CHROME, 7)
        plate(m, (0, .50, 1.918), .42, .105, 'pl_jeep')
    # ---------- windscreen frame with two panes, mirrors, wipers ----------
    zw = lambda y: .53 - (y - 1.17) * .18
    for x in (-.76, 0, .76): tube(m, [(x, 1.15, zw(1.15)), (x, 1.76, zw(1.76))], .026 if x else .017, paint, 4 if far else 7)
    for y in (1.17, 1.76): tube(m, [(-.76, y, zw(y)), (.76, y, zw(y))], .026, paint, 4 if far else 7)
    for a, b in ((-.74, -.015), (.015, .74)):
        P = np.array([[[x, y, zw(y)] for x in np.linspace(a, b, 3)] for y in (1.19, 1.74)])
        grid(m, P, CLEAR, group='glass')
    if not far:
        quad(m, (0, 1.80, zw(1.76) + .015), .50, .048, SIGN.but(r=.35), (-.18, 0, 0), 'guard')
        for x in (-.40, .36):
            tube(m, [(x, 1.19, zw(1.19) + .03), (x + .18, 1.46, zw(1.46) + .025)], .006, TRIM, 4); tube(m, [(x + .10, 1.38, zw(1.38) + .022), (x + .22, 1.55, zw(1.55) + .022)], .01, MATTE, 4)
        for sx in (-1, 1):
            tube(m, [(sx * .77, 1.32, zw(1.32)), (sx * .92, 1.36, .54), (sx * .94, 1.44, .54)], .012, BLACKP, 5)
            bx((sx * .945, 1.50, .54), (.11, .15, .055), BLACKP, .045)
            quad(m, (sx * .944, 1.50, .508), .085, .12, CHROME.but(r=.04), (0, math.pi, 0))
    # ---------- hoops and canvas top ----------
    hoop = lambda z, r=.022: tube(m, [(-.755, 1.16, z), (-.755, 1.90, z), (-.70, 2.04, z), (.70, 2.04, z), (.755, 1.90, z), (.755, 1.16, z)], r, BLACKP, 4 if far else 7, crease=70)
    hoop(-.52); hoop(-1.80)
    for sx in (-1, 1):
        tube(m, [(sx * .74, 1.76, zw(1.76)), (sx * .74, 2.03, .12), (sx * .72, 2.05, -.52)], .018, BLACKP, 4 if far else 6)
        if not far: tube(m, [(sx * .755, 1.95, -.52), (sx * .755, 1.95, -1.80)], .016, BLACKP, 5)
    def roof(z):
        return [(-.80, 1.94, z), (-.76, 2.04, z), (-.62, 2.085, z), (-.3, 2.11, z), (0, 2.12, z), (.3, 2.11, z), (.62, 2.085, z), (.76, 2.04, z), (.80, 1.94, z)]
    zs = [-1.86, -1.55, -1.2, -.85, -.55, -.2, .16]
    P = np.array([[(x, y - (.012 if i % 2 else 0), z) for x, y, z in roof(z)] for i, z in enumerate(zs)])
    grid(m, P, CANVAS_G, flip=True, crease=50)
    if not far:
        tube(m, roof(.16), .017, CANVAS_G.but(c='#3c402e'), 6); tube(m, roof(-1.86), .017, CANVAS_G.but(c='#3c402e'), 6)
        # rolled side curtain above each doorway, and the rear curtain rolled up
        for sx in (-1, 1): tube(m, [(sx * .79, 1.93, .05), (sx * .79, 1.93, -1.82)], .035, CANVAS_G, 8)
        tube(m, [(-.76, 1.94, -1.86), (.76, 1.94, -1.86)], .045, CANVAS_G, 8)
        for x in (-.4, .4): tube(m, [(x, 1.89, -1.86), (x, 1.99, -1.86)], .052, TRIM, 7, caps=False)
        # ---------- inside ----------
        for sx in (-1, 1): seat(m, sx * .36, .775, -.17, SEATB, OLIVE, .50, False, .50, -.10)
        for sx in (-1, 1):
            bx((sx * .36, .65, -.19), (.40, .14, .36), DARKSTEEL, .02)
            bx((sx * .52, .76, -1.25), (.34, .11, 1.0), OLIVE, .045); bx((sx * .52, .66, -1.25), (.32, .10, 1.0), DARKSTEEL, .015)
            bx((sx * .69, 1.04, -1.25), (.08, .26, 1.0), OLIVE, .035)
        bx((0, 1.035, .455), (1.46, .17, .06), paint, .02)
        bx((-.36, 1.06, .42), (.36, .11, .05), BLACKP, .025)
        for k, x in enumerate((-.04, .08, .34)):
            disc(m, (x, 1.04, .424), (0, 0, -1), .045, DIAL.but(i=6), 12); disc(m, (x, 1.04, .428), (0, 0, -1), .054, CHROME, 12)
        tube(m, [(.30, 1.02, .41), (.52, 1.02, .41)], .013, CHROME, 6)
        tube(m, [(.02, .58, .15), (.04, .86, .02)], .014, CHROME, 6); disc(m, (.04, .86, .02), (0, 1, 0), .032, TRIM, 10, dome=.03)
        tube(m, [(.13, .58, .08), (.15, .76, -.06)], .012, DARKSTEEL, 6); disc(m, (.15, .76, -.06), (0, 1, 0), .022, Mat('#b3221c', .4), 8, dome=.02)
        bx((0, .63, .20), (.26, .14, .62), DARKSTEEL, .05)
        steering_wheel(m, (-.36, 1.10, .36), .18)
    bx((0, .42, -.05), (.7, .14, 3.1), MATTE, .03)
    # the spare on the tailgate
    sp = car_wheel(.36, .21, cap=DARKSTEEL, rim=paint, seg=18, lugs=5, far=far)
    R = rot(0, math.pi / 2, 0)
    for gp, P_, N, UV, F, c, rme, al in sp.parts:
        m.parts.append([gp, P_ @ R.T + (.24, 1.0, -2.02), N @ R.T, UV, F, c.copy(), rme, al])
    wheels = [(.76, .38, 1.2, .38, 1), (-.76, .38, 1.2, .38, 1), (.76, .38, -1.05, .38, 0), (-.76, .38, -1.05, .38, 0)]
    return dict(body=m, wheels=wheels, wheel=car_wheel(.38, .24, cap=ALU, rim=Mat('#cfcab8', .4, .45), lugs=5, far=far), shadow=(2.15, 4.4, 0.),
                pivot=dict(wheel=(-.36, 1.10, .36)))
