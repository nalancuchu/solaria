#!/usr/bin/env python3
"""Grafika otoczenia Solarii: kafelki, budynki, wnętrza, ludziki, przedmioty i tła walk.

Styl jest ten sam co u Solków (grafika/generuj_solki.py), żeby wszystko do siebie pasowało:
  * każdy kształt to jedna część w jednym, płaskim kolorze,
  * część ma cień na dolnej-prawej krawędzi (kolor × 0,8), blask na górnej-lewej (rozjaśnienie 45%)
    i obrys w ciemniejszym odcieniu własnego koloru (× 0,5),
  * cały przedmiot dostaje ciemny obrys zewnętrzny.
Do tego zasady w duchu Game Boya: kafelki 32×32 piksele, mało odcieni, prosty i spokojny teren
(płaski kolor i drobne znaczki zamiast plam), prosta wysoka trawa w powtarzalny wzór.

Uruchom:  python3 generuj_otoczenie.py      (potrzebuje Pillow i NumPy)
Wynik:    otoczenie.png (atlas), otoczenie-tla.png (tła walk), otoczenie.json (spis kawałków)
Potem:    python3 osadz_otoczenie.py        (wbudowuje grafikę w grę)
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
T = 32

# ------------------------------------------------------------------ kolory
def rgb(c):
    if isinstance(c, (tuple, list)): return tuple(int(v) for v in c[:3])
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
def hexc(c): return '#%02x%02x%02x' % tuple(int(max(0, min(255, round(v)))) for v in rgb(c))
def dark(c, f=0.6): return tuple(int(v * f) for v in rgb(c))
def light(c, f=0.4): return tuple(int(v + (255 - v) * f) for v in rgb(c))
def lum(c): r, g, b = rgb(c); return 0.299 * r + 0.587 * g + 0.114 * b
def outer_of(c): return dark(c, 0.33) if lum(c) > 70 else (14, 12, 20)   # jak u Solków

# ------------------------------------------------------------------ rysunek z części (jak Solki)
class Spr:
    """Obrazek w×h składany z części. pad: zapas na brzegach (kształty mogą wychodzić poza kafelek,
    żeby sąsiednie kafelki łączyły się bez obrysu na styku)."""
    def __init__(s, w=T, h=T, pad=3):
        s.w, s.h, s.p = w, h, pad
        s.W, s.H = w + 2 * pad, h + 2 * pad
        yy, xx = np.mgrid[0:s.H, 0:s.W]
        s.X, s.Y = xx - pad + 0.5, yy - pad + 0.5
        s.parts = []
    # kształty
    def ell(s, cx, cy, rx, ry, rot=0.0):
        dx, dy = s.X - cx, s.Y - cy
        if rot:
            c, si = math.cos(rot), math.sin(rot); dx, dy = dx * c + dy * si, -dx * si + dy * c
        return (dx / rx) ** 2 + (dy / ry) ** 2 <= 1
    def rect(s, x0, y0, x1, y1): return (s.X >= x0) & (s.X < x1) & (s.Y >= y0) & (s.Y < y1)
    def poly(s, pts):
        m = np.zeros(s.X.shape, bool)
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[i - 1]
            with np.errstate(divide='ignore', invalid='ignore'):
                xc = (xj - xi) * (s.Y - yi) / ((yj - yi) or 1e-9) + xi
            m ^= ((yi > s.Y) != (yj > s.Y)) & (s.X < xc)
        return m
    def line(s, pts, w=1.0):
        r = 0.72 if w <= 1 else w / 2; m = np.zeros(s.X.shape, bool)
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy or 1e-9
            t = np.clip(((s.X - ax) * dx + (s.Y - ay) * dy) / L, 0, 1)
            m |= (ax + t * dx - s.X) ** 2 + (ay + t * dy - s.Y) ** 2 <= r * r
        return m
    def none(s): return np.zeros(s.X.shape, bool)
    # części
    def add(s, M, col, outline=True, shade=True, hl=True, alpha=255):
        s.parts.append(('part', M, rgb(col), outline, shade, hl, alpha)); return M
    def dots(s, pts):   # [(x, y, kolor)] – pojedyncze piksele na wierzchu
        s.parts.append(('dots', [(int(x), int(y), rgb(c)) for x, y, c in pts]))
    def render(s, outer=None):
        C = np.zeros((s.H, s.W, 4), np.float32)
        def sh(M, dx, dy):
            o = np.zeros_like(M); H, W = M.shape
            o[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)] = M[max(0, dy):H - max(0, -dy) if dy < 0 else H, max(0, dx):W - max(0, -dx) if dx < 0 else W][:H - abs(dy), :W - abs(dx)]
            return o   # o[y,x] = M[y+dy, x+dx]
        for p in s.parts:
            if p[0] == 'dots':
                for x, y, c in p[1]:
                    X, Y = x + s.p, y + s.p
                    if 0 <= X < s.W and 0 <= Y < s.H: C[Y, X, :3] = c; C[Y, X, 3] = 255
                continue
            _, M, col, outl, shade, hl, alpha = p
            if not M.any(): continue
            layer = np.zeros((s.H, s.W, 3), np.float32); layer[:] = col
            if shade:
                lit = M & sh(M, 2, 2) & sh(M, 1, 3)
                layer[M & ~lit] = dark(col, 0.8)
                if hl:
                    h = M & lit & ~sh(M, -1, -1) & ~sh(M, -2, -2)
                    layer[h] = light(col, 0.45)
            if outl:
                er = M & sh(M, 1, 0) & sh(M, -1, 0) & sh(M, 0, 1) & sh(M, 0, -1)
                layer[M & ~er] = dark(col, 0.5)
            a = alpha / 255
            C[M, :3] = C[M, :3] * (1 - a) + layer[M] * a
            C[M, 3] = np.maximum(C[M, 3], alpha)
        if outer is not None:
            sil = C[:, :, 3] > 0
            ring = (sh(sil, 1, 0) | sh(sil, -1, 0) | sh(sil, 0, 1) | sh(sil, 0, -1)) & ~sil
            C[ring, :3] = rgb(outer); C[ring, 3] = 255
        return C[s.p:s.p + s.h, s.p:s.p + s.w].copy()

def blank(w=T, h=T): return np.zeros((h, w, 4), np.float32)
def flat(col, w=T, h=T):
    a = blank(w, h); a[:, :, :3] = rgb(col); a[:, :, 3] = 255; return a
def over(dst, src, x=0, y=0):
    """Nakłada src (RGBA) na dst w miejscu (x, y)."""
    h, w = src.shape[:2]; H, W = dst.shape[:2]
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return dst
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; d = dst[y0:y1, x0:x1]
    a = s[:, :, 3:4] / 255
    d[:, :, :3] = d[:, :, :3] * (1 - a) + s[:, :, :3] * a
    d[:, :, 3] = np.maximum(d[:, :, 3], s[:, :, 3])
    return dst
def setpx(a, x, y, c, alpha=255):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]: a[y, x, :3] = rgb(c); a[y, x, 3] = alpha
def shadow(w, h, cx, cy, rx, ry, alpha=70):
    a = blank(w, h); yy, xx = np.mgrid[0:h, 0:w]
    m = ((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2 <= 1
    a[m, :3] = (20, 16, 40); a[m, 3] = alpha; return a

# ------------------------------------------------------------------ krainy
#   ground: trawa/piasek/śnieg   path: ścieżki   tall: wysoka trawa   mark: znaczki na ziemi
THEMES = {
    'gaj':      dict(ground='#7ccf5a', path='#ead08c', tall='#3fa84a', mark='tuft', tree='oliwka', deco='fontanna',
                     flowers=['#ff5a5a', '#ffd84a', '#ffffff']),
    'wiatraki': dict(ground='#b4d05a', path='#ecd69e', tall='#86b03e', mark='tuft', tree='oliwka', deco='wiatrak',
                     flowers=['#ffd84a', '#ff7a3a', '#ffffff']),
    'plaza':    dict(ground='#f4dea6', path='#c8945c', planks=True, tall='#62bc56', mark='shell', tree='palma', deco='woda',
                     flowers=['#ff8ab4', '#ffffff']),
    'grota':    dict(ground='#76625a', path='#bca88c', tall='#6c7256', mark='pebble', tree='skala', deco='krysztal',
                     flowers=['#c890ff', '#80dcff']),
    'fiesta':   dict(ground='#e4b676', path='#f4dcae', tall='#9cbc52', mark='pebble', tree='pomarancza', deco='lampion',
                     flowers=['#ff4a5a', '#ffd84a', '#ff9a2a']),
    'azulejo':  dict(ground='#98d88a', path='#f2f6fa', tall='#48ae5a', mark='tuft', tree='palma', deco='mozaika',
                     flowers=['#3a7ad8', '#ffffff', '#ffd84a'], tiles=True),
    'las':      dict(ground='#5fa84c', path='#caa878', tall='#2e8c3c', mark='tuft', tree='las', deco='pien',
                     flowers=['#ffffff', '#ffd84a']),
    'noc':      dict(ground='#4c7e86', path='#8e8eb0', tall='#356a70', mark='tuft', tree='noc', deco='latarnia',
                     flowers=['#b4a4ff', '#fff6a0']),
    'zamek':    dict(ground='#8e927c', path='#b6b0a0', tall='#647c54', mark='pebble', tree='las', deco='posag',
                     flowers=['#a884d8', '#ffffff'], cobble=True),
    'snieg':    dict(ground='#f2f7fc', path='#c8d6e6', tall='#b6d8e8', mark='snow', tree='sosna', deco='balwan',
                     flowers=['#80b4ff', '#ffffff']),
}

def ground_tile(t, v):
    """Ziemia: jeden płaski kolor + kilka drobnych znaczków (bez plam)."""
    d = THEMES[t]; g = d['ground']; a = flat(g); rng = random.Random(v * 7 + sum(map(ord, t)))
    dk, lt = dark(g, 0.82), light(g, 0.35)
    # znaczki rozłożone równo: po jednym w losowym miejscu każdej ćwiartki (czasem pominięty)
    for qy in range(2):
        for qx in range(2):
            if rng.random() < 0.3: continue
            x, y = qx * 16 + rng.randint(3, 10), qy * 16 + rng.randint(4, 11)
            if d['mark'] == 'tuft':      # mała kępka "w"
                for (dx, dy) in ((0, 0), (1, 1), (2, 0), (3, 1), (4, 0)): setpx(a, x + dx, y + dy, dk)
            elif d['mark'] == 'pebble':  # kamyczek
                setpx(a, x, y, lt); setpx(a, x + 1, y, dk); setpx(a, x, y + 1, dk); setpx(a, x + 1, y + 1, dark(g, 0.7))
            elif d['mark'] == 'shell':   # ziarenka piasku / muszelka
                setpx(a, x, y, dk); setpx(a, x + 2, y + 1, dk); setpx(a, x + 1, y + 3, lt)
            elif d['mark'] == 'snow':    # błękitny błysk na śniegu
                setpx(a, x, y, dark(g, 0.88)); setpx(a, x + 1, y + 1, dark(g, 0.9))
    return a

# --- ścieżki i woda: kafelki zależne od sąsiadów (maska 4 bity: n=1, e=2, s=4, w=8) ---
def edge_tile(base, inner_col, mask, inset=2, outline=None, deco=None, radius=3):
    """Na `base` kładzie obszar w kolorze inner_col; od strony sąsiada innego rodzaju zostawia
    brzeg (inset px) i ciemną linię. Rogi zewnętrzne są zaokrąglone."""
    n, e, s, w = [(mask >> i) & 1 for i in range(4)]
    yy, xx = np.mgrid[0:T, 0:T]; X, Y = xx + 0.5, yy + 0.5
    l = 0 if w else inset; r = T if e else T - inset; t = 0 if n else inset; b = T if s else T - inset
    m = (X >= l) & (X < r) & (Y >= t) & (Y < b)
    for (cn, cw, cx, cy, sx, sy) in ((n, w, l + radius, t + radius, -1, -1), (n, e, r - radius, t + radius, 1, -1),
                                     (s, w, l + radius, b - radius, -1, 1), (s, e, r - radius, b - radius, 1, 1)):
        if not cn and not cw:
            m &= ~(((X - cx) * sx > 0) & ((Y - cy) * sy > 0) & ((X - cx) ** 2 + (Y - cy) ** 2 > radius * radius))
    a = base.copy()
    a[m, :3] = inner_col if deco is None else deco[m, :3]
    if outline is not None:
        sm = np.pad(m, 1, mode='edge')
        border = m & ~(sm[:-2, 1:-1] & sm[2:, 1:-1] & sm[1:-1, :-2] & sm[1:-1, 2:])
        # brzeg tylko tam, gdzie styka się z innym terenem (nie na krawędzi kafelka przy tym samym terenie)
        a[border, :3] = outline
    return a

def inner_corner(base_col, outline, corner, radius=3):
    """Mały kawałek tła (z linią) w wewnętrznym rogu, gdy po skosie nie ma tego samego terenu."""
    a = blank(); yy, xx = np.mgrid[0:T, 0:T]; X, Y = xx + 0.5, yy + 0.5
    cx = 0 if corner in ('nw', 'sw') else T; cy = 0 if corner in ('nw', 'ne') else T
    d2 = (X - cx) ** 2 + (Y - cy) ** 2
    a[d2 <= (radius - 0.2) ** 2, :3] = rgb(base_col); a[d2 <= (radius - 0.2) ** 2, 3] = 255
    ring = (d2 > (radius - 0.2) ** 2) & (d2 <= (radius + 0.9) ** 2)
    a[ring, :3] = rgb(outline); a[ring, 3] = 255
    return a

def path_fill(t):
    """Wzór wnętrza ścieżki 32×32 (powtarzalny)."""
    d = THEMES[t]; p = d['path']; a = flat(p); rng = random.Random(sum(map(ord, t)) + 3)
    if d.get('tiles'):   # Azulejo: biało-niebieskie płytki
        blue = '#3a72c8'
        for ty in (0, 16):
            for tx in (0, 16):
                for i in range(16): setpx(a, tx + i, ty, dark(p, 0.86)); setpx(a, tx, ty + i, dark(p, 0.86))
                cx, cy = tx + 8, ty + 8
                for dy in range(-5, 6):
                    for dx in range(-5, 6):
                        if abs(dx) + abs(dy) == 5 or (abs(dx) + abs(dy) <= 2): setpx(a, cx + dx, cy + dy, blue)
                setpx(a, cx, cy, '#ffd84a')
        return a
    if d.get('planks'):  # pomost z desek (port)
        for y in range(0, T, 8):
            a[y + 7, :, :3] = dark(p, 0.7); a[y, :, :3] = light(p, 0.25)
            for x in ((5 + y * 2) % 32, (21 + y * 2) % 32):
                a[y:y + 7, x, :3] = dark(p, 0.7)
                setpx(a, (x + 3) % T, y + 3, dark(p, 0.6))
        return a
    if d.get('cobble'):  # kocie łby przy zamku
        for row in range(4):
            for col in range(5):
                x0 = col * 8 - (4 if row % 2 else 0); y0 = row * 8
                for i in range(7): setpx(a, (x0 + i) % T, y0 + 7, dark(p, 0.78))
                setpx(a, (x0 + 7) % T, y0 + 3, dark(p, 0.78)); setpx(a, (x0 + 7) % T, y0 + 4, dark(p, 0.78))
                setpx(a, (x0 + 1) % T, y0 + 1, light(p, 0.4))
        return a
    for (x, y) in ((6, 7), (21, 4), (13, 19), (26, 23), (4, 26)):
        x += rng.randint(-1, 1); y += rng.randint(-1, 1)
        setpx(a, x, y, dark(p, 0.84)); setpx(a, x + 1, y, dark(p, 0.84))
        if rng.random() < 0.5: setpx(a, x, y - 1, light(p, 0.45))
    return a

def water_fill(t, v=0):
    W = '#4aa8e8'; a = flat(W); lt = light(W, 0.55)
    for (x, y) in ((5 + v * 3, 8), (18, 17 + v), (8, 25 - v)):
        for i in range(4): setpx(a, x + i, y - (1 if i in (1, 2) else 0), lt)
    return a

def tall_tile(t):
    """Wysoka trawa: tło w kolorze trawy i dwa przesunięte rzędy prostych, wąskich, ciemniejszych źdźbeł."""
    c = THEMES[t]['tall']; a = flat(c); s = Spr(T, T, 3)
    for row in range(2):
        for i in range(-1, 5):
            bx, by = i * 8 + (4 if row else 0), row * 16 + 15
            s.add(s.poly([(bx, by), (bx + 3, by - 12), (bx + 6, by)]), dark(c, 0.72), outline=False, shade=False, hl=False)
    return over(a, s.render(None))

def tall_front(t):
    """Przednie źdźbła, którymi trawa zasłania nogi ludzika (32×12)."""
    c = THEMES[t]['tall']; s = Spr(T, 12, 0)
    for i in range(5):
        bx = 2 + i * 6
        s.add(s.poly([(bx, 12), (bx + 3, 2), (bx + 6, 12)]), dark(c, 0.72), outline=False, shade=False, hl=False)
    return s.render(None)

def flowers_tile(t, v):
    d = THEMES[t]; s = Spr(T, T, 2); rng = random.Random(40 + v)
    spots = [(8, 9), (22, 7), (14, 21), (26, 24), (5, 25)]
    rng.shuffle(spots)
    for (x, y) in spots[:3 + v]:
        col = rng.choice(d['flowers']); x += rng.randint(-1, 1); y += rng.randint(-1, 1)
        petals = s.ell(x - 1.6, y, 1.6, 1.6) | s.ell(x + 1.6, y, 1.6, 1.6) | s.ell(x, y - 1.6, 1.6, 1.6) | s.ell(x, y + 1.6, 1.6, 1.6)
        s.add(petals, col, shade=False)
        s.dots([(x - 0.5, y - 0.5, '#ffc83a')])
    return s.render(None)

# ------------------------------------------------------------------ drzewa, krzaki, skały
def tree(kind):
    """Drzewo 32×40 (wystaje 8 px w górę ponad swój kafelek)."""
    s = Spr(T, 40, 2); sh = shadow(T, 40, 16, 36.5, 12, 3.5)
    if kind in ('pomarancza', 'oliwka', 'las', 'noc'):
        leaf = {'pomarancza': '#3c9c48', 'oliwka': '#8aa860', 'las': '#2f7a40', 'noc': '#2f5e6e'}[kind]
        bark = {'oliwka': '#8a7a66'}.get(kind, '#8a5a34')
        if kind == 'oliwka':
            s.add(s.poly([(11, 37), (13, 30), (12, 24), (15, 21), (17, 25), (20, 21), (21, 23), (18, 29), (20, 37)]), bark)
        else:
            s.add(s.rect(13, 22, 19, 37) | s.poly([(11, 37), (13, 32), (19, 32), (21, 37)]), bark)
        if kind == 'las':
            crown = s.ell(16, 14, 13, 12) | s.ell(10, 20, 7, 6) | s.ell(22, 20, 7, 6) | s.ell(16, 5, 7, 5)
        elif kind == 'oliwka':
            crown = s.ell(10, 15, 7.5, 6.5) | s.ell(22, 15, 7.5, 6.5) | s.ell(16, 10, 9, 7) | s.ell(16, 19, 7, 5)
        else:
            crown = s.ell(16, 14, 14, 12) | s.ell(9, 19, 6.5, 5.5) | s.ell(23, 19, 6.5, 5.5)
        s.add(crown, leaf)
        # kilka łuków liści (prosta faktura)
        for (x, y) in ((10, 11), (19, 8), (22, 16), (13, 18)):
            s.add(s.line([(x, y), (x + 2, y + 1.2), (x + 4, y)], 1) & crown, dark(leaf, 0.75), outline=False, shade=False)
        if kind == 'pomarancza':
            for (x, y) in ((9, 14), (20, 9), (24, 18), (14, 20), (16, 12), (8, 9)):
                s.add(s.ell(x, y, 1.9, 1.9), '#ff9a2a', outline=False, hl=False)
                s.dots([(x - 1, y - 1, '#ffd890')])
        if kind == 'oliwka':
            for (x, y) in ((9, 13), (18, 8), (23, 16), (14, 19), (6, 17)):
                s.dots([(x, y, '#4a3a5a'), (x, y + 1, '#2e2440')])
        if kind == 'noc':
            s.dots([(9, 10, '#fff6a0'), (22, 18, '#fff6a0'), (14, 23, '#e8ffa0')])
        out = s.render(outer_of(leaf))
    elif kind == 'sosna':
        s.add(s.rect(14, 29, 18, 37), '#8a5a34')
        tiers = [(3, 20, 31), (6, 12, 23), (9, 4, 15)]
        for (l, top, bot) in tiers:
            s.add(s.poly([(16, top - 2), (32 - l, bot), (l, bot)]), '#3a7a5a')
            s.add(s.poly([(16, top - 2), (21 - l * 0.3, top + 4), (18, top + 3), (16, top + 5), (14, top + 3), (11 + l * 0.3, top + 4)]), '#f6faff', outline=False)
        out = s.render(outer_of('#3a7a5a'))
    elif kind == 'palma':
        s.add(s.line([(17, 37), (16, 26), (15, 18), (16, 11)], 4.5), '#c08a52')
        for y in (16, 21, 26, 31): s.add(s.line([(13.5, y), (18.5, y + 0.6)], 1), '#9a6a3a', outline=False, shade=False)
        def leaf(ang, L, drop):
            a = math.radians(ang); top, bot = [], []
            for i in range(9):
                tt = i / 8; x = 16 + math.cos(a) * L * tt; y = 11 + math.sin(a) * L * tt + drop * tt * tt
                wd = 2.6 * math.sin(math.pi * min(1, tt * 1.1 + 0.08)); top.append((x, y - wd)); bot.append((x, y + wd * 0.6))
            return s.poly(top + bot[::-1])
        for ang, L, drop in ((200, 13, 4), (-20, 13, 4), (160, 12, 7), (20, 12, 7), (235, 10, 1), (-55, 10, 1), (-90, 7, 0)):
            s.add(leaf(ang, L, drop), '#46b05a')
        s.add(s.ell(14.5, 13, 2, 2), '#7a4a2a', outline=False); s.add(s.ell(17.5, 13.5, 2, 2), '#7a4a2a', outline=False)
        out = s.render(outer_of('#46b05a'))
    return over(sh, out)

def rock_wall(v):
    """Skalna ściana groty – pełny kafelek z głazami."""
    a = flat('#3e322c'); s = Spr(T, T, 3); rng = random.Random(v)
    for (cx, cy, rx, ry) in ((8, 8, 8, 7), (24, 9, 8, 7.5), (9, 24, 8.5, 7.5), (24, 24, 8, 7)):
        s.add(s.ell(cx + rng.uniform(-1, 1), cy + rng.uniform(-1, 1), rx, ry), '#8c7a6c')
    if v == 1:
        s.add(s.poly([(20, 14), (22, 5), (24, 14)]), '#c890ff'); s.add(s.poly([(23, 14), (26, 8), (27, 14)]), '#a070e0')
    return over(a, s.render(None))

def bush():
    s = Spr(T, T, 2); sh = shadow(T, T, 16, 27.5, 12, 3.5)
    s.add(s.ell(16, 16, 12, 10) | s.ell(9, 19, 6, 5.5) | s.ell(23, 19, 6, 5.5), '#3e9a42')
    for (x, y) in ((10, 13), (19, 10), (20, 18)):
        s.add(s.line([(x, y), (x + 2, y + 1.2), (x + 4, y)], 1), dark('#3e9a42', 0.75), outline=False, shade=False)
    return over(sh, s.render(outer_of('#3e9a42')))

def rock():
    s = Spr(T, T, 2); sh = shadow(T, T, 16, 27.5, 13, 4)
    s.add(s.poly([(4, 26), (5, 16), (10, 8), (19, 6), (26, 10), (29, 19), (27, 27)]), '#a8a294')
    s.add(s.line([(17, 15), (20, 19), (24, 18)], 1), '#76716a', outline=False, shade=False)
    return over(sh, s.render(outer_of('#a8a294')))

def berry(col):
    s = Spr(8, 8, 2); s.add(s.ell(4, 4.2, 2.8, 2.8), col, outline=False); s.dots([(3, 3, '#ffffff')])
    return s.render(outer_of(col))

# ------------------------------------------------------------------ ozdoby krain
def deco(kind):
    s = Spr(T, 40, 2); sh = blank(T, 40); main = '#bbb2a2'
    if kind == 'fontanna':
        sh = shadow(T, 40, 16, 37, 14, 3)
        s.add(s.ell(16, 31, 14, 6.5), '#c8c0b0'); s.add(s.ell(16, 30, 11, 4), '#4aa8e8', hl=False)
        s.add(s.rect(14, 16, 18, 30), '#c8c0b0'); s.add(s.ell(16, 16, 6, 2.5), '#c8c0b0')
        s.add(s.ell(16, 12, 2, 4), '#8ad4ff', outline=False)
    elif kind == 'wiatrak':
        sh = shadow(T, 40, 16, 37.5, 9, 2.5); main = '#f6f2e6'
        s.add(s.poly([(9, 38), (11, 18), (21, 18), (23, 38)]), '#f6f2e6')
        s.add(s.rect(14, 29, 18, 38), '#8a5030')
        s.add(s.poly([(8, 19), (16, 10), (24, 19)]), '#d86a42')
        for (dx, dy) in ((0, -12), (12, 0), (0, 12), (-12, 0)):
            s.add(s.line([(16, 15), (16 + dx, 15 + dy)], 2.5), '#a07850', shade=False)
        s.add(s.ell(16, 15, 1.8, 1.8), '#5a3a22', outline=False)
    elif kind == 'woda':
        main = '#d8c48c'
        s.add(s.rect(1, 9, 31, 39), '#d8c48c'); s.add(s.rect(4, 12, 28, 36), '#4aa8e8', hl=False)
        s.add(s.line([(8, 18), (13, 18)], 1) | s.line([(17, 28), (23, 28)], 1), '#a8dcff', outline=False, shade=False)
    elif kind == 'krysztal':
        sh = shadow(T, 40, 16, 37.5, 9, 2.5); main = '#a64fc4'
        s.add(s.poly([(16, 10), (23, 23), (16, 37), (9, 23)]), '#b468dc')
        s.add(s.poly([(16, 12), (19, 23), (16, 35)]), '#e0b0ff', outline=False, shade=False)
        s.add(s.poly([(25, 20), (29, 28), (25, 36), (21, 28)]), '#7ad6ff')
    elif kind == 'lampion':
        main = '#5a3216'
        s.add(s.rect(15, 14, 17, 38) | s.rect(6, 12, 26, 14), '#6a3c1c', shade=False)
        s.add(s.ell(9, 19, 4, 4.6), '#ff5a3a'); s.add(s.ell(23, 19, 4, 4.6), '#ffd84a')
        s.dots([(8, 17, '#ffe8b0'), (22, 17, '#fff6d0')])
    elif kind == 'mozaika':
        main = '#3a72c8'
        s.add(s.rect(3, 11, 29, 37), '#ffffff', hl=False)
        for i in range(3):
            for j in range(3):
                s.add(s.rect(5 + i * 8, 13 + j * 8, 11 + i * 8, 19 + j * 8), '#3a72c8' if (i + j) % 2 else '#ffd84a', hl=False)
    elif kind == 'pien':
        main = '#8a5a34'
        s.add(s.ell(16, 30, 11, 6) | s.rect(5, 24, 27, 30), '#8a5a34')
        s.add(s.ell(16, 24, 10.5, 5), '#d8a868', hl=False)
        s.add(s.ell(16, 24, 6, 2.8) & ~s.ell(16, 24, 4.5, 1.8), '#b08048', outline=False, shade=False)
    elif kind == 'latarnia':
        sh = shadow(T, 40, 16, 38, 6, 2); main = '#3a3a4a'
        s.add(s.rect(14, 16, 18, 38) | s.rect(11, 35, 21, 38), '#4a4a5c')
        s.add(s.ell(16, 13, 5.5, 5.5), '#fff6a0', shade=False)
        s.add(s.rect(11, 6, 21, 8), '#4a4a5c')
    elif kind == 'posag':
        sh = shadow(T, 40, 16, 38, 10, 2)
        s.add(s.rect(8, 31, 24, 38), '#a09a8c')
        s.add(s.rect(12, 18, 20, 31) | s.rect(9, 21, 23, 24), '#c0baac')
        s.add(s.ell(16, 15, 5, 5), '#c0baac')
    elif kind == 'balwan':
        sh = shadow(T, 40, 16, 37.5, 9, 2.5); main = '#c8d8e8'
        s.add(s.ell(16, 29, 8.5, 7.5), '#ffffff'); s.add(s.ell(16, 18.5, 6, 5.5), '#ffffff')
        s.add(s.rect(11, 10, 21, 13) | s.rect(13, 6, 19, 11), '#3a3a4a')
        s.add(s.poly([(16, 19), (21, 20), (16, 21)]), '#ff9a2a', outline=False, shade=False)
        s.dots([(13, 17, '#222222'), (18, 17, '#222222'), (16, 27, '#222222'), (16, 31, '#222222')])
    return over(sh, s.render(outer_of(main)))


def mill_big():
    """Duży wiatrak na 2×2 pola (64×104: 40 px skrzydeł i dachu wystaje nad podstawę)."""
    W, H = 64, 104
    s = Spr(W, H, 2); sh = shadow(W, H, 32, 100, 26, 5)
    wall, roof, wood = '#f6f2e6', '#d86a42', '#a07850'
    s.add(s.poly([(14, 101), (19, 46), (45, 46), (50, 101)]), wall)                 # wieża
    s.add(s.rect(14, 97, 50, 101), '#c8bca4', hl=False)                             # cokół
    s.add(s.ell(32, 92, 6, 6) | s.rect(26, 92, 38, 101), '#8a5030')                 # drzwi
    s.add(s.ell(32, 64, 3.5, 4.5), '#4a6a8a', hl=False)                             # okienko
    s.add(s.ell(25, 79, 2.5, 3.2) | s.ell(39, 79, 2.5, 3.2), '#4a6a8a', hl=False)
    s.add(s.poly([(15, 48), (32, 24), (49, 48)]), roof)                             # dach
    s.add(s.rect(14, 46, 50, 50), dark(roof, 0.85), hl=False)
    hub = (32, 38)
    for k in range(4):                                                              # skrzydła (X)
        a = math.radians(45 + 90 * k); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
        tip = (hub[0] + ux * 31, hub[1] + uy * 31)
        r0, r1 = 8, 30
        blade = [(hub[0] + ux * r0, hub[1] + uy * r0), (hub[0] + ux * r1, hub[1] + uy * r1),
                 (hub[0] + ux * r1 + px * 7, hub[1] + uy * r1 + py * 7), (hub[0] + ux * r0 + px * 5, hub[1] + uy * r0 + py * 5)]
        s.add(s.poly(blade), '#f0e4c8', shade=False)
        for f in (0.45, 0.7):                                                       # kratka na płótnie
            q = r0 + (r1 - r0) * f
            s.add(s.line([(hub[0] + ux * q, hub[1] + uy * q), (hub[0] + ux * q + px * (5 + 2 * f), hub[1] + uy * q + py * (5 + 2 * f))], 1), wood, outline=False, shade=False)
        s.add(s.line([hub, tip], 2.6), wood, shade=False)
    s.add(s.ell(hub[0], hub[1], 3.2, 3.2), '#5a3a22')
    return over(sh, s.render(outer_of(wall)))

# ------------------------------------------------------------------ przeszkody terenu
def ledge_tile(t, d):
    """Murek/skarpa: z tego pola można tylko zeskoczyć w stronę d (v ^ < >)."""
    g = THEMES[t]['ground']; a = ground_tile(t, 0)
    lip = dark(g, 0.72); edge = dark(g, 0.45); top = light(g, 0.3)
    a[19:20, :, :3] = top; a[20:26, :, :3] = lip; a[24:26, :, :3] = dark(g, 0.6); a[26:27, :, :3] = edge
    a[27:30, :, :3] = a[27:30, :, :3] * 0.82 + np.array(dark(g, 0.5)) * 0.18
    for x in range(3, 32, 8): a[21:23, x:x + 3, :3] = dark(g, 0.62)
    k = {'v': 0, '>': 1, '^': 2, '<': 3}[d]
    return np.ascontiguousarray(np.rot90(a, k))

def sand_tile(t):
    """Głęboki piasek: nie da się po nim biec."""
    g = dark(THEMES[t]['ground'], 0.9); a = flat(g); dk, lt = dark(g, 0.8), light(g, 0.3)
    for y0 in (5, 15, 25):
        for x in range(32):
            y = y0 + int(round(1.5 * math.sin((x + y0) / 3.0)))
            setpx(a, x, y, dk); setpx(a, x, y - 1, lt)
    return a

def ice_tile():
    a = flat('#cfeaf6'); s = Spr(T, T, 0)
    s.add(s.line([(4, 22), (12, 14)], 1.2) | s.line([(20, 30), (30, 20)], 1.2), '#ffffff', outline=False, shade=False)
    s.add(s.line([(18, 6), (22, 10), (27, 9)], 1) | s.line([(3, 6), (7, 8)], 1), '#9ccbe4', outline=False, shade=False)
    return over(a, s.render(None))

def boulder():
    s = Spr(T, T, 2); sh = shadow(T, T, 16, 28, 13, 3.5); col = '#9a8e80'
    s.add(s.ell(16, 17, 13, 11.5), col)
    s.add(s.line([(10, 12), (14, 16), (12, 21)], 1) | s.line([(20, 20), (24, 17)], 1), dark(col, 0.6), outline=False, shade=False)
    return over(sh, s.render(outer_of(col)))

def hollow_log():
    """Pusty pień – wejście do tunelu w lesie."""
    s = Spr(T, T, 2); sh = shadow(T, T, 16, 28.5, 14, 3); col = '#8a5a34'
    s.add(s.ell(16, 26, 13, 4.5) | s.rect(3, 9, 29, 26), col)
    s.add(s.ell(16, 9, 13, 4.5), '#c8945c', hl=False)
    s.add(s.ell(16, 9, 8, 2.4) & ~s.ell(16, 9, 6, 1.4), '#a8743c', outline=False, shade=False)
    s.add(s.poly([(9, 27), (9, 19), (12, 15), (20, 15), (23, 19), (23, 27)]), '#2a1a10', outline=False, shade=False)
    s.add(s.rect(6, 23, 8, 26) | s.rect(25, 13, 27, 18), '#5a9a3a', outline=False, shade=False)
    return over(sh, s.render(outer_of(col)))

# ------------------------------------------------------------------ budynki
WALLC = '#f6f2ea'
ROOFS = {'R': '#d4643c', 'U': '#e0525a', 'C': '#3aa6b8', 'M': '#6a8cc0'}

def roof_tile(col, mask, kind='R'):
    """Dach: rzędy dachówek. Kształt wychodzi poza kafelek tam, gdzie dach biegnie dalej (bez szwów)."""
    n, e, s_, w = [(mask >> i) & 1 for i in range(4)]
    s = Spr(T, T, 3)
    L, R, Tp, B = (-3 if w else 1), (35 if e else 31), (-3 if n else 1), (35 if s_ else 32)
    roof = s.add(s.rect(L, Tp, R, B), col, hl=False)
    lines = s.none()
    for y in range(7, 35, 8): lines |= s.rect(L, y, R, y + 1)
    if kind != 'M':
        for y0 in range(-1, 32, 8):
            for x in range(-4, 36, 8): lines |= s.rect(x + (4 if (y0 // 8) % 2 else 0), y0 + 1, x + 1 + (4 if (y0 // 8) % 2 else 0), y0 + 8)
    else:
        lines = s.none()
        for x in range(2, 34, 6): lines |= s.rect(x, Tp, x + 1, B)
    s.add(lines & roof & s.rect(L + 1, Tp + 1, R - 1, B - 1), dark(col, 0.78), outline=False, shade=False)
    if not n: s.add(s.rect(L, 1, R, 5), dark(col, 0.85), hl=False)      # kalenica
    return s.render(outer_of(col))

def emblem(kind):
    s = Spr(20, 16, 2)
    s.add(s.rect(1, 1, 19, 15), '#ffffff', hl=False)
    if kind == 'U':
        s.add(s.ell(7.5, 6.5, 3, 2.8) | s.ell(12.5, 6.5, 3, 2.8) | s.poly([(4.6, 7.4), (10, 13), (15.4, 7.4)]), '#ff4a6a', outline=False)
    else:
        b = s.add(s.ell(10, 8, 4.5, 4.5), '#ff8a2a', outline=False)
        s.add(s.rect(5, 7.5, 15, 8.5) & b, '#ffffff', outline=False, shade=False)
    return s.render('#2a2030')

def wall_tile(mask, lab=False):
    """Ściana budynku (biała, w labie jasnoniebieska). mask: w=1, e=2 – czy sąsiad to też ściana."""
    w, e = mask & 1, mask >> 1 & 1
    col = '#e6eef6' if lab else WALLC
    s = Spr(T, T, 3)
    L, R = (-3 if w else 1), (35 if e else 31)
    s.add(s.rect(L, -3, R, 31), col, hl=False, shade=False)
    s.add(s.rect(L, -3, R, 3), dark(col, 0.85), outline=False, shade=False)            # cień okapu
    s.add(s.rect(L, 26, R, 31), '#c8bca8' if not lab else '#9aa8bc', hl=False)          # cokół
    return s.render(outer_of(col))

def window(kind):
    s = Spr(T, T, 1)
    if kind == 'M':
        s.add(s.rect(3, 6, 29, 22), '#6a84a6', hl=False)
        s.add(s.rect(5, 8, 27, 20), '#8ad0f6', outline=False)
        s.add(s.rect(15, 8, 17, 20), '#6a84a6', outline=False, shade=False)
        s.dots([(6 + i, 12 - i, '#ffffff') for i in range(4)] + [(7 + i, 12 - i, '#ffffff') for i in range(3)])
        return s.render(None)
    s.add(s.rect(6, 6, 11, 21), '#4aa06a', hl=False); s.add(s.rect(21, 6, 26, 21), '#4aa06a', hl=False)   # okiennice
    s.add(s.rect(11, 6, 21, 21), '#ffffff', hl=False, shade=False)
    s.add(s.rect(12, 7, 20, 20), '#5a8ad0', outline=False)
    s.add(s.rect(15.5, 7, 16.5, 20) | s.rect(12, 13, 20, 14), '#ffffff', outline=False, shade=False)
    s.dots([(13, 8, '#d8f0ff'), (14, 8, '#d8f0ff'), (13, 9, '#d8f0ff')])
    s.add(s.rect(10, 21, 22, 25), '#c8653a')                                                       # doniczka
    for x in (12, 16, 20): s.add(s.ell(x, 20.5, 1.6, 1.5), '#ff4a4a', outline=False, hl=False)
    return s.render(None)

def door(kind):
    s = Spr(T, T, 1)
    if kind in ('U', 'C', 'M'):   # przeszklone drzwi
        frame = {'U': '#e0525a', 'C': '#3aa6b8', 'M': '#6a84a6'}[kind]
        s.add(s.rect(6, 5, 26, 32), frame, hl=False)
        s.add(s.rect(8, 7, 15.5, 32) | s.rect(16.5, 7, 24, 32), '#8ad0f6', outline=False)
        s.dots([(9, 9, '#ffffff'), (10, 9, '#ffffff'), (9, 10, '#ffffff'), (18, 9, '#ffffff'), (19, 9, '#ffffff'), (18, 10, '#ffffff')])
        return s.render(None)
    if kind == 'Z':               # wielkie drzwi Areny
        s.add(s.rect(4, 4, 28, 32), '#8a5a30', hl=False)
        s.add(s.rect(6, 6, 15.5, 32) | s.rect(16.5, 6, 26, 32), '#b07840')
        s.dots([(13, 19, '#ffd84a'), (18, 19, '#ffd84a')])
        return s.render(None)
    s.add(s.rect(8, 9, 24, 32) | s.ell(16, 9.5, 8, 6), '#a8a090', hl=False)                       # kamienna framuga
    s.add(s.rect(10, 10, 22, 32) | s.ell(16, 10.5, 6, 4.5), '#9a5a30')
    s.add(s.rect(15.5, 7, 16.5, 32), dark('#9a5a30', 0.7), outline=False, shade=False)
    s.dots([(19, 21, '#ffd84a'), (13, 21, '#ffd84a')])
    return s.render(None)

def fence_tile(mask):
    w, e = mask & 1, mask >> 1 & 1
    s = Spr(T, T, 3); col = '#c8965a'
    L, R = (-3 if w else 3), (35 if e else 29)
    s.add(s.rect(L, 12, R, 16) | s.rect(L, 20, R, 24), col)
    for x0 in (4, 23): s.add(s.poly([(x0, 9), (x0 + 2.5, 6), (x0 + 5, 9), (x0 + 5, 29), (x0, 29)]), col)
    return over(shadow(T, T, 16, 29.5, 15, 1.6, 50), s.render(outer_of(col)))

def signpost():
    s = Spr(T, T, 2); col = '#c08a52'
    s.add(s.rect(14, 17, 18, 30), col)
    s.add(s.rect(4, 5, 28, 19), col)
    s.add(s.rect(8, 9, 24, 10) | s.rect(8, 13, 20, 14), dark(col, 0.6), outline=False, shade=False)
    return over(shadow(T, T, 16, 29.5, 7, 2), s.render(outer_of(col)))

def fountain():
    """Fontanna 2×2 kafelki (64×64)."""
    s = Spr(64, 64, 2); stone = '#c8c0b0'
    s.add(s.ell(32, 38, 29, 21), stone)
    s.add(s.ell(32, 37, 23, 15.5), '#4aa8e8', hl=False)
    s.add(s.line([(16, 34), (22, 34)], 1) | s.line([(40, 44), (47, 44)], 1) | s.line([(24, 46), (28, 46)], 1), '#a8dcff', outline=False, shade=False)
    s.add(s.rect(28, 16, 36, 38), stone)
    s.add(s.ell(32, 16, 9, 3.5), stone)
    s.add(s.ell(32, 15.5, 7, 2), '#4aa8e8', outline=False, shade=False)
    s.add(s.ell(32, 9, 2.2, 6), '#a8dcff', outline=False)
    s.add(s.line([(25, 16), (21, 22), (21, 30)], 1.3) | s.line([(39, 16), (43, 22), (43, 30)], 1.3), '#a8dcff', outline=False, shade=False)
    return over(shadow(64, 64, 32, 46, 30, 14, 60), s.render(outer_of(stone)))

# ------------------------------------------------------------------ wnętrza
def floor_wood(v):
    col = '#dca46a'; a = flat(col); dk = dark(col, 0.8); lt = light(col, 0.25)
    for y in range(0, T, 8):
        a[y + 7, :, :3] = dk; a[y, :, :3] = lt
        x = (11 + y * 3 + v * 13) % 28 + 2
        a[y:y + 7, x, :3] = dk
    return a

def floor_light(c0, c1):
    a = flat(c0); a[:16, :16, :3] = rgb(c1); a[16:, 16:, :3] = rgb(c1)
    return a

def inner_wall(bottom):
    a = flat('#efd9b0'); dk = dark('#efd9b0', 0.9)
    for x in range(3, T, 8): a[:, x, :3] = dk
    a[:3, :, :3] = rgb('#d8bc8c'); a[3, :, :3] = dark('#d8bc8c', 0.75)
    if bottom:
        a[21:, :, :3] = rgb('#b07c4c'); a[21, :, :3] = light('#b07c4c', 0.3); a[22, :, :3] = dark('#b07c4c', 0.7)
        a[31, :, :3] = dark('#b07c4c', 0.6)
        for x in (4, 20):
            a[25, x:x + 9, :3] = dark('#b07c4c', 0.8); a[25:30, x, :3] = dark('#b07c4c', 0.8)
            a[30, x:x + 9, :3] = light('#b07c4c', 0.25); a[25:31, x + 9, :3] = light('#b07c4c', 0.25)
    return a

def area_tile(mask, col, inset, top_inset=None, border=None, extra=None):
    """Mebel/dywan składany z kilku kafelków (stół, łóżko, dywan): maska jak przy dachu."""
    n, e, s_, w = [(mask >> i) & 1 for i in range(4)]
    s = Spr(T, T, 3)
    ti = inset if top_inset is None else top_inset
    L, R, Tp, B = (-3 if w else inset), (35 if e else T - inset), (-3 if n else ti), (35 if s_ else T - inset)
    m = s.add(s.rect(L, Tp, R, B), border or col, hl=False)
    if border:
        bi = 3
        s.add(s.rect(L if w else L + bi, Tp if n else Tp + bi, R if e else R - bi, B if s_ else B - bi), col, outline=False, shade=False)
    if extra: extra(s, n, e, s_, w, L, R, Tp, B)
    return s.render(outer_of(border or col) if inset > 0 else None)

def rug(mask):
    def ex(s, n, e, s_, w, L, R, Tp, B):
        s.add(s.poly([(16, 11), (21, 16), (16, 21), (11, 16)]), '#f4c860', outline=False, shade=False)
    return area_tile(mask, '#d0503e', 1, border='#f4c860', extra=ex)

def table(mask):
    def ex(s, n, e, s_, w, L, R, Tp, B):
        if not s_: s.add(s.rect(L, B - 4, R, B), dark('#c07a40', 0.8), hl=False)
    return area_tile(mask, '#c07a40', 3, top_inset=6, extra=ex)

def bed(mask):
    def ex(s, n, e, s_, w, L, R, Tp, B):
        if not n: s.add(s.rect(L + (0 if w else 3), 4, R - (0 if e else 3), 13), '#ffffff', hl=False)
        if not s_: s.add(s.rect(L, B - 3, R, B), dark('#8a5a30', 1.0), hl=False)
    return area_tile(mask, '#ff9a72', 2, extra=ex)

def counter(mask):
    w, e = mask & 1, mask >> 1 & 1
    s = Spr(T, T, 3); L, R = (-3 if w else 0), (35 if e else 32)
    s.add(s.rect(L, 9, R, 29), '#9a7466', hl=False)
    s.add(s.rect(4, 13, 14, 25) | s.rect(18, 13, 28, 25), '#86625a')
    s.add(s.rect(L, 2, R, 10), '#dce4e8', shade=False)
    s.dots([(12, 19, '#ffd84a'), (20, 19, '#ffd84a')])
    return s.render(None)

def heal_machine():
    s = Spr(T, 16, 1)
    s.add(s.rect(3, 1, 29, 15), '#ff8ab0', hl=False)
    s.add(s.rect(5, 3, 27, 13), '#fff0f4', outline=False, shade=False)
    for i in range(6): s.add(s.ell(9.5 + (i % 3) * 7, 5.5 + (i // 3) * 5, 2, 1.8), '#e8c0cc', outline=False, hl=False)
    return s.render(None)

def furniture(kind, v=0):
    s = Spr(T, T, 2); out = '#2a2030'
    if kind == 'shelf':
        rng = random.Random(v)
        s.add(s.rect(2, 0, 30, 30), '#9a5e30', hl=False)
        for sy in (3, 16):
            s.add(s.rect(4, sy, 28, sy + 10), '#5a3218', outline=False, shade=False)
            x = 4
            while x < 27:
                bw = rng.choice((3, 3, 4)); dip = rng.randint(0, 2)
                s.add(s.rect(x, sy + 1 + dip, min(28, x + bw), sy + 10), rng.choice(['#e04a3a', '#3a6ad8', '#3aa85a', '#ffd84a', '#9a5ad8', '#ff9a2a']), hl=False)
                x += bw
    elif kind == 'tv':
        s.add(s.rect(4, 19, 28, 29), '#7a5446', hl=False)
        s.add(s.rect(6, 4, 26, 20), '#2e2e3a', hl=False)
        s.add(s.rect(8, 6, 24, 18), '#4a86c8', outline=False)
        s.dots([(9, 7, '#ffffff'), (10, 7, '#ffffff'), (9, 8, '#ffffff')])
    elif kind == 'plant':
        s.add(s.poly([(10, 19), (22, 19), (21, 29), (11, 29)]), '#d0643a')
        s.add(s.ell(16, 12, 7.5, 6.5) | s.ell(11, 9, 4.5, 4) | s.ell(21, 10, 4.5, 4), '#3e9a42')
    elif kind == 'machine':
        s.add(s.rect(2, 2, 30, 30), '#8a9ca8', hl=False)
        s.add(s.rect(4, 4, 28, 16), '#2e3a44', shade=False)
        s.add(s.rect(6, 6, 26, 14), '#3ae8b8', outline=False)
        for i, c in enumerate(('#ff5a5a', '#ffd84a', '#6af0a8')): s.add(s.ell(9 + i * 7, 22, 2.2, 2.2), c, outline=False)
    elif kind == 'mat':
        s.add(s.rect(3, 4, 29, 28), '#ff8ab0', shade=False)
        s.add(s.rect(14, 9, 18, 23) | s.rect(9, 14, 23, 18), '#ffffff', outline=False, shade=False)
        out = None
    elif kind == 'exit':
        s.add(s.rect(3, 4, 29, 26), '#6aa84a', shade=False)
        s.add(s.poly([(10, 11), (22, 11), (16, 19)]), '#f6ecd0', outline=False, shade=False)
        out = None
    return s.render(out)

# --- podłogi aren, przepaście/baseny/lawa i mostki ---
GYM_FLOOR = {'kamien': '#b4a890', 'wiatr': '#d6ecfa', 'woda': '#bfe6ee', 'krysztal': '#5a4874',
             'ogien': '#4a3a3a', 'prad': '#a8acb4', 'gwiazda': '#2a2e5a', 'lod': '#fbfdff'}
def gym_floor(kind, v):
    c = GYM_FLOOR[kind]; a = flat(c); dk, lt = dark(c, 0.82), light(c, 0.3); rng = random.Random(v * 31 + len(kind))
    if kind == 'kamien':      # płyty kamienne o nierównych spoinach
        a[15, :, :3] = dk; a[31, :, :3] = dk
        x1, x2 = (9 + v * 5) % 16 + 4, (3 + v * 7) % 16 + 12
        a[:16, x1, :3] = dk; a[16:, x2, :3] = dk
        a[0, :, :3] = lt; a[16, :, :3] = lt
        setpx(a, 6 + v * 3, 6, dark(c, 0.7)); setpx(a, 22, 24 - v * 4, dark(c, 0.7))
    elif kind == 'wiatr':     # jasne niebo z puszystymi chmurkami
        if v:
            for (x, y, r) in ((9, 12, 5), (15, 10, 6), (21, 13, 5)):
                yy, xx = np.mgrid[0:T, 0:T]; m = (xx - x) ** 2 + ((yy - y) * 1.4) ** 2 <= r * r
                a[m, :3] = rgb('#ffffff')
            a[16, 5:26, :3] = rgb('#c4e0f4')
        else:
            setpx(a, 7, 20, '#ffffff'); setpx(a, 24, 8, '#ffffff'); setpx(a, 25, 8, '#ffffff')
    elif kind == 'woda':      # kafelki basenowe
        for k in range(0, T, 8): a[k, :, :3] = dk; a[:, k, :3] = dk
        if v: a[9:15, 17:23, :3] = rgb('#8fd0e0')
    elif kind == 'krysztal':  # ciemna skała z iskierkami
        for _ in range(3 + v * 2):
            x, y = rng.randint(2, 29), rng.randint(2, 29); setpx(a, x, y, '#e8c8ff')
        setpx(a, 10, 20, dk); setpx(a, 11, 20, dk); setpx(a, 22, 9, dk)
    elif kind == 'ogien':     # bazalt z rozgrzanymi szczelinami
        a[15, :, :3] = dark(c, 0.7); a[:, 15, :3] = dark(c, 0.7)
        if v:
            for (x, y) in ((4, 6), (5, 7), (6, 7), (7, 8), (20, 22), (21, 22), (22, 23)): setpx(a, x, y, '#ff7a2a')
    elif kind == 'prad':      # metalowe płyty z nitami
        a[0, :, :3] = lt; a[:, 0, :3] = lt; a[31, :, :3] = dk; a[:, 31, :3] = dk
        for (x, y) in ((4, 4), (27, 4), (4, 27), (27, 27)): setpx(a, x, y, dark(c, 0.6)); setpx(a, x - 1, y - 1, lt)
        if v == 2:
            for i in range(0, T, 6): a[13:19, i:i + 3, :3] = rgb('#ffd84a'); a[13:19, i + 3:i + 6, :3] = rgb('#3a3a44')
    elif kind == 'gwiazda':   # nocne niebo z gwiazdkami
        for _ in range(2 + v * 2):
            x, y = rng.randint(2, 29), rng.randint(2, 29); setpx(a, x, y, '#ffffff')
        if v == 2:
            for (dx, dy) in ((0, -1), (-1, 0), (0, 0), (1, 0), (0, 1)): setpx(a, 16 + dx, 14 + dy, '#ffe89a')
    elif kind == 'lod':       # puszysty śnieg (wyraźnie inny niż śliski lód)
        for _ in range(6 + v * 2):
            x, y = rng.randint(2, 28), rng.randint(2, 28)
            setpx(a, x, y, '#b8cce0'); setpx(a, x + 1, y, '#c8d8e8'); setpx(a, x, y - 1, '#ffffff')
    return a

GYM_HAZARD = {'woda': ('#3a98e0', '#c8c0b0'), 'ogien': ('#ff6a1a', '#3a2a2a'),
              'wiatr': ('#8ac8f0', '#f4fbff'), 'gwiazda': ('#0e1030', '#4a4e8a')}
def gym_hazard(kind, mask):
    """Basen/lawa/przepaść. Od strony podłogi (bit 0 w masce) rysuje brzeg."""
    fill, rim = GYM_HAZARD[kind]; a = flat(fill); rng = random.Random(mask * 5 + len(kind))
    if kind == 'woda':
        for (x, y) in ((6, 9), (19, 18), (9, 25)):
            for i in range(4): setpx(a, x + i, y - (1 if i in (1, 2) else 0), light(fill, 0.55))
    elif kind == 'ogien':
        for (x, y, r) in ((8, 9, 3), (22, 20, 4), (12, 25, 2)):
            yy, xx = np.mgrid[0:T, 0:T]; a[(xx - x) ** 2 + (yy - y) ** 2 <= r * r, :3] = rgb('#ffb02a')
        setpx(a, 22, 20, '#fff2a0'); setpx(a, 8, 9, '#fff2a0')
    elif kind == 'wiatr':
        for (x, y, r) in ((10, 20, 4), (16, 19, 5), (22, 21, 3)):
            yy, xx = np.mgrid[0:T, 0:T]; a[(xx - x) ** 2 + ((yy - y) * 1.6) ** 2 <= r * r, :3] = rgb('#eaf6ff')
    elif kind == 'gwiazda':
        for _ in range(4):
            x, y = rng.randint(2, 29), rng.randint(2, 29); setpx(a, x, y, rng.choice(['#ffffff', '#ffe89a', '#ff9ad0']))
    w = 4
    if not mask & 1: a[:w, :, :3] = rgb(rim); a[w:w + 2, :, :3] = dark(fill, 0.6)
    if not mask & 4: a[T - 3:, :, :3] = rgb(rim); a[T - 4, :, :3] = dark(rim, 0.7)
    if not mask & 8: a[:, :3, :3] = rgb(rim); a[:, 3, :3] = dark(rim, 0.7)
    if not mask & 2: a[:, T - 3:, :3] = rgb(rim); a[:, T - 4, :3] = dark(rim, 0.7)
    return a

def gym_bridge(kind, horiz):
    a = gym_hazard(kind, 15)
    plank = {'woda': '#b07a48', 'ogien': '#8a8078', 'wiatr': '#c89a5a', 'gwiazda': '#ffe89a'}[kind]
    dk, lt = dark(plank, 0.65), light(plank, 0.3)
    for i in range(0, T, 8):
        if horiz: a[3:29, i:i + 7, :3] = rgb(plank); a[3:29, i + 7, :3] = dk; a[3, i:i + 7, :3] = lt
        else: a[i:i + 7, 3:29, :3] = rgb(plank); a[i + 7, 3:29, :3] = dk; a[i, 3:29, :3] = lt
    if kind == 'wiatr':   # liny po bokach
        if horiz: a[2, :, :3] = rgb('#6a4a2a'); a[29, :, :3] = rgb('#6a4a2a')
        else: a[:, 2, :3] = rgb('#6a4a2a'); a[:, 29, :3] = rgb('#6a4a2a')
    return a

# ------------------------------------------------------------------ dekoracje aren (po jednej parze na żywioł)
GYM_DECO_KINDS = ('kamien', 'wiatr', 'woda', 'krysztal', 'ogien', 'prad', 'gwiazda', 'lod')
def gym_deco(kind, v):
    """Ozdoba areny 32×40 (wystaje 8 px w górę). Po niej od progu widać żywioł Mistrza."""
    s = Spr(T, 40, 2); sh = shadow(T, 40, 16, 36.5, 12, 3.5); out = None
    if kind == 'kamien':
        if v == 0:   # kopczyk z płaskich kamieni
            col = '#9a8e80'
            s.add(s.ell(16, 33, 13, 5), col); s.add(s.ell(16, 26, 10.5, 4.5), light(col, 0.12))
            s.add(s.ell(15, 19.5, 8, 4), col); s.add(s.ell(17, 13.5, 5.5, 3.5), light(col, 0.12))
            s.add(s.ell(16, 8.5, 3.5, 2.5), col)
        else:        # skalna iglica z pęknięciami
            col = '#8a7c6a'
            s.add(s.poly([(4, 37), (7, 24), (11, 13), (15, 3), (19, 11), (23, 20), (28, 37)]), col)
            s.add(s.poly([(22, 37), (25, 27), (30, 37)]), dark(col, 0.9))
            s.add(s.line([(14, 12), (17, 18), (14, 24), (16, 30)], 1) | s.line([(9, 28), (12, 31)], 1), dark(col, 0.6), outline=False, shade=False)
        out = outer_of('#9a8e80')
    elif kind == 'wiatr':
        pole = '#8a6a4a'
        if v == 0:   # wiatraczek na kiju
            s.add(s.rect(15, 14, 18, 37), pole)
            s.add(s.ell(16.5, 36, 5, 2), dark(pole, 0.8))
            cx, cy = 16.5, 12
            for k, c in enumerate(('#5b9bd5', '#ffffff', '#8ad0ff', '#ffffff')):
                a = math.radians(90 * k + 20); ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
                s.add(s.poly([(cx, cy), (cx + ux * 10, cy + uy * 10), (cx + ux * 4 + px * 7, cy + uy * 4 + py * 7)]), c, hl=False)
            s.add(s.ell(cx, cy, 1.8, 1.8), '#ffd84a', outline=False)
        else:        # rękaw wiatrowy na maszcie
            s.add(s.rect(7, 4, 10, 37), '#c8c8d0')
            s.add(s.ell(8.5, 36, 5, 2), '#8a8a96')
            for i, c in enumerate(('#ff6a3a', '#ffffff', '#ff6a3a', '#ffffff')):
                x0 = 10 + i * 5; s.add(s.poly([(x0, 6 + i * 0.7), (x0 + 5, 6.7 + i * 0.7), (x0 + 5, 13 - i * 0.7), (x0, 13.7 - i * 0.7)]), c, hl=False)
            s.add(s.line([(14, 20), (22, 18)], 1) | s.line([(12, 26), (24, 24)], 1), '#b8e0ff', outline=False, shade=False)
        out = outer_of('#5b9bd5')
    elif kind == 'woda':
        if v == 0:   # sadzawka w kamiennym murku z tryskającą wodą
            st = '#b8b4ac'
            s.add(s.ell(16, 28, 14, 8), st); s.add(s.ell(16, 27, 10.5, 5.2), '#3a98e0', hl=False)
            s.add(s.line([(9, 27), (13, 27)], 1) | s.line([(19, 29), (23, 29)], 1), '#a8dcff', outline=False, shade=False)
            s.add(s.ell(16, 15, 2, 8), '#a8dcff', outline=False)
            s.add(s.line([(16, 9), (10, 15), (9, 24)], 1.2) | s.line([(16, 9), (22, 15), (23, 24)], 1.2), '#cfeeff', outline=False, shade=False)
            out = outer_of(st)
        else:        # akwarium z rybką i bąbelkami
            s.add(s.rect(5, 32, 27, 37), '#7a5446', hl=False)
            s.add(s.rect(4, 10, 28, 33), '#8ccfff', alpha=230)
            s.add(s.rect(5, 15, 27, 32), '#3a98e0', outline=False, alpha=220)
            s.add(s.ell(13, 23, 4, 2.6), '#ff8a3a', outline=False); s.add(s.poly([(17, 23), (21, 20), (21, 26)]), '#ff8a3a', outline=False)
            s.add(s.rect(8, 28, 10, 32) | s.rect(22, 26, 24, 32), '#3aa85a', outline=False, shade=False)
            s.dots([(11, 22, '#2a2030'), (19, 18, '#ffffff'), (20, 14, '#ffffff'), (18, 11, '#ffffff')])
            out = '#2a3a5a'
    elif kind == 'krysztal':
        col = '#b07ad8'
        if v == 0:   # gromada kryształów
            for (x, top, w, c) in ((8, 16, 4.5, dark(col, 0.85)), (24, 14, 4.5, light(col, 0.2)), (16, 4, 6, col), (12, 22, 3.5, light(col, 0.35)), (21, 23, 3.5, col)):
                s.add(s.poly([(x - w, 37), (x - w, top + w + 2), (x, top), (x + w, top + w + 2), (x + w, 37)]), c)
            s.add(s.line([(15, 9), (15, 30)], 1), '#f4e4ff', outline=False, shade=False)
        else:        # wielki kryształ na cokole
            s.add(s.rect(8, 30, 24, 37), '#8a8296'); s.add(s.rect(6, 34, 26, 38), '#6e6878')
            s.add(s.poly([(10, 30), (10, 12), (16, 2), (22, 12), (22, 30)]), col)
            s.add(s.line([(14, 8), (13, 26)], 1.2), '#f4e4ff', outline=False, shade=False)
            s.dots([(24, 6, '#ffffff'), (25, 5, '#ffffff'), (26, 6, '#ffffff'), (25, 7, '#ffffff')])
        out = outer_of(col)
    elif kind == 'ogien':
        def flame(cx, base, h, w):
            s.add(s.poly([(cx - w, base), (cx - w * 0.9, base - h * 0.5), (cx - w * 0.3, base - h * 0.75), (cx, base - h), (cx + w * 0.4, base - h * 0.6), (cx + w, base - h * 0.45), (cx + w, base)]), '#ff6a2a', hl=False)
            s.add(s.poly([(cx - w * 0.55, base), (cx - w * 0.4, base - h * 0.45), (cx, base - h * 0.7), (cx + w * 0.5, base - h * 0.35), (cx + w * 0.55, base)]), '#ffb02a', outline=False, hl=False)
            s.add(s.ell(cx, base - h * 0.15, w * 0.35, h * 0.2), '#fff2a0', outline=False, shade=False)
        if v == 0:   # kosz żarowy na trójnogu
            iron = '#4a4048'
            s.add(s.line([(9, 37), (13, 25)], 2) | s.line([(23, 37), (19, 25)], 2) | s.line([(16, 37), (16, 26)], 2), iron)
            flame(16, 19, 17, 9)
            s.add(s.poly([(5, 17), (27, 17), (23, 27), (9, 27)]), iron)
            s.add(s.rect(6, 17, 26, 19), '#ff8a3a', outline=False, shade=False)
        else:        # wulkaniczny głaz z płomieniem
            col = '#5a4040'
            flame(16, 22, 18, 7)
            s.add(s.poly([(3, 37), (6, 26), (11, 20), (21, 20), (26, 25), (29, 37)]), col)
            s.add(s.line([(10, 25), (13, 30), (11, 35)], 1.4) | s.line([(21, 26), (19, 32)], 1.4), '#ff7a2a', outline=False, shade=False)
        out = '#3a1a14'
    elif kind == 'prad':
        if v == 0:   # cewka z kulą i iskrami
            s.add(s.rect(9, 32, 23, 38), '#5a5a68')
            s.add(s.rect(13, 14, 19, 33), '#c88a3a', hl=False)
            for y in range(16, 32, 3): s.add(s.rect(12, y, 20, y + 1), '#e8b05a', outline=False, shade=False)
            s.add(s.ell(16, 9, 7, 6.5), '#c8ccd8')
            s.add(s.line([(9, 8), (4, 4), (6, 1)], 1.2) | s.line([(23, 9), (28, 6), (27, 2)], 1.2) | s.line([(16, 3), (18, 0)], 1.2), '#ffe84a', outline=False, shade=False)
            out = '#2a2a3a'
        else:        # skrzynia-akumulator ze znakiem błyskawicy
            s.add(s.rect(4, 12, 28, 37), '#ffd84a')
            s.add(s.rect(4, 12, 28, 16), '#2e2e3a', hl=False)
            s.add(s.rect(8, 8, 12, 12) | s.rect(20, 8, 24, 12), '#8a8a96', hl=False)
            s.add(s.poly([(18, 18), (11, 27), (16, 27), (13, 35), (21, 24), (16, 24), (19, 18)]), '#2e2e3a', outline=False, shade=False)
            out = '#3a3010'
    elif kind == 'gwiazda':
        if v == 0:   # luneta na trójnogu
            wood = '#8a5a34'
            s.add(s.line([(16, 20), (8, 37)], 2) | s.line([(16, 20), (24, 37)], 2) | s.line([(16, 20), (16, 37)], 1.6), wood)
            s.add(s.line([(6, 25), (25, 8)], 6), '#d9559a')
            s.add(s.line([(23, 10), (27, 6)], 7.5), '#a83a74')
            s.add(s.ell(16, 18, 2.5, 2.5), '#ffd84a')
            s.dots([(5, 4, '#ffd84a'), (4, 5, '#ffd84a'), (5, 5, '#fff6c8'), (6, 5, '#ffd84a'), (5, 6, '#ffd84a')])
            out = '#3a1a2e'
        else:        # gwiezdna lampa na postumencie
            s.add(s.rect(11, 22, 21, 37), '#6a5a9a'); s.add(s.rect(8, 34, 24, 38), '#4a3e74')
            pts = []
            for k in range(10):
                a = math.radians(-90 + 36 * k); r = 10 if k % 2 == 0 else 4.3
                pts.append((16 + r * math.cos(a), 13 + r * math.sin(a)))
            s.add(s.poly(pts), '#ffd84a')
            s.add(s.ell(16, 13, 3, 3), '#fff6c8', outline=False, shade=False)
            s.dots([(4, 4, '#ff9ad0'), (28, 8, '#ff9ad0'), (27, 20, '#ffffff')])
            out = '#2a1e4a'
    elif kind == 'lod':
        if v == 0:   # lodowe sople-kolce
            col = '#9adcf0'
            for (x, top, w) in ((9, 14, 5), (22, 10, 5.5), (15.5, 2, 6.5)):
                s.add(s.poly([(x - w, 37), (x - w * 0.6, top + 6), (x, top), (x + w * 0.6, top + 6), (x + w, 37)]), col, alpha=235)
            s.add(s.line([(14, 8), (13, 30)], 1) | s.line([(21, 16), (20, 30)], 1), '#ffffff', outline=False, shade=False)
            s.add(s.ell(16, 36, 14, 2.5), '#e8f6ff', outline=False)
            out = '#2a5a74'
        else:        # bałwanek
            sn = '#f4f8ff'
            s.add(s.ell(16, 30, 10, 7.5), sn); s.add(s.ell(16, 18, 7, 6), sn)
            s.add(s.rect(10, 5, 22, 11) | s.rect(8, 10, 24, 12), '#3a6ad8')
            s.dots([(13, 17, '#2a2030'), (19, 17, '#2a2030'), (14, 26, '#2a2030'), (16, 29, '#2a2030'), (14, 32, '#2a2030')])
            s.add(s.poly([(16, 19), (22, 20), (16, 21)]), '#ff8a3a', outline=False, shade=False)
            s.add(s.line([(9, 22), (3, 17)], 1.3) | s.line([(23, 22), (29, 17)], 1.3), '#8a5a34', outline=False, shade=False)
            out = '#5a7a9a'
    return over(sh, s.render(out))

# ------------------------------------------------------------------ ludziki (do przemalowania)
# Każda część ma kolor-klucz; gra podmienia go na kolor postaci, a cień, blask i obrys części
# wylicza tymi samymi wzorami (× 0,8, rozjaśnienie 45%, × 0,5).
KEYS = {'h': '#a00050', 's': '#00a050', 'r': '#5000a0', 'b': '#a05000', 'k': '#00a0a0'}
def person(direction, frame, long_hair):
    s = Spr(T, 40, 2); K = KEYS
    step = (0, 1, -1)[frame]
    if direction == 'side':
        legs = {0: ((13, 0), (17, 0)), 1: ((11, 0), (19, 0)), 2: ((14, 0), (16, 0))}[frame]
        for i, (x, _) in enumerate(legs):
            s.add(s.rect(x, 30, x + 3, 36), K['b'], hl=False)
            s.add(s.rect(x, 35, x + 4, 37.5), K['k'], hl=False)
    else:
        for i, x in enumerate((12, 17)):
            lift = max(0, step if i == 0 else -step)
            s.add(s.rect(x, 30, x + 3, 36 - lift), K['b'], hl=False)
            s.add(s.rect(x - (1 if i == 0 else 0), 35 - lift, x + 3 + (1 if i else 0), 37.5 - lift), K['k'], hl=False)
    body = s.rect(12, 21, 21, 31) | s.ell(16.5, 23, 4.8, 3) if direction == 'side' else s.rect(10, 21, 23, 31) | s.ell(16.5, 23, 6.5, 3)
    s.add(body, K['r'])
    if direction == 'side':
        sw = (0, 2, -2)[frame]
        s.add(s.line([(16.5, 23), (16.5 + sw, 28)], 3), K['r'])
        s.add(s.ell(16.5 + sw, 29.5, 1.8, 1.6), K['s'], hl=False)
    else:
        for i, x in enumerate((8.5, 24.5)):
            dy = step if i == 0 else -step
            s.add(s.rect(x - 1.5, 22, x + 1.5, 28 + dy), K['r'], hl=False)
            s.add(s.ell(x, 29 + dy, 1.7, 1.6), K['s'], hl=False)
    head = s.ell(16.5, 13.5, 9, 8.5)
    strands = s.none()   # długie włosy: jedna część razem z głową, bez szwu między nimi
    if long_hair and direction == 'up':
        strands = s.poly([(8, 13), (25, 13), (24, 26), (16.5, 29.5), (9, 26)])
    elif long_hair and direction == 'down':
        strands = (s.poly([(7.6, 12), (11.5, 14), (11, 26), (9.5, 28.5), (7.5, 26.5)]) |
                   s.poly([(25.4, 12), (21.5, 14), (22, 26), (23.5, 28.5), (25.5, 26.5)]))
    elif long_hair and direction == 'side':
        strands = s.poly([(8, 11), (15, 12), (13.5, 26), (11, 28.5), (8, 26)])
    head = head | strands
    s.add(head, K['h'])
    if direction != 'up':
        fx = 18 if direction == 'side' else 16.5
        face = s.ell(fx, 15.5, 7, 5.8) & head & ~strands
        if direction == 'down':
            face &= ~s.poly([(8, 12), (11, 9.5), (16.5, 11), (22, 9.5), (25, 12), (25, 6), (8, 6)])
        else:
            face &= ~s.poly([(10, 13), (14, 9.5), (20, 11), (26, 9.5), (26, 5), (10, 5)])
        s.add(face, K['s'], outline=False, hl=False)
        eyes = ((12, 14), (19, 14)) if direction == 'down' else ((21, 14),)
        pts = []
        for (x, y) in eyes:
            pts += [(x, y, '#241a30'), (x + 1, y, '#241a30'), (x, y + 1, '#241a30'), (x + 1, y + 1, '#241a30'),
                    (x, y + 2, '#241a30'), (x + 1, y + 2, '#241a30'), (x, y, '#ffffff')]
        if direction == 'down':
            pts += [(10, 18, '#f4a0a8'), (11, 18, '#f4a0a8'), (21, 18, '#f4a0a8'), (22, 18, '#f4a0a8'),
                    (15, 19, '#a04a52'), (16, 19, '#a04a52'), (17, 19, '#a04a52')]
        else:
            pts += [(18, 18, '#f4a0a8'), (19, 18, '#f4a0a8'), (23, 19, '#a04a52')]
        s.dots(pts)
    return s.render('#2a1c2e')

# ------------------------------------------------------------------ przedmioty
BALLS = {'solkula': ('#e8761a', '#ffa53a'), 'superkula': ('#2a6ad0', '#4f9aff'), 'hiperkula': ('#2a2a2a', '#ffd447'),
         'szybkakula': ('#d4a800', '#fff06a'), 'nocnakula': ('#1a2050', '#5a5aa0'), 'sieckula': ('#1f8a8a', '#5fd0c8'),
         'leczkula': ('#d04a8a', '#ff9ac8'), 'zlotakula': ('#b07a10', '#ffe066')}
def ball(kind):
    dk, lt = BALLS[kind]; s = Spr(16, 16, 2)
    b = s.add(s.ell(8, 8.5, 6.5, 6.5), lt)
    s.add(b & s.rect(0, 9, 16, 16), dk, outline=False, hl=False)
    s.add(b & s.rect(0, 8, 16, 9.6), '#fff3d6', outline=False, shade=False)
    s.add(s.ell(10.5, 2.3, 3, 1.5, -0.5), '#2e8a3a', outline=False)
    s.dots([(5, 5, '#ffffff'), (6, 5, '#ffffff'), (5, 6, '#ffffff')])
    return s.render(outer_of(dk))

def icon(item, types):
    """Ikonka przedmiotu 24×24 w plecaku/sklepie."""
    s = Spr(24, 24, 2); it = item; main = '#888888'
    if it.get('tmType'):            # zwój
        col = types[it['tmType']]; main = col
        s.add(s.rect(5, 6, 19, 18), '#f6ecd0', hl=False)
        s.add(s.rect(3, 5, 6, 19) | s.rect(18, 5, 21, 19), col)
        s.add(s.rect(8, 9, 16, 10) | s.rect(8, 12, 16, 13) | s.rect(8, 15, 14, 16), '#b09a70', outline=False, shade=False)
    elif it.get('berry'):
        col = it['berry']; main = col
        s.add(s.ell(9, 14, 5, 5), col, outline=False); s.add(s.ell(15, 13, 5, 5), col, outline=False)
        s.add(s.rect(11, 4, 13, 9), '#3a8a3a', outline=False, shade=False); s.add(s.ell(15.5, 5.5, 3, 1.5), '#5ab05a', outline=False)
        s.dots([(7, 12, '#ffffff'), (13, 11, '#ffffff')])
    elif it.get('hold'):            # woreczek / przedmiot do noszenia
        col = types.get(it.get('boostType') or '', '#c08a30'); main = col
        s.add(s.ell(12, 14.5, 7, 6.5), col)
        s.add(s.rect(9, 4, 15, 9), col, hl=False)
        s.add(s.rect(8, 7.5, 16, 9.5), '#fff3d6', outline=False, shade=False)
    elif it.get('cure'):            # buteleczka
        col = {'poison': '#9a5ad8', 'burn': '#e8602a', 'para': '#e0b800', 'sleep': '#7a8eaa', 'freeze': '#3ab0e0', 'all': '#f2b630'}[it['cure']]
        main = col
        s.add(s.rect(8, 9, 16, 20), col)
        s.add(s.rect(10, 4, 14, 9), '#dcd6c8', hl=False)
        s.add(s.rect(9.5, 11, 11, 18), '#ffffff', outline=False, shade=False, alpha=150)
    elif it['key'] == 'odzywka':
        main = '#ffd447'; s.add(s.ell(12, 12, 8, 8), '#ffd447')
        s.add(s.rect(11, 7, 13, 17) | s.rect(7, 11, 17, 13), '#e8761a', outline=False, shade=False)
    elif it['key'] == 'wedka':
        main = '#8a5a30'
        s.add(s.line([(5, 19), (18, 4)], 2), '#9a6a3a'); s.add(s.line([(18, 4), (19, 17)], 1), '#dcd6c8', outline=False, shade=False)
        s.add(s.ell(19, 18, 1.8, 1.8), '#ff4a4a', outline=False)
    elif it['key'] == 'paczka':
        main = '#b07a40'; s.add(s.rect(4, 7, 20, 20), '#c8945c')
        s.add(s.rect(11, 7, 13, 20) | s.rect(4, 12, 20, 14), '#e8d8b0', outline=False, shade=False)
    elif it['key'] == 'list':
        main = '#d8d0c0'; s.add(s.rect(3, 6, 21, 18), '#f6f2ea', hl=False)
        s.add(s.line([(3, 6), (12, 13), (21, 6)], 1), '#a89a80', outline=False, shade=False)
        s.add(s.ell(12, 13, 2, 2), '#d43a3a', outline=False)
    elif it['key'] in ('latarenka', 'lampiony'):
        two = it['key'] == 'lampiony'; main = '#5a3216'
        for cx, col in (((8, '#ff5a3a'), (17, '#ffd84a')) if two else ((12, '#ffd84a'),)):
            s.add(s.rect(cx - 1, 3, cx + 1, 6), '#5a3216', outline=False, shade=False)
            s.add(s.ell(cx, 13, 5 if two else 6, 6.5), col)
            s.dots([(cx - 2, 10, '#fff6d0')])
    elif it['key'] == 'odlamek':
        main = '#d9559a'; s.add(s.poly([(12, 2), (15, 9), (22, 11), (15, 14), (12, 22), (9, 14), (2, 11), (9, 9)]), '#ffd447')
        s.dots([(10, 9, '#ffffff')])
    elif it['key'] == 'mapa':
        main = '#c8b07a'
        s.add(s.poly([(3, 6), (9, 4), (15, 6), (21, 4), (21, 19), (15, 21), (9, 19), (3, 21)]), '#f2e2b0', hl=False)
        s.add(s.line([(9, 4), (9, 19)], 0.7) | s.line([(15, 6), (15, 21)], 0.7), '#c8b07a', outline=False, shade=False)
        s.add(s.line([(5, 15), (8, 11), (12, 13), (17, 9)], 1), '#d43a3a', outline=False, shade=False)
        s.add(s.ell(17, 9, 1.6, 1.6), '#3a7ad8', outline=False)
    elif it.get('heal'):            # sok
        big = it['heal'] >= 60; main = '#ffa53a'
        s.add(s.rect(7 - big, 7 - big * 2, 17 + big, 21), '#ffa53a')
        s.add(s.rect(7 - big, 7 - big * 2, 17 + big, 10 - big * 2), '#fff3d6', outline=False, shade=False)
        s.add(s.rect(13, 2 - big, 15, 8 - big * 2), '#3aa35b', outline=False, shade=False)
    else:
        s.add(s.ell(12, 12, 7, 7), main)
    return s.render(outer_of(main))

# ------------------------------------------------------------------ tła walk
BATTLE = {   # niebo (góra, dół), ziemia, podest, wzór
    'gaj': ('#8ed4ff', '#e8f6ff', '#9ad86e', '#7cc456', 'hills'), 'wiatraki': ('#96d8ff', '#f0f8ff', '#c4d86a', '#a8c056', 'mills'),
    'plaza': ('#7acbff', '#e0f4ff', '#f4dea6', '#e0c488', 'sea'), 'grota': ('#3e3248', '#5a4a66', '#8a7464', '#6e5c50', 'cave'),
    'fiesta': ('#ffb47a', '#ffe8c8', '#e4b676', '#cc9a5c', 'hills'), 'azulejo': ('#8ed4ff', '#eef8ff', '#a0dc92', '#82c476', 'hills'),
    'las': ('#7ac49a', '#d6f0c8', '#62aa50', '#4c9040', 'forest'), 'noc': ('#1e2456', '#4a4a8e', '#4c7e86', '#3c6a72', 'stars'),
    'zamek': ('#5c5276', '#a89cb8', '#8e927c', '#747a64', 'castle'), 'snieg': ('#a8d4f4', '#ffffff', '#f2f7fc', '#d0e0ee', 'peaks'),
}
def battle_bg(t):
    W, H = 480, 352; top, bot, gr, pad, kind = BATTLE[t]
    a = flat(top, W, H)
    for i in range(8):   # niebo w kilku pasach (bez gradientu, jak na Game Boyu)
        c = tuple(rgb(top)[k] + (rgb(bot)[k] - rgb(top)[k]) * i / 7 for k in range(3))
        a[i * 18:(i + 1) * 18 + (60 if i == 7 else 0), :, :3] = c
    s = Spr(W, 120, 2)
    if kind in ('hills', 'mills', 'forest'):
        for (cx, r, col) in ((60, 70, light(gr, 0.25)), (230, 90, light(gr, 0.35)), (420, 80, light(gr, 0.25))):
            s.add(s.ell(cx, 120, r * 1.6, r * 0.75), col, hl=False)
        if kind == 'mills':
            for x in (120, 360):
                s.add(s.poly([(x - 7, 104), (x - 5, 78), (x + 5, 78), (x + 7, 104)]), '#f6f2e6')
                s.add(s.poly([(x - 8, 79), (x, 70), (x + 8, 79)]), '#d86a42')
                for dx, dy in ((0, -14), (14, 0), (0, 14), (-14, 0)): s.add(s.line([(x, 76), (x + dx, 76 + dy)], 2), '#a07850', shade=False)
        if kind == 'forest':
            for x in range(10, W, 34):
                s.add(s.ell(x, 96, 18, 24), '#3e8a50', hl=False)
    elif kind == 'sea':
        s.add(s.rect(0, 70, W, 120), '#4aa8e8', hl=False, outline=False)
        s.add(s.rect(0, 70, W, 72), '#a8dcff', outline=False, shade=False)
        for x in range(20, W, 70): s.add(s.line([(x, 90), (x + 12, 90)], 1), '#a8dcff', outline=False, shade=False)
    elif kind == 'cave':
        s.add(s.poly([(0, 0), (40, 50), (80, 10), (130, 60), (190, 0)]), '#2a2230', shade=False)
        s.add(s.poly([(260, 0), (310, 40), (360, 5), (420, 55), (480, 0)]), '#2a2230', shade=False)
        for x in (110, 330): s.add(s.poly([(x, 120), (x + 8, 92), (x + 16, 120)]), '#b468dc')
    elif kind == 'stars':
        for i in range(40):
            x, y = (i * 97) % W, (i * 53) % 110
            s.dots([(x, y, '#ffffff')])
        s.add(s.ell(400, 34, 16, 16), '#fff6c0', hl=False)
        for (cx, r) in ((80, 70), (300, 90)): s.add(s.ell(cx, 128, r * 1.6, r * 0.6), '#2e4a60', hl=False)
    elif kind == 'castle':
        s.add(s.rect(170, 40, 310, 120) | s.rect(160, 25, 190, 120) | s.rect(290, 25, 320, 120) | s.rect(225, 10, 255, 120), '#4a4060', hl=False)
        for x in range(160, 321, 10): s.add(s.rect(x, 20, x + 5, 26), '#4a4060', hl=False)
    elif kind == 'peaks':
        for (cx, h, col) in ((90, 90, '#c8dcee'), (250, 110, '#b8d0e6'), (410, 85, '#c8dcee')):
            s.add(s.poly([(cx - 110, 120), (cx, 120 - h), (cx + 110, 120)]), col, hl=False)
            s.add(s.poly([(cx - 26, 120 - h + 24), (cx, 120 - h), (cx + 26, 120 - h + 24), (cx + 10, 120 - h + 30), (cx, 120 - h + 24), (cx - 10, 120 - h + 30)]), '#ffffff', outline=False)
    layer = s.render(None)
    over(a, layer, 0, 40)
    a[160:, :, :3] = rgb(gr); a[160, :, :3] = dark(gr, 0.85)
    rng = random.Random(5)
    for _ in range(60):   # drobne kępki na ziemi
        x, y = rng.randrange(4, W - 6), rng.randrange(166, H - 4)
        for (dx, dy) in ((0, 0), (1, 1), (2, 0), (3, 1), (4, 0)): setpx(a, x + dx, y + dy, dark(gr, 0.85))
    return a

def battle_pad(t, rx):
    _, _, gr, pad, _ = BATTLE[t]; ry = rx * 0.24
    w, h = int(rx * 2 + 6), int(ry * 2 + 8); s = Spr(w, h, 2)
    s.add(s.ell(w / 2, h / 2 + 1, rx, ry), pad, hl=False)
    s.add(s.ell(w / 2, h / 2 - 1.5, rx - 6, ry - 3.5), light(pad, 0.25), outline=False, shade=False)
    return s.render(outer_of(pad))

# ------------------------------------------------------------------ atlas
class Atlas:
    def __init__(s): s.items = []
    def add(s, name, arr, ox=0, oy=0): s.items.append((name, arr, ox, oy))
    def build(s, width):
        x = y = rowh = 0; place = {}
        for name, a, ox, oy in sorted(s.items, key=lambda it: (-it[1].shape[0], it[0])):
            h, w = a.shape[:2]
            if x + w > width: x = 0; y += rowh; rowh = 0
            place[name] = [x, y, w, h, ox, oy]; x += w; rowh = max(rowh, h)
        img = Image.new('RGBA', (width, y + rowh), (0, 0, 0, 0))
        for name, a, ox, oy in s.items:
            px, py = place[name][:2]
            img.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (px, py))
        return img, place

TYPES = {'Zwykły': '#8a8170', 'Roślinny': '#3f9a3f', 'Ognisty': '#d9481f', 'Wodny': '#1f8ad0', 'Latający': '#5b9bd5',
         'Kamienny': '#9a7b4f', 'Elektryczny': '#c9a000', 'Kryształowy': '#a64fc4', 'Owadzi': '#7aa01c', 'Lodowy': '#3fb6c9',
         'Cienisty': '#5a4a7a', 'Gwiezdny': '#d9559a'}
TYPE_KEYS = {'Zwykły': 'zwykly', 'Roślinny': 'roslinny', 'Ognisty': 'ognisty', 'Wodny': 'wodny', 'Latający': 'latajacy',
             'Kamienny': 'kamienny', 'Elektryczny': 'elektryczny', 'Kryształowy': 'krysztalowy', 'Owadzi': 'owadzi',
             'Lodowy': 'lodowy', 'Cienisty': 'cienisty', 'Gwiezdny': 'gwiezdny'}
BERRIES = ['#e0405a', '#3a2a5a', '#3a5ad0', '#ff3a3a', '#c01a3a', '#8fd04a', '#f2b630']
GYMS = ['#3fb6c9', '#d9481f', '#d4a020', '#9a7b4f', '#5b9bd5', '#c9a000', '#d9559a', '#a64fc4', '#3a3050', '#1f8ad0', '#b08a3a']

def main(out_dir):
    A = Atlas(); B = Atlas()
    for t, d in THEMES.items():
        for v in range(4): A.add(f'g_{t}_{v}', ground_tile(t, v))
        g0 = ground_tile(t, 0); pf = path_fill(t)
        for mask in range(16):
            A.add(f'p_{t}_{mask}', edge_tile(g0, None, mask, 2, dark(d['path'], 0.62), pf))
            A.add(f'w_{t}_{mask}', edge_tile(g0, None, mask, 2, dark('#4aa8e8', 0.55), water_fill(t, mask % 2)))
        for corner in ('nw', 'ne', 'sw', 'se'):
            A.add(f'pc_{t}_{corner}', inner_corner(d['ground'], dark(d['path'], 0.62), corner))
            A.add(f'wc_{t}_{corner}', inner_corner(d['ground'], dark('#4aa8e8', 0.55), corner))
        A.add(f'tall_{t}', tall_tile(t)); A.add(f'tallf_{t}', tall_front(t))
        for dd, nm in (('v', 'd'), ('^', 'u'), ('<', 'l'), ('>', 'r')): A.add(f'ledge_{t}_{nm}', ledge_tile(t, dd))
        A.add(f'sand_{t}', sand_tile(t))
        for v in range(2): A.add(f'fl_{t}_{v}', flowers_tile(t, v))
        A.add(f'deco_{d["deco"]}', deco(d['deco']), 0, -8)
    for k in ('pomarancza', 'oliwka', 'las', 'noc', 'sosna', 'palma'): A.add(f'tree_{k}', tree(k), 0, -8)
    for v in range(2): A.add(f'rockwall_{v}', rock_wall(v))
    A.add('bush', bush()); A.add('rock', rock())
    A.add('mill_big', mill_big(), 0, -72)
    A.add('ice', ice_tile()); A.add('boulder', boulder()); A.add('hollow', hollow_log())
    for mask in range(16):
        for k, col in ROOFS.items(): A.add(f'roof_{k}_{mask}', roof_tile(col, mask, k))
        for col in GYMS: A.add(f'roof_Z{col[1:]}_{mask}', roof_tile(col, mask, 'Z'))
        A.add(f'rug_{mask}', rug(mask)); A.add(f'table_{mask}', table(mask)); A.add(f'bed_{mask}', bed(mask))
    A.add('emb_U', emblem('U')); A.add('emb_C', emblem('C'))
    for mask in range(4):
        A.add(f'wall_0_{mask}', wall_tile(mask)); A.add(f'wall_1_{mask}', wall_tile(mask, True))
        A.add(f'fence_{mask}', fence_tile(mask)); A.add(f'ctr_{mask}', counter(mask))
    for k in ('R', 'M'): A.add(f'win_{k}', window(k))
    for k in ('R', 'U', 'C', 'M', 'Z'): A.add(f'door_{k}', door(k))
    A.add('signpost', signpost()); A.add('fountain', fountain())
    for v in range(2): A.add(f'fw_{v}', floor_wood(v))
    A.add('iw_0', inner_wall(False)); A.add('iw_1', inner_wall(True)); A.add('healm', heal_machine())
    for v in range(3): A.add(f'shelf_{v}', furniture('shelf', v))
    for k in ('tv', 'plant', 'machine', 'mat', 'exit'): A.add(k, furniture(k))
    for k in GYM_DECO_KINDS:
        for v in range(2): A.add(f'gd_{k}_{v}', gym_deco(k, v), 0, -8)
        for v in range(3): A.add(f'gf_{k}_{v}', gym_floor(k, v))
    for k in GYM_HAZARD:
        for mask in range(16): A.add(f'gp_{k}_{mask}', gym_hazard(k, mask))
        A.add(f'gb_{k}_h', gym_bridge(k, True)); A.add(f'gb_{k}_v', gym_bridge(k, False))
    for lh in (0, 1):
        for d in ('down', 'up', 'side'):
            for f in range(3): A.add(f'per_{lh}_{d}{f}', person(d, f, bool(lh)), 0, -8)
    for k in BALLS: A.add(f'ball_{k}', ball(k))
    # ikonki przedmiotów, według rodzaju
    ic = {}
    for tn, tk in TYPE_KEYS.items():
        ic[f'tm_{tk}'] = {'tmType': tn}; ic[f'hold_{tk}'] = {'hold': 1, 'boostType': tn}
    ic['hold'] = {'hold': 1}
    for c in ('poison', 'burn', 'para', 'sleep', 'freeze', 'all'): ic[f'cure_{c}'] = {'cure': c}
    for c in BERRIES:
        ic[f'berry_{c[1:]}'] = {'berry': c}; A.add(f'bb_{c[1:]}', berry(c))
    ic['sok'] = {'heal': 20}; ic['duzysok'] = {'heal': 60}; ic['odzywka'] = {}; ic['wedka'] = {}
    for k in ('paczka', 'list', 'latarenka', 'lampiony', 'odlamek', 'mapa'): ic[k] = {}
    for k, it in ic.items(): it['key'] = k; A.add(f'icon_{k}', icon(it, TYPES))
    for t in BATTLE:
        B.add(f'bg_{t}', battle_bg(t)); B.add(f'pad_{t}_72', battle_pad(t, 72)); B.add(f'pad_{t}_82', battle_pad(t, 82))
    img, place = A.build(1024); bimg, bplace = B.build(1440)
    img.save(os.path.join(out_dir, 'otoczenie.png'), optimize=True)
    bimg.save(os.path.join(out_dir, 'otoczenie-tla.png'), optimize=True)
    json.dump({'place': place, 'bgPlace': bplace, 'keys': KEYS, 'typeKeys': TYPE_KEYS,
               'themes': {t: {k: d[k] for k in ('ground', 'path', 'tall', 'tree', 'deco')} for t, d in THEMES.items()}},
              open(os.path.join(out_dir, 'otoczenie.json'), 'w'), ensure_ascii=False)
    print('atlas', img.size, len(place), '· tła', bimg.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else HERE)
