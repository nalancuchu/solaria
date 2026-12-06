#!/usr/bin/env python3
"""Proceduralny generator sprite'ów Solków (pixel art) z pliku opisów."""
import re, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

N = 64          # natywny rozmiar sprite'a
GROUND = 60

COL = {
 'green':'#5cc25a','pale green':'#b6eaa0','pale lime':'#e4f6ad','lime':'#a6d83a','dark lime':'#6f9a1e',
 'red':'#e5484d','dark red':'#a8323a','pale red':'#f59a94',
 'orange':'#ff9a3c','pale orange':'#ffd6a8','red-orange':'#e8643a',
 'yellow':'#ffd43b','pale yellow':'#fff1a8',
 'teal':'#2bb5a8','pale teal':'#a8ebe2','dark teal':'#137a72',
 'blue':'#3f7fe0','pale blue':'#b4d4ff','dark blue':'#2f4fa8',
 'sky blue':'#5cc0f0','pale sky blue':'#c8eeff','dark sky blue':'#2c6f9a',
 'white':'#f8f8f2','grey':'#9a9aa8','light grey':'#d2d2da','dark grey':'#5a5a66','black':'#34303e',
 'beige':'#e6d2a6','brown':'#9a6a42',
 'pink':'#ff8fbf','pale pink':'#ffd3e4','dark pink':'#d94a8c','magenta':'#d03fb0',
 'purple':'#9b6bd6','pale purple':'#dcc8f6','dark purple':'#5a3a94',
 'dark green':'#2e7d3a',
}
LEAF = '#4fb848'; GOLD = '#ffd23f'; BONE = '#f4e6c4'; FL_OUT = '#ff7a2a'; FL_IN = '#ffe04a'

def rgb(c):
    if isinstance(c, tuple): return c
    c = COL.get(c, c)
    return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def dark(c, f=0.6):  r = rgb(c); return tuple(int(v*f) for v in r)
def light(c, f=0.4): r = rgb(c); return tuple(int(v+(255-v)*f) for v in r)
def lum(c): r = rgb(c); return 0.299*r[0]+0.587*r[1]+0.114*r[2]

# ------------------------------------------------------------------ parsing
BODIES = {
 'small bipedal creature with a big head (chibi)':'biped','four-legged animal':'quad',
 'little octopus':'octo','floating ghost with no legs and a wavy bottom':'ghost',
 'serpent-like body':'serpent','insect':'insect','bird':'bird','round blob with no legs':'blob',
 'five-pointed star with a face':'star','bat':'bat','crab':'crab',
 'mushroom creature with a cap and a face':'mushroom','turtle with a big shell':'turtle','fish':'fish'}

def parse(path):
    txt = open(path, encoding='utf-8').read().splitlines()
    out = []; cur = None
    for line in txt:
        m = re.match(r'- \*\*(\d+)\. (.+?)\*\*', line)
        if m: cur = (int(m.group(1)), m.group(2)); continue
        m = re.match(r'\s+- \*Prompt \(EN\):\* (.+)', line)
        if m and cur:
            out.append(spec(cur[0], cur[1], m.group(1).strip())); cur = None
    return out

def spec(num, name, p):
    m = re.match(r'(tiny|medium-sized|big|large, majestic) (.+?) (\w+)-type (.+?), main color (.+?), light parts (.+?), accents (.+?)(, (.*))?$', p)
    size, _, typ, body, main, lt, acc, _, rest = m.groups()
    S = dict(num=num, name=name, size=size, type=typ, body=BODIES[body], main=main, light=lt, acc=acc,
             f=set(), pat=None, patc=None, iris=None, eyes='round', mouth=None, stage='single')
    for it in (rest or '').split(', '):
        it = it.strip()
        if not it: continue
        if it.startswith('baby-like'): S['stage'] = 'baby'; continue
        if it.startswith('teen-like'): S['stage'] = 'teen'; continue
        if it.startswith('fully grown'): S['stage'] = 'adult'; continue
        if it.startswith('legendary'): S['stage'] = 'legend'; continue
        if it in ('round and very cute', 'sleeker and more confident', 'impressive final form', 'majestic and mysterious'): continue
        mm = re.match(r'^(spots|bands|stripes|zigzag markings|star markings|diamond pattern|patches) \((.+)\)$', it)
        if mm: S['pat'], S['patc'] = mm.groups(); continue
        mm = re.match(r'^(lighter belly|light chest patch)( \((.+)\))?$', it)
        if mm: S[mm.group(1)] = mm.group(3) or lt; continue
        mm = re.match(r'^big sparkly eyes( \((.+) irises\))?$', it)
        if mm: S['eyes'] = 'sparkly'; S['iris'] = mm.group(2); continue
        mm = re.match(r'^soft (.+) glow$', it)
        if mm: S['glow'] = mm.group(1); continue
        mm = re.match(r'^(.+) (mane|hood|frilly skirt|shell|beak)$', it)
        if mm and mm.group(1) in COL: S[mm.group(2)] = mm.group(1); continue
        EY = {'confident narrowed eyes':'narrow','round eyes':'round','happy closed eyes (^^)':'happy',
              'glowing eyes':'glow','sleepy half-closed eyes':'sleepy','wide surprised eyes':'wide','small dot eyes':'dot'}
        if it in EY: S['eyes'] = EY[it]; continue
        MO = {'cat mouth':'cat','smile':'smile','smile with one little fang':'fang','toothy grin':'grin',
              'open happy mouth':'open','small o-shaped mouth':'o','wavy mouth':'wavy'}
        if it in MO: S['mouth'] = MO[it]; continue
        S['f'].add(it)
    return S

# ------------------------------------------------------------------ sprite
def shifted(M, dx, dy):
    o = np.zeros_like(M); h, w = M.shape
    ys = slice(max(0, -dy), min(h, h-dy)); yd = slice(max(0, dy), min(h, h+dy))
    xs = slice(max(0, -dx), min(w, w-dx)); xd = slice(max(0, dx), min(w, w+dx))
    o[ys, xs] = M[yd, xd]   # o[y,x] = M[y+dy, x+dx]
    return o
def erode(M): return M & shifted(M,1,0) & shifted(M,-1,0) & shifted(M,0,1) & shifted(M,0,-1)
def dilate(M): return M | shifted(M,1,0) | shifted(M,-1,0) | shifted(M,0,1) | shifted(M,0,-1)

class Sprite:
    def __init__(self, s, ox=32, gy=GROUND):
        self.s = s; self.ox = ox; self.gy = gy; self.parts = []; self.named = {}
    rot = 0; rc = (32, 40)
    def T(self, x, y):
        if self.rot:
            a = math.radians(self.rot); cx, cy = self.rc; dx, dy = x - cx, y - cy
            x, y = cx + dx*math.cos(a) - dy*math.sin(a), cy + dx*math.sin(a) + dy*math.cos(a)
        return (self.ox + (x-32)*self.s, self.gy + (y-GROUND)*self.s)
    def L(self, v): return max(1, v*self.s)
    def _new(self):
        im = Image.new('L', (N, N), 0); return im, ImageDraw.Draw(im)
    def ell(self, cx, cy, rx, ry):
        if self.rot:
            return self.poly([(cx + rx*math.cos(t*math.pi/14), cy + ry*math.sin(t*math.pi/14)) for t in range(28)])
        im, d = self._new(); x, y = self.T(cx, cy); rx, ry = rx*self.s, ry*self.s
        d.ellipse([round(x-rx), round(y-ry), round(x+rx)-1, round(y+ry)-1], fill=255)
        return np.array(im) > 0
    def poly(self, pts):
        im, d = self._new(); d.polygon([tuple(round(v) for v in self.T(*p)) for p in pts], fill=255)
        return np.array(im) > 0
    def line(self, pts, w):
        im, d = self._new(); P = [tuple(round(v) for v in self.T(*p)) for p in pts]
        ww = max(1, round(w*self.s)); d.line(P, fill=255, width=ww, joint='curve')
        if ww >= 3:
            for (x, y) in (P[0], P[-1]):
                r = ww/2; d.ellipse([x-r+0.5, y-r+0.5, x+r-0.5, y+r-0.5], fill=255)
        return np.array(im) > 0
    def rect(self, x0, y0, x1, y1): return self.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    def add(self, z, M, color, outline=True, shade=True, clip=None, alpha=255, name=None, hl=True):
        if clip is not None: M = M & (self.named[clip] if isinstance(clip, str) else clip)
        if name: self.named[name] = self.named.get(name, np.zeros((N,N),bool)) | M
        self.parts.append((z, len(self.parts), M, color, outline, shade, alpha, hl))
    def pix(self, z, pts):   # pts: list of (x,y,color)
        self.parts.append((z, len(self.parts), 'pix', pts, 0, 0, 0, 0))
    def render(self, outer=None, glow=None):
        C = np.zeros((N, N, 4), np.float32)
        for z, _, M, col, outl, shade, alpha, hl in sorted(self.parts, key=lambda p: (p[0], p[1])):
            if isinstance(M, str):
                for x, y, c in col:
                    if 0 <= x < N and 0 <= y < N:
                        c = rgb(c) if not (isinstance(c, tuple) and len(c) == 4) else c
                        a = c[3]/255 if len(c) == 4 else 1.0
                        C[y, x, :3] = C[y, x, :3]*(1-a) + np.array(c[:3])*a
                        C[y, x, 3] = max(C[y, x, 3], 255)
                continue
            if not M.any(): continue
            base = np.array(rgb(col), np.float32)
            layer = np.zeros((N, N, 3), np.float32); layer[:] = base
            if shade:
                lit = M & shifted(M, 2, 2) & shifted(M, 1, 3)
                layer[M & ~lit] = np.array(dark(col, 0.8))
                if hl:
                    h = M & lit & ~shifted(M, -1, -1) & ~shifted(M, -2, -2)
                    layer[h] = np.array(light(col, 0.45))
            if outl:
                e = M & ~erode(M); layer[e] = np.array(dark(col, 0.5))
            a = alpha/255.0
            C[M, :3] = C[M, :3]*(1-a) + layer[M]*a
            C[M, 3] = np.maximum(C[M, 3], alpha)
        sil = C[:, :, 3] > 0
        ring = dilate(sil) & ~sil
        C[ring, :3] = np.array(outer); C[ring, 3] = 255
        if glow is not None:
            full = sil | ring
            g1 = dilate(full) & ~full; g2 = dilate(dilate(full)) & ~dilate(full)
            gc = np.array(rgb(glow), np.float32)
            C[g1, :3] = gc; C[g1, 3] = 170
            C[g2, :3] = gc; C[g2, 3] = 80
        return Image.fromarray(C.clip(0, 255).astype(np.uint8)).copy()

# ------------------------------------------------------------------ shape helpers
def star_pts(cx, cy, R, r, rot=-90, n=5):
    pts = []
    for i in range(n*2):
        a = math.radians(rot + i*180/n); rr = R if i % 2 == 0 else r
        pts.append((cx + rr*math.cos(a), cy + rr*math.sin(a)))
    return pts
def leaf_pts(x, y, L, W, ang):
    a = math.radians(ang); dx, dy = math.cos(a), math.sin(a); px, py = -dy, dx
    P = lambda t, w: (x + dx*L*t + px*w, y + dy*L*t + py*w)
    return [P(0,0), P(0.3, W/2), P(0.65, W/2), P(1,0), P(0.65, -W/2), P(0.3, -W/2)]
def flame_pts(x, y, h, w):
    return [(x-w, y), (x-w*1.05, y-h*0.35), (x-w*0.55, y-h*0.55), (x-w*0.5, y-h*0.8), (x-w*0.1, y-h*0.6),
            (x+w*0.15, y-h), (x+w*0.6, y-h*0.55), (x+w*1.05, y-h*0.35), (x+w, y), (x, y+w*0.4)]

def flame(sp, x, y, h, w, z):
    sp.add(z, sp.poly(flame_pts(x, y, h, w)), FL_OUT, hl=False)
    sp.add(z+0.1, sp.poly(flame_pts(x, y-0.5, h*0.55, w*0.5)), FL_IN, outline=False, shade=False)

def leaf(sp, x, y, L, W, ang, z, col=LEAF):
    sp.add(z, sp.poly(leaf_pts(x, y, L, W, ang)), col)

def bolt_pts(x, y, h):
    return [(x+1, y-h), (x-3, y-h*0.35), (x, y-h*0.4), (x-2, y), (x+3, y-h*0.6), (x, y-h*0.55)]

# ------------------------------------------------------------------ bodies
def limb(sp, x0, y0, x1, y1, w0, w1):
    """Zaokrąglona, zwężająca się kończyna od (x0,y0) do (x1,y1)."""
    dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1
    px, py = -dy / L, dx / L
    pts = [(x0 + px*w0/2, y0 + py*w0/2), (x1 + px*w1/2, y1 + py*w1/2),
           (x1 - px*w1/2, y1 - py*w1/2), (x0 - px*w0/2, y0 - py*w0/2)]
    return sp.poly(pts) | sp.ell(x0, y0, w0/2, w0/2) | sp.ell(x1, y1, w1/2, w1/2)


FISH_STYLE   = {76: ('round', -28), 77: ('long', -6), 78: ('long', 12), 82: ('puffer', 0), 83: ('tall', 0),
                105: ('veil', 0), 106: ('diamond', -8)}
TURTLE_STYLE = {52: 'front', 53: 'side', 54: 'swim', 73: 'peek', 74: 'dome', 75: 'mountain',
                111: 'side', 112: 'front', 122: 'dome'}
BIRD_STYLE   = {16: 'ball', 17: 'glide', 18: 'round', 79: 'side', 80: 'round', 81: 'fly', 85: 'ball',
                103: 'ball', 104: 'tall', 131: 'side', 132: 'glide', 136: 'fly', 148: 'fly', 29: 'round',
                67: 'ball', 69: 'fly', 130: 'round'}
