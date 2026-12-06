// =====================================================================
//  RYSOWNIK SOLKÓW 64×64
//  Każdy Solek ma "przepis": typ budowy ciała (arch), kolory (pal) i cechy
//  (uszy, ogon, skrzydła, ozdoby, wzorek, oczy, buzia). Kształty są
//  rysowane od razu w 64×64 (schodkowe krawędzie, bez wygładzania),
//  z kolorowym obrysem i cieniowaniem.
// =====================================================================
const GEN_N = 64;
function gHex(c) {
  if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
}
function gToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l * 100];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function gFromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const x = v => Math.round(v * 255).toString(16).padStart(2, '0');
  return '#' + x(f(h + 1 / 3)) + x(f(h)) + x(f(h - 1 / 3));
}
const G_TONES = new Map();
function gTone(c, k) {   // k: 'base' | 'light' | 'shade' | 'line' | 'out'
  const key = c + k; if (G_TONES.has(key)) return G_TONES.get(key);
  const [h, s, l] = gToHsl(gHex(c));
  const tw = (t, d) => { let diff = ((t - h + 540) % 360) - 180; return h + Math.sign(diff) * Math.min(Math.abs(diff), d); };
  let v = c;
  if (k === 'light') v = gFromHsl(tw(55, 10), s + 4, l + (l > 82 ? 5 : 11));
  if (k === 'shade') v = gFromHsl(tw(255, 14), s + 6, l - 14);
  if (k === 'line') v = gFromHsl(tw(255, 18), s + 10, Math.max(10, l - 32));
  if (k === 'out') v = gFromHsl(tw(255, 20), Math.min(65, s + 5), Math.min(22, Math.max(9, l * 0.28)));
  G_TONES.set(key, v); return v;
}

// --- kształty ----------------------------------------------------------
function gEll(cx, cy, rx, ry, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return { bb: [cx - Math.max(rx, ry), cy - Math.max(rx, ry), cx + Math.max(rx, ry), cy + Math.max(rx, ry)],
    t: (x, y) => { const dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = -dx * s + dy * c; return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1; } };
}
function gCap(x1, y1, x2, y2, r1, r2 = r1) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1, R = Math.max(r1, r2);
  return { bb: [Math.min(x1, x2) - R, Math.min(y1, y2) - R, Math.max(x1, x2) + R, Math.max(y1, y2) + R],
    t: (x, y) => { let k = ((x - x1) * dx + (y - y1) * dy) / L; k = Math.max(0, Math.min(1, k));
      const px = x1 + dx * k, py = y1 + dy * k, r = r1 + (r2 - r1) * k; return (x - px) ** 2 + (y - py) ** 2 <= r * r; } };
}
function gPoly(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    t: (x, y) => { let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside; } };
}
function gPolyC(pts) { return gPoly(pts.map(([x, y]) => [Math.max(1, Math.min(62, x)), Math.max(1, Math.min(62, y))])); }
function gStar(cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
  return gPoly(pts);
}
function gAnd(a, b) { return { bb: a.bb, t: (x, y) => a.t(x, y) && b.t(x, y) }; }
function gNot(a, b) { return { bb: a.bb, t: (x, y) => a.t(x, y) && !b.t(x, y) }; }

// --- malowanie ---------------------------------------------------------
function GenPainter(pal) {
  this.pal = pal; this.parts = []; this.pix = [];
}
GenPainter.prototype.add = function (shape, key, o = {}) {
  const color = key[0] === '#' ? key : this.pal[key];
  this.parts.push(Object.assign({ shape, color, patch: false, line: true }, o));
  return this.parts.length - 1;
};
GenPainter.prototype.patch = function (shape, key, clip, o = {}) {   // łata przycięta do części (brzuszek, kropki)
  return this.add(gAnd(shape, this.parts[clip].shape), key, Object.assign({ patch: true, clip }, o));
};
GenPainter.prototype.dot = function (x, y, c) { this.pix.push([Math.round(x), Math.round(y), c]); };
GenPainter.prototype.render = function () {
  const N = GEN_N, id = Array.from({ length: N }, () => new Int16Array(N).fill(-1));
  this.parts.forEach((p, i) => {
    const [x0, y0, x1, y1] = p.shape.bb;
    for (let y = Math.max(0, Math.floor(y0) - 1); y <= Math.min(N - 1, Math.ceil(y1) + 1); y++)
      for (let x = Math.max(0, Math.floor(x0) - 1); x <= Math.min(N - 1, Math.ceil(x1) + 1); x++)
        if (p.shape.t(x + 0.5, y + 0.5)) id[y][x] = i;
  });
  // ramki części (do cieniowania)
  const box = this.parts.map(() => [99, 99, -1, -1]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = id[y][x]; if (i < 0) continue;
    const p = this.parts[i], j = p.patch ? p.clip : i, b = box[j];
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  const out = Array.from({ length: N }, () => Array(N).fill(null));
  const owner = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? -1 : id[y][x];
  const base = i => { const p = this.parts[i]; return p.patch ? p.clip : i; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = id[y][x]; if (i < 0) continue;
    const p = this.parts[i], b = box[base(i)];
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, rx = Math.max(2, (b[2] - b[0]) / 2), ry = Math.max(2, (b[3] - b[1]) / 2);
    const nx = (x - cx) / rx, ny = (y - cy) / ry, v = -(nx * 0.5 + ny * 0.86);
    let tone = 'base';
    if (p.flat) tone = 'base';
    else if (v > 0.55 && !p.patch) tone = 'light';
    else if (v < -0.38) tone = 'shade';
    // linia między częściami: ta z przodu dostaje ciemny brzeg
    if (p.line && !p.patch) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = owner(x + dx, y + dy);
        if (q >= 0 && base(q) !== i && base(q) < i && !(this.parts[q].patch && this.parts[q].clip === i)) { tone = 'line'; break; }
      }
    }
    out[y][x] = gTone(p.color, tone);
  }
  // obrys na zewnątrz
  const fin = out.map(r => r.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (id[y][x] >= 0) continue;
    let nb = -1;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const q = owner(x + dx, y + dy); if (q >= 0) { nb = q; break; } }
    if (nb >= 0) fin[y][x] = gTone(this.parts[base(nb)].color, 'out');
  }
  for (const [x, y, c] of this.pix) if (x >= 0 && y >= 0 && x < N && y < N) fin[y][x] = c;
  return fin;
};

