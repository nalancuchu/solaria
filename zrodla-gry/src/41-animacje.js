// =====================================================================
//  ANIMACJE ATAKÓW
//  MOVE_ANIM[ruch] = { dur, body?, quake?, draw(a) }
//   dur   – czas w sekundach
//   body  – ruch atakującego Solka (patrz BODY)
//   quake – ziemia się trzęsie
//   draw  – rysunek: a.k to postęp 0..1, (a.ax,a.ay) środek atakującego,
//           (a.tx,a.ty) środek celu, a.tf / a.af – ziemia pod nimi, a.d = 1, gdy atakuje gracz
// =====================================================================
const TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };   // stałe "losowe" liczby 0..1
const seg = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));      // postęp wewnątrz odcinka a..b
const mix = (a, b, k) => a + (b - a) * k;
const hump = k => Math.sin(Math.max(0, Math.min(1, k)) * Math.PI);         // 0 → 1 → 0

// Ruch ciała: zwraca { x, y, rot, s } względem zwykłego miejsca. dx, dy – droga do celu
const BODY = {
  lunge:  (k, dx, dy) => { const p = k < 0.25 ? -0.1 * hump(k * 2) : hump(seg(k, 0.2, 0.75)) * 0.45; return { x: dx * p, y: dy * p }; },
  triple: (k, dx, dy) => { const p = 0.2 + 0.2 * Math.abs(Math.sin(k * 3 * Math.PI)); const e = hump(k) ** 0.4; return { x: dx * p * e, y: dy * p * e }; },
  roll:   (k, dx, dy) => { const p = hump(k) * 0.75; return { x: dx * p, y: dy * p, rot: k * TAU * 3 * Math.sign(dx) }; },
  hop:    (k, dx, dy) => { const p = hump(k) * 0.7; return { x: dx * p, y: dy * p - Math.abs(Math.sin(k * TAU)) * 34 }; },
  slam:   (k, dx, dy) => { const up = seg(k, 0, 0.4), dn = seg(k, 0.4, 0.55), back = seg(k, 0.7, 1), p = (up * 0.5 + dn * 0.25) * (1 - back);
                           return { x: dx * p, y: dy * p - up * (1 - dn) * 50 }; },
  swoop:  (k, dx, dy) => { const p = hump(k); return { x: dx * p * 0.95, y: dy * p * 0.8 - Math.abs(Math.sin(k * TAU)) * 26, rot: -Math.sin(k * TAU) * 0.35 }; },
  cast:   k => ({ x: 0, y: -hump(k * 2.5) * 8 }),
  sway:   k => ({ x: Math.sin(k * TAU * 2) * 12, y: -Math.abs(Math.sin(k * TAU * 2)) * 8, rot: Math.sin(k * TAU * 2) * 0.14 }),
  dart:   k => ({ x: Math.sin(k * TAU * 4) * 34 * hump(k), y: 0 }),
  buzz:   k => ({ x: Math.sin(k * 90) * 3, y: Math.sin(k * 70) * 2 - hump(k) * 6 }),
  puff:   k => ({ x: 0, y: 0, s: 1 + hump(k) * 0.12 }),
};

// ---------- kształty ----------
function shp(x, y, rot, s, col, pts, line) {   // wielokąt z punktów [x,y,x,y...]
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = 1.2 / s; ctx.stroke(); }
  ctx.restore();
}
function starShape(x, y, r, col, n = 4, rot = 0, inner = 0.36, line) {
  const p = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? inner : 1; p.push(Math.cos(a) * rr, Math.sin(a) * rr); }
  if (r > 0.1) shp(x, y, rot, r, col, p, line);
}
function ringShape(x, y, rx, ry, col, w = 3) { if (rx <= 0 || ry <= 0) return; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke(); }
function disc(x, y, r, col) { if (r > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }
function pathLine(pts, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.stroke(); }
function shade(col, alpha) { const o = ctx.globalAlpha; ctx.globalAlpha = o * alpha; ctx.fillStyle = col; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H); ctx.globalAlpha = o; }
function faded(alpha, f) { const o = ctx.globalAlpha; ctx.globalAlpha = o * Math.max(0, Math.min(1, alpha)); f(); ctx.globalAlpha = o; }
const LEAF = [-8, 0, -3, -4, 4, -4, 9, 0, 4, 4, -3, 4], SHARD = [0, -10, 4, -2, 2, 9, -3, 8, -4, -3], SPIKE = [-5, 0, 0, -26, 5, 0];
const leafAt = (x, y, r, s = 1, c = '#4fae3c') => shp(x, y, r, s, c, LEAF, '#226a22');
const petalAt = (x, y, r, s = 1, c = '#ff9ac0') => shp(x, y, r, s, c, [-5, 0, -1, -4, 5, -3, 4, 0, 5, 3, -1, 4], '#d0487c');
const featherAt = (x, y, r, s = 1) => { shp(x, y, r, s, '#fff', [-10, 0, -4, -4, 8, -3, 11, 0, 8, 3, -4, 4], '#7a9ac0'); };
const flameAt = (x, y, s = 1, w = 0) => {
  shp(x, y, w, s, '#f0481e', [-7, 5, -8, -2, -4, -7, -2, -4, 1, -15, 5, -6, 8, -2, 6, 5, 0, 8]);
  shp(x, y + 2 * s, w, s * 0.58, '#ffd23a', [-7, 5, -8, -2, -4, -7, -2, -4, 1, -15, 5, -6, 8, -2, 6, 5, 0, 8]);
};
const dropAt = (x, y, s = 1, r = 0) => shp(x, y, r, s, '#3aa0ee', [0, -9, 4, -1, 4, 4, 0, 7, -4, 4, -4, -1], '#1a5aa8');
const bubbleAt = (x, y, r) => { disc(x, y, r, 'rgba(170,225,255,.6)'); ringShape(x, y, r, r, '#2a86d0', 1.5); disc(x - r * 0.35, y - r * 0.35, r * 0.25, '#fff'); };
const stoneAt = (x, y, s = 1, r = 0) => { shp(x, y, r, s, '#a08c70', [-9, 3, -7, -6, 1, -9, 8, -5, 9, 4, 3, 8, -5, 8], '#4a3c2c'); shp(x, y, r, s * 0.5, '#c8b696', [-9, -1, -6, -8, 2, -8, 0, -3]); };
const gemAt = (x, y, s = 1, r = 0, c = '#8ae4f4') => { shp(x, y, r, s, c, [0, 10, -8, -3, -4, -8, 4, -8, 8, -3], '#2a7aa0'); shp(x, y, r, s, '#eaffff', [0, 6, -3, -3, 3, -3]); };
const flakeAt = (x, y, r, rot = 0) => { for (let i = 0; i < 3; i++) { const a = rot + i * Math.PI / 3, c = Math.cos(a) * r, s = Math.sin(a) * r; pathLine([[x - c, y - s], [x + c, y + s]], '#5ab4e4', 3); pathLine([[x - c, y - s], [x + c, y + s]], '#fff', 1.4); } };
const heartAt = (x, y, s, c = '#ff6a9a') => shp(x, y, 0, s, c, [0, 8, -8, 0, -8, -5, -4, -8, 0, -4, 4, -8, 8, -5, 8, 0], '#b02a5c');
const beeAt = (x, y, f = 1) => { disc(x - 2, y - 4, 3, 'rgba(255,255,255,.85)'); disc(x + 3, y - 4, 3, 'rgba(255,255,255,.85)'); ctx.fillStyle = '#ffcf2e'; ctx.fillRect(x - 5, y - 2, 10, 6); ctx.fillStyle = '#2a1f14'; ctx.fillRect(x - 2, y - 2, 2, 6); ctx.fillRect(x + 2, y - 2, 2, 6); ctx.fillRect(x + (f > 0 ? 5 : -7), y, 2, 2); };
function boltPath(x0, y0, x1, y1, seed, amp = 12, n = 7) {
  const p = [[x0, y0]], L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  for (let i = 1; i < n; i++) { const o = (i % 2 ? 1 : -1) * (0.4 + rnd(seed + i) * 0.6) * amp; p.push([mix(x0, x1, i / n) + nx * o, mix(y0, y1, i / n) + ny * o]); }
  p.push([x1, y1]); return p;
}
function boltAt(x0, y0, x1, y1, seed, w = 4, amp) { const p = boltPath(x0, y0, x1, y1, seed, amp); pathLine(p, '#e09a00', w + 3); pathLine(p, '#ffe84a', w); pathLine(p, '#fff', w * 0.4); }
function puffAt(x, y, r, c) { disc(x, y, r, c); disc(x - r * 0.7, y + r * 0.3, r * 0.65, c); disc(x + r * 0.7, y + r * 0.25, r * 0.7, c); }