BUNNY_STYLE  = {19: ('up', 'jump'), 21: ('back', 'stand'), 70: ('lop1', 'sit'), 72: ('long', 'float'),
                97: ('lop2', 'stand'), 127: ('v', 'sit'), 20: ('back', 'leap'), 71: ('lop1', 'loaf'),
                98: ('up', 'situp'), 128: ('v', 'stand'), 68: ('lop2', None), 115: ('up', None),
                116: ('back', None), 146: ('v', None)}

CRAB_STYLE   = {31: 'hermit', 32: 'claws_up', 33: 'fortress', 95: 'rock', 96: 'fiddler', 137: 'peek', 138: 'spider'}
STAR_STYLE   = {27: 'burst', 46: 'chubby', 48: 'constellation', 135: 'twinkle', 150: 'sun'}
INSECT_STYLE = {13: 'bee', 14: 'wasp', 61: 'firefly', 62: 'beetle_side', 89: 'dragonfly', 107: 'caterpillar',
                121: 'beetle', 139: 'moth'}

def rng_for(S, salt=0):
    return random.Random(S['num']*101 + salt)

def body_biped(sp, S):
    m, lt, f = S['main'], S['light'], S['f']
    st = S['stage']; R = rng_for(S)
    cat = 'cat ears' in f
    big = st in ('adult', 'legend') or S['size'] == 'big'
    # --- proporcje zależne od stworka
    shape = R.choice(['round', 'pear', 'pear', 'egg', 'chunky'])
    if cat: shape = 'pear'
    if S.get('bull'): shape = 'chunky'
    if big and R.random() < 0.5: shape = 'chunky'
    tr  = {'round': 9, 'pear': 8.5, 'egg': 8, 'chunky': 11}[shape] + R.uniform(-0.5, 1)
    tyr = {'round': 8.5, 'pear': 9.5, 'egg': 10.5, 'chunky': 9.5}[shape] + R.uniform(-0.5, 0.8)
    lg  = R.choice([1.5, 2.5, 3.5, 4.5, 6]) if st != 'baby' else R.choice([1, 2, 3])
    lw  = R.uniform(4.2, 6.2) if shape != 'egg' else R.uniform(3.6, 4.8)
    if shape == 'chunky': lw += 1
    gap = R.uniform(3.2, 5.2)
    al  = R.uniform(4.5, 8.5) if st != 'baby' else R.uniform(3.5, 5.5)   # długość rączek
    aw  = R.uniform(3.4, 5.2)
    pose = R.choice(['hang', 'out', 'front', 'hang'])
    if 'arms raised' in f: pose = 'up'
    if cat: lg, pose, al, aw = 1.5, 'front', 4, 3.6
    bpose = BUNNY_STYLE.get(S['num'], (None, None))[1]
    if bpose == 'sit': lg = 0; pose = 'front'
    if bpose == 'jump': lg = 2; pose = 'up'
    hr = (14 if st == 'baby' else 13) + R.uniform(-0.8, 0.8)
    hry = (12 if st == 'baby' else 11) + R.uniform(-0.6, 0.6)
    if cat: hr += 1.5; hry -= 0.8
    # --- tułów z wtopionymi kończynami (jedna sylwetka, jeden kontur)
    ty = GROUND - 1.5 - lg - tyr*0.75
    M = sp.ell(32, ty, tr, tyr)
    if shape == 'pear':  M |= sp.ell(32, ty + tyr*0.35, tr + 1.8, tyr*0.68)
    if shape == 'egg':   M |= sp.ell(32, ty - tyr*0.25, tr - 1, tyr*0.7)
    if shape == 'chunky': M |= sp.ell(32, ty - 2, tr + 0.5, tyr*0.8)
    wide = tr + (1.8 if shape == 'pear' else 0)
    for d in (-1, 1):
        lx = 32 + d*gap
        top = ty + tyr*0.45
        if bpose == 'sit':          # siedzi: stópki wysunięte do przodu
            M |= sp.ell(32 + d*5.5, GROUND - 2.8, 4, 3.2)
        elif bpose == 'jump':       # w skoku: nóżki podkurczone
            M |= limb(sp, lx, top, lx + d*2.5, GROUND - 3, lw + 1, lw)
        else:
            M |= limb(sp, lx, top, lx + d*0.6, GROUND - 2.2, lw + 1.5, lw)
            M |= sp.ell(lx + d*0.8, GROUND - 1.8, lw/2 + 1.2, 2.2)          # stópka
        sx, sy = 32 + d*(wide - 2.2), ty - tyr*0.35                       # bark
        if pose == 'hang':  ex, ey = sx + d*1.8, sy + al
        elif pose == 'out': ex, ey = sx + d*al*0.8, sy + al*0.6
        elif pose == 'front': ex, ey = 32 + d*(wide*0.45), sy + al*0.9
        else:               ex, ey = sx + d*al*0.55, sy - al*0.9
        M |= limb(sp, sx, sy, ex, ey, aw + 1, aw)
    sp.add(20, M, m, name='torso')
    if bpose == 'sit':
        for d in (-1, 1):
            sp.add(21, sp.ell(32 + d*5.5, GROUND - 2.6, 2, 1.8), light(m, 0.55), outline=False, shade=False)
    if pose == 'front':   # łapki trzymane z przodu: delikatny kontur, żeby było je widać
        for d in (-1, 1):
            ex, ey = 32 + d*(wide*0.45), ty - tyr*0.35 + al*0.9
            sp.add(21, sp.ell(ex, ey, aw/2 + 0.3, aw/2 + 0.3), m, hl=False)
    hy = ty - tyr - hry + 5.5
    if cat:   # kocia główka: szersza, z pucołowatymi policzkami
        H = sp.ell(32, hy, hr, hry) | sp.ell(32, hy + 2.5, hr + 1.2, hry*0.7)
        sp.add(30, H, m, name='head')
    else:
        sp.add(30, sp.ell(32, hy, hr, hry), m, name='head')
    belly = (32, ty + 2, wide*0.6, tyr*0.62, 'torso')
    return dict(face=(32, hy + 1), edx=5.5 if st == 'baby' else 5, mouth=(32, hy + 6), top=(32, hy - hry),
                head=(32, hy, hr, hry), ears=[(32 - hr*0.62, hy - hry*0.72, -1), (32 + hr*0.62, hy - hry*0.72, 1)],
                tail=(32 + wide - 2, ty + tyr*0.4, 1), back=[(26, ty - tyr + 2), (38, ty - tyr + 2)],
                wings=[(25, ty - 4, -1), (39, ty - 4, 1)], side=False, belly=belly,
                chest=(32, ty - tyr*0.3, 5, 4, 'torso'), pattern='torso', skin=m, cat=cat)

def body_quad(sp, S):
    m, lt, f = S['main'], S['light'], S['f']
    st = S['stage']; R = rng_for(S, 7)
    # archetyp nóg
    if S['type'] == 'rock' or 'back plates' in f:      kind = 'stocky'
    elif 'long bunny ears' in f:                       kind = 'hopper'
    elif 'cat ears' in f or 'pointy ears' in f:        kind = 'slender'
    else: kind = R.choice(['stocky', 'medium', 'slender', 'medium'])
    if st == 'baby' and kind == 'slender': kind = 'medium'
    qpose = BUNNY_STYLE.get(S['num'], (None, None))[1]
    if qpose in ('leap', 'loaf', 'stand'): kind = 'medium'
    L  = {'stocky': R.uniform(2.5, 4.5), 'medium': R.uniform(4.5, 7), 'slender': R.uniform(7, 10), 'hopper': R.uniform(3, 5)}[kind]
    lw = {'stocky': R.uniform(5.5, 7), 'medium': R.uniform(4.2, 5.4), 'slender': R.uniform(3.2, 4.2), 'hopper': R.uniform(4, 5)}[kind]
    brx = R.uniform(11.5, 13.5) + (2.5 if st in ('adult', 'legend') else 0) + (1.5 if kind == 'stocky' else 0)
    bry = R.uniform(7.5, 9.5) + (1 if kind == 'stocky' else 0) - (0.8 if kind == 'slender' else 0)
    bx = 37
    by = GROUND - 1.5 - L - bry*0.7
    if qpose == 'loaf': by = GROUND - bry - 0.5; brx += 1.5
    if qpose == 'leap': sp.rot = -14; sp.rc = (36, 44)
    fx, bkx = bx - brx + lw*0.7 + 1.5, bx + brx - lw*0.8 - 1
    far = dark(m, 0.82)
    # --- nogi z tyłu (dalsza strona), też wyrastające z tułowia
    if qpose == 'leap':
        Mf = limb(sp, fx + 2, by + 2, fx - 6, by + 10, lw + 1, lw*0.8) | limb(sp, bkx + 2, by + 2, bkx + 11, by + 7, lw + 1, lw*0.8)
    elif qpose == 'loaf':
        Mf = np.zeros((N, N), bool)
    else:
        Mf = limb(sp, fx + 3, by + 2, fx + 3.5, GROUND - 2, lw + 1, lw*0.9) | sp.ell(fx + 3.5, GROUND - 1.8, lw/2 + 0.8, 2)
        Mf |= limb(sp, bkx + 3, by + 2, bkx + 3.5, GROUND - 2, lw + 1, lw*0.9) | sp.ell(bkx + 3.5, GROUND - 1.8, lw/2 + 0.8, 2)
    sp.add(8, Mf, far, name='far')
    # --- tułów + bliższe nogi jako jedna sylwetka
    M = sp.ell(bx, by, brx, bry)
    M |= sp.ell(fx + 1, by + 0.5, lw*0.9 + 2.5, bry*0.85)                      # łopatka
    if qpose == 'leap':
        M |= sp.ell(bkx, by + 1, lw + 2.5, bry)
        M |= limb(sp, fx, by + 3, fx - 8, by + 9, lw + 1, lw*0.85)
        M |= limb(sp, bkx, by + 3, bkx + 10, by + 9, lw + 1.5, lw*0.85)
    elif qpose == 'loaf':
        M |= sp.ell(bkx, by + 1, lw + 3, bry*0.9)
        M |= sp.ell(fx - 2, GROUND - 2, 3.5, 2.2) | sp.ell(fx + 3, GROUND - 2, 3.5, 2.2)
    elif kind == 'hopper':
        M |= sp.ell(bkx, by + 2.5, lw + 3.5, bry + 1.5)                        # duże udo
        M |= sp.ell(bkx - 1.5, GROUND - 2, lw/2 + 3.5, 2.3)                     # długa stopa
        M |= limb(sp, fx, by + 2, fx - 0.5, GROUND - 2, lw, lw*0.85) | sp.ell(fx - 0.5, GROUND - 1.8, lw/2 + 0.8, 2)
    else:
        M |= sp.ell(bkx, by + 1, lw*0.9 + 2.8, bry*0.95)                       # biodro / udo
        bend = 1.5 if kind == 'slender' else 0.5
        M |= limb(sp, bkx, by + 3, bkx + bend, GROUND - 2, lw + 1.6, lw*0.85)
        M |= limb(sp, fx, by + 3, fx - 0.5, GROUND - 2, lw + 1.2, lw*0.85)
        for x in (bkx + bend, fx - 0.5):
            M |= sp.ell(x - 0.3, GROUND - 1.8, lw/2 + 1, 2.2)                  # łapki
    sp.add(12, M, m, name='body')
    # --- głowa przy przodzie tułowia
    hr = R.uniform(10.5, 12) + (0.8 if st == 'baby' else 0); hry = hr - R.uniform(0.5, 1.5)
    hx = bx - brx + 3.5; hy = by - bry - hry*0.35
    if qpose == 'loaf': hx -= 1; hy = by - bry*0.4 - hry*0.5
    sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
    return dict(face=(hx, hy + 1), edx=4.8, mouth=(hx, hy + 6), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                ears=[(hx - 7.5, hy - 7.5, -1), (hx + 7.5, hy - 7.5, 1)], tail=(bx + brx - 2, by - 2, 1),
                back=[(bx - 5, by - bry + 1), (bx + 1, by - bry), (bx + 7, by - bry + 1)],
                wings=[(bx + 1, by - 6, 1)], side=True,
                belly=(bx, by + 3, brx*0.7, 4, 'body'), chest=(fx + 1, by + 1, 5, 5, 'body'), pattern='body', skin=m)

def body_octo(sp, S):
    m, lt = S['main'], S['light']
    for i, x in enumerate((20, 26, 32, 38, 44)):
        d = -1 if x < 32 else 1
        sp.add(10, sp.line([(x, 44), (x + d*1.5, 52), (x + d*3.5, 57), (x + d*5.5, 56)], 5), m)
    sp.add(20, sp.ell(32, 36, 14, 13), m, name='body')
    if 'frilly skirt' in S:
        pts = [(17, 43)] + [(17 + i*3, 50 + (2 if i % 2 else 0)) for i in range(11)] + [(47, 43)]
        sp.add(22, sp.poly(pts), S['frilly skirt'])
    return dict(face=(32, 36), edx=5.5, mouth=(32, 42), top=(32, 23), head=(32, 36, 14, 13),
                ears=[(23, 27, -1), (41, 27, 1)], tail=(44, 46, 1), back=[(26, 25), (38, 25)],
                wings=[(19, 36, -1), (45, 36, 1)], side=False, belly=(32, 42, 7, 5, 'body'),
                chest=(32, 41, 6, 4, 'body'), pattern='body', skin=m)

