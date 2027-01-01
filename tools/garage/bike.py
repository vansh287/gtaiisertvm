# Dhakdhak 151: a commuter motorbike with spoked wheels, finned engine and a long seat.
import math
import numpy as np
from lib import *

AXLE_F, AXLE_R, NECK = np.array((0, .31, .68)), np.array((0, .31, -.62)), np.array((0, .97, .42))
STEER = NECK - AXLE_F
CHAINM = Mat('#55585c', .45, .8)

def build(far=False):
    m = Model(); paint = PAINT; s3 = 3 if far else 8
    up = STEER / np.linalg.norm(STEER)
    on = lambda t: AXLE_F + STEER * t
    # ---------- front end (turns with the handlebar) ----------
    F = lambda mat: mat.but(i=7)
    for sx in (-1, 1):
        x = np.array((sx * .095, 0, 0))
        tube(m, [AXLE_F + x, on(.48) + x], .030, F(ALU), s3)
        tube(m, [on(.46) + x, on(1.0) + x], .021, F(CHROME), s3)
        tube(m, [on(.72) + x, on(1.0) + x], .033, F(BLACKP), s3)
        if not far:
            tube(m, [on(.48) + x, on(.52) + x], .036, F(TRIM), 8)
            rbox(m, AXLE_F + x, (.045, .07, .07), .018, F(ALU), seg=1)
    for t in (.74, .99): rbox(m, on(t), (.25, .045, .07), .018, F(BLACKP if t < .9 else ALU), (-math.atan2(-STEER[2], STEER[1]), 0, 0), seg=1)
    fender(m, -.066, .066, AXLE_F[2], AXLE_F[1], .335, .62, math.pi * .93, F(paint), .014, 8 if far else 18, .022, not far)
    # handlebar, grips, levers, mirrors
    tube(m, [(-.25, 1.065, .305), (-.14, 1.07, .345), (0, 1.035, .405), (.14, 1.07, .345), (.25, 1.065, .305)], .014, F(CHROME), 3 if far else 7)
    for sx in (-1, 1):
        tube(m, [(sx * .225, 1.068, .312), (sx * .34, 1.062, .285)], .021, F(TRIM), 3 if far else 8)
        if far: continue
        rbox(m, (sx * .205, 1.07, .32), (.045, .045, .05), .012, F(BLACKP), seg=1)
        tube(m, [(sx * .21, 1.075, .35), (sx * .27, 1.07, .365), (sx * .33, 1.065, .33)], .007, F(ALU), 5)
        tube(m, [(sx * .19, 1.085, .33), (sx * .235, 1.18, .34), (sx * .30, 1.225, .33)], .006, F(CHROME), 5)
        rbox(m, (sx * .325, 1.235, .328), (.105, .062, .032), .022, F(BLACKP), (0, -sx * .25, 0))
        quad(m, (sx * .322, 1.235, .3105), .082, .045, F(CHROME.but(r=.04)), (0, math.pi - sx * .25, 0))
    # lamp in its cowl, clocks, blinkers
    loft(m, [(.43, .075, .87, 1.02, 3), (.50, .14, .83, 1.07, 3), (.575, .135, .84, 1.055, 2.4), (.605, .10, .865, 1.03, 2.0)], F(paint), 20, 7)
    lathe(m, [(.105, -.01), (.100, .034), (.090, .042)], F(CHROME), (0, .945, .605), (0, 0, 1), 20)
    lathe(m, [(.090, .042), (.065, .024), (.03, .015), (.001, .013)], F(HEAD), (0, .945, .605), (0, 0, 1), 20)
    disc(m, (0, .945, .620), (0, 0, 1), .018, F(Mat('#fff6d8', .2, 0, i=1)), 8, dome=.012)
    disc(m, (0, .945, .645), (0, 0, 1), .090, F(LENS), 20, dome=.022)
    if not far:
        rbox(m, (0, 1.085, .455), (.20, .045, .085), .02, F(BLACKP), (-.5, 0, 0))
        for sx in (-1, 1):
            lathe(m, [(.043, 0), (.046, .022), (.040, .03)], F(CHROME), (sx * .048, 1.098, .452), (0, .85, -.52), 16)
            disc(m, (sx * .048, 1.124, .436), (0, .85, -.52), .04, F(DIAL), 16)
        plate(m, (0, .775, .70), .17, .065, 'pl_bike', (-.25, 0, 0), False)
        fr = len(m.parts)
    for sx in (-1, 1):
        tube(m, [(sx * .10, .90, .52), (sx * .185, .91, .535)], .009, F(TRIM), 4)
        lathe(m, [(.001, -.05), (.022, -.04), (.036, -.01), (.036, .012), (.001, .03)], F(INDL if sx > 0 else INDR), (sx * .195, .91, .535), (0, 0, 1), 12)
    # ---------- frame ----------
    K = BLACKP
    tube(m, [on(.92), (0, .87, .22), (0, .80, -.05), (0, .74, -.45), (0, .76, -.72)], .028, K, s3)
    tube(m, [on(.84), (0, .62, .34), (0, .34, .24), (0, .27, .06), (0, .30, -.16), (0, .46, -.17), (0, .78, -.06)], .024, K, s3)
    for sx in (-1, 1):
        tube(m, [(sx * .07, .46, -.15), (sx * .10, .70, -.34), (sx * .105, .755, -.74)], .016, K, s3)
        tube(m, [(sx * .085, .40, -.14), (sx * .095, .31, -.62)], [.032, .022], K, s3, squash=.7)
        # rear shock: damper inside a coil spring
        a, b = (sx * .135, .34, -.615), (sx * .12, .735, -.44)
        tube(m, [a, b], .016, CHROME, 3 if far else 8)
        spring(m, (sx * .134, .42, -.58), (sx * .122, .70, -.455), .031, 9, .008, CHROME)
        tube(m, [(sx * .126, .64, -.482), b], .036, BLACKP, 3 if far else 10)
    # ---------- engine ----------
    for sx in (-1, 1):
        lathe(m, [(.125, 0), (.12, .045), (.10, .066), (.05, .074), (.001, .076)], ALU, (sx * .055, .355, .035), (sx, 0, 0), 22)
        if not far:
            for i in range(5):
                a = i * 1.256 + .4; disc(m, (sx * .122, .355 + .098 * math.sin(a), .035 + .098 * math.cos(a)), (sx, 0, 0), .010, STEEL, 7, dome=.008)
            disc(m, (sx * .131, .355, .035), (sx, 0, 0), .035, CHROME, 14, dome=.012)
    rbox(m, (0, .37, -.02), (.13, .19, .30), .07, ALU)
    ax = np.array((0, .96, .28))
    for k in range(1 if far else 9):
        p = np.array((0, .465, .085)) + ax * (k * .022)
        rbox(m, p, (.215 - .004 * abs(k - 4), .0095 if not far else .19, .19 - .004 * abs(k - 3)), .004, ALU.but(r=.45), (.28, 0, 0), seg=1)
    lathe(m, [(.055, .02), (.055, .235)], DARKSTEEL, (0, .45, .08), ax, 12)
    rbox(m, (0, .665, .143), (.17, .075, .15), .03, DARKSTEEL, (.28, 0, 0))
    if not far:
        tube(m, [(0, .68, .20), (-.02, .73, .27), (-.05, .70, .33)], .011, TRIM, 5)
        rbox(m, (0, .56, -.09), (.12, .10, .11), .035, DARKSTEEL)
        tube(m, [(-.10, .40, -.07), (-.19, .50, -.17), (-.17, .56, -.20)], .012, STEEL, 6)    # kick starter
        tube(m, [(-.17, .56, -.20), (-.235, .56, -.20)], .016, TRIM, 7)
        tube(m, [(.11, .33, .03), (.16, .29, .18), (.20, .29, .20)], .011, STEEL, 6)          # gear lever
    # exhaust on the right: header sweeping down and back into the silencer
    tube(m, spline([(-.03, .62, .21), (-.08, .56, .29), (-.11, .38, .29), (-.13, .24, .15), (-.14, .25, -.12), (-.155, .29, -.32)], .06 if not far else .2), .023, CHROME, s3)
    lathe(m, [(.001, -.44), (.043, -.43), (.056, -.36), (.052, .2), (.03, .30), (.023, .34)], CHROME, (-.17, .36, -.62), (0, -.19, 1), 16)
    if not far:
        lathe(m, [(.044, -.455), (.05, -.43), (.045, -.42)], DARKSTEEL, (-.17, .36, -.62), (0, -.19, 1), 16)
        disc(m, (-.17, .444, -1.06), (0, .19, -1), .03, MATTE, 10)
        rbox(m, (-.228, .375, -.62), (.012, .055, .42), .006, DARKSTEEL, (.19, 0, 0), seg=1)  # heat shield
    # ---------- tank, panels, seat, tail ----------
    loft(m, [(-.08, .075, .79, .865, 2.6), (.01, .112, .755, .925, 2.6), (.13, .175, .755, 1.005, 2.5), (.25, .182, .78, 1.025, 2.5), (.335, .135, .82, 1.005, 2.6), (.385, .06, .86, .96, 2.4)], paint, 22, 14)
    loft(m, [(-.72, .055, .765, .815, 2.6), (-.62, .095, .75, .845, 3), (-.35, .11, .745, .83, 3.4), (-.14, .105, .752, .825, 3), (-.03, .08, .775, .862, 2.4)], Mat('#17171a', .55, 0, uv='cloth'), 16, 12)
    if not far:
        lathe(m, [(.046, 0), (.044, .012), (.03, .018), (.001, .019)], CHROME, (0, 1.017, .19), (0, 1, 0), 18)
        disc(m, (0, 1.036, .19), (0, 1, 0), .012, DARKSTEEL, 8)
        for sx in (-1, 1):
            rbox(m, (sx * .176, .875, .17), (.012, .085, .17), .005, MATTE, (.06, sx * .10, 0), seg=1)   # knee pad
            quad(m, (sx * .1845, .935, .215), .215, .054, SIGN.but(r=.25), (0, sx * (math.pi / 2 + .12), 0), 'dhak')
        for k in range(9): tube(m, [(-.105, .826, -.56 + k * .055), (.105, .826, -.56 + k * .055)], .0045, Mat('#2c2c31', .5), 4)
    for sx in (-1, 1):
        extrude(m, [(-.06, .74), (-.44, .74), (-.36, .56), (-.15, .48)], sx * .075 - .014, sx * .075 + .014, paint, .012)
        if not far: extrude(m, [(-.12, .69), (-.34, .70), (-.30, .61), (-.17, .57)], sx * .090 - .003, sx * .090 + .003, BLACKP, .004)
    loft(m, [(-.93, .045, .745, .775, 3), (-.84, .08, .715, .805, 3), (-.66, .115, .70, .80, 3), (-.48, .105, .70, .775, 3), (-.40, .08, .72, .76, 3)], paint, 18, 10)
    rbox(m, (0, .752, -.935), (.115, .06, .045), .02, TAIL)
    fender(m, -.07, .07, AXLE_R[2], AXLE_R[1], .345, math.pi * .40, math.pi * .80, BLACKP, .012, 6 if far else 14, .02, not far)
    for sx in (-1, 1):
        tube(m, [(sx * .06, .70, -.90), (sx * .16, .695, -.915)], .008, TRIM, 4)
        lathe(m, [(.001, -.028), (.02, -.02), (.028, .005), (.001, .028)], INDL if sx > 0 else INDR, (sx * .175, .695, -.915), (0, 0, 1), 10)
    if not far:
        plate(m, (0, .615, -.985), .17, .08, 'pl_bike', (.22, math.pi, 0))
        tube(m, [(0, .73, -.90), (0, .665, -.965), (0, .57, -.985)], .01, BLACKP, 5)
        disc(m, (0, .545, -.995), (0, .22, -1), .02, REFL, 10)
        tube(m, [(-.11, .81, -.44), (-.135, .845, -.66), (-.10, .855, -.88), (0, .86, -.94), (.10, .855, -.88), (.135, .845, -.66), (.11, .81, -.44)], .012, CHROME, 7)
        # chain, guard, pegs, stand, a helmet hung where it always is
        for y0, y1 in ((.415, .375), (.255, .245)):
            tube(m, [(.075, y0, -.02), (.075, y1, -.60)], .009, CHAINM, 4)
        extrude(m, [(-.08, .44), (-.55, .40), (-.70, .33), (-.70, .40), (-.55, .44), (-.08, .475)], .082, .118, BLACKP, .008)
        for sx in (-1, 1):
            tube(m, [(sx * .09, .30, .18), (sx * .165, .295, .18)], .012, STEEL, 6)
            tube(m, [(sx * .125, .295, .18), (sx * .225, .295, .18)], .022, RUBBER, 8)
            tube(m, [(sx * .10, .42, -.40), (sx * .20, .42, -.41)], .014, RUBBER, 7)
            tube(m, [(sx * .095, .40, -.16), (sx * .10, .42, -.40)], .009, K, 5)
        tube(m, [(.08, .29, -.12), (.19, .11, -.24), (.23, .09, -.30)], .012, DARKSTEEL, 6)
        c = (.19, .63, -.74)
        lathe(m, [(.10, -.10), (.12, -.07), (.128, -.005), (.115, .06), (.07, .11), (.001, .125)], Mat('#e8b21c', .22, .2), c, (.25, .95, -.15), 20)
        lathe(m, [(.126, -.052), (.1295, .012)], Mat('#1a232a', .05, .6), c, (.25, .95, -.15), 10, a0=-.9, a1=.9)
        tube(m, [(.12, .74, -.70), (.18, .745, -.73), c], .006, TRIM, 4)
    wheel = spoke_wheel(.31, .044, rimw=.03, spokes=28, seg=36, hub=.036, hubw=.085, drum=.075, far=far)
    rear = spoke_wheel(.31, .052, rimw=.034, spokes=28, seg=36, hub=.04, hubw=.105, drum=.085, sprocket=.085, far=far)
    wheels = [(0, .31, .68, .31, 1), (0, .31, -.62, .31, 0)]
    return dict(body=m, wheels=wheels, wheel=wheel, wheel2=rear, shadow=(.72, 2.25, 0.),
                pivot=dict(fork=tuple(float(v) for v in NECK), forkaxis=tuple(float(v) for v in STEER)))