// ---------- gotowe układy ----------
// n pocisków lecących od atakującego do celu, jeden po drugim; f(x, y, i, p)
function stream(a, n, f, { arc = 0, spread = 14, fly = 0.5, from = 0.05, to = 0.95 } = {}) {
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? mix(from, to - fly, i / (n - 1)) : from, p = seg(a.k, s, s + fly);
    if (p <= 0 || p >= 1) continue;
    const o = (rnd(i * 3 + 1) - 0.5) * 2 * spread;
    f(mix(a.ax, a.tx, p) + o * 0.5 * p, mix(a.ay, a.ty, p) + o * p - hump(p) * arc, i, p);
  }
}
// wybuch n cząstek z punktu; f(x, y, i, p, kąt)
function burst(x, y, p, n, r, f) { if (p <= 0 || p >= 1) return; const e = 1 - (1 - p) ** 2; for (let i = 0; i < n; i++) { const g = i / n * TAU + rnd(i) * 0.5, q = r * e * (0.7 + rnd(i + 9) * 0.5); f(x + Math.cos(g) * q, y + Math.sin(g) * q * 0.85, i, p, g); } }
// n rzeczy spadających z góry na cel
function rain(a, n, f, { w = 46, fall = 0.32, to = 0.95 } = {}) {
  for (let i = 0; i < n; i++) {
    const s = mix(0.02, to - fall, i / Math.max(1, n - 1)), p = seg(a.k, s, s + fall), x = a.tx + (rnd(i * 5 + 2) - 0.5) * 2 * w, land = a.tf - 6 - rnd(i + 30) * 26;
    if (p > 0 && p < 1) f(x, mix(-20, land, p * p), i, p);
    const q = seg(a.k, s + fall, s + fall + 0.12); if (q > 0 && q < 1) ringShape(x, land + 6, 4 + q * 12, 2 + q * 4, 'rgba(255,255,255,.8)', 2);
  }
}
// rzeczy krążące wokół punktu; f(x, y, i, kąt)
function orbit(x, y, k, n, rx, ry, turns, f) { for (let i = 0; i < n; i++) { const g = i / n * TAU + k * TAU * turns; f(x + Math.cos(g) * rx, y + Math.sin(g) * ry, i, g); } }
// rzeczy zbiegające się do punktu
function gather(x, y, k, n, r, f) { for (let i = 0; i < n; i++) { const p = (k * 2 + i / n) % 1, g = rnd(i) * TAU; f(x + Math.cos(g) * r * (1 - p), y + Math.sin(g) * r * (1 - p), i, p); } }
function impact(a, at, size = 1, col = '#fff') {   // gwiazdka uderzenia
  const p = seg(a.k, at, at + 0.28); if (p <= 0 || p >= 1) return;
  faded(1.4 - p * 1.4, () => { starShape(a.tx, a.ty, (14 + p * 24) * size, '#ff9a2a', 8, 0.2, 0.5); starShape(a.tx, a.ty, (9 + p * 16) * size, col, 8, 0.2, 0.5); ringShape(a.tx, a.ty, p * 46 * size, p * 40 * size, '#fff', 3); });
}
function soundArcs(a, col, n = 4) {   // łuki dźwięku lecące do celu
  const g = Math.atan2(a.ty - a.ay, a.tx - a.ax);
  for (let i = 0; i < n; i++) { const p = seg(a.k, i * 0.14, i * 0.14 + 0.55); if (p <= 0 || p >= 1) continue;
    faded(1.5 - p * 1.3, () => { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(mix(a.ax, a.tx, p), mix(a.ay, a.ty, p), 12 + p * 18, g - 0.8, g + 0.8); ctx.stroke(); }); }
}
function tornado(x, foot, h, w, k, col) {
  for (let i = 0; i < 9; i++) { const u = i / 8, rx = mix(w * 0.18, w, u); ringShape(x + Math.sin(k * 26 + i * 0.8) * 6 * (0.4 + u), foot - u * h, rx, rx * 0.26, i % 2 ? '#fff' : col, 4); }
}
function sunAt(x, y, r, k) { for (let i = 0; i < 12; i++) { const g = i * TAU / 12 + k * 2; shp(x + Math.cos(g) * r * 1.35, y + Math.sin(g) * r * 1.35, g + Math.PI / 2, r / 26, '#ffb52a', SPIKE.map((v, j) => j % 2 ? v * 0.5 : v)); } disc(x, y, r, '#ffb52a'); disc(x, y, r * 0.78, '#ffe66a'); }
function hexShield(x, y, r, k, fill, line) {
  const s = Math.min(1, k * 2.4), p = []; for (let i = 0; i < 6; i++) { const g = i * TAU / 6 - Math.PI / 2; p.push(Math.cos(g) * r * s, Math.sin(g) * r * s); }
  faded(k > 0.75 ? (1 - k) * 4 : 1, () => { shp(x, y, 0, 1, fill, p, line);
    for (let i = 0; i < 6; i += 2) pathLine([[x, y], [x + p[i * 2], y + p[i * 2 + 1]]], line, 1.5);
    const g = seg(k, 0.4, 0.7); if (g > 0 && g < 1) pathLine([[x + mix(-r, r * 0.4, g), y + r * 0.5], [x + mix(-r * 0.4, r, g), y - r * 0.5]], 'rgba(255,255,255,.9)', 5); });
}
function eyesAt(x, y, s, look) { for (const d of [-1, 1]) { shp(x + d * 18 * s, y, 0, s, '#fff', [-12 * d, -9, 10 * d, -2, 9 * d, 7, -8 * d, 8], '#1a1024'); disc(x + d * 17 * s + look, y + 2 * s, 4 * s, '#d02a3a'); } }