def body_ghost(sp, S):
    m = S['main']; droplet = 'droplet tail' in S['f']
    pts = [(18, 32), (46, 32)]
    if droplet:
        pts += [(46, 44), (45, 50), (49, 55), (52, 57), (44, 58), (36, 57), (28, 56), (22, 53), (18, 46)]
    else:
        pts += [(46, 52), (43, 50), (40, 54), (37, 51), (34, 54), (31, 51), (28, 54), (25, 51), (22, 54), (18, 51)]
    M = sp.ell(32, 31, 14, 13) | sp.poly(pts)
    sp.add(20, M, m, name='body')
    return dict(face=(32, 32), edx=5.5, mouth=(32, 38), top=(32, 18), head=(32, 31, 14, 13),
                ears=[(23, 22, -1), (41, 22, 1)], tail=(44, 46, 1), back=[(26, 21), (38, 21)],
                wings=[(19, 34, -1), (45, 34, 1)], side=False, belly=(32, 43, 8, 6, 'body'),
                chest=(32, 40, 6, 5, 'body'), pattern='body', skin=m)

def ring(sp, cx, cy, rx, ry, w, t0=0, t1=360):
    pts = [(cx + rx*math.cos(math.radians(t)), cy + ry*math.sin(math.radians(t))) for t in range(t0, t1 + 1, 12)]
    return sp.line(pts, w)

def body_serpent(sp, S):
    m, n = S['main'], S['num']
    hood = S.get('hood')
    if n == 99:     # Kabelek: ciało wygięte w zygzak jak błyskawica, główka zadarta
        sp.add(8, sp.line([(55, 58), (41, 58), (49, 49), (36, 47), (41, 38), (30, 33)], 7), m, name='coil')
        hx, hy, hr, hry = 24, 26, 10.5, 9
        tail, back = (54, 57, 1), [(45, 53), (40, 43)]
    elif n == 100:  # Wysokie Napięcie: zwinięty jak sprężyna, wyprostowany jak kobra
        for i, (cy, rx, ry) in enumerate(((56, 14, 3.5), (50.5, 12, 3), (45.5, 10, 2.6))):
            sp.add(8 + i, ring(sp, 33, cy, rx, ry, 5), m, name='coil')
        sp.add(12, sp.line([(35, 45), (34, 38), (32, 31)], 7), m, name='coil')
        hx, hy, hr, hry = 32, 24, 11, 9.5
        if hood:
            sp.add(18, sp.ell(hx, hy + 3, 15, 13) | sp.poly([(hx - 12, hy + 6), (hx + 12, hy + 6), (hx + 5, hy + 17), (hx - 5, hy + 17)]), hood)
            hood = None
        tail, back = (46, 55, 1), [(24, 51), (40, 51), (30, 46)]
    elif n == 114:  # Cieniowąż: unosi się w powietrzu falując jak dym
        sp.add(8, sp.line([(19, 38), (24, 46), (33, 44), (41, 50), (50, 45)], 8), m, name='coil')
        hx, hy, hr, hry = 20, 28, 10.5, 9.5
        tail, back = (49, 45, 1), [(28, 42), (40, 45)]
    else:
        sp.add(8, sp.line([(16, 55), (26, 57), (40, 57), (50, 54), (54, 49)], 8), m, name='coil')
        sp.add(12, sp.line([(44, 55), (42, 48), (36, 42), (31, 36)], 9), m, name='coil')
        hx, hy, hr, hry = 30, 29, 11.5, 10
        tail, back = (54, 49, 1), [(48, 51), (40, 45)]
    if hood:
        sp.add(18, sp.ell(hx, hy + 1, hr + 3.5, hry + 2), hood)
    sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
    return dict(face=(hx, hy + 1), edx=4.8, mouth=(hx, hy + 6), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                ears=[(hx - 7, hy - 8, -1), (hx + 7, hy - 8, 1)], tail=tail, back=back,
                wings=[(hx + 10, hy + 11, 1)], side=True, belly=None, chest=None, pattern='coil', skin=m)

def body_insect(sp, S):
    m, lt, ac, f = S['main'], S['light'], S['acc'], S['f']
    style = INSECT_STYLE.get(S['num'], 'bee')
    legc = dark(m, 0.6)
    def thin(pts, w=2, z=10, c=None):
        sp.add(z, sp.line(pts, w), c or legc, outline=False, shade=False)
    base = dict(ears=[], side=False, belly=None, chest=None, skin=m, insect=True)
    if style == 'wasp':        # smukła osa w locie, bokiem
        sp.rot = -10; sp.rc = (34, 42)
        sp.add(12, sp.ell(45, 47, 9, 6.5) | sp.poly([(52, 45), (58, 52), (50, 50)]), m, name='abd')
        sp.add(14, sp.ell(34, 41, 6, 5.5), m, name='abd')
        for x in (32, 36):
            thin([(x, 45), (x - 1, 51), (x + 1, 54)], 1.6)
        sp.add(30, sp.ell(24, 34, 10.5, 10), m, name='head')
        f.add('antennae')
        return dict(base, face=(23, 35), edx=4.2, mouth=(23, 40), top=(24, 24), head=(24, 34, 10.5, 10),
                    tail=(53, 51, 1), back=[(42, 41)], wings=[(36, 36, 1)], side=True, pattern='abd')
    if style == 'firefly':     # świetlik ze świecącym odwłokiem
        sp.add(5, sp.ell(32, 53, 10, 7.5), 'yellow', outline=False, shade=False, alpha=110)
        sp.add(12, sp.ell(32, 47, 9, 9), m, name='abd')
        sp.add(13, sp.ell(32, 52, 7, 5) & sp.ell(32, 47, 9, 9), 'pale yellow', outline=False, hl=False)
        for d in (-1, 1):
            thin([(32 + d*7, 44), (32 + d*11, 48)], 1.6)
        sp.add(30, sp.ell(32, 31, 11.5, 10.5), m, name='head')
        f.add('antennae')
        return dict(base, face=(32, 32), edx=4.8, mouth=(32, 37.5), top=(32, 20.5), head=(32, 31, 11.5, 10.5),
                    tail=(42, 50, 1), back=[], wings=[(25, 38, -1), (39, 38, 1)], pattern='abd')
    if style == 'beetle_side':     # chrząszcz z boku, z rogiem, idzie
        for x in (26, 33, 40, 46):
            thin([(x, 50), (x - 2, 55), (x - 1, 59)], 2, z=9)
        sp.add(12, sp.ell(37, 47, 15, 10) & sp.rect(0, 0, 64, 53), m, name='abd')
        sp.add(13, sp.line([(24, 42), (50, 46)], 1), light(m, 0.3), outline=False, shade=False, clip='abd')
        hx, hy = 19, 45
        sp.add(30, sp.ell(hx, hy, 9.5, 8.5), m, name='head')
        if 'single horn' in f:
            f.discard('single horn')
            sp.add(31, sp.poly([(hx - 5, hy - 6), (hx - 9, hy - 18), (hx - 4, hy - 12), (hx + 1, hy - 7)]), ac)
        return dict(base, face=(hx, hy), edx=4, mouth=(hx, hy + 4.5), top=(hx, hy - 8.5), head=(hx, hy, 9.5, 8.5),
                    tail=(50, 50, 1), back=[(32, 38), (42, 38)], wings=[], side=True, pattern='abd')
    if style == 'beetle':      # okrągły chrząszcz przodem, z podziałem pancerza
        for d in (-1, 1):
            for i in range(3):
                thin([(32 + d*10, 40 + i*5), (32 + d*16, 42 + i*6), (32 + d*17, 48 + i*5)], 2, z=8)
        sp.add(12, sp.ell(32, 46, 13.5, 12.5), m, name='abd')
        sp.add(13, sp.line([(32, 36), (32, 58)], 1), dark(m, 0.55), outline=False, shade=False, clip='abd')
        sp.add(30, sp.ell(32, 30, 10, 8.5), dark(m, 0.9), name='head')
        return dict(base, face=(32, 30), edx=4.5, mouth=(32, 35), top=(32, 21.5), head=(32, 30, 10, 8.5),
                    tail=(44, 50, 1), back=[], wings=[], pattern='abd', skin=dark(m, 0.9))
    if style == 'dragonfly':   # ważka: długi odwłok i cztery długie skrzydła
        f.discard('clear insect wings'); f.discard('thin tail')
        for (cx, cy, rx, ry) in ((24, 26, 4, 12), (34, 26, 4, 12), (18, 31, 3.5, 10), (40, 31, 3.5, 10)):
            sp.add(6, sp.ell(cx, cy, rx, ry), '#dff4ff', alpha=190, shade=False)
        sp.add(12, sp.line([(32, 41), (44, 42), (58, 44)], 4), m, name='abd')
        sp.add(14, sp.ell(29, 40, 6, 5), m, name='abd')
        for x in (26, 31):
            thin([(x, 44), (x - 1, 50)], 1.6)
        sp.add(30, sp.ell(18, 38, 9.5, 9), m, name='head')
        return dict(base, face=(18, 38), edx=4, mouth=(18, 43), top=(18, 29), head=(18, 38, 9.5, 9),
                    tail=(56, 44, 1), back=[], wings=[], side=True, pattern='abd')
    if style == 'caterpillar':     # gąsienica z segmentów
        segs = [(52, 53, 5.5), (45, 54, 6), (38, 54, 6.3), (31, 52, 6.5), (25, 47, 7)]
        M = np.zeros((N, N), bool)
        for (x, y, r) in segs:
            M |= sp.ell(x, y, r, r)
            thin([(x, y + r - 1), (x, y + r + 1.5)], 1.6, z=9)
        sp.add(12, M, m, name='abd')
        for (x, y, r) in segs[:-1]:
            sp.add(13, sp.line([(x - r + 0.5, y - r*0.6), (x - r + 0.5, y + r*0.6)], 1), dark(m, 0.7), outline=False, shade=False, clip='abd')
        sp.add(30, sp.ell(21, 36, 10.5, 10), m, name='head')
        f.add('antennae')
        return dict(base, face=(21, 37), edx=4.5, mouth=(21, 42), top=(21, 26), head=(21, 36, 10.5, 10),
                    tail=(56, 53, 1), back=[(38, 48), (48, 48)], wings=[], side=True, pattern='abd')
    if style == 'moth':        # puchata ćma z wielkimi skrzydłami i pierzastymi czułkami
        f.discard('antennae')
        sp.add(12, sp.ell(32, 46, 7.5, 11), m, name='abd')
        sp.add(28, sp.ell(32, 37, 9.5, 4.5), lt, hl=False)
        sp.add(30, sp.ell(32, 29, 9.5, 8.5), m, name='head')
        for d in (-1, 1):
            leaf(sp, 32 + d*3, 22, 11, 5, -90 + d*30, 24, ac if ac != m else lt)
        return dict(base, face=(32, 30), edx=4.3, mouth=(32, 35), top=(32, 20.5), head=(32, 29, 9.5, 8.5),
                    tail=(40, 52, 1), back=[], wings=[(25, 40, -1), (39, 40, 1)], pattern='abd')
    # bee – pulchna pszczółka
    sp.add(12, sp.ell(37, 49, 10, 8), m, name='abd')
    for x in (26, 31, 36):
        thin([(x, 50), (x-1, 57)])
    sp.add(30, sp.ell(30, 33, 12.5, 11.5), m, name='head')
    f.add('antennae')
    return dict(base, face=(30, 34), edx=5, mouth=(30, 39.5), top=(30, 21.5), head=(30, 33, 12.5, 11.5),
                tail=(46, 51, 1), back=[(33, 42), (41, 42)], wings=[(24, 34, -1), (40, 32, 1)],
                belly=(37, 51, 6, 4, 'abd'), chest=(36, 48, 5, 4, 'abd'), pattern='abd')