// --- twarz -------------------------------------------------------------
const G_EYE = '#1c1726', G_MOUTH = '#6a2236', G_PINK = '#ff8fa8';
function gFace(P, f, R) {   // f = { x, y, gap, size, eyes, mouth, cheeks, iris, my (dół buzi) }
  const s = f.size || 1, E = (ex, ey, far) => {
    const st = R.eyes || 'round';
    if (st === 'sleepy') { for (let i = -2; i <= 2; i++) P.dot(ex + i, ey + (Math.abs(i) === 2 ? 0 : 1), G_EYE); return; }
    if (st === 'happy') { for (let i = -2; i <= 2; i++) P.dot(ex + i, ey - (2 - Math.abs(i)) + 1, G_EYE); return; }
    if (st === 'dot') { for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P.dot(ex + dx, ey + dy, G_EYE); return; }
    if (st === 'glow') { const g = R.glow || '#fff7b0'; for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (Math.abs(dy) < 2 || dx === 0) P.dot(ex + dx, ey + dy, g); return; }
    const rx = (st === 'big' ? 2.6 : st === 'wide' ? 2.6 : 1.8) * s * (far ? 0.72 : 1), ry = (st === 'big' ? 3.4 : st === 'wide' ? 2.2 : 2.6) * s;
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++)
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.05) P.dot(ex + dx, ey + dy, G_EYE);
    if (st === 'big' && R.iris) for (let dy = 0; dy <= Math.ceil(ry) - 1; dy++) for (let dx = -1; dx <= 1; dx++) P.dot(ex + dx, ey + dy, R.iris);
    P.dot(ex - 1, ey - 1, '#ffffff'); P.dot(ex, ey - 1, '#ffffff'); P.dot(ex - 1, ey, '#ffffff');
    if (st === 'big') { P.dot(ex - 1, ey - 2, '#ffffff'); P.dot(ex + 1, ey + 2, '#ffffff'); }
    if (st === 'fierce') { const sgn = ex < f.x ? 1 : -1; for (let i = -2; i <= 2; i++) P.dot(ex + i, ey - 4 + Math.round(i * 0.5 * sgn), G_EYE); }
  };
  const g = f.gap;
  if (f.one) E(f.x, f.y); else if (f.turn) { E(f.x - g * 0.72, f.y, true); E(f.x + g * 0.9, f.y); } else { E(f.x - g, f.y); E(f.x + g, f.y); }
  const mx = f.x - (f.turn ? 1 : 0), my = f.y + (f.my || 5);
  const m = R.mouth || 'cat';
  if (m === 'cat') { P.dot(mx - 1, my, G_MOUTH); P.dot(mx + 1, my, G_MOUTH); P.dot(mx, my - 1, G_MOUTH); P.dot(mx - 2, my - 1, G_MOUTH); P.dot(mx + 2, my - 1, G_MOUTH); }
  if (m === 'smile' || m === 'fang') { for (let i = -2; i <= 2; i++) P.dot(mx + i, my + (Math.abs(i) === 2 ? -1 : 0), G_MOUTH); if (m === 'fang') { P.dot(mx + 1, my + 1, '#ffffff'); P.dot(mx - 2, my + 1, '#ffffff'); } }
  if (m === 'open') { for (let dy = 0; dy < 3; dy++) for (let dx = -2; dx <= 2; dx++) if (!(dy === 2 && Math.abs(dx) === 2)) P.dot(mx + dx, my + dy - 1, dy === 2 ? G_PINK : G_MOUTH); }
  if (m === 'o') { P.dot(mx, my, G_MOUTH); P.dot(mx + 1, my, G_MOUTH); P.dot(mx, my + 1, G_MOUTH); P.dot(mx + 1, my + 1, G_MOUTH); }
  if (m === 'teeth') { for (let i = -3; i <= 3; i++) { P.dot(mx + i, my, G_MOUTH); if (i % 2 === 0) P.dot(mx + i, my + 1, '#ffffff'); } }
  if (m === 'wavy') { for (let i = -3; i <= 3; i++) P.dot(mx + i, my + (i % 2 ? 1 : 0), G_MOUTH); }
  if (m === 'beak') P.add(f.turn ? gPoly([[mx + 2, my - 4], [mx + 2, my + 1], [mx - 6, my - 1]]) : gPoly([[mx - 3, my - 2], [mx + 3, my - 2], [mx, my + 3]]), R.beak || 'h');
  if (R.cheeks !== false && R.eyes !== 'glow') {
    const cg = g + 3 * s;
    for (const sg of f.one ? [] : f.turn ? [1] : [-1, 1]) for (let dx = -1; dx <= 1; dx++) P.dot(f.x + (f.turn ? g * 0.9 + 3 * s : sg * cg) + dx, f.y + 3, G_PINK);
  }
}

