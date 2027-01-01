# The roadster bicycle every campus runs on: lugged frame, rod brakes, carrier, stand, bell.
import math
import numpy as np
from lib import *

R = .34
BB = np.array((0, .33, .06))
REAR, FRONT = np.array((0, R, -.52)), np.array((0, R, .60))
SEATTOP, HEADTOP, HEADLOW = np.array((0, .82, -.19)), np.array((0, .91, .39)), np.array((0, .71, .455))
AXIS = HEADTOP - HEADLOW
CHAIN_M = Mat('#66686c', .45, .85)

def build(far=False):
    m = Model(); paint = PAINT; s = 3 if far else 9; K = BLACKP
    F = lambda mat: mat.but(i=7)
    def t(a, b, r, mat=paint, n=s): tube(m, [a, b], r, mat, n)
    # ---------- frame, with chrome-edged lugs ----------
    t(BB, SEATTOP, .017); t(SEATTOP, HEADTOP, .016); t(BB, HEADLOW, .019); t(HEADLOW, HEADTOP, .022)
    for sx in (-1, 1):
        x = np.array((sx * .045, 0, 0))
        t(BB + x * .5, REAR + x * 1.4, .010, paint, 3 if far else 7); t(SEATTOP + (0, -.05, 0), REAR + x * 1.4, .009, paint, 3 if far else 7)
    if not far:
        for a, b in ((SEATTOP, HEADTOP), (HEADTOP, SEATTOP), (BB, SEATTOP), (SEATTOP, BB), (BB, HEADLOW), (HEADLOW, BB)):
            d = (b - a) / np.linalg.norm(b - a)
            tube(m, [a, a + d * .055], .023, K, 9); tube(m, [a + d * .055, a + d * .063], .024, CHROME, 9)
        u = AXIS / np.linalg.norm(AXIS)
        for p in (HEADLOW, HEADTOP): lathe(m, [(.027, -.018), (.027, .018)], CHROME, tuple(p), u, 14)
        tube(m, [tuple(HEADLOW + u * .06 + (0, 0, .023)), tuple(HEADTOP - u * .06 + (0, 0, .023))], .008, Mat('#d8b23a', .3, .8), 6)  # head badge strip
    t(SEATTOP, SEATTOP + (0, .075, -.03), .012, CHROME)
    # saddle: a broad sprung leather seat
    loft(m, [(-.375, .085, .903, .945, 3), (-.33, .105, .90, .952, 3), (-.24, .075, .905, .95, 2.6), (-.14, .028, .912, .942, 2.4), (-.085, .018, .915, .94, 2.4)], Mat('#3a2418', .5, 0, uv='cloth'), 16, 8)
    if not far:
        for sx in (-1, 1):
            spring(m, (sx * .06, .85, -.34), (sx * .06, .902, -.34), .022, 4, .004, CHROME)
            tube(m, [(sx * .06, .85, -.34), (sx * .02, .875, -.23), (sx * .012, .905, -.10)], .005, CHROME, 5)
    # ---------- fork, handlebar, lamp, brakes: these turn ----------
    for sx in (-1, 1):
        x = np.array((sx * .045, 0, 0))
        tube(m, spline([HEADLOW + x * .8, HEADLOW + x + (0, -.17, .058), FRONT + x * 1.25 + (0, .09, -.022), FRONT + x * 1.25], .09), .011, F(paint), 3 if far else 7)
    rbox(m, HEADLOW + (0, -.012, .004), (.115, .03, .045), .012, F(paint), (-.3, 0, 0), seg=1)
    t(HEADTOP, (0, 1.055, .39), .012, F(CHROME))
    bar = [(-.27, 1.10, .515), (-.25, 1.108, .528), (-.22, 1.118, .54), (-.17, 1.12, .515), (-.12, 1.10, .43), (-.05, 1.06, .395), (0, 1.055, .39)]
    bar += [(-x, y, z) for x, y, z in bar[::-1][1:]]
    tube(m, spline(bar, .04 if not far else .2), .0115, F(CHROME), 3 if far else 7)
    for sx in (-1, 1):
        tube(m, [(sx * .205, 1.118, .537), (sx * .30, 1.092, .50)], .019, F(MATTE), 3 if far else 9)
        if far: continue
        tube(m, spline([(sx * .21, 1.11, .565), (sx * .25, 1.07, .562), (sx * .30, 1.06, .525)], .02), .006, F(CHROME), 5)     # brake lever
        tube(m, [(sx * .13, 1.085, .46), (sx * .075, .90, .455), (sx * .055, .70, .50), (sx * .05, .645, .525)], .0045, F(CHROME), 4)   # brake rod
        rbox(m, (sx * .038, .635, .55), (.018, .055, .022), .006, F(RUBBER), seg=1)
    if not far:
        lathe(m, [(.036, -.012), (.038, .004), (.028, .016), (.006, .021), (.001, .022)], F(CHROME), (-.085, 1.105, .415), (0, 1, 0), 16)   # bell
        lathe(m, [(.001, -.045), (.028, -.035), (.044, .01), (.048, .025)], F(CHROME), (0, .88, .495), (0, 0, 1), 16)
        disc(m, (0, .88, .52), (0, 0, 1), .045, F(LENS), 16, dome=.012); lathe(m, [(.04, 0), (.001, -.006)], F(HEAD), (0, .88, .513), (0, 0, 1), 14)
        t((0, .88, .45), (0, .86, .42), .008, F(CHROME))
    # mudguards over both wheels, their stays, and the front reflector
    fender(m, -.032, .032, FRONT[2], R, R + .022, .50, math.pi * .93, F(paint), .006, 8 if far else 20, .01, False)
    fender(m, -.032, .032, REAR[2], R, R + .022, math.pi * .16, math.pi * 1.04, paint, .006, 8 if far else 22, .01, False)
    if not far:
        for sx in (-1, 1):
            tube(m, [(sx * .04, R, FRONT[2]), (sx * .03, R + .36 * math.sin(2.75), FRONT[2] + .36 * math.cos(2.75))], .004, F(CHROME), 4)
            tube(m, [(sx * .055, R, REAR[2]), (sx * .03, R + .36 * math.sin(2.75), REAR[2] + .36 * math.cos(2.75))], .004, CHROME, 4)
        fr = len(m.parts)
        a = math.pi * .93
        rbox(m, (0, R + .372 * math.sin(a), FRONT[2] + .372 * math.cos(a)), (.03, .04, .012), .005, F(CREAM), seg=1)
        # ---------- carrier, tail reflector, stand ----------
        for sx in (-1, 1):
            tube(m, [(sx * .075, .755, -.34), (sx * .08, .765, -.80)], .007, K, 6)
            tube(m, [(sx * .065, R, -.52), (sx * .08, .765, -.72)], .007, K, 6)
            tube(m, [(sx * .02, .765, -.23), (sx * .078, .758, -.36)], .006, K, 5)
        for z in (-.36, -.47, -.58, -.69, -.80): tube(m, [(-.078, .764, z), (.078, .764, z)], .006, K, 5)
        rbox(m, (0, .775, -.50), (.022, .012, .34), .004, CHROME, seg=1)    # the spring clip
        a = math.pi * 1.0
        disc(m, (0, R + .05, REAR[2] - .375), (0, 0, -1), .026, TAIL, 12, dome=.01)
        tube(m, [(-.12, .06, -.60), (-.085, .30, -.525), (.085, .30, -.525), (.12, .06, -.60)], .0085, K, 6)
        # ---------- drive: chain wheel, sprocket, chain and its guard ----------
        for c, r, x in ((BB, .095, -.058), (REAR, .038, -.058)):
            T = 40 if r > .05 else 20
            tube(m, [(x, c[1] + (r + (.004 if i % 2 else -.002)) * math.sin(i / T * 2 * math.pi), c[2] + (r + (.004 if i % 2 else -.002)) * math.cos(i / T * 2 * math.pi)) for i in range(T)], .005, DARKSTEEL, 4, closed=True, caps=False)
        for y0, y1 in ((BB[1] + .095, REAR[1] + .038), (BB[1] - .095, REAR[1] - .038)):
            tube(m, [(-.058, y0, BB[2]), (-.058, y1, REAR[2])], .005, CHAIN_M, 4)
        extrude(m, [(.06, .405), (.10, .45), (.09, .475), (-.50, .40), (-.53, .375), (-.48, .37)], -.082, -.072, paint, .004)
        lathe(m, [(.112, 0), (.10, .006), (.001, .008)], paint, (-.07, BB[1], BB[2]), (-1, 0, 0), 24)
        lathe(m, [(.085, 0), (.082, .006)], CHROME, (-.079, BB[1], BB[2]), (-1, 0, 0), 24)
    lathe(m, [(.001, -.06), (.03, -.055), (.034, -.045), (.034, .045), (.03, .055), (.001, .06)], K, tuple(BB), (1, 0, 0), 12)
    # cranks turn (id 9); each pedal rides round with its crank but stays level (ids 10 and 11)
    for sx, up, i in ((1, 1, 10), (-1, -1, 11)):
        end = BB + (sx * .095, up * .17, 0)
        tube(m, [BB + (sx * .075, 0, 0), end], .012, CHROME.but(i=9), 3 if far else 7)
        tube(m, [end, end + (sx * .04, 0, 0)], .007, STEEL.but(i=i), 5)
        rbox(m, end + (sx * .045, 0, 0), (.085, .028, .065), .008, RUBBER.but(i=i), seg=1)
        if not far:
            for dz in (-.033, .033): rbox(m, end + (sx * .045, 0, dz), (.09, .014, .008), .003, CHROME.but(i=i), seg=1)
    wheel = spoke_wheel(R, .021, rimw=.014, spokes=36, seg=40, hub=.022, hubw=.08, far=far)
    rear = spoke_wheel(R, .022, rimw=.014, spokes=36, seg=40, hub=.026, hubw=.09, far=far)
    wheels = [(0, R, float(FRONT[2]), R, 1), (0, R, float(REAR[2]), R, 0)]
    return dict(body=m, wheels=wheels, wheel=wheel, wheel2=rear, shadow=(.55, 2.05, 0.),
                pivot=dict(fork=tuple(float(v) for v in HEADTOP), forkaxis=tuple(float(v) for v in AXIS), crank=tuple(float(v) for v in BB)))