def body_bird(sp, S):
    m, f = S['main'], S['f']
    style = BIRD_STYLE.get(S['num'], 'round')
    bk = S.get('beak', 'orange' if S['acc'] in ('blue', 'sky blue') else S['acc'])
    if lum(bk) > 225 or bk == m: bk = 'orange'
    if style in ('fly', 'glide') and 'bat wings' not in f:
        for w in ('small wings', 'feathered wings', 'leaf wings'): f.discard(w)
        if 'fin-like wings' not in f: f.add('wide spread wings')
    def legs(xs, y0=52):
        for x in xs:
            sp.add(8, sp.line([(x, y0), (x, 58), (x - 2, 59)], 2), '#f0a030', outline=False, shade=False)
    if style == 'ball':      # jedna puchata kulka
        legs((28, 36), 54)
        sp.add(20, sp.ell(32, 44, 14, 13.5), m, name='body')
        sp.add(52, sp.poly([(29.5, 45), (34.5, 45), (32, 49)]), bk, hl=False)
        sp.add(21, sp.ell(30, 31, 4, 3) & ~sp.ell(32, 44, 14, 13.5), m) if False else None
        return dict(face=(32, 41), edx=5.5, mouth=None, top=(32, 30.5), head=(32, 44, 14, 13.5),
                    ears=[(25, 34, -1), (39, 34, 1)], tail=(43, 50, 1), back=[(26, 33), (38, 33)],
                    wings=[(19, 46, -1), (45, 46, 1)], side=False, belly=(32, 50, 8, 6, 'body'),
                    chest=(32, 49, 8, 6, 'body'), pattern='body', skin=m, bird=True)
    if style == 'tall':      # wyprostowany jak pingwin
        for x in (27, 37):
            sp.add(8, sp.ell(x, 58, 4, 2), '#f0a030', shade=False)
        sp.add(20, sp.ell(32, 43, 11.5, 15), m, name='body')
        sp.add(30, sp.ell(32, 27, 10, 9.5), m, name='head')
        sp.add(52, sp.poly([(29.5, 30), (34.5, 30), (32, 34)]), bk, hl=False)
        return dict(face=(32, 27), edx=4.5, mouth=None, top=(32, 17.5), head=(32, 27, 10, 9.5),
                    ears=[(25, 20, -1), (39, 20, 1)], tail=(42, 52, 1), back=[(26, 32), (38, 32)],
                    wings=[(21, 42, -1), (43, 42, 1)], side=False, belly=(32, 46, 8, 11, 'body'),
                    chest=(32, 46, 8, 11, 'body'), pattern='body', skin=m, bird=True)
    if style in ('side', 'glide'):   # z boku: siedzący albo szybujący
        if style == 'side':
            legs((32, 38), 50)
            by = 44
        else:
            sp.rot = -6; sp.rc = (32, 40)
            by = 40
        sp.add(20, sp.ell(34, by, 13, 9), m, name='body')
        sp.add(30, sp.ell(22, by - 10, 9.5, 9), m, name='head')
        sp.add(52, sp.poly([(13.5, by - 10), (8, by - 8), (13.5, by - 6)]), bk, hl=False)
        return dict(face=(20, by - 9.5), edx=3.6, mouth=None, top=(22, by - 19), head=(22, by - 10, 9.5, 9),
                    ears=[(17, by - 16, -1), (27, by - 16, 1)], tail=(45, by - 2, 1), back=[(30, by - 8), (38, by - 8)],
                    wings=[(36, by - 3, 1)], side=True, belly=(34, by + 4, 9, 4, 'body'),
                    chest=(30, by + 3, 6, 4, 'body'), pattern='body', skin=m, bird=True)
    if style == 'fly':       # w locie, przodem, skrzydła w górę
        sp.add(8, sp.poly([(28, 48), (32, 58), (36, 48)]) | sp.poly([(30, 48), (26, 57), (34, 50)]) | sp.poly([(34, 48), (38, 57), (30, 50)]),
               S['acc'] if S['acc'] not in ('white', m) else dark(m, 0.8))
        sp.add(20, sp.ell(32, 41, 10.5, 10), m, name='body')
        sp.add(30, sp.ell(32, 29, 10, 9.5), m, name='head')
        sp.add(52, sp.poly([(29.5, 32), (34.5, 32), (32, 36)]), bk, hl=False)
        return dict(face=(32, 29), edx=4.6, mouth=None, top=(32, 19.5), head=(32, 29, 10, 9.5),
                    ears=[(25, 22, -1), (39, 22, 1)], tail=(42, 46, 1), back=[(26, 33), (38, 33)],
                    wings=[(24, 38, -1), (40, 38, 1)], side=False, belly=(32, 44, 6.5, 6, 'body'),
                    chest=(32, 42, 6, 5, 'body'), pattern='body', skin=m, bird=True)
    # 'round' – klasyczny
    legs((28, 36))
    sp.add(20, sp.ell(32, 44, 12, 11), m, name='body')
    sp.add(30, sp.ell(32, 31, 11, 10), m, name='head')
    sp.add(52, sp.poly([(29.5, 34), (34.5, 34), (32, 38)]), bk, hl=False)
    return dict(face=(32, 31), edx=5, mouth=None, top=(32, 21), head=(32, 31, 11, 10),
                ears=[(25, 23, -1), (39, 23, 1)], tail=(42, 48, 1), back=[(26, 35), (38, 35)],
                wings=[(21, 44, -1), (43, 44, 1)], side=False, belly=(32, 47, 7.5, 7, 'body'),
                chest=(32, 44, 6.5, 5.5, 'body'), pattern='body', skin=m, bird=True)

def body_bat(sp, S):
    m = S['main']
    sp.add(8, sp.line([(29, 52), (28, 57)], 2), dark(m, 0.6), outline=False, shade=False)
    sp.add(8, sp.line([(35, 52), (36, 57)], 2), dark(m, 0.6), outline=False, shade=False)
    sp.add(20, sp.ell(32, 40, 12.5, 12.5), m, name='body')
    S['f'].add('bat wings')
    return dict(face=(32, 38), edx=5, mouth=(32, 44), top=(32, 27.5), head=(32, 40, 12.5, 12.5),
                ears=[(25, 30, -1), (39, 30, 1)], tail=(42, 48, 1), back=[(26, 30), (38, 30)],
                wings=[(22, 40, -1), (42, 40, 1)], side=False, belly=(32, 46, 7, 5.5, 'body'),
                chest=(32, 45, 6, 5, 'body'), pattern='body', skin=m)

def body_blob(sp, S):
    m = S['main']; big = S['size'] in ('big',)
    rx, ry = (16, 13) if big else (15, 12)
    M = sp.ell(32, 48, rx, ry) & sp.rect(0, 0, 64, 58.5) | sp.ell(32, 55.5, rx-2, 3)
    sp.add(20, M, m, name='body')
    return dict(face=(32, 46), edx=5.5, mouth=(32, 52), top=(32, 48-ry), head=(32, 48, rx, ry),
                ears=[(22, 39, -1), (42, 39, 1)], tail=(46, 52, 1), back=[(24, 38), (32, 36), (40, 38)],
                wings=[(18, 46, -1), (46, 46, 1)], side=False, belly=(32, 53, 8, 4, 'body'),
                chest=(32, 52, 7, 4, 'body'), pattern='body', skin=m)

def body_star(sp, S):
    m, ac = S['main'], S['acc']
    style = STAR_STYLE.get(S['num'], 'classic')
    base = dict(ears=[(25, 29, -1), (39, 29, 1)], tail=(46, 48, 1), side=False, pattern='body', skin=m,
                wings=[(18, 40, -1), (46, 40, 1)], belly=None, chest=None)
    if style == 'chubby':      # pulchna gwiazdka z zaokrąglonymi ramionami
        P = star_pts(32, 40, 16, 10)
        M = sp.poly(P) | sp.ell(32, 41, 11.5, 11)
        for (x, y) in P[0::2]:
            M |= sp.ell(32 + (x - 32)*0.85, 40 + (y - 40)*0.85, 4.2, 4.2)
        sp.add(20, M, m, name='body')
        return dict(base, face=(32, 40), edx=5, mouth=(32, 46), top=(32, 22), head=(32, 40, 11, 11), back=[])
    if style == 'burst':       # fajerwerk: ośmioramienny wybuch
        sp.add(18, sp.poly(star_pts(32, 40, 22, 12, rot=-67.5, n=8)), ac if ac != m else light(m, 0.3), hl=False)
        sp.add(20, sp.poly(star_pts(32, 40, 17, 10.5, rot=-90, n=8)) | sp.ell(32, 40, 11, 11), m, name='body')
        return dict(base, face=(32, 40), edx=5, mouth=(32, 46), top=(32, 22), head=(32, 40, 11, 11), back=[])
    if style == 'twinkle':     # czteroramienna iskierka
        sp.add(20, sp.poly(star_pts(32, 40, 21, 6.5, rot=-90, n=4)) | sp.ell(32, 40, 9.5, 9.5), m, name='body')
        return dict(base, face=(32, 40), edx=4.5, mouth=(32, 45), top=(32, 19), head=(32, 40, 9.5, 9.5), back=[])
    if style == 'constellation':   # przechylona gwiazda w gwiazdozbiorze
        pts = [(8, 20), (16, 10), (28, 6), (50, 8), (58, 18)]
        sp.add(4, sp.line(pts, 1), ac, outline=False, shade=False, alpha=170)
        for (x, y) in pts:
            sp.add(5, sp.poly(star_pts(x, y, 3, 1.3)), ac, outline=False, shade=False)
        sp.rot = 14; sp.rc = (32, 40)
        sp.add(20, sp.poly(star_pts(32, 40, 20, 10)) | sp.ell(32, 41, 10.5, 10.5), m, name='body')
        return dict(base, face=(32, 40), edx=4.8, mouth=(32, 46), top=(32, 20), head=(32, 40, 10.5, 10.5), back=[])
    if style == 'sun':         # słońce z promieniami
        rc = ac if ac != m else 'orange'
        sp.add(16, sp.poly(star_pts(32, 40, 24, 15, rot=-90, n=12)), rc, hl=False)
        sp.add(20, sp.ell(32, 40, 15, 15), m, name='body')
        return dict(base, face=(32, 39), edx=5.5, mouth=(32, 46), top=(32, 25), head=(32, 40, 15, 15), back=[])
    sp.add(20, sp.poly(star_pts(32, 38, 21, 10.5)) | sp.ell(32, 39, 11, 11), m, name='body')
    return dict(base, face=(32, 38), edx=5, mouth=(32, 44), top=(32, 17), head=(32, 38, 11, 11), back=[(22, 30), (42, 30)])

def claw(sp, x, y, r, d, z, col, ang=-60):
    """Szczypce: koło z wcięciem skierowanym w kierunku ang (stopnie)."""
    a = math.radians(ang); c, sn = math.cos(a), math.sin(a)
    cut = sp.poly([(x, y), (x + r*1.6*math.cos(a - 0.35), y + r*1.6*math.sin(a - 0.35)),
                   (x + r*1.6*math.cos(a + 0.35), y + r*1.6*math.sin(a + 0.35))])
    sp.add(z, sp.ell(x, y, r, r*0.92) & ~cut, col)

def crab_legs(sp, m, xs, y0, spread=3, length=8, z=8):
    for x in xs:
        d = -1 if x < 32 else 1
        sp.add(z, sp.line([(x, y0), (x + d*spread, y0 + length*0.6), (x + d*spread, y0 + length)], 2),
               dark(m, 0.75), outline=False, shade=False)

def stalks(sp, m, pts, z=18):
    for (x0, y0, x1, y1) in pts:
        sp.add(z, sp.line([(x0, y0), (x1, y1)], 2), dark(m, 0.7), outline=False, shade=False)

def body_crab(sp, S):
    m, lt, ac = S['main'], S['light'], S['acc']
    style = CRAB_STYLE.get(S['num'], 'classic')
    base = dict(ears=[], tail=(46, 50, 1), wings=[], side=False, belly=None, chest=None, pattern='body', skin=m, crab=True)
    if style == 'hermit':      # krab pustelnik z muszlą na grzbiecie
        crab_legs(sp, m, (24, 28, 36, 40), 52, 2, 6)
        sh = lt if lum(lt) > 200 else 'white'
        sp.add(14, sp.ell(37, 40, 13, 12), sh, name='shell')
        spiral = [(37 + (9 - t/80)*math.cos(math.radians(t)), 40 + (8.5 - t/85)*math.sin(math.radians(t))) for t in range(0, 600, 20)]
        sp.add(15, sp.line(spiral, 1.6), ac if ac != m else dark(sh, 0.7), outline=False, shade=False, clip='shell')
        sp.add(20, sp.ell(28, 51, 11, 6.5), m, name='body')
        claw(sp, 17, 49, 4, -1, 22, m, -150); claw(sp, 39, 53, 3.5, 1, 22, m, -20)
        stalks(sp, m, [(24, 47, 23, 40), (30, 47, 31, 40)])
        return dict(base, face=(27, 39), edx=3.6, mouth=(28, 53), top=(37, 28), head=(28, 51, 11, 6.5),
                    back=[(32, 30), (42, 30)], pattern='shell')
    if style == 'claws_up':    # uniesione szczypce, jak na powitanie
        crab_legs(sp, m, (21, 24, 27, 37, 40, 43), 49, 4, 9)
        for d in (-1, 1):
            sp.add(14, sp.line([(32 + d*10, 44), (32 + d*15, 36), (32 + d*16, 30)], 4), m)
            claw(sp, 32 + d*16, 25, 6, d, 16, m, -90)
        sp.add(20, sp.ell(32, 47, 12, 9), m, name='body')
        stalks(sp, m, [(28, 40, 28, 34), (36, 40, 36, 34)])
        return dict(base, face=(32, 33), edx=4, mouth=(32, 50), top=(32, 38), head=(32, 47, 12, 9),
                    back=[(25, 40), (32, 38.5), (39, 40)])
    if style == 'fortress':    # skorupa jak zamek z blankami
        crab_legs(sp, m, (19, 23, 41, 45), 52, 3, 7)
        for d in (-1, 1):
            sp.add(14, sp.line([(32 + d*15, 48), (32 + d*20, 44)], 5), m)
            claw(sp, 32 + d*22, 39, 7, d, 16, m, -90 + d*30)
        B = sp.rect(16, 36, 48, 54) | sp.ell(32, 54, 16, 4)
        for x in (16, 24.5, 33, 41.5):
            B |= sp.rect(x, 31, x + 6.5, 37)
        sp.add(20, B, m, name='body')
        sp.add(21, sp.rect(29, 46, 35, 54) | sp.ell(32, 46, 3, 3), dark(m, 0.6), outline=False, shade=False)
        return dict(base, face=(32, 41), edx=6, mouth=None, top=(32, 31), head=(32, 44, 16, 10), back=[])
    if style == 'rock':        # wygląda jak kamień, wystają tylko oczka i szczypce
        claw(sp, 12, 53, 3.8, -1, 10, m, -160); claw(sp, 52, 53, 3.8, 1, 10, m, -20)
        crab_legs(sp, m, (18, 46), 54, 2, 4)
        stalks(sp, m, [(28, 38, 28, 30), (36, 38, 36, 30)], z=10)
        rock = sp.poly([(15, 57), (13, 47), (19, 39), (29, 35), (41, 36), (49, 43), (51, 57)])
        sp.add(20, rock, m, name='body')
        sp.add(21, sp.line([(22, 44), (27, 48), (25, 53)], 1), dark(m, 0.7), outline=False, shade=False)
        return dict(base, face=(32, 29), edx=4, mouth=(32, 50), top=(32, 35), head=(32, 46, 18, 11),
                    back=[(24, 38), (34, 35), (43, 39)])
    if style == 'fiddler':     # jedne ogromne szczypce
        crab_legs(sp, m, (21, 25, 35, 39), 50, 4, 8)
        claw(sp, 16, 44, 4, -1, 16, m, -140)
        sp.add(14, sp.line([(40, 44), (46, 38), (48, 33)], 5), m)
        claw(sp, 49, 26, 10, 1, 17, m, -100)
        sp.add(20, sp.ell(30, 46, 13, 9), m, name='body')
        stalks(sp, m, [(26, 39, 25, 32), (33, 39, 34, 32)])
        return dict(base, face=(29.5, 31), edx=4.2, mouth=(30, 49), top=(30, 37), head=(30, 46, 13, 9),
                    back=[(22, 39), (30, 37.5), (38, 39)])
    if style == 'peek':        # chowa się pod kamieniem
        sp.add(10, sp.ell(32, 53, 13, 6), m, name='body')
        claw(sp, 15, 54, 4, -1, 11, m, -170); claw(sp, 49, 54, 4, 1, 11, m, -10)
        crab_legs(sp, m, (22, 42), 56, 2, 3)
        sp.add(25, sp.ell(32, 38, 17, 9) | sp.poly([(15, 41), (49, 41), (47, 46), (17, 46)]), 'grey')
        sp.add(26, sp.ell(26, 34, 4, 2), light('grey', 0.3), outline=False, shade=False)
        return dict(base, face=(32, 51), edx=4.5, mouth=None, top=(32, 32), head=(32, 53, 13, 6),
                    back=[(24, 34), (32, 32), (40, 34)])
    if style == 'spider':      # krab-pająk na długich nogach
        for d in (-1, 1):
            for i, (kx, ky, fx) in enumerate(((17, 30, 12), (14, 36, 8), (15, 44, 9))):
                sp.add(8, sp.line([(32 + d*7, 42 + i*2), (32 + d*(32 - kx), ky), (32 + d*(32 - fx), 58)], 2.5), m, shade=False)
            sp.add(14, sp.line([(32 + d*8, 46), (32 + d*12, 52)], 3.5), m)
            claw(sp, 32 + d*13, 55, 4.5, d, 15, m, 90 - d*30)
        sp.add(20, sp.ell(32, 42, 11.5, 9.5), m, name='body')
        return dict(base, face=(32, 41), edx=4.5, mouth=(32, 47), top=(32, 32), head=(32, 42, 11.5, 9.5),
                    back=[(25, 35), (32, 33), (39, 35)])
    # classic
    for d in (-1, 1):
        for i in range(3):
            x = 32 + d*(9 + i*3.5)
            sp.add(8, sp.line([(x, 48), (x + d*3, 54), (x + d*3, 58)], 2), dark(m, 0.75), outline=False, shade=False)
        sp.add(14, sp.line([(32 + d*12, 44), (32 + d*17, 38)], 4), m)
        claw(sp, 32 + d*19, 33, 6.5, d, 16, m, -60 if d > 0 else -120)
    sp.add(20, sp.ell(32, 45, 15, 10), m, name='body')
    stalks(sp, m, [(27, 38, 27, 31), (37, 38, 37, 31)])
    return dict(base, face=(32, 33), edx=5, mouth=(32, 48), top=(32, 35), head=(32, 45, 15, 10),
                back=[(24, 37), (32, 36), (40, 37)])