// --- cechy -------------------------------------------------------------
// H = głowa { cx, cy, rx, ry }
function gEars(P, R, H) {
  const t = R.ears; if (!t || t === 'none') return;
  const { cx, cy, rx, ry } = H, k = R.earK || 1;
  for (const sg of [-1, 1]) {
    const bx = cx + sg * rx * 0.62, by = cy - ry * 0.55;
    if (t === 'cat' || t === 'tuft') {
      const tip = [cx + sg * rx * 0.95, cy - ry - 9 * k];
      const id = P.add(gPoly([[bx - sg * 6, by + 3], tip, [bx + sg * 6, by + 5]]), 'b');
      P.patch(gPoly([[bx - sg * 3, by + 3], [tip[0] - sg * 1, tip[1] + 4], [bx + sg * 3, by + 4]]), R.earIn || 'c', id);
      if (t === 'tuft') P.add(gCap(tip[0], tip[1], tip[0] + sg * 2, tip[1] - 5, 1.2, 0.6), 'd');
    }
    if (t === 'pointy') { const tip = [cx + sg * (rx + 6) * k, cy - ry - 4 * k];
      const id = P.add(gPoly([[bx - sg * 4, by + 2], tip, [bx + sg * 5, by + 6]]), 'b');
      P.patch(gPoly([[bx - sg * 1, by + 3], [tip[0] - sg * 3, tip[1] + 3], [bx + sg * 3, by + 5]]), R.earIn || 'a', id); }
    if (t === 'round') { const id = P.add(gEll(bx + sg * 1, by - 2, 6 * k, 6 * k), 'b'); P.patch(gEll(bx + sg * 1, by - 1, 3.5 * k, 3.5 * k), R.earIn || 'c', id); }
    if (t === 'long') { const id = P.add(gEll(bx - sg * 1, by - 11 * k, 4.2, 12 * k, sg * 0.18), 'b'); P.patch(gEll(bx - sg * 1, by - 10 * k, 2, 9 * k, sg * 0.18), R.earIn || 'a', id); }
    if (t === 'droop') { P.add(gEll(cx + sg * (rx + 1), cy + 1, 4.5 * k, 9 * k, -sg * 0.35), 'd'); }
    if (t === 'fin') { P.add(gPoly([[cx + sg * rx * 0.8, cy - 4], [cx + sg * (rx + 9 * k), cy - 8 * k], [cx + sg * (rx + 7 * k), cy + 3], [cx + sg * rx * 0.85, cy + 4]]), 'a'); }
    if (t === 'leaf') { const id = P.add(gEll(bx + sg * 3, by - 7 * k, 4, 9 * k, sg * 0.6), 'a'); P.patch(gCap(bx + sg * 1, by - 1, bx + sg * 6, by - 13 * k, 0.5), 'd', id); }
    if (t === 'wing') { P.add(gPoly([[cx + sg * rx * 0.7, cy - 2], [cx + sg * (rx + 11 * k), cy - 10 * k], [cx + sg * (rx + 8 * k), cy - 3], [cx + sg * (rx + 10 * k), cy + 1], [cx + sg * rx * 0.8, cy + 4]]), 'a'); }
    if (t === 'horn') { P.add(gCap(bx, by + 2, cx + sg * (rx + 3), cy - ry - 6 * k, 3, 1.2), 'h'); }
  }
}
function gTop(P, R, H, front) {
  const t = R.top; if (!t || t === 'none') return;
  const { cx, cy, rx, ry } = H, ty = cy - ry + 1, k = R.topK || 1;
  const back = ['horns', 'antenna', 'crest', 'mane', 'spikes', 'crystal', 'flame', 'bigflame', 'rays'];
  if (front === back.includes(t)) return;
  if (t === 'horns') for (const sg of [-1, 1]) { P.add(gCap(cx + sg * rx * 0.45, ty + 3, cx + sg * (rx * 0.75 + 5 * k), ty - 6 * k, 2.6, 1.6), 'h'); P.add(gCap(cx + sg * (rx * 0.75 + 5 * k), ty - 6 * k, cx + sg * (rx * 0.6 + 3 * k), ty - 12 * k, 1.6, 0.6), 'h'); }
  if (t === 'antenna') for (const sg of [-1, 1]) { P.add(gCap(cx + sg * 3, ty + 2, cx + sg * 8 * k, ty - 10 * k, 0.8), 'd'); P.add(gEll(cx + sg * 8 * k, ty - 11 * k, 2.4, 2.4), 'a'); }
  if (t === 'crest') for (const [dx, h] of [[-5, 7], [0, 11], [5, 7]]) P.add(gPoly([[cx + dx - 3, ty + 3], [cx + dx + (dx > 0 ? 2 : dx < 0 ? -2 : 0), ty - h * k], [cx + dx + 3, ty + 3]]), 'a');
  if (t === 'spikes') for (let i = -2; i <= 2; i++) P.add(gPoly([[cx + i * 5 - 3, ty + 3 + Math.abs(i)], [cx + i * 6, ty - 6 * k + Math.abs(i) * 2], [cx + i * 5 + 3, ty + 3 + Math.abs(i)]]), 'd');
  if (t === 'crystal') for (const [dx, h, w] of [[-6, 7, 3], [0, 12, 4], [6, 8, 3]]) { const id = P.add(gPoly([[cx + dx - w, ty + 2], [cx + dx, ty - h * k], [cx + dx + w, ty + 2], [cx + dx, ty + 5]]), 'a'); P.patch(gPoly([[cx + dx - w, ty + 2], [cx + dx, ty - h * k], [cx + dx, ty + 5]]), 'h', id, { flat: true }); }
  if (t === 'flame' || t === 'bigflame') { const s = t === 'bigflame' ? 1.5 : 1; P.add(gPoly([[cx - 7 * s, ty + 3], [cx - 6 * s, ty - 6 * s], [cx - 2 * s, ty - 2 * s], [cx, ty - 13 * s * k], [cx + 3 * s, ty - 3 * s], [cx + 7 * s, ty - 8 * s], [cx + 7 * s, ty + 3]]), R.flame || '#ff7a1f'); P.add(gPoly([[cx - 3 * s, ty + 3], [cx - 1, ty - 6 * s], [cx + 3 * s, ty + 3]]), '#ffd23f', { line: false }); }
  if (t === 'rays') for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.add(gPoly([[cx + Math.cos(a - 0.2) * (rx + 1), cy + Math.sin(a - 0.2) * (ry + 1)], [cx + Math.cos(a) * (rx + 8), cy + Math.sin(a) * (ry + 8)], [cx + Math.cos(a + 0.2) * (rx + 1), cy + Math.sin(a + 0.2) * (ry + 1)]]), 'a'); }
  if (t === 'sprout') { P.add(gCap(cx, ty + 2, cx + 1, ty - 6 * k, 1), 'd'); P.add(gEll(cx - 4, ty - 7 * k, 5, 2.6, -0.5), 'a'); P.add(gEll(cx + 5, ty - 8 * k, 5, 2.6, 0.5), 'a'); }
  if (t === 'leaf') { const id = P.add(gEll(cx + 3, ty - 5 * k, 4, 8 * k, 0.5), 'a'); P.patch(gCap(cx, ty + 1, cx + 5, ty - 10 * k, 0.5), 'd', id); }
  if (t === 'crown') { P.add(gPoly([[cx - 8, ty + 2], [cx - 9, ty - 7], [cx - 4, ty - 2], [cx, ty - 9], [cx + 4, ty - 2], [cx + 9, ty - 7], [cx + 8, ty + 2]]), '#ffcf3a'); P.dot(cx, ty - 3, '#e8344e'); P.dot(cx + 1, ty - 3, '#e8344e'); }
  if (t === 'horn') { P.add(gCap(cx, ty + 3, cx + 2, ty - 11 * k, 3, 0.8), 'h'); }
  if (t === 'curl') { P.add(gEll(cx + 1, ty - 2, 3.5, 3.5), 'b'); P.add(gEll(cx + 3, ty - 5, 2.2, 2.2), 'b'); }
  if (t === 'bow') { P.add(gPoly([[cx + 2, ty], [cx + 10, ty - 6], [cx + 10, ty + 5]]), 'a'); P.add(gPoly([[cx + 2, ty], [cx - 6, ty - 6], [cx - 6, ty + 5]]), 'a'); P.add(gEll(cx + 2, ty, 2.5, 2.5), 'a'); }
  if (t === 'cap') { P.add(gPoly([[cx - rx + 1, ty + 4], [cx + 4, ty - 10], [cx + 13, ty - 4], [cx + rx - 1, ty + 4]]), 'a'); P.add(gEll(cx + 13, ty - 4, 3, 3), '#ffffff'); }
  if (t === 'star') { P.add(gStar(cx, ty - 4 * k, 6 * k, 2.6 * k), '#ffe15a'); }
  if (t === 'bolt') { P.add(gPoly([[cx - 1, ty + 3], [cx + 5, ty - 4], [cx + 1, ty - 3], [cx + 5, ty - 11 * k], [cx - 4, ty - 2], [cx, ty - 3]]), '#ffe14a'); }
  if (t === 'snow') { for (const [dx, dy] of [[-6, -3], [0, -7], [6, -3]]) { P.add(gStar(cx + dx, ty + dy, 4, 1.4, 6, 0), '#e8fbff'); } }
  if (t === 'halo') { P.add(gNot(gEll(cx, ty - 6, 11, 3.5), gEll(cx, ty - 6, 8, 1.8)), '#ffe78a', { line: false }); }
  if (t === 'mushroom') { const id = P.add(gNot(gEll(cx, ty + 1, rx + 5, 11), gPoly([[0, ty + 2], [64, ty + 2], [64, 64], [0, 64]])), 'a'); for (const [dx, dy, r] of [[-6, -4, 2.2], [3, -7, 2.6], [8, -2, 1.8]]) P.patch(gEll(cx + dx, ty + dy, r, r), '#ffffff', id, { flat: true }); }
}
// ogon: T = { x, y, d } (d = 1 w prawo, -1 w lewo)
function gTail(P, R, T) {
  const t = R.tail; if (!t || t === 'none') return;
  const { x, y } = T, d = T.d || 1, k = R.tailK || 1;
  const tipC = R.tailTip || 'a';
  if (t === 'thin' || t === 'leaftip' || t === 'flametip' || t === 'tuft') {
    const pts = [[x, y], [x + d * 7 * k, y - 3], [x + d * 11 * k, y - 10 * k], [x + d * 9 * k, y - 17 * k]];
    for (let i = 0; i < 3; i++) P.add(gCap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.6 - i * 0.4, 2.2 - i * 0.4), 'b');
    const [ex, ey] = pts[3];
    if (t === 'leaftip') { const id = P.add(gEll(ex + d * 2, ey - 4, 3.5, 6.5, d * 0.5), 'a'); P.patch(gCap(ex, ey, ex + d * 4, ey - 9, 0.5), 'd', id); }
    if (t === 'flametip') { P.add(gPoly([[ex - 4, ey + 2], [ex - 3, ey - 6], [ex, ey - 3], [ex + d * 2, ey - 11], [ex + 4, ey - 2], [ex + 4, ey + 2]]), R.flame || '#ff7a1f'); P.add(gEll(ex, ey - 1, 2, 3), '#ffd23f', { line: false }); }
    if (t === 'tuft') P.add(gEll(ex, ey - 1, 3.6, 4.5), tipC);
  }
  if (t === 'bushy') { const id = P.add(gEll(x + d * 8 * k, y - 8 * k, 6.5 * k, 11 * k, d * 0.55), 'b'); P.patch(gEll(x + d * 11 * k, y - 15 * k, 5 * k, 6 * k, d * 0.55), tipC, id); }
  if (t === 'bolt') P.add(gPoly([[x, y], [x + d * 9, y - 5], [x + d * 6, y - 8], [x + d * 14, y - 15 * k], [x + d * 13, y - 9], [x + d * 16, y - 10], [x + d * 8, y - 1]]), R.boltC || '#ffe14a');
  if (t === 'fish') P.add(gPoly([[x - d * 2, y - 2], [x + d * 12 * k, y - 10 * k], [x + d * 9 * k, y + 1], [x + d * 12 * k, y + 10 * k], [x - d * 2, y + 3]]), tipC);
  if (t === 'curl') { P.add(gCap(x, y, x + d * 7, y - 3, 2.4), 'b'); P.add(gNot(gEll(x + d * 10, y - 7, 5.5, 5.5), gEll(x + d * 10, y - 7, 2.8, 2.8)), 'b'); }
  if (t === 'stub') P.add(gEll(x + d * 2, y - 1, 4, 3.5), tipC === 'a' ? 'c' : tipC);
  if (t === 'club') { P.add(gCap(x, y, x + d * 9 * k, y - 4, 3, 2.2), 'b'); P.add(gEll(x + d * 12 * k, y - 5, 4.5, 4.5), tipC); }
  if (t === 'spade') { P.add(gCap(x, y, x + d * 9, y - 7, 1.6), 'b'); P.add(gPoly([[x + d * 6, y - 8], [x + d * 13, y - 16], [x + d * 15, y - 6]]), tipC); }
  if (t === 'feather') for (const [a, l] of [[-0.9, 12], [-0.45, 14], [0, 12]]) { const ang = (d > 0 ? 0 : Math.PI) - d * (a + 0.4); P.add(gEll(x + Math.cos(ang) * l * 0.55, y - 2 + Math.sin(ang) * l * 0.55 - 2, l * 0.55, 3, ang), a === -0.45 ? tipC : 'b'); }
  if (t === 'long') { const pts = [[x, y], [x + d * 8, y + 2], [x + d * 15, y - 2], [x + d * 19, y - 8]];
    for (let i = 0; i < 3; i++) P.add(gCap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 4 - i * 1.1, 3 - i * 1.1), 'b'); }
  if (t === 'ribbon') { P.add(gCap(x, y, x + d * 6, y + 4, 1.4), tipC); P.add(gCap(x + d * 6, y + 4, x + d * 12, y, 1.4), tipC); P.add(gCap(x + d * 12, y, x + d * 16, y + 5, 1.4), tipC); }
  if (t === 'drip') P.add(gPoly([[x - 3, y], [x + d * 10, y + 2], [x + d * 14, y - 4], [x + d * 6, y - 4]]), 'b');
}
// skrzydła: W = { cx, cy, r } (środek ciała)
function gWings(P, R, W) {
  const t = R.wings; if (!t || t === 'none') return;
  const { cx, cy, r } = W, k0 = R.wingK || 1;
  const gPoly = pts => gPolyC(pts);
  for (const sg of [-1, 1]) {
    const bx = cx + sg * r * 0.7, k = k0 * (sg < 0 ? 0.9 : 0.8);
    if (t === 'bat') { const tipx = cx + sg * (r + 21 * k), id = P.add(gPoly([[bx, cy - 6], [cx + sg * (r + 8), cy - 14 * k], [tipx, cy - 12 * k], [tipx - sg * 1, cy + 2], [cx + sg * (r + 15 * k), cy - 1], [cx + sg * (r + 11 * k), cy + 5], [cx + sg * (r + 6), cy + 2], [bx, cy + 7]]), 'a');
      P.patch(gCap(bx, cy - 5, tipx, cy - 12 * k, 0.6), 'd', id); P.patch(gCap(cx + sg * (r + 8), cy - 13 * k, cx + sg * (r + 11 * k), cy + 5, 0.5), 'd', id); }
    if (t === 'feather') { const id = P.add(gEll(cx + sg * (r + 6 * k), cy - 1, 8 * k, 12 * k, sg * 0.9), 'a');
      for (let i = 0; i < 3; i++) P.patch(gCap(cx + sg * (r + 2 + i * 4), cy + 2 + i, cx + sg * (r + 7 + i * 5) * 1, cy + 10 - i * 2, 0.5), 'd', id); }
    if (t === 'spread') { const id = P.add(gPoly([[bx, cy - 6], [cx + sg * (r + 14 * k), cy - 16 * k], [cx + sg * (r + 22 * k), cy - 13 * k], [cx + sg * (r + 19 * k), cy - 7], [cx + sg * (r + 21 * k), cy - 4], [cx + sg * (r + 16 * k), cy], [cx + sg * (r + 17 * k), cy + 3], [cx + sg * (r + 10), cy + 4], [bx, cy + 6]]), 'a');
      P.patch(gPoly([[cx + sg * (r + 14 * k), cy - 16 * k], [cx + sg * (r + 22 * k), cy - 13 * k], [cx + sg * (r + 19 * k), cy - 7], [cx + sg * (r + 12), cy - 9]]), 'h', id); }
    if (t === 'bug') { const id1 = P.add(gEll(cx + sg * (r + 7 * k), cy - 8, 9 * k, 6.5 * k, -sg * 0.5), 'a', { line: false }); P.patch(gEll(cx + sg * (r + 9 * k), cy - 10, 2.6, 2.6), R.wingDot || 'h', id1, { flat: true });
      P.add(gEll(cx + sg * (r + 5 * k), cy + 5, 6 * k, 4.5 * k, sg * 0.5), 'a', { line: false }); }
    if (t === 'leaf') { const id = P.add(gEll(cx + sg * (r + 6 * k), cy - 2, 5 * k, 10 * k, sg * 1.0), 'a'); P.patch(gCap(bx, cy + 1, cx + sg * (r + 13 * k), cy - 6, 0.5), 'd', id); }
    if (t === 'fin') P.add(gPoly([[bx, cy - 4], [cx + sg * (r + 10 * k), cy + 2], [cx + sg * (r + 6), cy + 7], [bx, cy + 5]]), 'a');
    if (t === 'small') P.add(gEll(cx + sg * (r + 2), cy + 1, 4, 7, sg * 0.5), 'a');
    if (t === 'clear') { P.add(gEll(cx + sg * (r + 8 * k), cy - 6, 10 * k, 5 * k, -sg * 0.35), R.wingC || '#d8f4ff', { line: false }); P.add(gEll(cx + sg * (r + 7 * k), cy + 3, 8 * k, 4 * k, sg * 0.35), R.wingC || '#d8f4ff', { line: false }); }
    if (t === 'butterfly') { const id = P.add(gEll(cx + sg * (r + 8 * k), cy - 7, 10 * k, 9 * k, -sg * 0.4), 'a'); P.patch(gEll(cx + sg * (r + 10 * k), cy - 8, 4 * k, 4 * k), 'h', id, { flat: true });
      const id2 = P.add(gEll(cx + sg * (r + 5 * k), cy + 6, 6 * k, 6 * k), 'd'); P.patch(gEll(cx + sg * (r + 6 * k), cy + 7, 2, 2), 'h', id2, { flat: true }); }
  }
}
function gBackSpikes(P, R, B) {   // B: { x0, x1, y(x) }
  const t = R.back; if (!t || t === 'none') return;
  const n = R.backN || 4;
  for (let i = 0; i < n; i++) {
    const x = B.x0 + (B.x1 - B.x0) * (i + 0.5) / n, y = B.y(x), h = (R.backK || 1) * (t === 'plates' ? 7 : 6);
    if (t === 'spikes') P.add(gPoly([[x - 3, y + 3], [x + 1, y - h], [x + 3, y + 3]]), 'd');
    if (t === 'plates') P.add(gPoly([[x - 4, y + 3], [x - 2, y - h + 2], [x + 1, y - h], [x + 4, y + 3]]), 'a');
    if (t === 'crystals') { const id = P.add(gPoly([[x - 3, y + 3], [x, y - h - 3], [x + 3, y + 3]]), 'a'); P.patch(gPoly([[x - 3, y + 3], [x, y - h - 3], [x, y + 3]]), 'h', id, { flat: true }); }
    if (t === 'flames') { P.add(gPoly([[x - 3, y + 3], [x - 2, y - h], [x, y - 2], [x + 2, y - h - 3], [x + 3, y + 3]]), R.flame || '#ff7a1f'); }
    if (t === 'leaves') P.add(gEll(x, y - 3, 2.6, 5.5, (i % 2 ? 0.5 : -0.5)), 'a');
    if (t === 'moss') P.add(gEll(x, y, 4, 2.6), 'a');
    if (t === 'icicles') P.add(gPoly([[x - 2.5, y + 3], [x, y - h - 2], [x + 2.5, y + 3]]), '#d6f6ff');
  }
}
function gPattern(P, R, id, E) {   // E = elipsa ciała { cx, cy, rx, ry }
  const t = R.pat; if (!t) return;
  const { cx, cy, rx, ry } = E, pc = R.patC || 'c';
  if (t === 'belly') P.patch(gEll(cx, cy + ry * 0.25, rx * 0.62, ry * 0.62), pc, id);
  if (t === 'chest') P.patch(gPoly([[cx - rx * 0.6, cy - ry], [cx + rx * 0.6, cy - ry], [cx, cy + ry * 0.4]]), pc, id);
  if (t === 'spots') for (const [dx, dy, r] of [[-0.5, -0.3, 0.18], [0.35, -0.45, 0.14], [0.45, 0.25, 0.2], [-0.2, 0.4, 0.15], [0.05, -0.05, 0.12]]) P.patch(gEll(cx + dx * rx, cy + dy * ry, Math.max(1.6, r * rx), Math.max(1.6, r * rx)), pc, id, { flat: true });
  if (t === 'stripes') for (let i = -2; i <= 2; i++) P.patch(gPoly([[cx + i * rx * 0.36 - 2, cy - ry - 2], [cx + i * rx * 0.36 + 2, cy - ry - 2], [cx + i * rx * 0.3 + 1, cy - ry * 0.2], [cx + i * rx * 0.3 - 1, cy - ry * 0.2]]), pc, id, { flat: true });
  if (t === 'bands') for (let i = 0; i < 3; i++) P.patch(gEll(cx, cy - ry * 0.5 + i * ry * 0.5, rx * 1.2, 1.4), pc, id, { flat: true });
  if (t === 'patches') { P.patch(gEll(cx - rx * 0.5, cy - ry * 0.3, rx * 0.4, ry * 0.35), pc, id); P.patch(gEll(cx + rx * 0.55, cy + ry * 0.35, rx * 0.35, ry * 0.3), pc, id); }
  if (t === 'diamond') P.patch(gPoly([[cx, cy - ry * 0.7], [cx + rx * 0.45, cy], [cx, cy + ry * 0.7], [cx - rx * 0.45, cy]]), pc, id);
  if (t === 'stars') for (const [dx, dy] of [[-0.45, -0.3], [0.4, 0.1], [-0.1, 0.45]]) P.patch(gStar(cx + dx * rx, cy + dy * ry, 3.4, 1.4), pc, id, { flat: true });
  if (t === 'zigzag') P.patch(gPoly([[cx - rx, cy - 2], [cx - rx * 0.5, cy - 6], [cx, cy - 2], [cx + rx * 0.5, cy - 6], [cx + rx, cy - 2], [cx + rx, cy + 2], [cx + rx * 0.5, cy - 2], [cx, cy + 2], [cx - rx * 0.5, cy - 2], [cx - rx, cy + 2]]), pc, id, { flat: true });
}
function gOr(a, b) { return { bb: [Math.min(a.bb[0], b.bb[0]), Math.min(a.bb[1], b.bb[1]), Math.max(a.bb[2], b.bb[2]), Math.max(a.bb[3], b.bb[3])], t: (x, y) => a.t(x, y) || b.t(x, y) }; }
const topY = E => x => E.cy - E.ry * Math.sqrt(Math.max(0, 1 - ((x - E.cx) / E.rx) ** 2));
function gHead(P, R, H) {   // uszy, ozdoby z tyłu, głowa, ozdoby z przodu
  gEars(P, R, H); gTop(P, R, H, false);
  if (R.mane) P.add(gStar(H.cx + (R.maneX || 0), H.cy + 2, H.rx + 6, H.rx + 2, 9, 0.2), R.mane);
  const id = P.add(gEll(H.cx, H.cy, H.rx, H.ry), R.headC || 'b');
  if (R.mask) P.patch(gEll(H.cx, H.cy - 1, H.rx * 0.85, H.ry * 0.38), R.mask, id);
  if (R.face) P.patch(gEll(H.cx + (R.faceX || 0), H.cy + H.ry * 0.25, H.rx * 0.7, H.ry * 0.62), R.face, id);
  if (R.snout) P.add(gEll(H.cx + R.snout[0], H.cy + R.snout[1], R.snout[2], R.snout[3]), R.snoutC || 'c');
  gTop(P, R, H, true);
  return id;
}
const GEN_ARCH = {
  biped(P, R) {
    const hs = R.h || 1, bs = R.b || 1, ll = R.l || 1;
    const H = { cx: 29, cy: 23 + (1 - hs) * 8, rx: 14 * hs, ry: 12 * hs }, E = { cx: 34, cy: 44 - (ll - 1) * 4, rx: 11 * bs, ry: 10.5 * bs };
    gWings(P, R, { cx: E.cx, cy: E.cy - 4, r: E.rx });
    gTail(P, R, { x: E.cx + E.rx - 3, y: E.cy + 4, d: 1 });
    const leg = (sg, c) => { P.add(gCap(E.cx + sg * 5 * bs, E.cy + 4, E.cx + sg * 6 * bs - 1, 56, 4.2 * bs, 4 * bs), c); P.add(gEll(E.cx + sg * 6.5 * bs - 2, 57, 5.5 * bs, 3), R.feet || c); };
    const arm = (sg, c) => P.add(gCap(E.cx + sg * (E.rx - 2), E.cy - 4, E.cx + sg * (E.rx + 4) - 2, E.cy + (R.armsUp ? -9 : 3), 3.2 * bs, 2.8 * bs), c);
    leg(-1, 'd'); if (R.arms !== false) arm(-1, 'd');
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), R.bodyC || 'b'); gPattern(P, R, id, E);
    leg(1, 'b'); if (R.arms !== false) arm(1, R.armC || 'b');
    gHead(P, R, H);
    gFace(P, { x: H.cx - 2, y: H.cy + 1, gap: 5.5 * hs, my: 5, turn: true }, R);
  },
  blob(P, R) {
    const bs = R.b || 1, E = { cx: 32, cy: 58 - 16 * bs, rx: 22 * bs, ry: 16 * bs };
    gWings(P, R, { cx: 32, cy: E.cy, r: E.rx - 4 });
    gTail(P, R, { x: 32 + E.rx - 3, y: E.cy + 6, d: 1 });
    const H = { cx: 32, cy: E.cy - 3, rx: E.rx * 0.8, ry: E.ry * 0.9 };
    gEars(P, R, H); gTop(P, R, { cx: 32, cy: E.cy, rx: E.rx, ry: E.ry }, false);
    gBackSpikes(P, R, { x0: E.cx - E.rx * 0.7, x1: E.cx + E.rx * 0.7, y: topY(E) });
    if (R.feet) for (const sg of [-1, 1]) P.add(gEll(32 + sg * 11 * bs, 57, 5, 3), R.feet);
    const id = P.add(R.drop ? gOr(gEll(E.cx, E.cy, E.rx, E.ry), gPoly([[E.cx - 7, E.cy - E.ry + 4], [E.cx, E.cy - E.ry - 10], [E.cx + 7, E.cy - E.ry + 4]])) : gEll(E.cx, E.cy, E.rx, E.ry), 'b');
    gPattern(P, R, id, E);
    if (R.arms) for (const sg of [-1, 1]) P.add(gEll(32 + sg * (E.rx - 1), E.cy + 3, 3.5, 5, sg * 0.4), 'b');
    gTop(P, R, { cx: 32, cy: E.cy, rx: E.rx, ry: E.ry }, true);
    gFace(P, { x: 27, y: E.cy - 2, gap: 7 * bs, my: 5, turn: true }, R);
  },
  quad(P, R) {
    const hs = R.h || 1, bs = R.b || 1, ll = R.l || 1;
    const E = { cx: 38, cy: 42 - (ll - 1) * 6, rx: 16 * bs, ry: 9.5 * bs }, H = { cx: 18, cy: E.cy - 13 - (hs - 1) * 4, rx: 11 * hs, ry: 9.5 * hs };
    gWings(P, R, { cx: E.cx, cy: E.cy - 6, r: 4 });
    gTail(P, R, { x: E.cx + E.rx - 2, y: E.cy - 3, d: 1 });
    gBackSpikes(P, R, { x0: E.cx - E.rx * 0.6, x1: E.cx + E.rx * 0.75, y: topY(E) });
    const lx = [E.cx - E.rx * 0.55, E.cx + E.rx * 0.6];
    const so = R.soft ? 1.3 : 1;
    for (const x of lx) { P.add(gCap(x + 4, E.cy, x + 4, 55, 3.4 * bs * so, 3.4 * bs), 'd'); P.add(gEll(x + 4.5, 56.5, 4 * so, 2.5 * so), R.feet || 'd'); }
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    P.add(gCap(E.cx - E.rx * 0.6, E.cy - 2, H.cx + 3, H.cy + 3, 6.5 * bs, 6 * hs), 'b');
    if (R.soft) P.add(gEll(E.cx + E.rx * 0.55, E.cy + 2, E.rx * 0.42, E.ry * 0.85), 'b');
    for (const x of lx) { P.add(gCap(x, E.cy + 2, x - (R.soft ? 1 : 0), 55, 3.8 * bs * so, 3.6 * bs), 'b'); P.add(gEll(x - 0.5, 56.5, 4.6 * so, 2.7 * so), R.feet || 'b'); }
    gHead(P, R, H);
    gFace(P, { x: H.cx - 2, y: H.cy, gap: 4.5 * hs, my: 5, turn: !!R.soft }, R);
  },
  bird(P, R) {
    const hs = R.h || 1, bs = R.b || 1, E = { cx: 34, cy: 41, rx: 13.5 * bs, ry: 14 * bs }, H = { cx: 29, cy: 24 - (hs - 1) * 4, rx: 11.5 * hs, ry: 10.5 * hs };
    gTail(P, R, { x: 32 + E.rx - 4, y: E.cy + 8, d: 1 });
    for (const sg of [-1, 1]) { P.add(gCap(32 + sg * 5, E.cy + 10, 32 + sg * 6, 57, 1.6), 'h'); P.add(gEll(32 + sg * 6.5, 57.5, 3.6, 1.8), 'h'); }
    gWings(P, R, { cx: E.cx, cy: E.cy - 3, r: E.rx - 2 });
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    gHead(P, R, H);
    gFace(P, { x: H.cx - 3, y: H.cy, gap: 5 * hs, my: 4, turn: true }, Object.assign({ mouth: 'beak' }, R));
  },
  fish(P, R) {
    const bs = R.b || 1, E = { cx: 30, cy: 34, rx: 21 * bs, ry: 12.5 * bs * (R.tall || 1) };
    gTail(P, Object.assign({ tail: 'fish' }, R), { x: E.cx + E.rx - 3, y: E.cy, d: 1 });
    P.add(gPoly([[E.cx - 8, E.cy - E.ry + 3], [E.cx + 2, E.cy - E.ry - 9 * (R.finK || 1)], [E.cx + 10, E.cy - E.ry + 4]]), 'a');
    P.add(gPoly([[E.cx - 2, E.cy + E.ry - 3], [E.cx + 4, E.cy + E.ry + 6], [E.cx + 9, E.cy + E.ry - 3]]), 'a');
    gBackSpikes(P, R, { x0: E.cx - E.rx * 0.5, x1: E.cx + E.rx * 0.6, y: topY(E) });
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    if (R.belly !== false) P.patch(gEll(E.cx - 2, E.cy + E.ry * 0.7, E.rx * 0.95, E.ry * 0.55), 'c', id);
    P.add(gEll(E.cx + 2, E.cy + 3, 5, 3, 0.5), 'a');
    gTop(P, R, { cx: E.cx - 8, cy: E.cy - 4, rx: 8, ry: E.ry }, true);
    gFace(P, { x: E.cx - E.rx * 0.55, y: E.cy - 3, gap: 0, one: true, my: 6 }, Object.assign({ cheeks: false }, R));
  },
  serpent(P, R) {
    const hs = R.h || 1, H = { cx: 24, cy: 19, rx: 11 * hs, ry: 9 * hs };
    gTail(P, R, { x: 50, y: 55, d: 1 });
    P.add(gEll(34, 52, 20, 6.5), 'd');
    const c2 = P.add(gEll(32, 46, 16, 6), 'b'); if (R.pat) gPattern(P, R, c2, { cx: 32, cy: 46, rx: 16, ry: 6 });
    if (R.hood) P.add(gEll(H.cx + 1, H.cy + 7, H.rx + 6, H.ry + 8), R.hood);
    const n = P.add(gCap(40, 44, H.cx + 3, H.cy + 6, 6, 5.5), 'b');
    P.patch(gCap(38, 46, H.cx + 1, H.cy + 8, 2.8, 2.6), 'c', n);
    gBackSpikes(P, R, { x0: 34, x1: 44, y: x => 40 - (x - 34) * 0.2 });
    gHead(P, R, H);
    gFace(P, { x: H.cx - 1, y: H.cy, gap: 4.5 * hs, my: 5 }, R);
  },
  bug(P, R) {
    const hs = R.h || 1, bs = R.b || 1, E = { cx: 34, cy: 45, rx: 11 * bs, ry: 12 * bs }, H = { cx: 29, cy: 20, rx: 10.5 * hs, ry: 8.5 * hs };
    gWings(P, R, { cx: 32, cy: 34, r: 7 });
    for (const [y, dx] of [[33, 9], [38, 10], [44, 9]]) for (const sg of [-1, 1]) { P.add(gCap(32 + sg * 4, y, 32 + sg * (dx + 6), y + 6, 1.4), 'd'); P.add(gCap(32 + sg * (dx + 6), y + 6, 32 + sg * (dx + 8), y + 13, 1.2), 'd'); }
    gTail(P, R, { x: 32, y: E.cy + E.ry - 2, d: 1 });
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    P.add(gEll(32, 31, 8.5, 6), R.thorax || 'd');
    gHead(P, Object.assign({ top: 'antenna' }, R), H);
    gFace(P, { x: H.cx - 2, y: H.cy, gap: 5 * hs, my: 4, turn: true }, R);
  },
  ghost(P, R) {
    const bs = R.b || 1, cx = 32, cy = 28, rx = 18 * bs, ry = 16 * bs, bot = 54;
    gTail(P, R, { x: cx + rx - 4, y: bot - 6, d: 1 });
    gWings(P, R, { cx, cy: cy + 6, r: rx - 3 });
    const H = { cx, cy, rx, ry };
    gEars(P, R, H); gTop(P, R, H, false);
    const wave = []; const n = R.waves || 4;
    for (let i = 0; i <= n * 2; i++) wave.push([cx + rx - (2 * rx) * i / (n * 2), bot + (i % 2 ? -5 : 0)]);
    const id = P.add(gOr(gEll(cx, cy, rx, ry), gPoly([[cx - rx, cy], [cx + rx, cy], ...wave])), 'b');
    gPattern(P, R, id, { cx, cy: cy + 8, rx, ry: ry + 4 });
    if (R.arms !== false) for (const sg of [-1, 1]) P.add(gEll(cx + sg * (rx + 1), cy + 10, 4, 6, sg * 0.6), 'b');
    gTop(P, R, H, true);
    gFace(P, { x: cx - 5, y: cy + 1, gap: 6.5, my: 6, turn: true }, R);
  },
  star(P, R) {
    const bs = R.b || 1, cx = 32, cy = 35;
    gTail(P, R, { x: cx + 10, y: cy + 6, d: 1 });
    gTop(P, R, { cx, cy: cy - 14, rx: 8, ry: 8 }, false);
    const id = P.add(gStar(cx, cy, 28 * bs, 12.5 * bs, R.points || 5), 'b');
    gPattern(P, R, id, { cx, cy, rx: 14 * bs, ry: 14 * bs });
    gTop(P, R, { cx, cy: cy - 14, rx: 8, ry: 8 }, true);
    gFace(P, { x: cx - 3, y: cy - 1, gap: 5, my: 5, turn: true }, R);
  },
  shell(P, R) {
    const hs = R.h || 1, bs = R.b || 1, S = { cx: 37, cy: 42, rx: 19 * bs, ry: 17 * bs }, H = { cx: 13, cy: 40 - (hs - 1) * 3, rx: 8.5 * hs, ry: 7.5 * hs };
    gTail(P, R, { x: S.cx + S.rx - 2, y: 48, d: 1 });
    for (const x of [S.cx - 10, S.cx + 10]) P.add(gCap(x + 3, 47, x + 3, 55, 3.6), 'd');
    gBackSpikes(P, R, { x0: S.cx - S.rx * 0.6, x1: S.cx + S.rx * 0.6, y: topY(S) });
    const dome = gAnd(gEll(S.cx, S.cy, S.rx, S.ry), gPoly([[0, 0], [64, 0], [64, S.cy + 4], [0, S.cy + 4]]));
    P.add(gCap(S.cx - S.rx + 6, 46, H.cx + 3, H.cy + 3, 4.5, 4.5 * hs), 'b');
    for (const x of [S.cx - 13, S.cx + 7]) { P.add(gCap(x, 46, x, 55, 4), 'b'); P.add(gEll(x, 56, 4.8, 2.6), R.feet || 'b'); }
    const id = P.add(dome, 'a');
    if (R.shellPat !== false) { P.patch(gEll(S.cx, S.cy - 4, S.rx * 0.45, S.ry * 0.38), R.shellC || 'd', id); for (const sg of [-1, 1]) P.patch(gEll(S.cx + sg * S.rx * 0.62, S.cy - 1, S.rx * 0.22, S.ry * 0.3), R.shellC || 'd', id); }
    P.add(gEll(S.cx, S.cy + 4, S.rx + 1, 3.2), 'c');
    gHead(P, R, H);
    gFace(P, { x: H.cx - 1, y: H.cy - 1, gap: 3.5 * hs, my: 4, size: 0.9 }, R);
  },
  crab(P, R) {
    const bs = R.b || 1, k = R.clawK || 1, E = { cx: 32, cy: 45, rx: 18 * bs, ry: 10 * bs };
    for (let i = 0; i < 3; i++) for (const sg of [-1, 1]) { P.add(gCap(32 + sg * (8 + i * 4), 49, 32 + sg * (18 + i * 3), 56, 1.6), 'd'); }
    for (const sg of [-1, 1]) {
      P.add(gCap(32 + sg * 13, 42, 32 + sg * 21, 31, 3), 'b');
      P.add(gNot(gEll(32 + sg * 21, 24, 8 * k, 7 * k, sg * 0.3), gPoly([[32 + sg * 21, 24], [32 + sg * (21 - 2), 13], [32 + sg * (21 + 9), 18]])), R.clawC || 'a');
      P.add(gCap(32 + sg * 6, 40, 32 + sg * 7, 31, 1.6), 'b'); P.add(gEll(32 + sg * 7, 30, 4, 4), 'b');
    }
    gBackSpikes(P, R, { x0: E.cx - E.rx * 0.6, x1: E.cx + E.rx * 0.6, y: topY(E) });
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    gTop(P, R, { cx: 32, cy: 41, rx: 10, ry: 6 }, true);
    gFace(P, { x: 32, y: 30, gap: 7, my: 14, size: 0.9 }, Object.assign({ cheeks: false }, R));
  },
  mushroom(P, R) {
    const hs = R.h || 1, bs = R.b || 1, E = { cx: 32, cy: 45, rx: 11 * bs, ry: 11 * bs };
    for (const sg of [-1, 1]) P.add(gEll(32 + sg * 6, 56.5, 5, 3), R.feet || 'c');
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), R.stemC || 'c'); gPattern(P, R, id, E);
    if (R.arms !== false) for (const sg of [-1, 1]) P.add(gCap(32 + sg * (E.rx - 1), E.cy - 1, 32 + sg * (E.rx + 4), E.cy + 5, 2.8), R.stemC || 'c');
    const capY = 27 - (hs - 1) * 3, cr = 24 * hs, ch = 15 * hs * (R.capTall || 1);
    const cap = P.add(gAnd(gEll(32, capY + 2, cr, ch), gPoly([[0, 0], [64, 0], [64, capY + 3], [0, capY + 3]])), 'a');
    const spots = R.capPat === 'none' ? [] : [[-12, -6, 3.2], [2, -10, 3.6], [13, -4, 2.8], [-3, -2, 2.2]];
    for (const [dx, dy, r] of spots) P.patch(gEll(32 + dx * hs, capY + dy * hs, r * hs, r * hs), R.capDot || '#ffffff', cap, { flat: true });
    P.add(gEll(32, capY + 3, cr - 3, 3), 'd');
    gTop(P, R, { cx: 32, cy: capY - ch + 2, rx: 6, ry: 2 }, true);
    gFace(P, { x: 29, y: E.cy - 3, gap: 5, my: 5, turn: true }, R);
  },
  bat(P, R) {
    const hs = R.h || 1, bs = R.b || 1, E = { cx: 33, cy: 42, rx: 9.5 * bs, ry: 11 * bs }, H = { cx: 30, cy: 27, rx: 12 * hs, ry: 10.5 * hs };
    gWings(P, Object.assign({ wings: 'bat' }, R), { cx: 32, cy: 36, r: 8 });
    gTail(P, R, { x: 38, y: 50, d: 1 });
    for (const sg of [-1, 1]) P.add(gCap(32 + sg * 4, 50, 32 + sg * 5, 56, 1.8), 'd');
    const id = P.add(gEll(E.cx, E.cy, E.rx, E.ry), 'b'); gPattern(P, R, id, E);
    gHead(P, Object.assign({ ears: 'pointy' }, R), H);
    gFace(P, { x: H.cx - 2, y: H.cy + 1, gap: 5 * hs, my: 5, turn: true }, Object.assign({ mouth: 'fang' }, R));
  },
  octo(P, R) {
    const hs = R.h || 1, H = { cx: 32, cy: 25, rx: 18 * hs, ry: 16 * hs }, n = R.legs || 6;
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) / ((n - 1) / 2), x0 = 32 + t * 13, x1 = 32 + t * 19, x2 = 32 + t * 21 + (R.curl ? -Math.sign(t || 1) * 4 : 0);
      P.add(gCap(x0, 36, x1, 47, 4, 3), 'b'); P.add(gCap(x1, 47, x2, 56, 3, 1.8), 'b');
    }
    if (R.skirt) P.add(gEll(32, 39, H.rx + 3, 4.5), R.skirt);
    gEars(P, R, H); gTop(P, R, H, false);
    const id = P.add(gEll(H.cx, H.cy, H.rx, H.ry), 'b'); gPattern(P, R, id, H);
    gTop(P, R, H, true);
    gFace(P, { x: 27, y: 27, gap: 6.5, my: 5, turn: true }, R);
  },
};
function genSprite(R) {
  const pal = { b: R.pal[0], c: R.pal[1], a: R.pal[2], d: R.pal[3] || gTone(R.pal[0], 'shade'), h: R.pal[4] || '#fff3d6' };
  const P = new GenPainter(pal);
  GEN_ARCH[R.arch](P, R);
  return P.render();
}