const MOVE_ANIM = {
  blaskWiezi: { dur:1.05, body:'cast', draw:a=>{
    stream(a,1,(x,y)=>{
      starShape(x,y,21,'#ffd85b',6,a.k*6);
      disc(x,y,12,'#fff6d8');text('♥',x,y,'bold 18px','#ee5771','center','middle');
    },{fly:.6,spread:0});
    burst(a.tx,a.ty,seg(a.k,.63,1),12,66,(x,y,i,q)=>{
      starShape(x,y,10*(1-q),i%2?'#ff8b95':'#ffdf67',5,q*4);
    });
  } },
  // ===== Zwykłe =====
  drapniecie: { dur: 0.75, body: 'lunge', draw: a => { for (let i = 0; i < 3; i++) { const p = seg(a.k, 0.35 + i * 0.07, 0.55 + i * 0.07); if (!p) continue; const x = a.tx - 18 + i * 18;
    faded((1 - a.k) * 4, () => { const l = [[x + 14, a.ty - 30], [x + 4, mix(a.ty - 30, a.ty, p)], [x - 12, mix(a.ty - 30, a.ty + 30, p)]]; pathLine(l, '#c0501f', 6); pathLine(l, '#fff', 3); }); } } },
  taranek: { dur: 0.7, body: 'lunge', draw: a => impact(a, 0.45) },
  klepniecie: { dur: 0.85, body: 'triple', draw: a => { for (let i = 0; i < 2; i++) { const p = seg(a.k, 0.2 + i * 0.35, 0.5 + i * 0.35), x = a.tx + (i ? 20 : -20); if (p > 0 && p < 1) faded(1.5 - p * 1.5, () => {
    disc(x, a.ty, 11, '#ffd9b8'); for (let f = 0; f < 4; f++) disc(x - 9 + f * 6, a.ty - 11, 4, '#ffd9b8'); ringShape(x, a.ty - 3, 14 + p * 20, 14 + p * 20, '#fff', 3); }); } } },
  dziobniecie: { dur: 0.85, body: 'triple', draw: a => { for (let i = 0; i < 3; i++) { const p = seg(a.k, 0.12 + i * 0.26, 0.34 + i * 0.26), x = a.tx - 14 + i * 14, y = a.ty + [4, -14, 10][i]; if (p <= 0 || p >= 1) continue;
    shp(x - a.d * (1 - p) * 26, y, a.d > 0 ? Math.PI / 2 : -Math.PI / 2, 0.8, '#ffb52a', SPIKE, '#9a5a10'); if (p > 0.6) starShape(x, y, 13, '#fff', 4, 0.4); } } },
  turlik: { dur: 0.95, body: 'roll', draw: a => { impact(a, 0.4, 0.8); burst(a.tx, a.ty, seg(a.k, 0.42, 0.85), 10, 58, (x, y, i, p, g) => shp(x, y, g + Math.PI / 2, 0.55, '#e8d4a8', SPIKE, '#6a4a24')); } },
  szybkiskok: { dur: 0.75, body: 'hop', draw: a => { for (let i = 0; i < 6; i++) { const p = seg(a.k, i * 0.05, 0.35 + i * 0.05); if (p > 0 && p < 1) { const x = mix(a.ax, a.tx, p), y = mix(a.ay, a.ty, p) - 24 + i * 10; pathLine([[x, y], [x - a.d * 34, y + a.d * 18]], '#fff', 2.5); } } impact(a, 0.45, 0.8); } },
  mocnycios: { dur: 0.85, body: 'lunge', draw: a => { const p = seg(a.k, 0.2, 0.45); if (p > 0 && a.k < 0.6) { const s = 0.6 + p * 0.8, x = a.tx - a.d * (1 - p) * 70, y = a.ty + a.d * (1 - p) * 36;
    shp(x, y, 0, s, '#ffb07a', [-13, -10, 8, -13, 14, -6, 14, 8, 8, 13, -13, 11], '#8a3a14'); for (let i = 0; i < 3; i++) pathLine([[x + a.d * 4 * s, y - 5 * s + i * 6 * s], [x + a.d * 13 * s, y - 5 * s + i * 6 * s]], '#8a3a14', 1.5); } impact(a, 0.45, 1.3); } },
  wielkiuderz: { dur: 1.1, body: 'slam', quake: [0.52, 0.9], draw: a => { impact(a, 0.52, 1.8, '#fff0b0'); const p = seg(a.k, 0.52, 0.95); if (p > 0 && p < 1) faded(1 - p, () => { for (const d of [-1, 1]) for (let i = 0; i < 3; i++) puffAt(a.tx + d * (20 + p * 60 + i * 12), a.tf - i * 5 * p, 9 - i * 2, '#e4d4b4'); }); } },
  // ===== Roślinne =====
  listek: { dur: 0.9, body: 'cast', draw: a => stream(a, 4, (x, y, i, p) => leafAt(x, y, p * 14 + i, 1.2), { arc: 24 }) },
  pnacze: { dur: 0.95, body: 'cast', draw: a => { const g = a.k < 0.5 ? seg(a.k, 0.05, 0.45) : 1 - seg(a.k, 0.65, 0.95), pts = []; for (let i = 0; i <= 20 * g; i++) { const u = i / 20; pts.push([mix(a.ax, a.tx, u), mix(a.ay, a.ty, u) + Math.sin(u * 9 - a.k * 14) * 16 * hump(u)]); }
    if (pts.length > 1) { pathLine(pts, '#1f5f20', 8); pathLine(pts, '#5cbc46', 4.5); pts.forEach((q, i) => { if (i % 4 === 2) leafAt(q[0], q[1] - 6, i, 0.7); }); } impact(a, 0.45, 0.8, '#d8ffb0'); } },
  platki: { dur: 1.15, body: 'cast', draw: a => { const e = hump(a.k); for (let j = 0; j < 3; j++) orbit(a.tx, a.ty + 24 - j * 24, a.k + j * 0.1, 6, 52 * e + 8, 15, j % 2 ? -2 : 2, (x, y, i, g) => petalAt(x, y, g * 2, 1.15, i % 2 ? '#ff9ac0' : '#ffd0e0')); } },
  gniewlasu: { dur: 1.2, body: 'cast', quake: [0.15, 0.7], draw: a => { for (let i = 0; i < 7; i++) { const p = seg(a.k, 0.1 + i * 0.06, 0.3 + i * 0.06) * (1 - seg(a.k, 0.82, 1)), x = a.tx - 54 + i * 18, h = (44 + rnd(i) * 40) * p; if (p <= 0) continue;
    shp(x, a.tf + 4, (i - 3) * 0.09, 1, '#3a7a2a', [-8, 0, -3, -h * 0.6, 0, -h, 4, -h * 0.6, 8, 0], '#17401a'); if (p > 0.6) { leafAt(x - 7, a.tf - h * 0.45, 3.6, 0.9); leafAt(x + 7, a.tf - h * 0.65, -0.5, 0.9); } }
    burst(a.tx, a.ty, seg(a.k, 0.5, 0.95), 10, 75, (x, y, i, p) => leafAt(x, y, p * 9 + i, 1.1, '#7acb4a')); } },
  // ===== Ogniste =====
  iskierka: { dur: 0.85, body: 'cast', draw: a => { stream(a, 5, (x, y, i) => flameAt(x, y, 0.7 + rnd(i) * 0.4, a.d * 0.9), { fly: 0.45 }); if (a.k > 0.6) flameAt(a.tx, a.ty + 12, 1.6 * hump(seg(a.k, 0.6, 1))); } },
  zar: { dur: 1.05, body: 'cast', draw: a => { const p = seg(a.k, 0.05, 0.6); if (p < 1) { const x = mix(a.ax, a.tx, p), y = mix(a.ay, a.ty, p) - hump(p) * 40; disc(x, y, 24, 'rgba(255,190,70,.35)'); shp(x, y, 0, 1.3, '#f0562a', [-5, -10, 5, -10, 9, 0, 5, 10, -5, 10, -9, 0], '#7a1f10'); disc(x, y, 6, '#ffe66a'); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 6, y - 16, 12, 3); ctx.fillRect(x - 6, y + 13, 12, 3); }
    burst(a.tx, a.ty, seg(a.k, 0.6, 0.98), 9, 42, (x, y, i, q) => flameAt(x, y, 1.3 * (1 - q))); } },
  ogntaniec: { dur: 1.15, body: 'sway', draw: a => { const e = hump(a.k); orbit(a.tx, a.ty + 18, a.k, 9, 60 - 22 * a.k, 20, 1.6, (x, y, i, g) => flameAt(x, y, (1.1 + 0.4 * Math.sin(a.k * 30 + i)) * e)); orbit(a.tx, a.ty - 16, a.k, 6, 30, 10, -1.6, (x, y) => flameAt(x, y, 0.8 * e)); } },
  wybuchslonca: { dur: 1.3, body: 'cast', quake: [0.55, 0.85], draw: a => { const g = seg(a.k, 0, 0.35), f = seg(a.k, 0.4, 0.55); shade('#ff8a1a', 0.3 * hump(a.k)); if (f < 1) sunAt(a.tx, mix(34, a.ty, f * f), 8 + g * 20, a.k);
    const p = seg(a.k, 0.55, 1); if (p > 0) faded(1.3 - p * 1.3, () => { disc(a.tx, a.ty, p * 78, '#ff7a1e'); disc(a.tx, a.ty, p * 56, '#ffc23a'); disc(a.tx, a.ty, p * 32, '#fff6c0'); }); burst(a.tx, a.ty, p, 10, 95, (x, y, i, q) => flameAt(x, y, 1.4 * (1 - q))); } },
  // ===== Wodne =====
  babelki: { dur: 1, body: 'cast', draw: a => stream(a, 9, (x, y, i, p) => bubbleAt(x, y + Math.sin(p * 12 + i) * 7, 4 + rnd(i) * 6), { fly: 0.5, spread: 20 }) },
  fala: { dur: 1, body: 'cast', draw: a => { const p = seg(a.k, 0.05, 0.75), x = mix(a.ax, a.tx, p), y = mix(a.af, a.tf, p), h = 26 + p * 20; if (p < 1) { const d = a.d; shp(x, y + 4, 0, 1, '#2f8fe0', [-38 * d, 0, -20 * d, -h * 0.5, 0, -h, 18 * d, -h * 0.95, 26 * d, -h * 0.65, 14 * d, -h * 0.6, 20 * d, 0], '#164f94'); shp(x, y + 2, 0, 1, '#9fdcff', [-14 * d, -h * 0.35, 2 * d, -h * 0.85, 14 * d, -h * 0.85, 6 * d, -h * 0.55, 4 * d, -4]); }
    burst(a.tx, a.ty + 10, seg(a.k, 0.65, 1), 9, 48, (q, w, i) => dropAt(q, w, 0.9, i)); } },
  wodospad: { dur: 1.1, body: 'cast', draw: a => { const t = seg(a.k, 0, 0.25), b = seg(a.k, 0.75, 1), y0 = mix(0, a.tf, b), y1 = mix(0, a.tf, t); ctx.fillStyle = 'rgba(47,143,224,.8)'; ctx.fillRect(a.tx - 38, y0, 76, y1 - y0);
    for (let i = 0; i < 7; i++) { const s = (a.k * 4 + rnd(i)) % 1, y = s * a.tf; if (y > y0 && y + 24 < y1) { ctx.fillStyle = '#d6f2ff'; ctx.fillRect(a.tx - 34 + i * 10, y, 4, 24); } } if (t >= 1 && b < 1) for (let i = 0; i < 6; i++) puffAt(a.tx - 45 + i * 18, a.tf + Math.sin(a.k * 40 + i * 2) * 3, 8, '#eefaff'); } },
  przyplyw: { dur: 1.3, body: 'cast', draw: a => { const p = a.k, d = a.d, x = d > 0 ? mix(-60, SCREEN_W + 380, p) : mix(SCREEN_W + 60, -380, p); for (let j = 2; j >= 0; j--) { const c = ['#2f8fe0', '#1f6fc4', '#15539c'][j], o = j * 40 * d; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - o - 260 * d, 280); ctx.lineTo(x - o - 260 * d, 170 - j * 10);
    ctx.quadraticCurveTo(x - o - 90 * d, 20 - j * 14, x - o + 30 * d, 60 - j * 12); ctx.quadraticCurveTo(x - o - 22 * d, 92, x - o + 8 * d, 280); ctx.fill(); } for (let i = 0; i < 9; i++) disc(x + 26 * d - i * 17 * d, 60 - hump(i / 12) * 14 + Math.sin(p * 40 + i) * 3, 9, '#eefaff'); } },
  // ===== Latające =====
  podmuch: { dur: 0.85, body: 'cast', draw: a => stream(a, 5, (x, y, i, p) => faded(hump(p) * 1.6, () => { const d = a.d; for (const [w, c] of [[6, '#5a9ad0'], [3, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 34 * d, y + 8); ctx.quadraticCurveTo(x, y - 6, x + 8 * d, y - 4); ctx.arc(x + 8 * d, y - 10, 6, Math.PI / 2, d > 0 ? -Math.PI * 0.8 : Math.PI * 1.8, d > 0); ctx.stroke(); } }), { spread: 26 }) },
  lotkoszacy: { dur: 0.95, body: 'swoop', draw: a => { const p = seg(a.k, 0.4, 0.6); if (p > 0 && a.k < 0.75) faded((0.75 - a.k) * 6, () => { const l = [[a.tx - a.d * 46, a.ty + 22], [mix(a.tx - a.d * 46, a.tx + a.d * 46, p), mix(a.ty + 22, a.ty - 22, p)]]; pathLine(l, '#5a9ad0', 9); pathLine(l, '#fff', 5); }); burst(a.tx, a.ty, seg(a.k, 0.5, 1), 6, 46, (x, y, i, q) => featherAt(x, y + q * 16, i + q * 3, 0.9)); } },
  wichura: { dur: 1.1, body: 'cast', draw: a => faded(hump(a.k) * 2, () => { tornado(a.tx, a.tf, 92, 46, a.k, '#6fa8d8'); orbit(a.tx, a.ty, a.k, 4, 50, 16, 3, (x, y, i) => leafAt(x, y, a.k * 20 + i, 0.8)); }) },
  huragan: { dur: 1.35, body: 'cast', quake: [0.4, 0.85], draw: a => { shade('#46688c', 0.35 * hump(a.k)); const p = seg(a.k, 0.05, 0.55); for (let i = 0; i < 12; i++) { const s = (a.k * 2.5 + rnd(i)) % 1, x = a.d > 0 ? s * 560 - 60 : 500 - s * 560, y = 10 + i * 21; pathLine([[x, y], [x + 44, y]], 'rgba(255,255,255,.7)', 2.5); }
    faded((1 - a.k) * 6, () => { const x = mix(a.ax, a.tx, p), f = mix(a.af, a.tf, p); tornado(x, f, 130, 74, a.k, '#3f78b0'); orbit(x, f - 65, a.k, 7, 78, 34, 3, (q, y, i) => i % 2 ? stoneAt(q, y, 0.6, a.k * 12) : featherAt(q, y, a.k * 14)); }); } },
  // ===== Kamienne =====
  kamyczki: { dur: 0.9, body: 'cast', draw: a => stream(a, 6, (x, y, i, p) => stoneAt(x, y, 0.55 + rnd(i) * 0.35, p * 9), { arc: 34 }) },
  glaz: { dur: 1, body: 'cast', draw: a => { const p = seg(a.k, 0.05, 0.65); if (p < 1) { const x = mix(a.ax, a.tx, p), y = mix(a.af, a.tf, p) - 22 - Math.abs(Math.sin(p * 9)) * 12; stoneAt(x, y, 2.5, p * 12 * a.d); for (let i = 1; i < 4; i++) faded(0.7 - i * 0.18, () => puffAt(x - a.d * i * 20, mix(a.af, a.tf, p) + i * 5 * a.d, 6, '#d8c6a0')); } burst(a.tx, a.ty, seg(a.k, 0.65, 1), 9, 55, (x, y, i, q) => stoneAt(x, y + q * q * 30, 0.8, q * 6 + i)); } },
  kampiesc: { dur: 1, body: 'lunge', quake: [0.48, 0.75], draw: a => { const p = seg(a.k, 0.15, 0.48), y = mix(-40, a.ty - 6, p * p); if (a.k < 0.8) faded((0.8 - a.k) * 8, () => { shp(a.tx, y, 0, 2.2, '#a08c70', [-13, -14, 13, -14, 14, 7, 9, 13, -9, 13, -14, 7], '#4a3c2c'); for (let i = 0; i < 4; i++) shp(a.tx - 20 + i * 13.5, y + 18, 0, 1, '#c8b696', [-6, -8, 6, -8, 6, 8, 3, 11, -3, 11, -6, 8], '#4a3c2c'); }); burst(a.tx, a.ty + 16, seg(a.k, 0.48, 0.95), 8, 60, (x, yy, i, q) => stoneAt(x, yy, 0.65, q * 8)); } },
  trzesienie: { dur: 1.3, body: 'slam', quake: [0.4, 0.95], draw: a => { const p = seg(a.k, 0.4, 0.7); if (p > 0) faded((1 - a.k) * 5, () => { for (let j = -2; j <= 2; j++) { const pts = []; for (let i = 0; i <= 5; i++) pts.push([a.tx + j * i * 6.5 * p + (rnd(i + j * 7 + 20) - 0.5) * 10, a.tf - 10 + i * 5 * p]); pathLine(pts, '#2a1c10', 5); pathLine(pts, '#e87a2a', 1.6); } });
    for (let i = 0; i < 10; i++) { const q = seg(a.k, 0.4 + (i % 4) * 0.1, 0.7 + (i % 4) * 0.1); if (q > 0 && q < 1) stoneAt(a.tx - 72 + i * 16, a.tf - hump(q) * (36 + rnd(i) * 50), 0.6 + rnd(i + 4) * 0.7, q * 6); } } },
  // ===== Elektryczne =====
  iskra: { dur: 0.8, body: 'cast', draw: a => { const j = Math.floor(a.k * 18); stream(a, 1, (x, y) => { disc(x, y, 10, '#ffe84a'); disc(x, y, 5, '#fff'); for (let i = 0; i < 4; i++) { const g = rnd(j * 4 + i) * TAU; boltAt(x, y, x + Math.cos(g) * 24, y + Math.sin(g) * 24, j + i, 1.8, 5); } }, { fly: 0.6, spread: 0 }); burst(a.tx, a.ty, seg(a.k, 0.65, 1), 7, 36, (x, y) => starShape(x, y, 7, '#ffe84a', 4)); } },
  piorunek: { dur: 0.8, body: 'cast', draw: a => { const g = seg(a.k, 0.15, 0.35), j = Math.floor(a.k * 14); if (g > 0 && a.k < 0.8) boltAt(a.ax, a.ay, mix(a.ax, a.tx, g), mix(a.ay, a.ty, g), j, 4, 18); impact(a, 0.4, 0.9, '#fff7a0'); } },
  blyskawica: { dur: 0.95, body: 'cast', draw: a => { shade('#1a1c40', 0.4 * hump(a.k)); const p = seg(a.k, 0.35, 0.7); if (p > 0 && p < 1) { faded(1.6 - p * 1.6, () => { boltAt(a.tx + 30, -10, a.tx, a.tf - 6, 3, 8, 22); boltAt(a.tx + 12, 40, a.tx - 40, 84, 8, 3, 9); ringShape(a.tx, a.tf, p * 70, p * 18, '#ffe84a', 4); }); shade('#fffbe0', 0.35 * (1 - p)); } } },
  burza: { dur: 1.4, body: 'cast', quake: [0.35, 0.85], draw: a => { shade('#14163a', 0.5 * hump(a.k)); const c = seg(a.k, 0, 0.25) * (1 - seg(a.k, 0.9, 1)); for (let i = 0; i < 4; i++) { const p = seg(a.k, 0.28 + i * 0.15, 0.45 + i * 0.15), x = a.tx + [-34, 28, -8, 10][i]; if (p > 0 && p < 1) faded(1.5 - p * 1.5, () => { boltAt(x, 26, x + [10, -14, 6, -4][i], a.tf - 6, i * 9, 5, 15); ringShape(x, a.tf, p * 34, p * 10, '#ffe84a', 3); }); }
    faded(c, () => { for (let i = 0; i < 5; i++) puffAt(a.tx - 68 + i * 34, 18 + (i % 2) * 8, 20, i % 2 ? '#4a4c6e' : '#5c5f86'); }); } },
  // ===== Kryształowe =====
  odlamek: { dur: 0.8, body: 'cast', draw: a => { const g = Math.atan2(a.ty - a.ay, a.tx - a.ax) + Math.PI / 2; stream(a, 3, (x, y) => shp(x, y, g, 1.5, '#9af0ff', SHARD, '#2a7aa0'), { fly: 0.4 }); burst(a.tx, a.ty, seg(a.k, 0.6, 1), 7, 34, (x, y, i, q) => shp(x, y, i + q * 5, 0.6, '#d8fbff', SHARD, '#2a7aa0')); } },
  migotanie: { dur: 1, draw: a => { for (let i = 0; i < 12; i++) { const p = seg(a.k, i * 0.06, i * 0.06 + 0.3); starShape(a.tx + (rnd(i) - 0.5) * 100, a.ty + (rnd(i + 20) - 0.5) * 90, hump(p) * 17, ['#fff', '#9af0ff', '#e0b8ff'][i % 3], 4, 0, 0.2, '#4a9ac0'); } } },
  krpromien: { dur: 1.05, body: 'puff', draw: a => { const c = seg(a.k, 0, 0.3), g = seg(a.k, 0.3, 0.42), w = 1 - seg(a.k, 0.8, 0.98); if (!g) gather(a.ax, a.ay, a.k, 9, 46, (x, y) => gemAt(x, y, 0.45)); gemAt(a.ax + a.d * 30, a.ay - 16, c * w * 1.2);
    if (g && w) { const x0 = a.ax + a.d * 30, y0 = a.ay - 16, x = mix(x0, a.tx, g), y = mix(y0, a.ty, g); [['#ff8ac0', -7], ['#ffe27a', -2.5], ['#8af0b0', 2.5], ['#7ac8ff', 7]].forEach(([col, o]) => pathLine([[x0, y0], [x, y + o * w]], col, 6 * w)); pathLine([[x0, y0], [x, y]], '#fff', (4 + Math.sin(a.k * 60) * 1.5) * w); if (g >= 1) starShape(a.tx, a.ty, 28 * w, '#fff', 6, a.k * 8); } } },
  diamdeszcz: { dur: 1.3, body: 'cast', draw: a => rain(a, 13, (x, y, i) => gemAt(x, y, 0.9 + rnd(i) * 0.7, 0, ['#8ae4f4', '#d8b4ff', '#ffb8dc'][i % 3]), { w: 60 }) },
  // ===== Owadzie =====
  ukaszenie: { dur: 0.75, body: 'lunge', draw: a => { const o = 1 - seg(a.k, 0.3, 0.5); if (a.k > 0.15 && a.k < 0.85) for (const d of [-1, 1]) {   // dwa zakrzywione żuwaczki zaciskają się z boków
    const x = a.tx + d * (6 + o * 32), p = []; for (const [u, v] of [[0, 20], [14, 14], [22, 0], [18, -14], [6, -24], [-5, -20], [5, -14], [10, -2], [6, 7], [-4, 11]]) p.push(u * d, -v); shp(x, a.ty, d * o * 0.5, 1.2, '#8a5a2a', p, '#2a1f14'); }
    impact(a, 0.5, 0.6, '#e8ffa0'); } },
  brzeczenie: { dur: 1, body: 'buzz', draw: a => { const g = Math.atan2(a.ty - a.ay, a.tx - a.ax); for (let i = 0; i < 4; i++) { const p = seg(a.k, i * 0.13, i * 0.13 + 0.55); if (p <= 0 || p >= 1) continue; const x = mix(a.ax, a.tx, p), y = mix(a.ay, a.ty, p), pts = []; for (let j = -6; j <= 6; j++) { const z = j % 2 ? 6 : -6; pts.push([x - Math.sin(g) * j * (3 + p * 2) + Math.cos(g) * z, y + Math.cos(g) * j * (3 + p * 2) + Math.sin(g) * z]); } pathLine(pts, '#7a8a10', 4.5); pathLine(pts, '#e4f05a', 2); } } },
  roj: { dur: 1.25, body: 'cast', draw: a => { const p = seg(a.k, 0, 0.4), q = seg(a.k, 0.85, 1), x = mix(a.ax, a.tx, p), y = mix(a.ay, a.ty, p) - q * 120; for (let i = 0; i < 14; i++) { const g = i * 2.4 + a.k * (14 + i % 5), r = 18 + rnd(i) * 34; beeAt(x + Math.cos(g) * r, y + Math.sin(g * 1.3) * r * 0.8, -Math.sin(g)); } } },
  zadlo: { dur: 1, body: 'lunge', quake: [0.5, 0.65], draw: a => { const g = Math.atan2(a.ty - a.ay, a.tx - a.ax), p = seg(a.k, 0.2, 0.5), r = (1 - p * p) * 130 + 8; if (a.k > 0.15 && a.k < 0.8) faded((0.8 - a.k) * 8, () => { shp(a.tx - Math.cos(g) * r, a.ty - Math.sin(g) * r, g + Math.PI / 2, 1.8, '#ffcf2e', [-11, 16, -9, 0, 0, -30, 9, 0, 11, 16], '#2a1f14'); shp(a.tx - Math.cos(g) * r, a.ty - Math.sin(g) * r, g + Math.PI / 2, 1.8, '#2a1f14', [-10, 9, -9.5, 3, 9.5, 3, 10, 9]); }); impact(a, 0.5, 1.2, '#e8ffa0'); } },
  // ===== Lodowe =====
  sniezka: { dur: 0.85, body: 'cast', draw: a => { stream(a, 1, (x, y) => { disc(x, y, 12, '#8abcdc'); disc(x, y, 10.5, '#fff'); }, { arc: 50, fly: 0.55, spread: 0 }); burst(a.tx, a.ty, seg(a.k, 0.58, 1), 11, 44, (x, y, i, q) => { disc(x, y + q * q * 18, 6 * (1 - q) + 1.2, '#8abcdc'); disc(x, y + q * q * 18, 6 * (1 - q), '#fff'); }); } },
  mroznyodd: { dur: 1.05, body: 'puff', draw: a => stream(a, 16, (x, y, i, p) => { faded((1 - p) * 1.4, () => puffAt(x, y + (rnd(i) - 0.5) * 40 * p, 5 + p * 14, i % 2 ? '#d4f0ff' : '#a8dcf8')); if (i % 3 === 0) flakeAt(x, y - 10, 6, p * 5); }, { fly: 0.5, spread: 18 }) },
  sople: { dur: 1.1, body: 'cast', draw: a => rain(a, 9, (x, y) => { shp(x, y, 0, 1.2, '#a4e0fa', [-7, -22, 7, -22, 0, 16], '#3a8ac0'); shp(x - 1.5, y - 2, 0, 1, '#fff', [-2, -20, 1, -20, 0, 4]); }, { w: 46, fall: 0.42 }) },
  zamiec: { dur: 1.4, body: 'cast', draw: a => { const e = hump(a.k); shade('#cfe8fa', 0.55 * e); faded(e * 1.8, () => { for (let i = 0; i < 46; i++) { const s = (a.k * (1.4 + rnd(i)) + rnd(i + 50)) % 1, x = a.d > 0 ? s * 540 - 30 : 510 - s * 540, y = rnd(i + 99) * 250 + s * 40 - 20; if (i % 5) { disc(x, y, 2.5 + rnd(i) * 2.5, '#86b8dc'); disc(x, y, 1.8 + rnd(i) * 2.5, '#fff'); } else flakeAt(x, y, 9, s * 8); } }); } },
  // ===== Cieniste =====
  cien: { dur: 1, body: 'cast', draw: a => { const p = seg(a.k, 0, 0.5), u = hump(seg(a.k, 0.45, 1)), x = mix(a.ax, a.tx, p), y = mix(a.af, a.tf, p); ctx.fillStyle = 'rgba(30,16,50,.8)'; ctx.beginPath(); ctx.ellipse(x, y, 34 + u * 14, 9 + u * 3, 0, 0, TAU); ctx.fill(); if (u > 0) faded(0.85, () => { for (let i = 0; i < 5; i++) { const h = u * (50 + rnd(i) * 36), q = x - 32 + i * 16; shp(q, y, Math.sin(a.k * 14 + i) * 0.12, 1, '#2c1848', [-9, 0, -5, -h * 0.6, 0, -h, 5, -h * 0.6, 9, 0]); } }); } },
  straszek: { dur: 1.1, draw: a => { const p = seg(a.k, 0, 0.65), s = 0.5 + p * 1.1, x = mix(a.ax, a.tx, p), y = mix(a.ay, a.ty, p) + Math.sin(a.k * 16) * 6; faded((1 - a.k) * 4, () => { const pts = []; for (let i = 0; i <= 10; i++) { const g = Math.PI + i * Math.PI / 10; pts.push(Math.cos(g) * 18, Math.sin(g) * 20); } for (let i = 0; i <= 6; i++) pts.push(18 - i * 6, (i % 2 ? 12 : 20) + Math.sin(a.k * 20 + i) * 2); shp(x, y, 0, s, '#efe8ff', pts, '#5a3a8a'); disc(x - 7 * s, y - 4 * s, 3.5 * s, '#2c1848'); disc(x + 7 * s, y - 4 * s, 3.5 * s, '#2c1848'); ctx.fillStyle = '#2c1848'; ctx.beginPath(); ctx.ellipse(x, y + 6 * s, 4 * s, (2 + 5 * p) * s, 0, 0, TAU); ctx.fill(); }); } },
  mrok: { dur: 1.1, body: 'puff', draw: a => { shade('#1a0c30', 0.35 * hump(a.k)); for (let i = 0; i < 5; i++) { const p = seg(a.k, i * 0.11, i * 0.11 + 0.55); if (p > 0 && p < 1) faded(1.5 - p * 1.4, () => { ringShape(a.ax, a.ay, p * 290, p * 170, '#2c1848', 12); ringShape(a.ax, a.ay, p * 290, p * 170, '#9a5ae0', 4); }); } } },
  zacmienie: { dur: 1.5, body: 'cast', draw: a => { const e = Math.min(1, hump(a.k) * 1.6), p = seg(a.k, 0.05, 0.5), x = a.tx, y = 52; shade('#0c0620', 0.68 * e); faded(e, () => { for (let i = 0; i < 14; i++) { const g = i * TAU / 14 + a.k, r = 34 + Math.sin(a.k * 30 + i * 2) * 5; starShape(x + Math.cos(g) * r, y + Math.sin(g) * r, 6, '#ffb84a', 4, g); } disc(x, y, 30, '#ffd86a'); disc(x + (1 - p) * 64, y, 28, '#1a0c30'); });
    const q = seg(a.k, 0.5, 0.9); if (q > 0 && q < 1) faded(hump(q) * 1.5, () => { ctx.fillStyle = 'rgba(138,74,220,.75)'; ctx.beginPath(); ctx.moveTo(x - 16, y + 20); ctx.lineTo(x + 16, y + 20); ctx.lineTo(x + 52, a.tf + 6); ctx.lineTo(x - 52, a.tf + 6); ctx.fill(); }); } },
  // ===== Gwiezdne =====
  gwpyl: { dur: 1, body: 'cast', draw: a => stream(a, 18, (x, y, i, p) => starShape(x, y + Math.sin(p * 9 + i) * 10, 4 + rnd(i) * 5, ['#ffe66a', '#fff', '#ffb8e8'][i % 3], 4, p * 6, 0.36, '#b88a2a'), { spread: 24 }) },
  kometa: { dur: 1, body: 'cast', quake: [0.55, 0.75], draw: a => { const p = seg(a.k, 0.1, 0.55), x0 = a.tx - a.d * 190, y0 = -50, x = mix(x0, a.tx, p), y = mix(y0, a.ty, p); if (p < 1) { for (let i = 9; i > 0; i--) { const q = Math.max(0, p - i * 0.035); disc(mix(x0, a.tx, q), mix(y0, a.ty, q), 13 - i * 1.2, ['#ffb84a', '#ff8ad0', '#8ab8ff'][i % 3]); } starShape(x, y, 19, '#ffe66a', 5, p * 8, 0.5, '#b88a2a'); } impact(a, 0.55, 1.2, '#fff6b0'); burst(a.tx, a.ty, seg(a.k, 0.55, 1), 7, 62, (q, w, i) => starShape(q, w, 7, '#ffe66a', 5, i, 0.5, '#b88a2a')); } },
  zorza: { dur: 1.35, body: 'cast', draw: a => { const e = hump(a.k); shade('#101a44', 0.5 * e); ['#5af0a8', '#5ac8ff', '#c08aff'].forEach((c, j) => faded(e * 0.6, () => { ctx.fillStyle = c; for (let x = -10; x < SCREEN_W; x += 8) { const y = 22 + j * 24 + Math.sin(x * 0.02 + a.k * 9 + j * 1.7) * 16; ctx.fillRect(x, y, 8, 52 + Math.sin(x * 0.05 + j + a.k * 6) * 18); } })); for (let i = 0; i < 9; i++) starShape(a.tx + (rnd(i) - 0.5) * 100, a.ty + (rnd(i + 8) - 0.5) * 80, 11 * hump(seg(a.k, 0.3 + i * 0.05, 0.6 + i * 0.05)), '#fff', 4, 0, 0.25); } },
  supernowa: { dur: 1.5, body: 'cast', quake: [0.5, 0.9], draw: a => { shade('#0a0a2c', 0.6 * Math.min(1, hump(a.k) * 2)); if (a.k < 0.48) { gather(a.tx, a.ty, a.k * 1.5, 18, 120, (x, y, i, p) => starShape(x, y, 7 * (1 - p) + 2, '#ffe66a', 4)); disc(a.tx, a.ty, 5 + a.k * 26 + Math.sin(a.k * 60) * 2, '#fff'); }
    const p = seg(a.k, 0.48, 1); if (p > 0) faded(1.2 - p * 1.2, () => { disc(a.tx, a.ty, p * 120, '#8a5af0'); disc(a.tx, a.ty, p * 92, '#ff8ad0'); disc(a.tx, a.ty, p * 62, '#ffe66a'); disc(a.tx, a.ty, p * 36, '#fff'); ringShape(a.tx, a.ty, p * 210, p * 110, '#fff', 5); }); burst(a.tx, a.ty, p, 14, 130, (x, y, i) => starShape(x, y, 9, '#fff6b0', 5, i, 0.5)); } },

  // ===== Ruchy bez obrażeń: na rywala =====
  warkniecie: { dur: 0.85, body: 'puff', draw: a => soundArcs(a, '#e0562a') },
  pylek: { dur: 1.05, body: 'cast', draw: a => { stream(a, 16, (x, y, i) => disc(x, y, 2.5 + rnd(i) * 3, i % 2 ? '#ffd23a' : '#fff09a'), { spread: 30 }); faded(hump(seg(a.k, 0.4, 1)) * 0.6, () => puffAt(a.tx, a.ty, 26, '#ffe98a')); } },
  zadymienie: { dur: 1.15, body: 'cast', draw: a => { for (let i = 0; i < 9; i++) { const p = seg(a.k, i * 0.05, i * 0.05 + 0.6); if (p > 0 && p < 1) faded(hump(p) * 1.1, () => puffAt(a.tx + (rnd(i) - 0.5) * 80, a.tf - 8 - p * (40 + rnd(i + 3) * 50), 10 + p * 12, i % 2 ? '#6a6470' : '#8a8490')); } } },
  banki: { dur: 1.2, body: 'cast', draw: a => { for (let i = 0; i < 10; i++) { const p = seg(a.k, i * 0.04, i * 0.04 + 0.62); if (p > 0 && p < 1) bubbleAt(a.tx + (rnd(i) - 0.5) * 90 + Math.sin(p * 8 + i) * 6, a.tf - p * 110, 7 + rnd(i + 5) * 8); else if (p >= 1) starShape(a.tx + (rnd(i) - 0.5) * 90, a.tf - 112, 9 * (1 - seg(a.k, i * 0.04 + 0.62, i * 0.04 + 0.72)), '#bfe8ff', 6); } } },
  piorka: { dur: 1.05, body: 'cast', draw: a => orbit(a.tx, a.ty, 0, 5, 36, 28, 0, (x, y, i, g) => featherAt(x + Math.sin(a.k * 30 + i) * 9, y, g + Math.sin(a.k * 30 + i) * 0.5, 1.3 * Math.min(1, hump(a.k) * 2))) },
  piasek: { dur: 0.9, body: 'cast', draw: a => stream(a, 34, (x, y, i, p) => { ctx.fillStyle = i % 2 ? '#d8b468' : '#a8843c'; ctx.fillRect(x, y + (rnd(i + 7) - 0.5) * 50 * p, 4, 4); }, { fly: 0.35, arc: 18, spread: 10 }) },
  szum: { dur: 1, body: 'buzz', draw: a => { for (let i = 0; i < 4; i++) { const p = seg(a.k, i * 0.15, i * 0.15 + 0.45); if (p <= 0 || p >= 1) continue; const pts = [], r = 60 * (1 - p) + 12; for (let j = 0; j <= 20; j++) { const g = j / 20 * TAU, q = r + (j % 2 ? 5 : -5); pts.push([a.tx + Math.cos(g) * q, a.ty + Math.sin(g) * q * 0.8]); } pathLine(pts, '#c89200', 4.5); pathLine(pts, '#ffe84a', 2); } } },
  oslepienie: { dur: 0.95, body: 'puff', draw: a => { const e = hump(a.k); shade('#ffffff', 0.5 * e * e); starShape(a.ax, a.ay - 10, 120 * e, '#bff4ff', 8, a.k, 0.2); starShape(a.ax, a.ay - 10, 80 * e, '#fff', 8, a.k + 0.39, 0.25); } },
  nitka: { dur: 1.05, body: 'cast', draw: a => { const g = seg(a.k, 0.05, 0.4), w = seg(a.k, 0.4, 0.75); if (a.k < 0.5) for (let i = -1; i <= 1; i++) pathLine([[a.ax, a.ay], [mix(a.ax, a.tx, g), mix(a.ay, a.ty, g) + i * 14 * g]], '#f4f4ea', 2.5); if (w > 0) faded((1 - a.k) * 6, () => { for (let i = 0; i < 6; i++) { const p = seg(w, i / 8, i / 8 + 0.25); for (const [l, c] of [[4.5, '#8a8a78'], [2.6, '#fff']]) if (p > 0) pathLine([[a.tx - 40, a.ty - 34 + i * 13], [a.tx - 40 + 80 * p, a.ty - 34 + i * 13 + (i % 2 ? 12 : -12) * p]], c, l); } }); } },
  szron: { dur: 1.05, body: 'cast', draw: a => { for (let i = 0; i < 9; i++) { const p = seg(a.k, i * 0.06, i * 0.06 + 0.3); faded((1 - a.k) * 5, () => flakeAt(a.tx + (rnd(i) - 0.5) * 92, a.ty + (rnd(i + 11) - 0.5) * 84, 13 * p, p)); } } },
  straszna: { dur: 1.1, body: 'puff', draw: a => { const e = Math.min(1, hump(a.k) * 2); shade('#1a0c30', 0.45 * e); faded(e, () => { const x = mix(a.ax, a.tx, 0.5), y = mix(a.ay, a.ty, 0.5) - 20, s = 1 + e * 0.5; eyesAt(x, y, s, a.d * 4); const m = []; for (let i = 0; i <= 8; i++) m.push([x - 30 * s + i * 7.5 * s, y + (i % 2 ? 30 : 21) * s]); pathLine(m, '#1a1024', 6); pathLine(m, '#fff', 3); }); } },
  oczka: { dur: 1.05, body: 'sway', draw: a => stream(a, 6, (x, y, i, p) => heartAt(x, y + Math.sin(p * 10 + i) * 8, 0.8 + p * 0.6, i % 2 ? '#ff6a9a' : '#ffa0c4'), { spread: 18 }) },
  // ===== Ruchy bez obrażeń: na siebie =====
  skupienie: { dur: 0.95, body: 'puff', draw: a => { for (let i = 0; i < 3; i++) { const p = (a.k * 2 + i / 3) % 1; faded(p, () => ringShape(a.ax, a.ay, 70 * (1 - p), 62 * (1 - p), '#ff9a2a', 4)); } } },
  fotosynteza: { dur: 1.2, draw: a => { const e = Math.min(1, hump(a.k) * 2); faded(e * 0.4, () => { ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.moveTo(a.ax - 14, 0); ctx.lineTo(a.ax + 14, 0); ctx.lineTo(a.ax + 62, a.af); ctx.lineTo(a.ax - 62, a.af); ctx.fill(); }); orbit(a.ax, a.ay, a.k, 7, 54, 38, 1, (x, y, i, g) => leafAt(x, y, g, 1.1 * e, '#7acb4a')); } },
  taniec: { dur: 1.25, body: 'sway', draw: a => { orbit(a.ax, a.af - 12, a.k, 7, 60, 14, 1.5, (x, y) => flameAt(x, y, hump(a.k) * 1.1)); for (let i = 0; i < 4; i++) { const p = seg(a.k, i * 0.18, i * 0.18 + 0.45), x = a.ax - 46 + i * 30, y = a.ay - 20 - p * 46; if (p > 0 && p < 1) { disc(x, y, 5, '#d02a3a'); ctx.fillRect(x + 3, y - 18, 2.5, 18); ctx.fillRect(x + 3, y - 18, 9, 4); } } } },
  kapiel: { dur: 1.15, draw: a => { for (let i = 0; i < 16; i++) { const p = (a.k * 2.5 + rnd(i)) % 1; dropAt(a.ax - 48 + i * 6.4, mix(a.ay - 80, a.af, p), 0.8); } faded(hump(a.k), () => { for (let i = 0; i < 6; i++) bubbleAt(a.ax - 50 + i * 20, a.af - 4 - Math.abs(Math.sin(a.k * 8 + i)) * 10, 8); }); } },
  zwinnosc: { dur: 0.95, body: 'dart', draw: a => { for (let i = 0; i < 8; i++) { const s = (a.k * 4 + rnd(i)) % 1, y = a.ay - 44 + i * 12, d = i % 2 ? 1 : -1, x = a.ax + d * (s * 140 - 70); pathLine([[x, y], [x - d * 28, y]], i % 2 ? '#fff' : '#7ab8e8', 3); } } },
  skorupa: { dur: 1.05, draw: a => { const p = seg(a.k, 0, 0.45), o = (1 - p) ** 2; faded((1 - a.k) * 5, () => orbit(a.ax, a.ay, 0, 8, 46 + o * 90, 42 + o * 70, 0, (x, y, i, g) => stoneAt(x, y, 1.5, g))); if (a.k > 0.45) faded(1 - seg(a.k, 0.45, 0.8), () => ringShape(a.ax, a.ay, 50 + (a.k - 0.45) * 70, 46 + (a.k - 0.45) * 60, '#fff', 4)); } },
  ladowanie: { dur: 1.05, body: 'buzz', draw: a => { const j = Math.floor(a.k * 14); gather(a.ax, a.ay, a.k, 12, 72, (x, y) => starShape(x, y, 6, '#ffe84a', 4, 0, 0.36, '#c89200')); for (let i = 0; i < 4; i++) { const g = rnd(j * 5 + i) * TAU; boltAt(a.ax + Math.cos(g) * 28, a.ay + Math.sin(g) * 26, a.ax + Math.cos(g) * 60, a.ay + Math.sin(g) * 54, j + i, 2.2, 7); } } },
  tarcza: { dur: 1.1, draw: a => { hexShield(a.ax, a.ay, 64, a.k, 'rgba(138,228,244,.5)', '#2a9ac0'); for (let i = 0; i < 6; i++) starShape(a.ax + Math.cos(i * TAU / 6) * 60, a.ay + Math.sin(i * TAU / 6) * 58, 12 * hump(seg(a.k, 0.3 + i * 0.05, 0.6 + i * 0.05)), '#fff', 4); } },
  bojowe: { dur: 1, body: 'buzz', draw: a => { orbit(a.ax, a.ay, a.k, 4, 60, 34, 2, (x, y, i, g) => beeAt(x, y, -Math.sin(g))); for (let i = 0; i < 3; i++) { const p = (a.k * 2 + i / 3) % 1; faded(1 - p, () => ringShape(a.ax, a.ay, p * 72, p * 60, '#e0d02a', 3)); } } },
  pancerz: { dur: 1.1, draw: a => { for (let i = 0; i < 8; i++) { const p = seg(a.k, i * 0.05, i * 0.05 + 0.25), x = a.ax - 56 + i * 16; faded((1 - a.k) * 5, () => shp(x, a.af + 4, (i - 3.5) * 0.06, 1, i % 2 ? '#bfeaff' : '#8ed2f4', [-9, 0, -8, -(50 + (i % 3) * 18) * p, 0, -(66 + (i % 3) * 18) * p, 8, -(50 + (i % 3) * 18) * p, 9, 0], '#3a8ac0')); } for (let i = 0; i < 4; i++) flakeAt(a.ax - 45 + i * 30, a.ay - 40, 9 * hump(seg(a.k, 0.4 + i * 0.07, 0.8 + i * 0.05))); } },
  plan: { dur: 1.1, body: 'puff', draw: a => { shade('#1a0c30', 0.3 * hump(a.k)); for (let i = 0; i < 22; i++) { const u = i / 22, g = u * TAU * 2 + a.k * 9; faded(hump(a.k) * 1.5, () => disc(a.ax + Math.cos(g) * u * 70, a.ay + Math.sin(g) * u * 48, 3 + u * 5, i % 2 ? '#7a3ac8' : '#2c1848')); } } },
  zyczenie: { dur: 1.3, draw: a => { const p = seg(a.k, 0, 0.45), x = mix(a.ax + 130, a.ax, p), y = mix(-10, a.ay - 56, p); for (let i = 5; i > 0 && p < 1; i--) starShape(x + i * 13, y - i * 8, 8 - i, '#fff6b0', 4); starShape(x, y, 16 + hump(seg(a.k, 0.45, 1)) * 8, '#ffe66a', 5, a.k * 3, 0.5, '#b88a2a'); if (p >= 1) for (let i = 0; i < 12; i++) { const q = seg(a.k, 0.45 + i * 0.02, 0.8 + i * 0.015); if (q > 0 && q < 1) starShape(a.ax + (rnd(i) - 0.5) * 100, y + q * 96, 6, i % 2 ? '#fff' : '#ffe66a', 4, 0, 0.36, '#b88a2a'); } } },
};
const moveAnim = id => MOVE_ANIM[id] || MOVE_ANIM.taranek;