def body_mushroom(sp, S):
    m, lt = S['main'], S['light']
    stem = light(m, 0.75) if lum(lt) > 200 else lt
    sp.add(10, sp.ell(27, 57.5, 3.5, 2.5), stem); sp.add(10, sp.ell(37, 57.5, 3.5, 2.5), stem)
    sp.add(20, sp.ell(32, 46, 10, 11), stem, name='stem')
    cap = sp.ell(32, 33, 20, 14) & sp.rect(0, 0, 64, 36) | sp.ell(32, 35.5, 19, 3)
    sp.add(30, cap, m, name='cap')
    for (x, y, r) in ((24, 27, 2.5), (35, 24, 3), (42, 31, 2), (19, 33, 1.8)):
        sp.add(31, sp.ell(x, y, r, r), S['light'] if lum(S['light']) > lum(m) else 'white', outline=False, clip='cap')
    return dict(face=(32, 44), edx=4.5, mouth=(32, 49.5), top=(32, 19), head=(32, 33, 20, 14),
                ears=[(20, 26, -1), (44, 26, 1)], tail=(42, 52, 1), back=[(22, 24), (42, 24)],
                wings=[(20, 46, -1), (44, 46, 1)], side=False, belly=(32, 50, 6, 4, 'stem'),
                chest=(32, 50, 6, 4, 'stem'), pattern='cap', skin=stem)

def body_turtle(sp, S):
    m, lt = S['main'], S['light']; sh = S.get('shell', S['acc'])
    style = TURTLE_STYLE.get(S['num'], 'side')
    def plates(clip, pts):
        for (x, y) in pts:
            sp.add(21, sp.poly([(x-3.5, y), (x-2, y-3), (x+2, y-3), (x+3.5, y), (x+2, y+3), (x-2, y+3)]),
                   dark(sh, 0.82), outline=False, shade=False, clip=clip)
    if style == 'front':     # siedzi przodem, skorupa za plecami jak plecak
        sp.add(10, sp.ell(32, 42, 17, 15), sh, name='shell')
        plates('shell', [(19, 36), (45, 36), (18, 46), (46, 46)])
        B = sp.ell(32, 46, 10, 11) | sp.ell(25, 57, 4.5, 3) | sp.ell(39, 57, 4.5, 3)
        B |= limb(sp, 23, 42, 19, 48, 4.5, 4) | limb(sp, 41, 42, 45, 48, 4.5, 4)
        sp.add(20, B, m, name='bodyt')
        sp.add(21, sp.ell(32, 47, 7, 8.5), lt, clip='bodyt')
        sp.add(21.5, sp.line([(26, 44), (38, 44)], 1) | sp.line([(26, 49), (38, 49)], 1), dark(lt, 0.8), outline=False, shade=False, clip='bodyt')
        hx, hy, hr, hry = 32, 27, 11, 9.5
        sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
        return dict(face=(hx, hy + 1), edx=4.8, mouth=(hx, hy + 5.5), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                    ears=[(hx - 7, hy - 7, -1), (hx + 7, hy - 7, 1)], tail=(46, 54, 1), back=[(18, 31), (46, 31)],
                    wings=[(20, 40, -1), (44, 40, 1)], side=False, belly=None, chest=None, pattern='shell', skin=m)
    if style == 'swim':      # pływający żółw morski z dużymi płetwami
        sp.rot = -8; sp.rc = (34, 42)
        sp.add(8, sp.poly([(40, 46), (50, 52), (46, 54), (38, 50)]), dark(m, 0.85))
        sp.add(9, sp.poly([(26, 44), (18, 56), (12, 58), (16, 50), (24, 42)]), dark(m, 0.85))
        shell = sp.ell(35, 42, 18, 10) & sp.rect(0, 0, 64, 47)
        sp.add(20, shell, sh, name='shell')
        sp.add(22, sp.line([(17.5, 46.5), (52.5, 46.5)], 3), lt)
        plates('shell', [(29, 40), (39, 39), (34, 35), (46, 42)])
        sp.add(24, sp.poly([(30, 46), (22, 58), (16, 61), (20, 52), (26, 45)]), m)
        sp.add(24, limb(sp, 20, 42, 14, 38, 6, 6), m)
        hx, hy, hr, hry = 11, 34, 9, 8
        sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
        return dict(face=(hx, hy + 1), edx=3.8, mouth=(hx, hy + 5), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                    ears=[], tail=(53, 46, 1), back=[(30, 33), (38, 32), (46, 35)],
                    wings=[(40, 38, 1)], side=True, belly=None, chest=None, pattern='shell', skin=m)
    if style == 'peek':      # schowany w okrągłej skorupie, wygląda tylko główka
        sp.add(20, sp.ell(35, 44, 16, 14), sh, name='shell')
        plates('shell', [(30, 38), (40, 37), (35, 47), (45, 46), (26, 48)])
        sp.add(22, sp.ell(35, 56, 15, 3.5) & sp.ell(35, 44, 16, 14), lt, outline=False)
        sp.add(18, sp.ell(26, 57.5, 3, 2) | sp.ell(44, 57.5, 3, 2), m)
        hx, hy, hr, hry = 20, 48, 8.5, 7.5
        sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
        return dict(face=(hx, hy), edx=3.6, mouth=(hx, hy + 4.5), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                    ears=[], tail=(50, 52, 1), back=[(29, 31), (37, 30), (45, 34)],
                    wings=[(38, 36, 1)], side=True, belly=None, chest=None, pattern='shell', skin=m)
    if style == 'dome':      # wysoka kopuła, długie nogi, szyja w górę
        for x in (24, 46):
            sp.add(10, limb(sp, x, 46, x, 58, 6.5, 6) | sp.ell(x, 58, 4, 2.2), m)
        shell = sp.ell(36, 44, 15, 17) & sp.rect(0, 0, 64, 50)
        sp.add(20, shell, sh, name='shell')
        sp.add(22, sp.line([(20.5, 49.5), (51.5, 49.5)], 3), lt)
        plates('shell', [(31, 38), (41, 38), (36, 32), (36, 44), (27, 45), (45, 45)])
        sp.add(25, limb(sp, 24, 46, 18, 34, 7, 6), m)
        hx, hy, hr, hry = 16, 28, 9.5, 8.5
        sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
        return dict(face=(hx, hy + 1), edx=4, mouth=(hx, hy + 5), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                    ears=[], tail=(51, 48, 1), back=[(30, 29), (37, 27.5), (44, 30)],
                    wings=[(38, 30, 1)], side=True, belly=None, chest=None, pattern='shell', skin=m)
    if style == 'mountain':  # szeroka skorupa ze szczytami jak góra, długa szyja nisko
        sp.ox = 35; sp.s *= 0.92
        for x in (22, 32, 42, 52):
            sp.add(10 if x in (32, 52) else 13, limb(sp, x, 50, x, 58, 7, 6.5) | sp.ell(x, 58.5, 4.5, 2.2), m if x in (22, 42) else dark(m, 0.82))
        shell = sp.poly([(14, 52), (18, 40), (24, 34), (28, 30), (33, 25), (37, 22), (41, 26), (45, 31), (50, 33), (55, 40), (60, 52)])
        sp.add(20, shell, sh, name='shell')
        sp.add(21, sp.poly([(33, 25), (37, 22), (41, 26), (38, 27), (36, 25)]), 'white', outline=False, shade=False)
        sp.add(22, sp.line([(14, 52), (60, 52)], 3), lt)
        plates('shell', [(28, 42), (38, 38), (48, 44), (36, 48)])
        sp.add(25, limb(sp, 18, 48, 10, 42, 7, 6.5), m)
        hx, hy, hr, hry = 9, 38, 8.5, 8
        sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
        return dict(face=(hx, hy + 1), edx=3.6, mouth=(hx, hy + 4.5), top=(hx, hy - hry), head=(hx, hy, hr, hry),
                    ears=[], tail=(58, 50, 1), back=[(27, 31), (37, 23), (48, 33)],
                    wings=[(40, 30, 1)], side=True, belly=None, chest=None, pattern='shell', skin=m)
    # 'side' – klasyczny, z boku
    for x in (25, 43):
        sp.add(10, sp.rect(x-3, 50, x+3, 59), m)
    shell = sp.ell(36, 46, 17, 13) & sp.rect(0, 0, 64, 52)
    sp.add(20, shell, sh, name='shell')
    sp.add(22, sp.line([(19.5, 51.5), (52.5, 51.5)], 3), S['light'])
    plates('shell', [(30, 42), (40, 41), (35, 37)])
    sp.add(30, sp.ell(17, 41, 10, 9.5), m, name='head')
    return dict(face=(16, 42), edx=4.3, mouth=(16, 47), top=(17, 31.5), head=(17, 41, 10, 9.5),
                ears=[(10, 34, -1), (24, 34, 1)], tail=(52, 50, 1), back=[(29, 34), (37, 32.5), (45, 35)],
                wings=[(38, 38, 1)], side=True, belly=(17, 46, 5, 3, 'head'), chest=(17, 46, 5, 3, 'head'),
                pattern='shell', skin=m)

