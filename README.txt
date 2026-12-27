MARUTHAMALA - an unofficial IISER TVM campus game (parody, fan-made)

HOW TO PLAY
Double-click index.html, wait for the title screen, then click Play. Keep the assets folder next to it.
You need internet: the Three.js 3D library loads from the web.
You start outside Anamudi and can go anywhere. Missions never start by themselves: stand on a gold ring and press E.
PLAY.bat does the same through a small local server. Use it if you add your own voice recordings.

CONTROLS
WASD walk / ride   Hold Shift to run   Space jump / brake   Mouse look (click the game first)
Click or G punch (4 in a row: jab, cross, hook, uppercut)   Right click or Q block   X full screen   E use, enter, talk   F get on / off cycle   H bell   R change music   C camera
M map   P phone   Esc pause   N day / golden hour / night   L rain
Phone: left thumb walks (push far to run), right thumb looks, PUNCH and JUMP on the right, gold button for doors, people and cycles

SMOOTHER / PRETTIER
Settings > quality. For the RTX 3050: Windows Settings > System > Display > Graphics > your browser > High performance.

VOICES
Put real recordings in the voices folder. voices/README.txt explains how.

WHAT IS REAL, WHAT IS GUESSED
Real: building outlines, names, roads, steps, courts, reservoir (OpenStreetMap) and hill heights (SRTM).
Real: faculty names on the four school boards (public faculty pages of iisertvm.ac.in, 26 December 2026).
From photos: building colours, roofs, kerbs, pavers, street lamps, LHC classroom and auditorium look.
Guessed: hostel corridor and room layout, door positions, window counts, most building heights, board positions.
Made up: every person who walks, talks or can be punched, except Vansh in D-306.

CHANGING THINGS
After editing js, css or data:  python tools\build.py
After changing pictures or models in assets\src:  python tools\pack.py

CREDITS
Map data (c) OpenStreetMap contributors, ODbL 1.0. Terrain: Mapzen terrain tiles, SRTM courtesy of USGS. Three.js (MIT). Online play: Trystero (MIT).
People and motion capture: Microsoft Rocketbox Avatar Library (MIT, (c) Microsoft Corporation), recoloured and reduced.
Ground, wall, bark, leaf and sky photos: Poly Haven (CC0).
Not affiliated with IISER Thiruvananthapuram.
