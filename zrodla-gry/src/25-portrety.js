// =====================================================================
//  DUŻE POSTACIE TRENERÓW (początek walki)
//  Rysowane z tego samego opisu co małe ludziki (lookOf: fryzura, strój, kolory),
//  więc trener w walce jest podobny do siebie z mapy, tylko dokładniejszy.
//  trainerArt(npc) → [obrazek stojący z Solkulą, obrazek rzucający], 112×136 px,
//  stopy na wysokości TP_FEET, środek postaci w TP_CX.
// =====================================================================
const TP_W = 112, TP_H = 136, TP_CX = 56, TP_FEET = 131;
const EYE_COLORS = ['#4a2a1a', '#2a6a4a', '#2a5ab0', '#6a4a1a', '#5a3a8a', '#3a3a4a'];
const mixRgb = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

function tpPainter() {
  const W = TP_W, H = TP_H, N = W * H, px = new Uint32Array(N);
  const num = c => 0x1000000 + (c[0] << 16) + (c[1] << 8) + c[2], rgb = c => typeof c === 'string' ? keyRgb(c) : c;
  const area = (x0, y0, x1, y1, test) => {
    const m = new Uint8Array(N);
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) if (test(x + 0.5, y + 0.5)) m[y * W + x] = 1;
    return m;
  };
  // kształty: elipsa, prostokąt, wielokąt, gładki wielokąt, kreska o grubości w
  const el = (cx, cy, rx, ry, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot), r = Math.max(rx, ry) + 1; return area(cx - r, cy - r, cx + r, cy + r, (x, y) => { const dx = x - cx, dy = y - cy; return ((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2 <= 1; }); };
  const rc = (x0, y0, x1, y1) => area(x0, y0, x1, y1, (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1);
  const pg = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return area(Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1, (x, y) => {
    let on = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) on = !on; }
    return on; }); };
  const bl = pts => { const out = [], n = pts.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]]; for (let k = 0; k < 6; k++) { const t = k / 6, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); } } return pg(out); };
  const cap = (ax, ay, bx, by, r0, r1 = r0) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9, r = Math.max(r0, r1) + 1; return area(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return Math.hypot(ax + t * dx - x, ay + t * dy - y) <= r0 + (r1 - r0) * t; }); };
  const sym = pts => [...pts.map(([x, y]) => [TP_CX + x, y]), ...pts.slice().reverse().map(([x, y]) => [TP_CX - x, y])];   // prawa strona od góry + odbicie
  const or = (...ms) => { const m = new Uint8Array(N); for (const a of ms) if (a) for (let i = 0; i < N; i++) if (a[i]) m[i] = 1; return m; };
  const and = (a, b) => a.map((v, i) => v & b[i]), sub = (a, b) => a.map((v, i) => v & (b[i] ^ 1));
  // część: kolor + cień z prawej i od dołu + jasny brzeg z lewej u góry + ciemniejszy obrys
  const add = (m, col, { o = 1, sh = 4, hl = 1 } = {}) => {
    const c = rgb(col), base = num(c), dark = num(mixRgb(c.map(v => v * 0.78 | 0), [60, 30, 90], 0.08)), light = num(mixRgb(c, [255, 255, 255], 0.35)), edge = num(c.map(v => v * 0.45 | 0));
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!m[i]) continue;
      if (o && !(at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1))) px[i] = edge;
      else if (sh && !(at(x + sh, y + (sh >> 1)) && at(x + 1, y + sh))) px[i] = dark;
      else if (hl && !(at(x - 3, y - 3) && at(x - 1, y - 3)) && at(x - 1, y - 1)) px[i] = light;
      else px[i] = base;
    }
    return m;
  };
  const flat = (m, col) => { const c = num(rgb(col)); for (let i = 0; i < N; i++) if (m[i]) px[i] = c; };
  const line = (m, col, w, ...p) => { for (let i = 0; i + 3 < p.length; i += 2) { const s = cap(p[i], p[i + 1], p[i + 2], p[i + 3], w / 2); flat(m ? and(s, m) : s, col); } };
  const dots = (col, ...p) => { const c = num(rgb(col)); for (let i = 0; i < p.length; i += 2) { const x = Math.round(p[i]), y = Math.round(p[i + 1]); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; } };
  const tint = (m, col, k) => { const t = rgb(col); for (let i = 0; i < N; i++) if (m[i] && px[i]) px[i] = num(mixRgb([px[i] >> 16 & 255, px[i] >> 8 & 255, px[i] & 255], t, k)); };
  const canvas = () => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), d = g.createImageData(W, H), O = keyRgb(CH_OUT);
    for (let i = 0; i < N; i++) {
      const x = i % W, near = !px[i] && ((x && px[i - 1]) || (x < W - 1 && px[i + 1]) || px[i - W] || px[i + W]);
      if (!px[i] && !near) continue;
      d.data.set(near ? [...O, 255] : [px[i] >> 16 & 255, px[i] >> 8 & 255, px[i] & 255, 255], i * 4);
    }
    g.putImageData(d, 0, 0); return c;
  };
  return { el, rc, pg, bl, cap, sym, or, and, sub, add, flat, line, dots, tint, canvas };
}