def body_fish(sp, S):
    m, ac, lt, f = S['main'], S['acc'], S['light'], S['f']
    style, rot = FISH_STYLE.get(S['num'], ('normal', 0))
    fin = ac if (lum(ac) < 240 and ac != m) else dark(m, 0.85)
    sp.rot = rot; sp.rc = (32, 40)
    sword = 'single horn' in f
    f.discard('single horn')
    if style == 'round':
        sp.add(10, sp.poly([(42, 40), (52, 32), (50, 40), (52, 48)]), fin)
        sp.add(12, sp.ell(33, 29.5, 5, 3.5), fin)
        body = sp.ell(31, 40, 13, 12); eye = (24, 37); back = [(28, 28), (34, 28)]
    elif style == 'puffer':
        sp.add(10, sp.poly([(42, 40), (50, 34), (49, 40), (50, 46)]), fin)
        body = sp.ell(30, 40, 14, 13.5); eye = (24, 37); back = [(22, 28), (30, 26), (38, 28)]
        for a in range(200, 341, 35):
            x, y = 30 + 15*math.cos(math.radians(a)), 40 + 14.5*math.sin(math.radians(a))
            sp.add(11, sp.poly([(x - 1.5, y + 1.5), (x + 2.5*math.cos(math.radians(a)), y + 2.5*math.sin(math.radians(a))), (x + 1.5, y + 1.5)]), fin, shade=False)
        S['f'].discard('icicles on its back') if False else None
    elif style == 'long':
        sp.add(10, sp.poly([(48, 40), (60, 28), (56, 40), (60, 52)]), fin)
        sp.add(12, sp.poly([(18, 34), (30, 26), (44, 32), (44, 35)]), fin)
        body = sp.ell(30, 40, 20, 8.5) | sp.poly([(9, 40), (14, 36), (14, 44)]); eye = (19, 38)
        back = [(22, 32), (30, 31), (38, 32)]
        if sword:
            sp.add(9, sp.poly([(11, 39), (-2, 40.5), (11, 42)]), BONE)
    elif style == 'tall':
        sp.add(10, sp.poly([(41, 40), (50, 33), (49, 40), (50, 47)]), fin)
        sp.add(11, sp.poly([(24, 30), (40, 14), (42, 18), (38, 34)]), fin)
        sp.add(11, sp.poly([(24, 50), (40, 64), (42, 60), (38, 46)]), fin)
        body = sp.ell(30, 40, 12.5, 12) | sp.poly([(16, 40), (30, 26), (42, 40), (30, 54)]); eye = (23, 37)
        back = [(28, 28), (34, 30)]
    elif style == 'veil':
        sp.add(10, sp.poly([(38, 38), (50, 28), (60, 26), (56, 34), (60, 40), (52, 40)]), fin, alpha=230)
        sp.add(10, sp.poly([(38, 42), (52, 42), (60, 46), (56, 52), (58, 58), (48, 52)]), fin, alpha=230)
        sp.add(12, sp.ell(30, 28.5, 7, 4.5) & sp.rect(0, 0, 64, 30), fin)
        body = sp.ell(28, 40, 13, 11); eye = (21, 37); back = [(24, 30), (32, 29)]
    elif style == 'diamond':
        sp.add(10, sp.poly([(44, 40), (54, 31), (52, 40), (54, 49)]), fin)
        body = sp.poly([(12, 40), (30, 23), (46, 40), (30, 57)]) | sp.ell(29, 40, 11, 11); eye = (22, 38)
        back = [(25, 29), (31, 25), (37, 30)]
    else:
        sp.add(10, sp.poly([(42, 40), (56, 29), (53, 40), (56, 51)]), fin)
        sp.add(12, sp.poly([(24, 31), (32, 22), (40, 31)]), fin)
        body = sp.ell(30, 40, 16, 12); eye = (21, 38); back = [(24, 29), (32, 28), (38, 30)]
    sp.add(20, body, m, name='body')
    sp.add(22, sp.ell(30, 49, 16, 5.5), lt, outline=False, clip='body')
    if style == 'diamond':
        sp.add(23, sp.line([(30, 25), (30, 55)], 1), light(m, 0.5), outline=False, shade=False, clip='body')
    sp.add(24, sp.poly([(eye[0] + 9, eye[1] + 4), (eye[0] + 16, eye[1] + 6), (eye[0] + 10, eye[1] + 10)]), light(m, 0.3), hl=False)
    return dict(face=eye, edx=0, mouth=None, top=(30, 28), head=(30, 40, 16, 12),
                ears=[(22, 30, -1), (34, 30, 1)], tail=(46, 40, 1), back=back,
                wings=[(32, 36, 1)], side=True, belly=None, chest=None, pattern='body', skin=m, fish=True)

def bull_extras(sp, S, A):
    hx, hy, hr, hry = A['head']
    A['bull'] = True
    my = hy + hry*0.42
    mz = sp.ell(hx, my, hr*0.55, hry*0.36)
    sp.add(32, mz, S['light'] if S['light'] != S['main'] else light(S['main'], 0.5), name='muzzle')
    A['nostrils'] = (hx, my - 1); A['mouth'] = (hx, my + 2.5); A['face'] = (hx, hy - 2)
    A['skin'] = S['light']
    feet = np.zeros((N, N), bool)
    for k in ('torso', 'body', 'far'):
        if k in sp.named: feet |= sp.named[k]
    hooves = feet & sp.rect(0, GROUND - 3.3, 64, 64)
    sp.add(22, hooves, '#5a3a2a', outline=False, hl=False)

def body_mermaid(sp, S):
    """Królowa Przypływu: główka-ośmiorniczka jak u Pulpi + syreni ogon."""
    m, lt, ac = S['main'], S['light'], S['acc']
    frill = S.get('hood', ac)
    hx, hy = 30, 27
    # syreni ogon zakręcony na bok, z łuskami i płetwą
    T = limb(sp, 30, 40, 31, 49, 14, 11) | limb(sp, 31, 49, 40, 56, 11, 8) | limb(sp, 40, 56, 49, 54, 8, 5)
    sp.add(18, T, m, name='tail')
    for (x, y) in ((29, 46), (34, 52), (41, 55)):
        sp.add(18.5, sp.ell(x, y, 2.5, 1.2), dark(m, 0.8), outline=False, shade=False, clip='tail')
    fc = frill if frill != m else lt
    sp.add(17, sp.poly([(47, 55), (51, 45), (55, 46), (53, 52), (60, 50), (59, 55), (52, 59)]), fc)
    # małe macki-rączki
    sp.add(19, sp.line([(20, 34), (16, 40), (17, 44), (20, 44)], 4), m)
    sp.add(19, sp.line([(40, 34), (44, 40), (43, 44), (40, 44)], 4), m)
    # falbanka jak u Pulpi
    pts = [(17, 34), (43, 34)] + [(43 - i*2.6, 42 + (2.2 if i % 2 else 0)) for i in range(11)]
    sp.add(22, sp.poly(pts), fc)
    # duża okrągła główka
    sp.add(30, sp.ell(hx, hy, 13.5, 12), m, name='head')
    return dict(face=(hx, hy + 1), edx=5.5, mouth=(hx, hy + 6), top=(hx, hy - 12), head=(hx, hy, 13.5, 12),
                ears=[], tail=(46, 54, 1), back=[], wings=[(18, 34, -1), (42, 34, 1)],
                side=False, belly=None, chest=None, pattern='tail', skin=m)

def body_vine(sp, S):
    """Linia Pędzik → Pnączwąż → Liananda: węże z pnączy, coraz dłuższe i okazalsze."""
    m, lt, ac, n = S['main'], S['light'], S['acc'], S['num']
    f = S['f']
    if n == 49:      # maluch: krótki, pulchny, wielka główka
        spiral = [(38 + (13 - t/60)*math.cos(math.radians(t)), 50 + (8.5 - t/90)*math.sin(math.radians(t)))
                  for t in range(0, 540, 15)]
        sp.add(8, sp.line(spiral, 7), m, name='coil')
        sp.add(9, sp.line(spiral[-6:], 2), dark(m, 0.75), outline=False, shade=False)
        sp.add(12, sp.line([(29, 53), (25, 47), (22, 41)], 8), m, name='coil')
        hx, hy, hr, hry = 21, 34, 12, 10.5
        tail = (50, 50, 1)
    elif n == 50:    # nastolatek: dłuższe, esowate ciało, kaptur z liści
        sp.add(8, sp.line([(13, 56), (25, 58), (39, 58), (49, 54), (52, 49)], 8), m, name='coil')
        sp.add(12, sp.line([(45, 56), (46, 48), (41, 42), (35, 39), (32, 34)], 8), m, name='coil')
        for a in (-165, -130, -90, -50, -15):
            leaf(sp, 30, 27, 20, 8, a, 18, 'dark green')
        sp.add(9, sp.line([(20, 55), (17, 50), (19, 47), (21, 49)], 1.6), 'dark green', outline=False, shade=False)
        hx, hy, hr, hry = 30, 26, 11, 9.5
        tail = (51, 50, 1)
    else:            # Liananda: długi, zwinięty w pętlę, z kwiatową kryzą
        loop = [(33 + 21*math.cos(math.radians(t)), 53 + 5.5*math.sin(math.radians(t))) for t in range(-100, 200, 15)]
        sp.add(8, sp.line(loop, 9), m, name='coil')
        sp.add(12, sp.line([(44, 49), (38, 45), (32, 39), (29, 34)], 9.5), m, name='coil')
        sp.add(7, sp.line([(13, 52), (9, 47), (9, 42), (12, 40)], 3), m, shade=False)
        leaf(sp, 12, 40, 9, 5, -40, 7.5)
        hx, hy, hr, hry = 28, 26, 11.5, 10
        pc = S.get('mane', ac)
        for i in range(10):
            a = math.radians(i * 36 + 18)
            sp.add(17, sp.ell(hx + math.cos(a)*12.5, hy + math.sin(a)*11, 4.2, 4.2), pc)
        for i in range(10):
            a = math.radians(i * 36)
            sp.add(17.5, sp.ell(hx + math.cos(a)*10.5, hy + math.sin(a)*9.5, 3.5, 3.5), light(pc, 0.45))
        S.pop('mane', None); f.discard('long tail'); f.discard('sprout on the head')
        # kwiatek na głowie
        fx, fy = hx + 3, hy - hry - 1
        for i in range(5):
            a = math.radians(i * 72 - 90)
            sp.add(56, sp.ell(fx + math.cos(a)*2.6, fy + math.sin(a)*2.6, 2.1, 2.1), pc)
        sp.add(56.5, sp.ell(fx, fy, 1.3, 1.3), 'yellow', outline=False, shade=False)
        tail = (52, 50, 1)
    sp.add(30, sp.ell(hx, hy, hr, hry), m, name='head')
    S.pop('hood', None)
    back = [(18, 49), (50, 49)] if n == 51 else []
    return dict(face=(hx, hy + 1), edx=4.8 if n != 49 else 5.2, mouth=(hx, hy + 6), top=(hx, hy - hry),
                head=(hx, hy, hr, hry), ears=[], tail=tail, back=back, wings=[], side=True,
                belly=None, chest=None, pattern='coil', skin=m)

BODY_FN = dict(mermaid=body_mermaid, vine=body_vine, biped=body_biped, quad=body_quad, octo=body_octo, ghost=body_ghost, serpent=body_serpent,
               insect=body_insect, bird=body_bird, bat=body_bat, blob=body_blob, star=body_star, crab=body_crab,
               mushroom=body_mushroom, turtle=body_turtle, fish=body_fish)

# ------------------------------------------------------------------ features
def ears(sp, S, A):
    m, lt, ac = S['main'], S['light'], S['acc']
    f = S['f']; inner = lt if lum(lt) != lum(m) else light(m, 0.4)
    for (x, y, d) in A['ears']:
        if 'cat ears' in f and S['num'] == -1:   # Oliwek: szerokie, zaokrąglone uszka
            bx = x - d*1
            sp.add(25, sp.poly([(bx-7, y+4), (bx-5 + d*1, y-3), (bx-1.2 + d*3, y-9.5), (bx + d*3.5, y-10.5),
                                (bx+1.2 + d*3.5, y-9.5), (bx+5 + d*1.5, y-3), (bx+7, y+4)]), m)
            sp.add(25.1, sp.poly([(bx-4, y+3), (bx-2.5 + d*1.5, y-2), (bx + d*3, y-7), (bx+2.5 + d*1.5, y-2), (bx+4, y+3)]),
                   'pale pink', outline=False, shade=False)
        elif 'cat ears' in f:
            sp.add(25, sp.poly([(x-5.5 + d*0.5, y+4), (x+d*2.5, y-8), (x+5.5 + d*0.5, y+4)]), m)
            sp.add(25.1, sp.poly([(x-2.5 + d*0.5, y+3), (x+d*2, y-4), (x+2.5 + d*0.5, y+3)]), 'pale pink' if lum(m) < 200 else inner, outline=False, shade=False)
        elif 'leaf-shaped ears' in f:
            leaf(sp, x, y+2, 12, 6, -90 + d*35, 25, m if S['type'] == 'grass' else ac)
        elif 'fur tufts for ears' in f:
            sp.add(25, sp.poly([(x-3, y+3), (x+d*3, y-6), (x+d*0.5, y-1), (x-d*1, y-5), (x+3, y+3)]), light(m, 0.15))
        elif A.get('bull'):
            hx, hy, hr, hry = A['head']
            ex = hx + d*(hr + 1.5)
            sp.add(35, sp.ell(ex, hy - hry*0.3, 4.2, 2.3), m)
            sp.add(35.1, sp.ell(ex + d*0.5, hy - hry*0.3, 2.2, 1), inner, outline=False, shade=False)
        elif 'droopy ears' in f:
            ex = A['head'][0] + d*(A['head'][2] - 1)
            sp.add(35, sp.ell(ex, A['head'][1] - 1, 3.8, 6.5), dark(m, 0.75) if ac == m else ac)
        elif 'long bunny ears' in f:
            es = BUNNY_STYLE.get(S['num'], ('up', None))[0]
            if es == 'up':
                path = [(x + d*1.5, y + 1), (x + d*1.5, y - 16)]
            elif es == 'v':
                path = [(x, y + 1), (x + d*8, y - 14)]
            elif es == 'back':
                path = [(x, y + 1), (x + 6 + d*1, y - 8), (x + 13 + d*1, y - 11)]
            elif es == 'lop1' and d > 0:
                path = [(x, y + 1), (x + 2, y - 6), (x + 7, y - 6), (x + 10, y + 1)]
            elif es == 'lop2':
                path = [(x, y), (x + d*4, y - 2), (x + d*8, y + 6), (x + d*8, y + 12)]
            elif es == 'long':
                path = [(x, y), (x + d*3, y - 4), (x + d*6, y + 6), (x + d*6, y + 19)]
            else:
                path = [(x + d*1.5, y + 1), (x + d*1.5, y - 16)]
            z = 35 if es in ('lop2', 'long') else 25
            sp.add(z, sp.line(path, 7), m)
            sp.add(z + 0.1, sp.line(path[1:] if len(path) > 2 else path, 2.5), inner, outline=False, shade=False)
        elif 'pointy ears' in f:
            sp.add(25, sp.poly([(x-3.5, y+3), (x+d*5, y-9), (x+3.5, y+3)]), m)
            sp.add(25.1, sp.poly([(x-1.5, y+2), (x+d*3, y-5), (x+1.5, y+2)]), inner, outline=False, shade=False)
        elif 'round ears' in f:
            sp.add(25, sp.ell(x, y, 4.5, 4.5), m)
            sp.add(25.1, sp.ell(x, y+0.5, 2.3, 2.3), inner, outline=False, shade=False)
        elif 'wing-like ears' in f:
            ex = A['head'][0] + d*(A['head'][2] + 1)
            sp.add(25, sp.poly([(ex - d*3, A['head'][1]-6), (ex + d*7, A['head'][1]-12), (ex + d*6, A['head'][1]-6),
                                (ex + d*8, A['head'][1]-4), (ex - d*1, A['head'][1])]), ac)