// Dane animacji dla bieżącej klatki. size: wielkość narysowanych Solków { me, foe }
function animFrame(an, size) {
  const A = moveAnim(an.anim), k = Math.max(0, Math.min(1, an.t / A.dur)), me = an.side === 'me';
  const pos = { me: { x: 130, foot: 252, y: 262 - size.me / 2 }, foe: { x: 350, foot: 128, y: 134 - size.foe / 2 } };
  const s = pos[an.side], t = pos[me ? 'foe' : 'me'];
  return { A, k, d: me ? 1 : -1, ax: s.x, ay: s.y, af: s.foot, tx: t.x, ty: t.y, tf: t.foot };
}
// Przesunięcie Solka podczas animacji: atakujący się rusza, cel robi unik przy pudle
function animBody(an, f, side) {
  let o = { x: 0, y: 0 };
  if (side === an.side) { if (f.A.body) o = BODY[f.A.body](f.k, f.tx - f.ax, f.ty - f.ay); }
  else if (an.miss) o = { x: Math.min(1, hump(seg(f.k, 0.2, 1)) * 2.4) * 50 * f.d, y: -hump(seg(f.k, 0.25, 0.6)) * 12 };
  return o;
}
function animQuake(f) { const q = f.A.quake; return q && f.k > q[0] && f.k < q[1] ? Math.sin(f.k * 110) * 4 * (1 - seg(f.k, q[0], q[1])) : 0; }
function drawMoveAnim(f) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SCREEN_W, SCREEN_H); ctx.clip();
  f.A.draw(f);
  ctx.restore();
}