function paintTrainer(L, id, woman, pose, talking=false) {
  const { el, rc, pg, bl, cap, sym, or, and, sub, add, flat, line, dots, tint, canvas } = tpPainter();
  const rnd = (salt, n) => hashOf(id + '/duzy-' + salt) % n;
  const pal = L.pal, C = TP_CX, G = TP_FEET, has = o => (L.over || []).includes(o), face = o => (L.face || []).includes(o);
  const dk = (c, f = 0.7) => keyRgb(c).map(v => v * f | 0), lt = (c, k = 0.3) => mixRgb(keyRgb(c), [255, 255, 255], k);
  const up = L.up || 0, kid = up <= -3, wide = L.torso === 'szeroka', hair = L.hair || 'krotkie', hat = L.hat || '';
  // wymiary: G ziemia, hip biodra, S ramiona, Y środek głowy
  const hip = G - (kid ? 33 : 45 + up * 2), S = hip - (kid ? 27 : 36), Y = S - 15;
  const sw = kid ? 12 : wide ? 20 : woman ? 13.5 : 16.5, wa = kid ? 10.5 : wide ? 20 : woman ? 9.5 : 13, hi = kid ? 11 : wide ? 19 : woman ? 13 : 13, arm = kid ? 3.8 : wide ? 5.6 : woman ? 4 : 4.8;
  const at = (dx, dy) => [C + dx, Y + dy], hb = pts => bl(pts.map(p => at(...p))), hp = pts => pg(pts.map(p => at(...p)));
  const H = pal.h, K = pal.s, R = pal.r, B = pal.b, D = pal.d, CC = pal.c;

  // --- za postacią: peleryna, plecak, włosy z tyłu
  const violet = '#9a62e8';
  if (has('peleryna') || has('cien')) {
    const cape = bl(sym([[8, S - 1], [sw + 4, S + 5], [sw + 10, hip], [sw + 15, G - 12], [sw + 2, G - 8], [6, G - 11]]));
    add(cape, D, { sh: 6 });
    for (const x of [-1, 1]) { line(cape, dk(D), 1, C + x * (sw + 4), S + 24, C + x * (sw + 8), G - 12); line(cape, dk(D), 1, C + x * 13, hip + 8, C + x * 15, G - 10); }
    if (has('cien')) flat(and(cape, sub(rc(0, 0, TP_W, TP_H), bl(sym([[8, S - 8], [sw + 1, S + 5], [sw + 7, hip], [sw + 12, G - 16], [sw + 2, G - 11], [6, G - 14]])))), violet);
  }
  if (has('plecak')) { add(bl(sym([[8, S - 2], [sw + 6, S + 3], [sw + 8, S + 18], [sw + 5, hip - 4], [8, hip]])), D, { sh: 5 }); add(el(C, S - 2, 13, 4.5), lt(D, 0.15)); }
  if (hair === 'dlugie') { const m = bl(sym([[8, Y - 14], [18, Y - 2], [19, S + 8], [18, S + 22], [11, S + 27], [4, S + 24]])); add(m, dk(H, 0.85), { sh: 5 }); }
  if (hair === 'kucyk') { const m = hb([[9, -13], [19, -17], [27, -8], [28, 8], [23, 23], [20, 10], [15, -2]]); add(m, H); line(m, dk(H), 1, ...at(19, -11), ...at(24, 2), ...at(23, 16)); }
  if (hair === 'kitki') for (const x of [-1, 1]) { const m = hb([[x * 14, -9], [x * 23, -14], [x * 31, -5], [x * 31, 9], [x * 25, 23], [x * 23, 10], [x * 17, 0]]); add(m, H); line(m, dk(H), 1, ...at(x * 22, -8), ...at(x * 27, 4), ...at(x * 26, 16)); }
  if (hair === 'kok') { const m = el(...at(0, -20), 9, 7.5); add(m, H); line(m, dk(H), 1, ...at(-5, -21), ...at(0, -24), ...at(5, -20), ...at(1, -18)); }
  if (hair === 'loki') { const m = or(...[[-15, -10], [-19, 0], [-19, 10], [-16, 18], [15, -10], [19, 0], [19, 10], [16, 18], [-8, -17], [0, -20], [8, -17]].slice(0, woman ? 11 : 11).filter(p => woman || p[1] < 6).map(([x, y]) => el(...at(x, y), 7.5, 7))); add(m, H); }
  if (hair === 'jeze') add(or(...[[-14, 1, -25, -3], [-13, -7, -23, -16], [-7, -12, -13, -27], [0, -13, 0, -30], [7, -12, 14, -27], [13, -7, 24, -16], [14, 1, 25, -3]].map(([x, y, tx, ty]) => { const l = Math.hypot(tx - x, ty - y), nx = -(ty - y) / l * 7, ny = (tx - x) / l * 7; return hp([[x + nx, y + ny], [tx, ty], [x - nx, y - ny]]); }), el(...at(0, -3), 16, 15)), H);

  // --- nogi i buty
  const robe = L.torso === 'szata';
  const legAt = (x, y) => { const t = (y - hip) / (G - hip); return C + x * ((kid ? 5.2 : wide ? 8.5 : 6.2) + t * (kid ? 2.5 : 5)); };
  const legShape = (x, y0, y1, r0, r1) => pg([[legAt(x, y0) - r0, y0], [legAt(x, y0) + r0, y0], [legAt(x, y1) + r1, y1], [legAt(x, y1) - r1, y1]]);
  const boots = L.legs !== 'spodnie' && rnd('buty', 2) === 0;
  for (const x of [1, -1]) {
    const fx = legAt(x, G - 4);
    if ((L.legs || 'spodnie') === 'spodnie') {
      const r = wide ? 8.5 : woman || kid ? 5.8 : 6.8, m = add(legShape(x, hip - 3, G - 4, r, r * 0.82), B);
      line(m, dk(B), 1, legAt(x, hip + 20) - 4, hip + 20, legAt(x, hip + 21) + 1, hip + 22); line(m, dk(B), 1, legAt(x, G - 9) - 4, G - 9, legAt(x, G - 9) + 2, G - 8);
      line(m, dk(B), 1, C + x * 3, hip + 4, C + x * 9, hip + 1);
    } else {
      const m = add(legShape(x, hip - 3, G - 3, woman || kid ? 4.4 : 5.2, 3.4), K); line(m, dk(K, 0.82), 1, legAt(x, hip + 22) - 2, hip + 22, legAt(x, hip + 22) + 2, hip + 22);
      if (boots) add(legShape(x, G - 16, G - 2, 4.8, 4.8), pal.k); else add(legShape(x, G - 11, G - 3, 4, 3.8), '#f4f4f8');
      if (L.legs === 'szorty') { const s = add(legShape(x, hip - 3, hip + (kid ? 11 : 16), wide ? 9 : 7, 7.4), B); line(s, lt(B), 1, legAt(x, hip) - 9, hip + (kid ? 8 : 13), legAt(x, hip) + 12, hip + (kid ? 8 : 13)); }
    }
    add(bl([[fx - 4.5, G - 8], [fx + 4.5, G - 8], [fx + 6 + x, G - 3], [fx + 6.5 + x * 1.5, G + 1], [fx - 6.5 + x * 1.5, G + 1], [fx - 6 + x, G - 3]]), pal.k);
    flat(rc(fx - 6 + x * 1.5, G, fx + 6 + x * 1.5, G + 1.5), lt(pal.k, 0.45));
    line(null, lt(pal.k, 0.5), 1, fx - 2, G - 5, fx + 2, G - 5);
  }

  // --- tułów i strój
  const body = bl(sym([[5, S - 1], [sw, S + 3], [sw + 0.5, S + 9], [wa, hip - 13], [hi, hip - 1], [hi - 4, hip + 2]]));
  const neck = or(cap(C, S - 6, C, S + 2, 4.6), L.torso === 'plaszcz' || robe ? null : el(C, S + 1, 6, 4));
  let cloth = body;
  if (L.torso === 'plaszcz') {
    add(body, D); add(neck, K, { sh: 2, hl: 0 });
    for (const y of [S + 12, S + 19, S + 26]) dots(lt(D, 0.6), C, y, C, y + 1);
    const b = kid ? 14 : 25, side = x => bl([[C + x * 5, S - 1], [C + x * sw, S + 3], [C + x * (sw + 1), S + 10], [C + x * (wa + 1.5), hip - 12], [C + x * (hi + 2.5), hip], [C + x * (hi + 6), hip + b], [C + x * 8, hip + b + 1], [C + x * 5, hip - 4], [C + x * 4.5, S + 18], [C + x * 7, S + 10]]);
    cloth = or(side(-1), side(1));
    for (const x of [1, -1]) { const m = add(side(x), R, { sh: 5 });
      add(pg([[C + x * 5, S - 2], [C + x * 11, S + 3], [C + x * 10, S + 9], [C + x * 5, S + 18]]), lt(R, 0.12), { sh: 2 });
      line(m, dk(R), 1, C + x * (hi - 4), hip + 2, C + x * (hi + 3), hip + 1); dots(dk(R, 0.5), C + x * 7, S + 23, C + x * 7, S + 24, C + x * 7, S + 30, C + x * 7, S + 31); }
  } else if (robe) {
    const m = cloth = or(body, bl(sym([[wa, hip - 14], [hi + 3, hip], [hi + 9, G - 12], [hi + 10, G - 2], [8, G]]))); add(m, R, { sh: 6 });
    for (const x of [-12, -6, 7, 13]) line(m, dk(R), 1, C + x * 0.6, hip + 2, C + x, G - 4);
    flat(and(m, rc(0, G - 6, TP_W, G - 3)), D === '#ffffff' ? lt(R, 0.5) : D);
    add(neck, K, { sh: 2, hl: 0 }); add(pg([[C - 9, S], [C, S + 14], [C + 9, S], [C + 5, S - 3], [C, S + 6], [C - 5, S - 3]]), lt(R, 0.2), { sh: 2 });
  } else {
    if (L.torso === 'sukienka' || L.torso === 'spodnica') {
      const sc = L.torso === 'sukienka' ? R : B, b = kid ? 13 : 20, sk = bl(sym([[wa - 1, hip - 13], [hi + 3, hip - 2], [hi + 8, hip + b - 2], [hi + 2, hip + b + 1], [5, hip + b + 2]]));
      add(body, R, { sh: 5 }); add(sk, sc, { sh: 5 });
      for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) line(sk, dk(sc), 1, C + x * 6, hip - 4, C + x * 10, hip + b);
      line(sk, lt(sc, 0.45), 1.5, C - hi - 9, hip + b - 3.5, C, hip + b - 1.5, C + hi + 9, hip + b - 3.5);
      add(and(rc(0, hip - 15, TP_W, hip - 10), or(body, sk)), dk(sc, 0.75), { sh: 0, hl: 0 }); cloth = or(body, sk);
    } else {
      add(body, R, { sh: 5 });
      if (L.torso !== 'koszulka' && L.torso !== 'ogrodniczki') add(and(body, rc(0, hip - 4, TP_W, hip + 4)), dk(R, 0.82), { sh: 0, hl: 0 });
    }
    add(neck, K, { sh: 2, hl: 0 });
    const top = rnd('gora', 3);   // wykończenie: kołnierzyk, sweter albo bluza z suwakiem
    if (L.torso==='kurtka') {
      line(body,'#fff1cf',4,C-14,S+24,C+15,S+9);
      line(body,dk(R,.6),1.5,C-14,S+28,C+14,S+13);
      flat(and(body,rc(0,hip-4,TP_W,hip+1)),D);
      line(body,D,1.7,C,S+6,C,hip);
      line(body,'#eadebf',1.5,C,S+10,C,S+13);
      for(const x of [-1,1]){
        line(body,D,1.7,C+x*6,hip-7,C+x*11,hip-11);
        add(pg([[C+x*2,S+4],[C+x*12,S-5],[C+x*12,S+4],[C+x*1,S+10]]),CC,{sh:2});
      }
    } else if (L.torso === 'koszulka') { line(null, lt(R, 0.5), 1.6, C - 6, S, C - 4, S + 4, C, S + 5.4, C + 4, S + 4, C + 6, S); if (!L.over.length) { add(el(C, S + 16, 5.5, 5.5), D); dots('#ffffff', C - 2, S + 14, C - 1, S + 13); } }
    else if (top === 0 || L.torso === 'sukienka') for (const x of [-1, 1]) add(pg([[C + x * 1, S + 4], [C + x * 5, S - 3], [C + x * 10, S + 1], [C + x * 7, S + 8]]), L.torso === 'sukienka' ? '#fbf7ee' : lt(R, 0.35), { sh: 2 });
    else if (top === 1) line(null, dk(R, 0.6), 2, C - 6, S, C - 3, S + 4, C, S + 5.4, C + 3, S + 4, C + 6, S);
    else { line(body, dk(R, 0.55), 1, C, S + 5, C, hip); line(body, '#e8e8f0', 1, C, S + 8, C, S + 10); add(pg([[C - 7, S - 1], [C - 3, S + 6], [C, S + 5], [C + 3, S + 6], [C + 7, S - 1], [C + 5, S - 4], [C, S + 2], [C - 5, S - 4]]), lt(R, 0.15), { sh: 2 }); }
    if (L.torso === 'ogrodniczki') {
      const bib = or(and(body, rc(0, hip - 10, TP_W, hip + 4)), bl(sym([[7, S + 11], [8.5, S + 14], [9, hip - 6]])));
      for (const x of [-1, 1]) add(pg([[C + x * (sw - 8), S], [C + x * (sw - 4), S + 1], [C + x * 8.5, S + 14], [C + x * 5, S + 14]]), B, { sh: 2 });
      add(bib, B); const p = add(rc(C - 5, S + 18, C + 5, S + 25), lt(B, 0.1), { sh: 2 }); line(p, dk(B), 1, C - 4, S + 20, C + 4, S + 20);
      for (const x of [-6, 6]) dots('#ffe48a', C + x, S + 13, C + x + 1, S + 13, C + x, S + 14, C + x + 1, S + 14);
    }
  }
  // dodatki na tułowiu
  if (has('paski')) for (let y = S + 9; y < hip - 2; y += 7) flat(and(and(body, rc(C - sw + 1, y, C + sw, y + 3)), sub(rc(0, 0, TP_W, TP_H), L.torso === 'ogrodniczki' ? rc(C - 9, 0, C + 9, TP_H) : rc(0, 0, 1, 1))), D);
  if (has('kamizelka')) for (const x of [1, -1]) { const m = add(and(or(body, bl([[C + x * 4, S], [C + x * sw, S + 3], [C + x * hi, hip], [C + x * 5, hip + 3]])), pg([[C + x * 6, S - 3], [C + x * 30, S - 3], [C + x * 30, hip + 6], [C + x * 2, hip + 6], [C + x * 2, S + 16]])), D); line(m, dk(D), 1, C + x * 6, S + 27, C + x * 11, S + 26); if (x < 0) for (const y of [S + 18, S + 24, S + 30]) dots('#ffe48a', C - 4, y, C - 4, y + 1); }
  if (has('krawat')) { add(pg([[C - 2.5, S + 7], [C + 2.5, S + 7], [C + 4, S + 24], [C, S + 29], [C - 4, S + 24]]), D, { sh: 3 }); add(pg([[C - 3.5, S + 2], [C + 3.5, S + 2], [C + 2, S + 8], [C - 2, S + 8]]), D, { sh: 2 }); }
  if (has('pasek')) { add(and(cloth, rc(0, hip - 8, TP_W, hip - 2)), D, { sh: 0, hl: 0 }); add(rc(C - 4, hip - 9, C + 4, hip - 1), '#ffe070', { sh: 2 }); flat(rc(C - 1.5, hip - 6, C + 1.5, hip - 4), D); }
  if (has('fartuch')) { const b = kid ? 9 : 16, m = or(bl(sym([[5, S + 7], [7.5, S + 9], [8, hip - 10]])), bl(sym([[wa - 2, hip - 12], [hi, hip], [hi + 1, hip + b - 3], [6, hip + b]]))); for (const x of [-1, 1]) line(null, dk(D, 0.8), 2, C + x * 6, S + 8, C + x * 8, S); add(m, D); line(m, dk(D, 0.6), 1, C - 13, hip - 11, C + 13, hip - 11); const p = add(rc(C - 7, hip - 4, C + 7, hip + 6), lt(D, 0.2), { sh: 2 }); line(p, dk(D, 0.7), 1, C, hip - 3, C, hip + 5); }
  if (has('gwiazdki')) for (const [x, y, r] of [[-9, 14, 3.6], [7, 21, 3], [-4, 33, 3], [10, 42, 3.6], [-12, 50, 3.4], [2, 56, 3], [14, 64, 3], [-8, 70, 3]]) { const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; st.push([C + x + Math.cos(a) * q, S + y + Math.sin(a) * q]); } if (S + y < (robe ? G - 8 : hip + 18)) flat(and(pg(st), cloth), D); }
  if (has('plecak')) for (const x of [-1, 1]) { const m = add(bl([[C + x * (sw - 8), S - 1], [C + x * (sw - 3), S + 1], [C + x * (sw - 2), S + 24], [C + x * (sw - 6), S + 25]]), D, { sh: 2 }); line(m, '#e8e0c8', 2, C + x * (sw - 9), S + 15, C + x * sw, S + 15); }
  if (has('torba')) { line(cloth, dk(D, 0.5), 4.5, C - sw + 6, S, C + hi, hip - 2); line(cloth, D, 2.6, C - sw + 6, S, C + hi, hip - 2); add(bl([[C + hi - 3, hip - 4], [C + hi + 12, hip - 4], [C + hi + 13, hip + 11], [C + hi - 4, hip + 11]]), D); const m = add(bl([[C + hi - 4, hip - 5], [C + hi + 13, hip - 5], [C + hi + 11, hip + 4], [C + hi - 2, hip + 4]]), lt(D, 0.15), { sh: 2 }); line(m, '#ffe48a', 2, C + hi + 4, hip + 2, C + hi + 5, hip + 2); }
  if (has('cien')) { const m = sub(el(C, S + 20, 7, 7), el(C + 4.4, S + 18, 5.8, 5.8)); flat(m, '#e8ecf8'); tint(and(m, rc(0, S + 22, TP_W, TP_H)), '#8a8ab8', 0.4); }

  // --- ręce: prawa (z lewej strony ekranu) trzyma Solkulę albo rzuca, druga luźno lub na biodrze
  const bare = L.torso === 'koszulka', sleeve = L.torso==='kurtka' ? D : R;
  const drawArm = (x, ex, ey, hx, hy) => {
    const sx = C + x * (sw - 3), sy = S + 6.5, a = cap(sx, sy, ex, ey, arm + 0.6, arm), b = cap(ex, ey, hx, hy, arm, robe ? arm + 3 : arm - 0.8);
    const d = Math.hypot(hx - ex, hy - ey) || 1, ux = (hx - ex) / d, uy = (hy - ey) / d;
    const out = robe ? 8 : 4;   // z szerokiego rękawa dłoń wystaje dalej
    if (!bare) add(el(hx + ux * out, hy + uy * out, 4.2, 4.2), K, { sh: 2 });
    if (bare) {
      add(or(a, b), K, { sh: 3 }); add(el(hx + ux * 2, hy + uy * 2, 4.4, 4.2), K, { sh: 2 });
      const s = add(cap(sx, sy, sx + (ex - sx) * 0.6, sy + (ey - sy) * 0.6, arm + 1.4, arm + 1.8), sleeve); line(s, lt(R, 0.45), 1, sx + (ex - sx) * 0.7 - 6, sy + (ey - sy) * 0.7, sx + (ex - sx) * 0.7 + 6, sy + (ey - sy) * 0.7);
    } else {
      const m = add(or(a, b), sleeve); line(m, dk(R), 1, ex - ux * 2 - 2, ey - 2, ex + 2, ey + 1);
      if(L.torso==='kurtka'){
        const ax=sx+(ex-sx)*.43,ay=sy+(ey-sy)*.43;
        line(a,CC,3.5,ax-(ey-sy)*.55,ay+(ex-sx)*.55,ax+(ey-sy)*.55,ay-(ex-sx)*.55);
      }
      if (has('paski')) for (const t of [0.35, 0.85]) line(a, D, 2.6, sx + (ex - sx) * t - 8, sy + (ey - sy) * t, sx + (ex - sx) * t + 8, sy + (ey - sy) * t);
      if (!robe) add(cap(hx - ux, hy - uy, hx, hy, arm, arm), dk(R, 0.82), { sh: 2, hl: 0 });
      else line(m, D === '#ffffff' ? lt(R, 0.5) : D, 2, hx - uy * 7 + ux * 3, hy + ux * 7 + uy * 3, hx + uy * 7 + ux * 3, hy - ux * 7 + uy * 3);
    }
  };
  if (rnd('reka', 3) < 2 && !has('torba')) drawArm(1, C + sw + 10, S + (kid ? 17 : 21), C + hi + 3, hip - 8); else drawArm(1, C + sw + 4, S + (kid ? 15 : 20), C + sw + 4, hip - 5);
  const ball = pose || talking ? null : [C - sw - 13, S + (kid ? 13 : 16)];
  if (pose) drawArm(-1, C - sw - 9, S + 4, C - sw - 19, S - 6); else drawArm(-1, C - sw - 5, S + (kid ? 17 : 23), C - sw - 11, S + (kid ? 23 : 28));
  // kołnierz peleryny i szalik leżą na ramionach
  if (has('peleryna') || has('cien')) {
    const m = add(bl(sym([[5, S - 5], [sw + 1, S + 1], [sw - 1, S + 8], [7, S + 8], [2, S + 7]])), D); line(m, has('cien') ? violet : dk(D), 2, C - sw - 1, S + 6.5, C - 7, S + 7.5, C, S + 6.5, C + 7, S + 7.5, C + sw + 1, S + 6.5);
    add(el(C, S + 6, 3, 3), has('cien') ? '#c8a0ff' : '#ffe070', { sh: 2 });
  }
  if (has('szalik')) { const t = add(bl([[C + 5, S + 3], [C + 12, S + 2], [C + 14, S + 24], [C + 7, S + 25]]), D); line(t, dk(D), 2, C + 5, S + 19, C + 15, S + 18.5); for (const x of [8, 10.5, 13]) line(null, lt(D, 0.2), 1, C + x, S + 25, C + x, S + 27); const m = add(bl(sym([[6, S - 5], [13, S - 2], [13, S + 4], [6, S + 8]])), D); line(m, dk(D), 1, C - 10, S + 2, C, S + 4, C + 10, S); }

  const leo=hair==='grzywka', turn=talking ? 2 : 0;
  // --- głowa
  const ears = !['dlugie', 'bob', 'loki'].includes(hair) && hat !== 'kaptur' && hat !== 'helm';
  if (ears) for (const x of [-1, 1]) add(el(...at(x * 14.5, 4), 3-x*turn*.55, 4), K, { sh: 2, hl: 0 });
  const head = talking ? hb([[-4,-16],[6,-16],[14,-8],[15,2],[13,10],[6,16],[woman||kid ? -1 : -3,16],[-11,10],[-14,2],[-13,-9]]) : bl(sym(woman || kid ? [[4, Y - 16], [13, Y - 9], [14.5, Y + 2], [11.5, Y + 10], [4, Y + 15.5]] : [[4, Y - 16], [13, Y - 9], [14.5, Y + 2], [13, Y + 10], [5.5, Y + 16]]));
  add(head, K, { sh: 3 });
  tint(and(head, or(el(...at(-9.5+turn, 9.5), 3+turn*.35, 1.8), el(...at(9.5+turn*.5, 9.5), 3-turn*.5, 1.8))), '#f07878', 0.38);
  // oczy patrzą na gracza (w lewo w dół)
  const iris = EYE_COLORS[rnd('oczy', EYE_COLORS.length)], INK = '#2a1a2a';
  for (const x of [-1, 1]) {
    const ex = C + turn + x * (talking?6:6.5) - (talking?1:.5), ey = Y + (leo && x<0 ? 2 : 1);
    if (face('ciemne')) continue;
    for (let i = -2; i <= 2; i++) for (let j = 1; j <= 5; j++) if (!(Math.abs(i) === 2 && j === 5)) dots('#ffffff', ex + i, ey + j);
    if(talking) {
      for(let j=1;j<=5;j++) for(let i=0;i<=(j===5?1:2);i++) dots(iris,ex+i,ey+j);
      dots('#140c18',ex+1,ey+2,ex+1,ey+3,ex+1,ey+4,ex,ey+3);
      dots(lt(iris,.45),ex,ey+5,ex+1,ey+5);
      dots('#fffdf3',ex,ey+1,ex,ey+2);
    } else {
    for (let j = 1; j <= 5; j++) dots(iris, ex - 1, ey + j, ex, ey + j, ex + 1, ey + j);
    dots(lt(iris, 0.4), ex - 1, ey + 5, ex, ey + 5); dots('#140c18', ex - 1, ey + 2, ex, ey + 2, ex - 1, ey + 3, ex, ey + 3, ex, ey + 4); dots('#ffffff', ex - 1, ey + 1, ex - 1, ey + 2);
     }
    for (let i = -2; i <= 2; i++) dots(INK, ex + i, ey);
    dots(INK, ex + x * 3, ey + 1); if (woman) dots(INK, ex + x * 3, ey, ex + x * 4, ey - 1, ex + x * 3, ey + 2);
    if(leo) {
      if(x>0) line(null,'#322039',1.8, ex-3,ey-4, ex,ey-(talking?6:5), ex+3,ey-4);
      else line(null,'#322039',1.8,ex-3,ey-4,ex+1,ey-3,ex+3,ey-3);
    } else if(talking) {
      const lift=x<0 ? rnd('brew',2) : 0;
      line(null,dk(H,.62),woman?1.2:1.6,ex-3,ey-3-lift,ex,ey-4.5-lift,ex+3,ey-3.5);
    } else line(null, dk(H, 0.6), woman ? 1 : 1.7, ex - 3, ey - (x < 0 ? 4 : 3.5), ex, ey - 4.5, ex + 3, ey - (x < 0 ? 3.5 : 4));
  }
  if(talking) dots(dk(K,.73),C+3,Y+7,C+3,Y+8,C+2,Y+8);
  else dots(dk(K, 0.75), C, Y + 8, C + 1, Y + 8);
  const mouth = () => {
    const C=TP_CX+turn;
    if(leo) {
      dots('#702d39',C-5,Y+10,C-4,Y+10,C-4,Y+11,C-3,Y+11,C-2,Y+12,C-1,Y+12,C,Y+12,C+1,Y+12,C+2,Y+12,C+3,Y+11);
      if(talking){
        dots('#702d39',C-3,Y+12,C-2,Y+13,C-1,Y+13,C,Y+13,C+1,Y+13,C+2,Y+12);
        dots('#fff6de',C-2,Y+11,C-1,Y+11,C,Y+11,C+1,Y+11,C+2,Y+11);
        dots('#ac5251',C-2,Y+12,C-1,Y+12,C,Y+12,C+1,Y+12);
      }
      return;
    }
    const original = /^(cien|sombra|city10|werbownik|posterunek)/.test(id) ? 2 : rnd('usta', 3);
    const m=talking ? (original===1 ? 0 : id==='profesor'||kid||rnd('rozmowa',3)===0 ? 1 : 3) : original, q = '#8a3038';
    if(m===3){
      dots(q,C-3,Y+11,C-2,Y+12,C-1,Y+12,C,Y+12,C+1,Y+12,C+2,Y+11,C+3,Y+11,C-1,Y+13,C,Y+13,C+1,Y+13);
      dots('#df7774',C,Y+12,C+1,Y+12);
    } else if (m === 0) dots(q, C - 3, Y + 11, C - 2, Y + 12, C - 1, Y + 12, C, Y + 12, C + 1, Y + 12, C + 2, Y + 12, C + 3, Y + 11);
    else if (m === 1) { flat(el(C + 0.5, Y + 11.8, 4, 2), q); flat(rc(C - 2, Y + 10.6, C + 3, Y + 11.6), '#ffffff'); dots(q, C - 4, Y + 10, C + 4, Y + 10); }
    else dots(q, C - 3, Y + 12, C - 2, Y + 12, C - 1, Y + 12, C, Y + 12, C + 1, Y + 12, C + 2, Y + 11, C + 3, Y + 10); };
  if (face('broda')) { const m = sub(and(or(head, hb([[-13.5, 6], [13.5, 6], [12, 15], [5, 21], [-5, 21], [-12, 15]])), hp([[-17, 3], [-11, 6], [-7, 9], [7, 9], [11, 6], [17, 3], [17, 24], [-17, 24]])), el(...at(0.5+turn, 12), 4.5, 2)); add(m, H, { sh: 3 }); for (const x of [-7, -3, 2, 6]) line(m, dk(H), 1, ...at(x, 15), ...at(x * 0.8, 19)); }
  mouth();
  if (face('wasy') && talking) add(hb([[-8,12],[-4,9],[2,8],[8,9],[11,12],[6,11],[2,11],[-3,12]]),H,{sh:2,hl:0});
  else if (face('wasy')) add(or(hb([[0, 8.5], [-5, 8.5], [-10, 12], [-5, 12], [0, 11]]), hb([[0, 8.5], [5, 8.5], [10, 12], [5, 12], [0, 11]])), H, { sh: 2, hl: 0 });

  // włosy z przodu: czepek włosów minus odsłonięta twarz, każda fryzura ma inną grzywkę
  const bald = hair === 'lyse' || hair === 'irokez';
  if (bald) {
    const m = and(or(el(...at(0, -1), 15.5, 16)), sub(rc(0, Y - 4, TP_W, Y + 7), rc(C - 11.5, 0, C + 11.5, TP_H)));
    if (hair === 'lyse') { add(m, H, { sh: 2 }); line(head, lt(K, 0.6), 2, ...at(-7, -11), ...at(-3, -13)); }
    else { tint(and(head, rc(0, 0, TP_W, Y - 4)), H, 0.25); const r = hp([[-6, -7], [-9, -20], [-4, -17], [-3, -28], [1, -20], [5, -27], [5, -17], [9, -19], [6, -7], [0, -4]]); add(r, H); line(r, dk(H), 1, ...at(0, -18), ...at(0, -7)); }
  } else {
    const cut = { grzywka: [[-13,1],[-12,-2],[-7,-5],[-10,-1],[-3,-4],[-5,0],[2,-5],[6,-10],[11,-6],[13,1]], krotkie: [[-13, 1], [-12, -5], [-8, -2], [-6, -7], [-1, -3], [2, -8], [6, -3], [9, -7], [12, -3], [13, 1]], przedzialek: [[-13, 1], [-10, -7], [-6, -11], [0, -7], [7, -5], [12, -3], [13, 2]],
      dlugie: [[-12, 3], [-10, -5], [-4, -10], [-1, -11], [4, -8], [10, -4], [12, 3]], bob: [[-12.5, 2], [-12, -4], [-7, -3], [-2, -4.5], [3, -3], [8, -4], [12, -3], [12.5, 2]],
      kucyk: [[-13, 1], [-11, -4], [-5, -5], [2, -8], [8, -11], [12, -5], [13, 1]], kok: [[-13, 2], [-11, -6], [-4, -10], [0, -12], [4, -10], [11, -6], [13, 2]],
      loki: [[-12, 2], [-11, -4], [-6, -6], [-2, -4], [3, -6], [7, -4], [11, -5], [12, 2]], jeze: [[-13, 1], [-12, -6], [-8, -1], [-6, -8], [-1, -2], [3, -8], [6, -2], [10, -7], [13, 1]],
      kitki: [[-13, 2], [-11, -5], [-6, -4], [0, -10], [6, -4], [11, -5], [13, 2]], warkocz: [[-13, 2], [-10, -6], [-3, -9], [5, -8], [10, -4], [13, 2]] }[hair] || [[-13, 1], [-6, -8], [6, -8], [13, 1]];
    const low = { dlugie: 16, bob: 15, loki: 8, warkocz: 8, kucyk: 7, kitki: 7, kok: 6 }[hair] || (woman ? 8 : 4), big = hair === 'bob' ? 18.5 : hair === 'loki' ? 18 : 16.8;
    const open = hp([[-11.5, 30], ...cut, [11.5, 30]]);
    let m = sub(and(or(el(...at(0, -2), big, 17.2), ['dlugie', 'bob'].includes(hair) ? pg(sym([[big - 0.5, Y - 4], [big, Y + low - 3], [big - 5, Y + low + 1], [10, Y + low - 2]])) : null), rc(0, 0, TP_W, Y + low)), open);
    if (hair==='grzywka') m=or(m,hb([[-19,-7],[-16,-16],[-6,-22],[5,-23],[12,-18],[17,-12],[2,-12],[-12,-7]]),
      hp([[-16,-9],[-21,-13],[-12,-15],[-15,-21],[-6,-19],[2,-24],[11,-25],[7,-20],[15,-18],[15,-15],[19,-10],[13,-11],[8,-13],[-8,-9],[-17,-3],[-23,-4]]));
    if (hair === 'dlugie') m = or(m, ...[-1, 1].map(x => hb([[x * 16.5, 0], [x * 12, 4], [x * 12, 18], [x * 10.5, 32], [x * 15, 36], [x * 18.5, 26], [x * 18, 10]])));
    add(m, H, { sh: 4 });
    if (hair==='grzywka') {
      line(m,lt(H,.24),1.5,...at(-5,-19),...at(0,-21),...at(4,-22));
      line(m,dk(H),1.2,...at(6,-16),...at(-1,-10),...at(-12,-5));
      line(m,dk(H),1.2,...at(7,-14),...at(0,-7),...at(-6,-4));
      line(m,lt(H,.23),2,...at(9,-15),...at(12,-12),...at(13,-9));
    } else for (const [a, b, c, d] of [[-3, -17, -10, -8], [2, -17, 1, -9], [7, -16, 11, -8], [-9, -14, -14, -4]]) line(m, dk(H), 1, ...at(a, b), ...at((a + c) / 2 + (c < 0 ? -1.5 : 1.5), (b + d) / 2), ...at(c, d));
    line(m, lt(H, 0.5), 1.6, ...at(-11, -9), ...at(-7, -13), ...at(-2, -14.5));   // połysk
    if (hair === 'dlugie' || hair === 'bob') for (const x of [-15, 15]) line(m, dk(H), 1, ...at(x, 0), ...at(x, hair === 'bob' ? 12 : 28));
    if (hair === 'loki') for (const [x, y] of [[-12, -9], [-5, -13], [4, -13], [12, -9], [-16, 2], [16, 2]]) line(null, dk(H), 1, ...at(x - 3, y), ...at(x, y - 3), ...at(x + 3, y), ...at(x + 1, y + 2));
  }
  if (hair === 'warkocz') { for (let i = 0; i < 6; i++) { const m = add(el(C + 14 + (i % 2) * 0.8, Y + 12 + i * 5.2, 5 - i * 0.35, 3.8), H, { sh: 2 }); line(m, dk(H), 1, C + 11, Y + 11 + i * 5.2, C + 15, Y + 13 + i * 5.2); } add(rc(C + 11, Y + 41, C + 18, Y + 44), D, { sh: 0, hl: 0 }); add(hb([[11.5, 44], [17.5, 44], [17, 50], [14, 53], [12, 49]]), H, { sh: 2 }); }
  if (hair === 'kucyk') add(el(...at(14, -13), 3.4, 4, 0.5), D, { sh: 2 });
  if (hair === 'kitki') for (const x of [-1, 1]) add(el(...at(x * 17, -6), 3.2, 4), D, { sh: 2 });
  if (hair === 'kok') add(rc(C - 6, Y - 16, C + 6, Y - 13), D, { sh: 0, hl: 0 });

  // okulary
  if (face('okulary') || face('ciemne')) {
    for (const x of [-1, 1]) { const ex = C + turn + x * (talking?6:6.5), ey = Y + 4;
      if (face('ciemne')) { add(bl([[ex - 6, ey - 4], [ex + 6, ey - 4], [ex + 5, ey + 3], [ex, ey + 5], [ex - 5, ey + 3]]), '#23232f', { sh: 0, hl: 0 }); line(null, '#8ab0e0', 1.4, ex - 3, ey + 1, ex, ey - 2); }
      else { flat(sub(el(ex, ey, 6, 5.6), el(ex, ey, 4.9, 4.5)), '#3a3040'); line(null, '#ffffff', 1, ex + 2, ey - 3, ex + 3, ey - 2); } }
    line(null, face('ciemne') ? '#23232f' : '#3a3040', 1.2, C + turn - 1, Y + 3, C + turn + 1, Y + 3); for (const x of [-1, 1]) line(null, '#3a3040', 1, C + turn + x * 12, Y + 3, C + x * 14.5, Y + 2);
  }

  // nakrycie głowy
  const dome = (r = 17.8, yb = -6) => and(el(...at(0, -3), r, 17.6), rc(0, 0, TP_W, Y + yb)), T = Math.max(1, Y - 33);
  const gold = '#ffd84a';
  switch (hat) {
    case 'czapka': { const m = add(dome(), CC); line(m, dk(CC), 1, ...at(-6, -19), ...at(-9, -7)); line(m, dk(CC), 1, ...at(6, -19), ...at(9, -7)); add(el(...at(0, -20.5), 2.4, 1.6), D, { sh: 0 }); flat(hp([[-4, -11], [-4, -16], [0, -18], [4, -16], [4, -11]]), D); add(hb([[-16, -8], [0, -10.5], [15, -8], [12, -3.5], [-3, -2], [-19, -3]]), D); break; }
    case 'slomkowy': { const b = add(el(...at(0, -8), 31, 6.2), CC); for (let i = -26; i < 28; i += 6) line(b, dk(CC, 0.82), 1, ...at(i * 0.7, -11), ...at(i, -4)); const m = add(hb([[-15, -8], [-14.5, -18], [-8, -25], [8, -25], [14.5, -18], [15, -8], [0, -6]]), CC); for (let i = -10; i < 12; i += 5) line(m, dk(CC, 0.82), 1, ...at(i * 0.8, -24), ...at(i, -13)); add(and(m, rc(0, Y - 14, TP_W, Y - 8)), D, { sh: 0, hl: 0 }); break; }
    case 'kapelusz': { add(hb([[-27, -11], [-14, -11], [0, -9], [14, -11], [27, -11], [17, -4.5], [0, -2.5], [-17, -4.5]]), CC); const m = add(hb([[-15, -8], [-14, -21], [-8, -26], [0, -23], [8, -26], [14, -21], [15, -8], [0, -6]]), CC); line(m, dk(CC), 1.4, ...at(0, -23), ...at(-1, -16)); add(and(m, rc(0, Y - 13.5, TP_W, Y - 7.5)), D, { sh: 0, hl: 0 }); break; }
    case 'pompon': { const m = add(dome(), CC); for (let i = -12; i <= 12; i += 4) line(m, dk(CC, 0.82), 1, ...at(i * 0.5, -20), ...at(i, -8)); const b = add(hb([[-18, -11], [0, -13], [18, -11], [18, -4], [0, -5.5], [-18, -4]]), D); for (let i = -15; i <= 15; i += 4) line(b, dk(D, 0.82), 1, ...at(i, -11), ...at(i, -5)); const p = add(el(...at(0, -23), 7, 6.2), D); for (const [x, y] of [[-3, -24], [2, -26], [3, -21], [-1, -20]]) line(p, dk(D, 0.82), 1, ...at(x, y), ...at(x + 1, y + 1)); break; }
    case 'kucharska': { const m = add(or(el(...at(-11, -21), 9, 8), el(...at(11, -21), 9, 8), el(...at(0, -24), 11, 8.5), rc(C - 14, Y - 22, C + 14, Y - 10)), CC); line(m, dk(CC, 0.8), 1, ...at(-6, -22), ...at(-7, -14)); line(m, dk(CC, 0.8), 1, ...at(5, -23), ...at(6, -14)); add(hb([[-16, -14], [0, -15.5], [16, -14], [16, -6], [0, -7], [-16, -6]]), CC, { sh: 3 }); break; }
    case 'opaska': { for (const p of [[[15, -8], [26, -4], [24, 2], [15, -4]], [[15, -7], [23, 3], [18, 7], [14, -4]]]) add(hb(p), D, { sh: 2 }); add(and(el(...at(0, -2), 17.6, 17.6), hb([[-19, -8], [0, -12], [19, -8], [19, -2.5], [0, -6], [-19, -2.5]])), D, { sh: 2 }); break; }
    case 'kask': { const m = add(dome(18.6, -5), CC); line(m, lt(CC, 0.3), 3, ...at(0, -20), ...at(0, -8)); line(m, dk(CC), 1, ...at(-3, -20), ...at(-3, -8)); line(m, dk(CC), 1, ...at(3, -20), ...at(3, -8)); add(hb([[-21, -7], [0, -10], [21, -7], [19, -3], [0, -5], [-19, -3]]), CC, { sh: 2 }); add(el(...at(0, -13), 5.4, 5), '#8a8a98', { sh: 2 }); add(el(...at(0, -13), 3.8, 3.4), '#fff3a0', { sh: 0 }); dots('#ffffff', C - 1, Y - 15, C - 2, Y - 14); break; }
    case 'kaptur': { const op = hb([[0, -11], [10, -7], [13, 3], [10, 13], [0, 18], [-10, 13], [-13, 3], [-10, -7]]), m = sub(bl(sym([[1, Y - 27], [12, Y - 18], [20, Y - 2], [19, Y + 12], [14, Y + 20], [5, Y + 22]])), op); tint(sub(op, hb([[2, -6], [10, -2], [12, 4], [10, 12], [2, 17], [-9, 13], [-11, 4], [-9, -3]])), '#140c20', 0.55); add(m, CC, { sh: 5 }); line(m, dk(CC), 1, ...at(0, -25), ...at(-4, -18), ...at(-13, -9)); line(m, dk(CC), 1, ...at(15, -6), ...at(17, 6), ...at(13, 16)); break; }
    case 'beret': { add(hb([[-22, -12], [-16, -21], [0, -24], [14, -20], [19, -11], [8, -8], [-12, -7]]), CC, { sh: 5 }); add(hb([[-16, -9], [0, -11], [16, -9], [16, -5.5], [0, -7], [-16, -5.5]]), dk(CC, 0.8), { sh: 0, hl: 0 }); add(cap(...at(-2, -23), ...at(-1, -26), 1.6), CC, { sh: 0 }); break; }
    case 'marynarska': { add(hb([[-20, -15], [-12, -24], [0, -26], [12, -24], [20, -15], [10, -11], [-10, -11]]), '#f6f8fc', { sh: 5 }); add(hb([[-16.5, -14], [0, -15.5], [16.5, -14], [16, -6], [0, -7.5], [-16, -6]]), CC, { sh: 2 }); add(hb([[-13, -7.5], [0, -9], [13, -7.5], [9, -3.5], [0, -2.5], [-9, -3.5]]), '#23232f', { sh: 0 }); line(null, gold, 1.4, ...at(0, -16), ...at(0, -10)); line(null, gold, 1.2, ...at(-3, -12), ...at(0, -10), ...at(3, -12)); line(null, gold, 1.2, ...at(-2, -15), ...at(2, -15)); break; }
    case 'gogle': { add(and(el(...at(0, -2), 17.8, 17.8), hb([[-19, -11], [0, -14.5], [19, -11], [19, -6.5], [0, -10], [-19, -6.5]])), CC, { sh: 2 }); for (const x of [-7.5, 7.5]) { add(el(...at(x, -11), 7, 6), CC, { sh: 2 }); add(el(...at(x, -11), 5, 4.2), '#a8e4f8', { sh: 2 }); line(null, '#ffffff', 1.4, ...at(x - 2, -10), ...at(x + 1, -13)); } break; }
    case 'kwiat': { const [x, y] = [13, -11]; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - 1.57; add(el(...at(x + Math.cos(a) * 4.6, y + Math.sin(a) * 4.6), 3.8, 3.8), CC, { sh: 2 }); } add(el(...at(x, y), 2.8, 2.8), '#ffe070', { sh: 2 }); break; }
    case 'cylinder': { const m = add(pg([[C - 13, Y - 9], [C - 14, T], [C + 14, T], [C + 13, Y - 9]]), CC, { sh: 5 }); line(m, lt(CC, 0.4), 2, C - 9, T + 3, C - 9, Y - 16); add(and(m, rc(0, Y - 15, TP_W, Y - 9)), D, { sh: 0, hl: 0 }); add(hb([[-23, -12], [0, -9.5], [23, -12], [18, -5], [0, -4], [-18, -5]]), CC, { sh: 3 }); break; }
    case 'czarodziej': { const m = add(bl([[C - 15, Y - 8], [C - 9, Y - 20], [C - 2, T + 1], [C + 10, T + 1], [C + 19, T + 9], [C + 9, T + 8], [C + 12, Y - 18], [C + 15, Y - 8], [C, Y - 6]]), CC); line(m, dk(CC), 1, C - 3, T + 8, C + 6, T + 10); add(and(m, rc(0, Y - 14, TP_W, Y - 8)), D, { sh: 0, hl: 0 }); add(el(...at(0, -7.5), 27, 4.8), CC, { sh: 3 }); for (const [x, y] of [[-3, -19], [4, -23]]) dots('#ffe070', C + x, Y + y - 1, C + x - 1, Y + y, C + x, Y + y, C + x + 1, Y + y, C + x, Y + y + 1); break; }
    case 'korona': { const m = add(hp([[-15, -7], [-18, -23], [-9, -15], [0, -27], [9, -15], [18, -23], [15, -7], [0, -5]]), CC, { sh: 3 }); line(m, dk(CC, 0.75), 1, ...at(-15, -10), ...at(0, -8), ...at(15, -10)); add(el(...at(0, -14), 3, 3.6), '#e8344e', { sh: 2 }); for (const x of [-9, 9]) add(el(...at(x, -11.5), 2, 2), '#3a8ae0', { sh: 0 }); for (const [x, y] of [[-18, -23], [0, -27], [18, -23]]) add(el(...at(x, y), 2.2, 2.2), '#fff6d0', { sh: 0 }); break; }
    case 'czepek': add(hb([[-13, -10], [-15, -22], [0, -24], [15, -22], [13, -10], [0, -12]]), CC); line(null, '#e8344e', 2.4, ...at(0, -20), ...at(0, -14)); line(null, '#e8344e', 2.4, ...at(-3, -17), ...at(3, -17)); break;
    case 'helm': { add(hb([[-2, -17], [-4, -27], [6, -31], [18, -26], [22, -13], [14, -19]]), D); const m = add(sub(hb([[0, -21], [14, -15], [18, -2], [17, 12], [11, 18], [-11, 18], [-17, 12], [-18, -2], [-14, -15]]), or(rc(C - 11, Y - 2, C + 11, Y + 9), rc(C - 6, Y + 8, C + 6, Y + 22))), CC, { sh: 4 }); line(m, lt(CC, 0.5), 2, ...at(0, -18), ...at(0, -5)); line(m, dk(CC), 1, ...at(-15, -4), ...at(15, -4)); for (const x of [-14, 14]) dots('#f4f6fa', C + x, Y + 2, C + x, Y + 10); break; }
  }
  const c = canvas();
  if (ball) spr(c.getContext('2d'), 'ball_solkula', Math.round(ball[0] - 8), Math.round(ball[1] - 2));
  c.shoulderY = S; c.hand = pose ? [C - sw - 22, S - 10] : ball;
  return c;
}
const TP_CACHE = {};
function trainerArt(n) {
  const id = /^leo/.test(n.id) ? 'leo' : n.id + (n.free ? '+' : '');
  return TP_CACHE[id] || (TP_CACHE[id] = [0, 1].map(pose => paintTrainer(lookOf(n), id, id==='profesor' || isWoman(n), pose)));
}