def head_acc(sp, S, A):
    f, m, ac, lt = S['f'], S['main'], S['acc'], S['light']
    tx, ty = A['top']; hx, hy, hr, hry = A['head']
    if A.get('bull'):
        for d in (-1, 1):
            x = hx + d*hr*0.55; y = hy - hry*0.62
            sp.add(26, sp.poly([(x - d*2.5, y + 2.5), (x + d*3, y - 1), (x + d*7, y - 5), (x + d*8, y - 11),
                                (x + d*9.5, y - 5), (x + d*6, y + 1.5), (x + d*1, y + 3.5)]), BONE)
    elif 'two small horns' in f:
        for d in (-1, 1):
            x = hx + d*hr*0.5; y = hy - hry*0.75
            sp.add(26, sp.poly([(x-2.5, y+2), (x + d*3.5, y-7), (x+2.5, y+1)]), BONE)
    if 'single horn' in f:
        sp.add(26, sp.poly([(tx-2.5, ty+3), (tx+1, ty-8), (tx+2.5, ty+3)]), BONE if lum(ac) > 230 or ac == m else light(ac, 0.2))
    if 'big flame instead of hair' in f:
        flame(sp, tx, ty+5, 14, 7, 27)
    if 'small flame on the head' in f:
        flame(sp, tx, ty+2, 8, 3.5, 27)
    if 'feather crest' in f:
        c = ac if ac != 'white' else m
        for a in (-25, 0, 25):
            leaf(sp, tx, ty+2, 10, 4, -90 + a, 26, c)
    if 'curl on top of the head' in f:
        sp.add(55, sp.line([(tx, ty+1), (tx-1, ty-3), (tx+2, ty-6), (tx+4, ty-4), (tx+2, ty-2)], 2.2), dark(m, 0.85), outline=False, shade=False)
    if 'sprout on the head' in f:
        sp.add(55, sp.line([(tx, ty+1), (tx, ty-4)], 1.6), '#3a9a3a', outline=False, shade=False)
        leaf(sp, tx, ty-4, 6, 3.5, -150, 56); leaf(sp, tx, ty-4, 6, 3.5, -30, 56)
    if 'leaf on the head' in f:
        leaf(sp, tx-1, ty+1, 10, 5, -60, 56)
    if 'crown' in f:
        cy = ty + 1
        pts = [(tx-6, cy), (tx-6, cy-6), (tx-3, cy-3), (tx, cy-8), (tx+3, cy-3), (tx+6, cy-6), (tx+6, cy)]
        sp.add(57, sp.poly(pts), GOLD)
        sp.add(57.1, sp.ell(tx, cy-2, 1.2, 1.2), '#e5484d', outline=False, shade=False)
    if 'bow on the head' in f:
        bx, by = tx + hr*0.45, ty + 2
        c = ac if ac != m else 'red'
        sp.add(57, sp.poly([(bx, by), (bx-6, by-4), (bx-6, by+3)]) | sp.poly([(bx, by), (bx+6, by-4), (bx+6, by+3)]), c)
        sp.add(57.1, sp.ell(bx, by, 1.8, 1.8), c)
    if 'crystal on the head' in f:
        c = ac if ac not in ('black', m) else 'pale sky blue'
        if S['body'] == 'star': c = 'pale sky blue'
        sp.add(56, sp.poly([(tx, ty-9), (tx+4, ty-3), (tx, ty+2), (tx-4, ty-3)]), c)
        sp.add(56.1, sp.poly([(tx-1, ty-6), (tx, ty-7), (tx, ty-2), (tx-2, ty-3)]), 'white', outline=False, shade=False)
    if 'tiny mushroom on the head' in f:
        x = tx + 2
        sp.add(56, sp.rect(x-1.5, ty-4, x+1.5, ty+1), BONE)
        sp.add(56.1, sp.ell(x, ty-4, 5, 4) & sp.rect(0, 0, 64, ty-3), '#e5484d')
        sp.add(56.2, sp.ell(x-2, ty-6, 0.9, 0.9) | sp.ell(x+1.5, ty-6.5, 0.9, 0.9), 'white', outline=False, shade=False)
    if 'star on the head' in f:
        sp.add(56, sp.poly(star_pts(tx+1, ty-3, 6, 2.8)), GOLD)
    if 'lightning bolt on the head' in f:
        sp.add(56, sp.poly(bolt_pts(tx+1, ty+2, 12)), 'yellow' if m not in ('yellow',) else ac)
    if 'snow cap' in f:
        cap = sp.ell(hx, hy - hry*0.55, hr*0.85, hry*0.55) & sp.rect(0, 0, 64, hy - hry*0.45)
        cap |= sp.ell(hx - 5, hy - hry*0.45, 2.2, 2.6) | sp.ell(hx + 4, hy - hry*0.45, 2, 2.2)
        sp.add(54, cap, 'white')
    if 'little hat' in f:
        c = ac if ac not in ('white', m) else 'blue'
        sp.add(57, sp.rect(tx-8, ty, tx+8, ty+2.5), c)
        sp.add(57.1, sp.ell(tx, ty-1, 5.5, 5) & sp.rect(0, 0, 64, ty+1), c)
        sp.add(57.2, sp.rect(tx-5, ty-1, tx+5, ty+0.5), 'white', outline=False, shade=False)
    if 'antennae' in f:
        for d in (-1, 1):
            x0 = tx + d*3; x1 = tx + d*8; y1 = ty - 8
            sp.add(24, sp.line([(x0, ty+2), (x0 + d*2, ty-4), (x1, y1)], 1.5), dark(m, 0.5), outline=False, shade=False)
            sp.add(24.1, sp.ell(x1, y1, 2, 2), ac if ac not in ('white',) else m)
    if 'halo' in f:
        hy2 = ty - 7
        M = sp.ell(tx, hy2, 8, 3) & ~sp.ell(tx, hy2, 5.5, 1.5)
        sp.add(58, M, GOLD, shade=False)

def back_feat(sp, S, A):
    f, m, ac, lt = S['f'], S['main'], S['acc'], S['light']
    P = A['back']
    if 'moss on its back' in f:
        for (x, y) in P:
            sp.add(28, sp.ell(x, y, 4.5, 3), 'green' if ac == 'green' else LEAF)
    if 'leaves on its back' in f:
        for i, (x, y) in enumerate(P):
            leaf(sp, x, y+2, 10, 5, -90 + (i - len(P)/2)*25, 11, LEAF)
    if 'back plates' in f:
        c = ac if ac not in (m, 'white') else light(m, 0.35)
        if lum(c) > 235: c = light(m, 0.35)
        for (x, y) in P:
            sp.add(11, sp.poly([(x-4, y+3), (x-3, y-4), (x, y-7), (x+3, y-4), (x+4, y+3)]), c)
    if 'back spikes' in f or 'icicles on its back' in f:
        ice = 'icicles on its back' in f
        c = ('white' if lum(m) < 220 else 'pale sky blue') if ice else (ac if ac not in (m,) else dark(m, 0.8))
        if not ice and lum(rgb(c) if isinstance(c, tuple) else c) > 240: c = dark(m, 0.8)
        for (x, y) in P:
            sp.add(11, sp.poly([(x-3, y+3), (x+0.5, y-8), (x+3, y+3)]), c)
    if 'flames along its back' in f:
        for (x, y) in P:
            flame(sp, x, y+3, 10, 3.5, 11)
    if 'crystals on its back' in f:
        c = ac if ac not in ('white',) else 'pale sky blue'
        if S['body'] == 'turtle': c = 'pale sky blue'
        for i, (x, y) in enumerate(P):
            sp.add(11 if S['body'] != 'turtle' else 23, sp.poly([(x-2.5, y+3), (x-2.5, y-3), (x, y-8), (x+2.5, y-3), (x+2.5, y+3)]), c)

def wings(sp, S, A):
    f, m, ac, lt = S['f'], S['main'], S['acc'], S['light']
    W = A['wings']; side = A['side']
    def each(fn):
        if side:
            x, y, d = W[0]
            fn(x+4, y-2, 1, 4, True); fn(x, y, 1, 26, False)
        else:
            for (x, y, d) in W: fn(x, y, d, 5, False)
    if 'clear insect wings' in f:
        def g(x, y, d, z, back):
            sp.add(z, sp.ell(x + d*7, y - 8, 5, 8), '#dff4ff', alpha=190, shade=False)
            sp.add(z, sp.ell(x + d*9, y - 1, 4, 5), '#dff4ff', alpha=190, shade=False)
        each(g)
    if 'butterfly wings' in f:
        def g(x, y, d, z, back):
            sp.add(z, sp.ell(x + d*9, y - 8, 8, 9), ac if ac != m else lt)
            sp.add(z, sp.ell(x + d*8, y + 3, 5.5, 6), ac if ac != m else lt)
            sp.add(z+0.1, sp.ell(x + d*10, y - 9, 2.5, 2.5), m, outline=False)
        each(g)
    if 'bat wings' in f:
        c = dark(m, 0.7) if ac in (m, 'white') or lum(ac) > 200 else ac
        def g(x, y, d, z, back):
            pts = [(x, y-4), (x + d*8, y-12), (x + d*18, y-10), (x + d*16, y-3), (x + d*13, y-5),
                   (x + d*11, y+1), (x + d*7, y-1), (x + d*3, y+4)]
            sp.add(z, sp.poly(pts), c if not back else dark(c, 0.8))
        each(g)
    for key, big in (('wide spread wings', 2), ('feathered wings', 1), ('small wings', 0), ('leaf wings', -1), ('fin-like wings', -2)):
        if key not in f: continue
        def g(x, y, d, z, back, big=big):
            c = m if lum(lt) == lum(m) or S['body'] == 'bird' else lt
            if big == 2:
                pts = [(x, y-3), (x + d*6, y-14), (x + d*19, y-17), (x + d*18, y-12), (x + d*20, y-9),
                       (x + d*17, y-6), (x + d*18, y-2), (x + d*13, y-1), (x + d*12, y+3), (x + d*4, y+4)]
                sp.add(z, sp.poly(pts), m if not back else dark(m, 0.8))
                sp.add(z+0.1, sp.line([(x + d*5, y-8), (x + d*16, y-13)], 1.5), light(m, 0.3), outline=False, shade=False)
            elif big == 1:
                sp.add(z if back else 33, sp.poly([(x, y-5), (x + d*7, y-8), (x + d*9, y), (x + d*5, y+5), (x, y+3)]), dark(m, 0.9))
            elif big == 0:
                sp.add(z if back else 33, sp.poly([(x, y-4), (x + d*7, y-9), (x + d*8, y-2), (x + d*3, y+3)]), c)
            elif big == -1:
                leaf(sp, x, y-2, 11, 6, (-150 if d < 0 else -30), z if back else 33, LEAF)
            else:
                sp.add(z if back else 33, sp.ell(x + d*4, y+1, 3, 6.5), m)
        each(g)

def tail(sp, S, A):
    f, m, ac, lt = S['f'], S['main'], S['acc'], S['light']
    x, y, d = A['tail']; z = 6
    if 'fish tail' in f:
        sp.add(z, sp.line([(x-3, y), (x+4, y+2), (x+7, y-2)], 5), m)
        sp.add(z+0.1, sp.poly([(x+6, y-2), (x+13, y-9), (x+11, y-1), (x+13, y+5)]), ac if ac != m else lt)
    if 'thin tail' in f or 'leaf-tipped tail' in f or 'tail with a flame on the tip' in f or 'spade-tipped tail' in f or 'tufted tail' in f:
        pts = [(x-2, y), (x+5, y-2), (x+9, y-7), (x+10, y-13)]
        if A.get('cat'): pts = [(x-2, y), (x+5, y+1), (x+9, y-2), (x+11, y-7), (x+14, y-10)]
        sp.add(z, sp.line(pts, 2.5 if not A.get('cat') else 3), m, shade=False)
        ex, ey = pts[-1]
        if 'leaf-tipped tail' in f: leaf(sp, ex, ey+1, 9, 5, -80, z+0.2)
        if 'tail with a flame on the tip' in f: flame(sp, ex, ey+2, 9, 3.5, z+0.2)
        if 'spade-tipped tail' in f:
            sp.add(z+0.2, sp.poly([(ex, ey-6), (ex+4, ey), (ex, ey+2), (ex-4, ey)]), dark(m, 0.8))
        if 'tufted tail' in f: sp.add(z+0.2, sp.ell(ex, ey-1, 3, 3.5), ac)
    if 'bushy tail' in f:
        sp.add(z, sp.ell(x+6, y-7, 5.5, 9), m)
        sp.add(z+0.1, sp.ell(x+7, y-14, 3, 3), lt, outline=False)
    if 'ribbon-like tail' in f:
        c = ac if ac != m else lt
        sp.add(z, sp.line([(x-2, y), (x+4, y+3), (x+8, y-1), (x+12, y+2), (x+15, y-2)], 3), c, shade=False)
    if 'club tail' in f:
        sp.add(z, sp.line([(x-2, y), (x+6, y-1), (x+10, y-3)], 4), m)
        sp.add(z+0.1, sp.ell(x+12, y-4, 4.5, 4), dark(m, 0.85))
        sp.add(z+0.2, sp.poly([(x+11, y-7), (x+12, y-11), (x+14, y-7)]), ac if ac != m else BONE)
    if 'stubby tail' in f:
        sp.add(z, sp.ell(x+1, y, 3.5, 3.5), lt if lum(lt) > lum(m) else light(m, 0.4))
    if 'lightning-bolt tail' in f:
        c = 'yellow' if m != 'yellow' else ac
        sp.add(z, sp.poly([(x-2, y+2), (x+6, y-2), (x+4, y-5), (x+11, y-9), (x+9, y-12), (x+16, y-17),
                           (x+7, y-14), (x+8, y-11), (x+1, y-8), (x+3, y-5), (x-3, y-2)]), c)
    if 'long tail' in f:
        sp.add(z, sp.line([(x-2, y), (x+6, y), (x+11, y-4), (x+13, y-10), (x+11, y-14)], 3.5), m)
    if 'curly tail' in f:
        sp.add(z, sp.line([(x-2, y), (x+4, y-3), (x+6, y-8), (x+3, y-10), (x+1, y-7), (x+3, y-5)], 2.5), m, shade=False)
    if 'feathered tail' in f:
        c = ac if ac not in ('white',) else m
        for a in (-50, -25, 0):
            leaf(sp, x-2, y, 12, 4.5, a, z, c)
    if 'droplet tail' in f and S['body'] != 'ghost':
        sp.add(z, sp.poly([(x-2, y-4), (x+8, y+2), (x-2, y+4)]), m)

def markings(sp, S, A):
    f, m, lt = S['f'], S['main'], S['light']
    if S.get('lighter belly') and A.get('belly'):
        bx, by, rx, ry, clip = A['belly']
        c = S['lighter belly']
        if c == m: c = light(m, 0.45)
        sp.add(40, sp.ell(bx, by, rx, ry), c, outline=False, clip=clip, hl=False)
    if S.get('light chest patch') and A.get('chest'):
        bx, by, rx, ry, clip = A['chest']
        c = S['light chest patch']
        if c == m or c == 'black': c = light(m, 0.45)
        sp.add(40, sp.ell(bx, by, rx, ry), c, outline=False, clip=clip, hl=False)
    if 'mane' in S:
        hx, hy, hr, hry = A['head']
        M = sp.poly(star_pts(hx, hy, hr + 5, hr + 0.5, rot=-90, n=9))
        sp.add(26, M, S['mane'])
    p = S['pat']
    if not p: return
    c = S['patc']
    if c == m: c = dark(m, 0.7)
    clip = A['pattern']; rng = random.Random(S['num'])
    M = sp.named.get(clip)
    if M is None or not M.any(): return
    ys, xs = np.nonzero(M); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    # back-transform to design coords
    inv = lambda X, Y: (32 + (X - sp.ox)/sp.s, GROUND + (Y - sp.gy)/sp.s)
    (dx0, dy0), (dx1, dy1) = inv(x0, y0), inv(x1, y1)
    W, H = dx1 - dx0, dy1 - dy0
    z = 41
    if p == 'spots':
        for i in range(5):
            x = dx0 + W*(0.2 + 0.6*rng.random()); y = dy0 + H*(0.2 + 0.6*rng.random())
            sp.add(z, sp.ell(x, y, 1.8, 1.8), c, outline=False, clip=clip, shade=False)
    elif p == 'patches':
        for i in range(2):
            x = dx0 + W*(0.25 + 0.5*i) + rng.uniform(-2, 2); y = dy0 + H*(0.35 + 0.3*rng.random())
            sp.add(z, sp.ell(x, y, 4, 3.2), c, outline=False, clip=clip, shade=False)
    elif p in ('bands', 'stripes'):
        n, w = (2, 2.4) if p == 'bands' else (3, 1.6)
        for i in range(n):
            y = dy0 + H*(0.35 + 0.5*i/max(1, n-1)) if n > 1 else dy0 + H/2
            if S['body'] in ('serpent',):
                x = dx0 + W*(0.3 + 0.4*i/max(1, n-1))
                sp.add(z, sp.line([(x, dy0-2), (x+3, dy1+2)], w*1.3), c, outline=False, clip=clip, shade=False)
            else:
                sp.add(z, sp.line([(dx0-2, y), (dx1+2, y+1)], w), c, outline=False, clip=clip, shade=False)
    elif p == 'zigzag markings':
        for yy in (0.4, 0.7):
            y = dy0 + H*yy
            pts = [(dx0 + W*t/6, y + (-1.5 if i % 2 else 1.5)) for i, t in enumerate(range(7))]
            sp.add(z, sp.line(pts, 1.6), c, outline=False, clip=clip, shade=False)
    elif p == 'star markings':
        for i in range(3):
            x = dx0 + W*(0.25 + 0.25*i) + rng.uniform(-1, 1); y = dy0 + H*(0.3 + 0.45*rng.random())
            sp.add(z, sp.poly(star_pts(x, y, 3, 1.3)), c, outline=False, clip=clip, shade=False)
    elif p == 'diamond pattern':
        for i in range(3):
            for j in range(2):
                x = dx0 + W*(0.25 + 0.25*i) + (W*0.12 if j else 0); y = dy0 + H*(0.35 + 0.3*j)
                sp.add(z, sp.poly([(x, y-2.5), (x+2, y), (x, y+2.5), (x-2, y)]), c, outline=False, clip=clip, shade=False)

# ------------------------------------------------------------------ face
EYES = {
 'sparkly': ([".ooo.", "owwoo", "owwio", "oiiio", "oiiwo", ".ooo."], [".oo.", "owoo", "owio", "oiwo", ".oo."]),
 'round':   ([".oo.", "owoo", "oooo", ".oo."], ["oo", "wo", "oo"]),
 'dot':     (["oo", "oo"], ["o", "o"]),
 'narrow':  (["oo...", ".oooo", ".owio", "..oo."], ["o...", "oooo", "owio", ".oo."]),
 'happy':   (["..o..", ".o.o.", "o...o"], [".o.", "o.o"]),
 'glow':    ([".ooo.", "owggo", "ogggo", "ogggo", ".ooo."], [".oo.", "owgo", "oggo", ".oo."]),
 'sleepy':  (["ooooo", "oiiio", ".ooo."], ["oooo", ".oo."]),
 'wide':    ([".ooo.", "owwwo", "owdwo", "owwwo", ".ooo."], [".oo.", "owdo", "owwo", ".oo."]),
}
MOUTHS = {
 'smile': (["o...o", ".ooo."], ["o.o", ".o."]),
 'cute':  (["o....o", ".otto.", "..oo.."], ["o..o", ".tt."]),
 'cat':   (["o.o.o", ".o.o."], ["o.o.o", ".o.o."]),
 'fang':  (["o...o", ".ooo.", ".f..."], ["o..o", ".oo.", ".f.."]),
 'grin':  (["oooooo", "owwwwo", ".oooo."], ["oooo", "owwo", ".oo."]),
 'open':  (["ooooo", "odddo", ".oto."], ["ooo", "oto", ".o."]),
 'o':     ([".oo.", "oddo", ".oo."], [".o.", "odo", ".o."]) if False else ([".oo.", "oddo", ".oo."], ["oo", "oo"]),
 'wavy':  ([".o..o", "o.oo."], [".o.o", "o.o."]),
}

def stamp(pts, rows, cx, cy, cmap, mirror=False):
    h = len(rows); w = len(rows[0])
    x0 = cx - w//2; y0 = cy - h//2
    for j, r in enumerate(rows):
        if mirror: r = r[::-1]
        for i, ch in enumerate(r):
            if ch in cmap: pts.append((x0+i, y0+j, cmap[ch]))

def face(sp, S, A):
    big = sp.s >= 0.88; k = 0 if big else 1
    skin = A['skin']
    dk = (30, 24, 40) if lum(skin) > 90 else (12, 10, 18)
    glowc = light(S.get('glow', 'yellow'), 0.1) if S.get('glow') else (255, 236, 110)
    if S.get('glow') in ('pale green',): glowc = (190, 255, 120)
    if S['eyes'] == 'glow' and lum(glowc) < 120: glowc = (255, 236, 110)
    iris = rgb(S['iris']) if S['iris'] else (74, 60, 96)
    if S['eyes'] == 'sleepy': iris = dark(skin, 0.55)
    cmap = {'o': dk, 'w': (255, 255, 255), 'i': iris, 'g': glowc, 'd': dk}
    fx, fy = sp.T(*A['face']); fx, fy = round(fx), round(fy)
    edx = A['edx']*sp.s
    pts = []
    rows = EYES[S['eyes']][k]
    if A.get('fish'):
        stamp(pts, EYES['sparkly' if S['eyes'] in ('sparkly', 'round') else S['eyes']][k], fx, fy, cmap)
    else:
        lx, rx = round(fx - edx), round(fx + edx)
        stamp(pts, rows, lx, fy, cmap); stamp(pts, rows, rx, fy, cmap, mirror=(S['eyes'] == 'narrow'))
        if S['eyes'] not in ('glow',) and lum(skin) > 60:
            bl = (255, 120, 150, 150)
            for x in (lx - 2, lx - 1, rx + 1, rx + 2):
                pts.append((x, fy + (4 if big else 3), bl))
    if A.get('cat'):   # wąsiki
        wc = dark(skin, 0.45)
        mx, my = sp.T(*A['mouth']); mx, my = round(mx), round(my)
        HM = sp.named.get('head')
        for d in (-1, 1):
            for i in range(3):
                for (x, y) in ((mx + d*(4 + i), my - 1 - (i >= 2)), (mx + d*(4 + i), my + 1)):
                    if HM is not None and 0 <= x < N and 0 <= y < N and HM[y, x] and HM[y, x + d] if 0 <= x + d < N else False:
                        pts.append((x, y, wc))
    if A.get('nostrils'):
        nx, ny = sp.T(*A['nostrils']); nx, ny = round(nx), round(ny)
        nc = dark(S['light'], 0.45)
        for x in (nx - 2, nx + 1): pts.append((x, ny, nc)); pts.append((x + (1 if x < nx else 0), ny, nc))
    mo = S['mouth']
    if A.get('mouth') and mo:
        mx, my = sp.T(*A['mouth']); mx, my = round(mx), round(my)
        mc = dict(o=dark(skin, 0.4) if lum(skin) > 90 else (20, 16, 26), w=(255, 255, 255), f=(255, 255, 255),
                  d=(90, 32, 48), t=(255, 123, 143))
        if S['num'] in (1, 2, 3):   # kocie noski-kropki
            nk = (25, 20, 28)
            if S['num'] == 1: nose = [(mx, my-2)]
            else: nose = [(mx, my-2)]
            pts += [(x, y, nk) for x, y in nose]
        stamp(pts, MOUTHS[mo][k], mx, my, mc)
    sp.pix(50, pts)

# ------------------------------------------------------------------ main
SIZE = {'tiny': 0.76, 'medium-sized': 0.88, 'big': 1.0, 'large, majestic': 1.0}

def draw(S):
    s = SIZE[S['size']] if S['num'] != 9 else 1.0
    s = {49: 0.76, 50: 0.9, 51: 1.0}.get(S['num'], s)
    floating = S['body'] in ('ghost', 'fish', 'insect', 'bat') or S['num'] == 114
    lift = 4 if floating else 0
    if BIRD_STYLE.get(S['num']) in ('fly', 'glide') and S['body'] == 'bird': lift = 7
    if TURTLE_STYLE.get(S['num']) == 'swim' and S['body'] == 'turtle': lift = 6
    if S['body'] == 'insect' and INSECT_STYLE.get(S['num']) in ('beetle_side', 'beetle', 'caterpillar'): lift = 0
    if BUNNY_STYLE.get(S['num'], (0, 0))[1] in ('jump', 'float', 'leap'): lift = 7
    gy = GROUND - lift
    sp = Sprite(s, 32, gy)
    if S['num'] in (4, 5, 6, 147): S['bull'] = True
    if S['num'] == 1: S['iris'] = '#e0303a'; S['eyes'] = 'sparkly'
    if S['num'] == 2: S['mouth'] = 'cat'
    if S['num'] in (49, 50, 51): S['body'] = 'vine'
    if S['num'] == 9: S['body'] = 'mermaid'; S['f'].discard('fish tail')
    A = BODY_FN[S['body']](sp, S)
    if S.get('bull'): bull_extras(sp, S, A)
    ears(sp, S, A); head_acc(sp, S, A); back_feat(sp, S, A); wings(sp, S, A); tail(sp, S, A)
    markings(sp, S, A); face(sp, S, A)
    outer = dark(S['main'], 0.33) if lum(S['main']) > 70 else (14, 12, 20)
    glow = S.get('glow')
    if S['stage'] == 'legend' and not glow: glow = light(S['acc'] if S['acc'] != 'white' else S['main'], 0.2)
    img = sp.render(outer=outer, glow=glow)
    if S['stage'] == 'legend':
        px = img.load()
        for (x, y) in ((6, 10), (57, 14), (8, 44), (55, 40), (30, 4)):
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                px[x+dx, y+dy] = (255, 250, 200, 255) if (dx, dy) == (0, 0) else (255, 220, 90, 230)
    return img

if __name__ == '__main__':
    src, out, prev = sys.argv[1], sys.argv[2], sys.argv[3]
    specs = parse(src)
    assert len(specs) == 150, len(specs)
    SC = 2; CELL = N*SC; COLS = 15; ROWS = 10
    sheet = Image.new('RGBA', (COLS*CELL, ROWS*CELL), (0, 0, 0, 0))
    LBL = 22
    pv = Image.new('RGBA', (COLS*CELL, ROWS*(CELL+LBL)), (255, 255, 255, 255))
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 12)
    dpv = ImageDraw.Draw(pv)
    for S in specs:
        i = S['num'] - 1; c, r = i % COLS, i // COLS
        im = draw(S).resize((CELL, CELL), Image.NEAREST)
        sheet.alpha_composite(im, (c*CELL, r*CELL))
        pv.alpha_composite(im, (c*CELL, r*(CELL+LBL)))
        t = f"{S['num']}. {S['name']}"
        w = dpv.textlength(t, font=font)
        dpv.text((c*CELL + (CELL-w)/2, r*(CELL+LBL) + CELL + 3), t, fill=(40, 40, 50), font=font)
    sheet.save(out); pv.save(prev)
    print('ok', sheet.size, pv.size)
