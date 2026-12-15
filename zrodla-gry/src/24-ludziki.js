// =====================================================================
//  RYSUNKI LUDZI – składane z warstw: nogi, tułów, dodatki, głowa z fryzurą,
//  zarost/okulary, nakrycie głowy. Co kto nosi: 23-wyglad.js (lookOf).
//  Styl jak w atlasie: płaska część + cień (×0,8) + blask (+45%) + obrys (×0,5),
//  na końcu ciemny obrys całej postaci.
//  Kształt to liczba BigInt: jeden bit = jeden piksel, więc | łączy, & przecina,
//  & ~ wycina. Kolory: h włosy, s skóra, r bluzka, b spodnie, k buty, d dodatki, c czapka.
// =====================================================================
const CH_W = 32, CH_H = 40, CH_PAD = 4, CH_SW = CH_W + 2 * CH_PAD, CH_SH = CH_H + 2 * CH_PAD;
const CH_PARTS = 'hsrbkdc', CH_OUT = '#2a1c2e';
const keyRgb = c => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map(v => v + v).join(''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const VARIANTS = [c => c, c => c.map(v => Math.floor(v * 0.8)), c => c.map(v => Math.floor(v + (255 - v) * 0.45)), c => c.map(v => Math.floor(v * 0.5))];
const bitShape = test => {
  let bits = '';
  for (let i = CH_SW * CH_SH - 1; i >= 0; i--) bits += test(i % CH_SW - CH_PAD + 0.5, Math.floor(i / CH_SW) - CH_PAD + 0.5) ? '1' : '0';
  return BigInt('0b' + bits);
};
const gEl = (cx, cy, rx, ry, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot); return bitShape((x, y) => { const dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = -dx * s + dy * c; return (u / rx) ** 2 + (v / ry) ** 2 <= 1; }); };
const gRc = (x0, y0, x1, y1) => bitShape((x, y) => x >= x0 && x < x1 && y >= y0 && y < y1);
const gPg = (...p) => bitShape((x, y) => {
  let on = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) on = !on;
  return on;
});
const gLn = (ax, ay, bx, by, w) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9; return bitShape((x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return (ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 <= w * w / 4; }); };
const moveBits = (M, dx, dy) => { const n = dy * CH_SW + dx; return n >= 0 ? M >> BigInt(n) : M << BigInt(-n); };

// Warstwa: tablica 32×40. 0 – pusto, kod części i odcienia albo 0x1000000 + gotowy kolor
function chLayer(draw) {
  const px = new Uint32Array(CH_W * CH_H);
  const paint = (M, code) => {
    const b = M.toString(2), n = b.length;
    for (let k = 0; k < n; k++) if (b[k] === '1') { const i = n - 1 - k, x = i % CH_SW - CH_PAD, y = Math.floor(i / CH_SW) - CH_PAD; if (x >= 0 && y >= 0 && x < CH_W && y < CH_H) px[y * CH_W + x] = code; }
  };
  const fixed = rgb => 0x1000000 + (rgb[0] << 16) + (rgb[1] << 8) + rgb[2];
  // skip: litery o (bez obrysu), s (bez cienia), h (bez blasku)
  const add = (M, col, skip = '') => {
    if (!M) return;
    const part = CH_PARTS.indexOf(col), code = v => part >= 0 ? part * 4 + v + 1 : fixed(VARIANTS[v](keyRgb(col)));
    paint(M, code(0));
    if (!skip.includes('s')) {
      const lit = M & moveBits(M, 2, 2) & moveBits(M, 1, 3);
      paint(M & ~lit, code(1));
      if (!skip.includes('h')) paint(lit & ~moveBits(M, -1, -1) & ~moveBits(M, -2, -2), code(2));
    }
    if (!skip.includes('o')) paint(M & ~(M & moveBits(M, 1, 0) & moveBits(M, -1, 0) & moveBits(M, 0, 1) & moveBits(M, 0, -1)), code(3));
  };
  const dots = (col, ...p) => { const c = fixed(keyRgb(col)); for (let i = 0; i < p.length; i += 2) if (p[i] >= 0 && p[i] < CH_W && p[i + 1] >= 0 && p[i + 1] < CH_H) px[p[i + 1] * CH_W + p[i]] = c; };
  draw(add, dots);
  return px;
}

function chLegs(kind, dir, f) { return chLayer(add => {
  const step = [0, 1, -1][f];
  const leg = (x, bot, x0, x1) => {
    add(gRc(x, 30, x + 3, bot), kind === 'spodnie' ? 'b' : 's', 'h');
    if (kind === 'szorty') add(gRc(x - 0.5, 30, x + 3.5, 33), 'b', 'h');
    add(gRc(x0, bot - 1, x1, bot + 1.5), 'k', 'h');
  };
  if (dir === 'side') [[13, 17], [11, 19], [14, 16]][f].forEach(x => leg(x, 36, x, x + 4));
  else [12, 17].forEach((x, i) => leg(x, 36 - Math.max(0, i ? -step : step), x - (i ? 0 : 1), x + 3 + (i ? 1 : 0)));
}); }

function chTorso(kind, dir, f) { return chLayer((add, dots) => {
  const step = [0, 1, -1][f], side = dir === 'side', w = kind === 'szeroka' ? 1.6 : 0;
  const x0 = (side ? 12 : 10) - w, x1 = (side ? 21 : 23) + w;
  const body = gRc(x0, 21, x1, 31) | gEl(16.5, 23, (side ? 4.8 : 6.5) + w, 3);
  const skirt = { sukienka: ['r', 34, 2.6], spodnica: ['b', 34, 2.6], plaszcz: ['r', 34.5, 0.6], szata: ['r', 36.5, 1.8] }[kind];
  if (skirt) {
    const [c, bot, fl] = skirt, cone = gPg(x0, 26, x1, 26, x1 + fl, bot, x0 - fl, bot);
    if (c === 'b') { add(cone, 'b'); add(body & gRc(0, 0, 32, 28), 'r'); } else add(body | cone, 'r');
  } else add(body, 'r');
  if (kind === 'plaszcz' && dir !== 'up') add(side ? gRc(19, 22, 21.5, 30) : gPg(14, 21, 19, 21, 18, 31, 15, 31), 'd', 'oh');   // rozpięty płaszcz
  if (kind === 'ogrodniczki') {
    if (side) add(gRc(13, 25, 21, 31) | gRc(17, 21, 19, 26), 'b');
    else { add(gRc(11.5, dir === 'down' ? 24.5 : 27, 21.5, 31) | gRc(11.5, 21, 13.5, 28) | gRc(19.5, 21, 21.5, 28), 'b'); if (dir === 'down') dots('#fff0a0', 12, 25, 20, 25); }
  }
  const jacket=kind==='kurtka';
  if(jacket) {
    add(gRc(x0,29,x1,31),'d','osh');
    if(!side) {
      add(gLn(11,28,22,23,1.8),'#fff1c8','osh');
      if(dir==='down') add(gRc(16,23,17,29),'d','osh');
      add(gPg(9,20,24,20,22,23,16,24,10,23),'c','oh');
    } else add(gRc(11,20,22,23),'c','oh');
  }
  const bare = kind === 'koszulka';
  if (side) {
    const sw = [0, 2, -2][f];
    add(gLn(16.5, 23, 16.5 + sw, 28, 3), bare ? 's' : jacket ? 'd' : 'r');
    if(jacket) add(gRc(15+sw/2,24,18+sw/2,26),'c','osh');
    if (bare) add(gEl(16.5, 23.5, 2.3, 2.2), 'r', 'h');
    add(gEl(16.5 + sw, 29.5, 1.8, 1.6), 's', 'h');
  } else [8.5 - w, 24.5 + w].forEach((x, i) => {
    const dy = i ? -step : step;
    add(gRc(x - 1.5, 22, x + 1.5, 28 + dy), bare ? 's' : jacket ? 'd' : 'r', 'h');
    if(jacket) add(gRc(x-1.5,24,x+1.5,25),'c','osh');
    if (bare) add(gRc(x - 1.5, 22, x + 1.5, 25), 'r', 'h');
    add(gEl(x, 29 + dy, 1.7, 1.6), 's', 'h');
  });
}); }

function chOver(kind, dir) { return chLayer((add, dots) => {
  const side = dir === 'side', up = dir === 'up', x0 = side ? 12 : 10, x1 = side ? 21 : 23;
  switch (kind) {
    case 'fartuch':
      if (side) add(gRc(18.5, 23, 22.5, 33), 'd', 'h');
      else if (up) add(gRc(10, 27, 23, 28.5) | gEl(15, 29.2, 1.9, 1.4) | gEl(18, 29.2, 1.9, 1.4), 'd', 'h');
      else add(gRc(13, 22, 20, 28) | gPg(11.5, 27, 21.5, 27, 22.5, 33.5, 10.5, 33.5), 'd', 'h');
      break;
    case 'szalik':
      add(gEl(16.5, 22.6, side ? 5.4 : 7, 2.3), 'd');
      if (side) add(gRc(11, 23, 14, 30), 'd', 'h'); else if (!up) add(gRc(18.5, 23, 21.5, 30), 'd', 'h');
      break;
    case 'paski':
      for (const y of [24, 27, 30]) add(gRc(x0 + 1, y, x1 - 1, y + 1.2) & ~(side ? gRc(14.5, 0, 18.5, 40) : 0n), 'd', 'os');
      break;
    case 'pasek': {
      add(gRc(x0, 28, x1, 30.3), 'd', 'h');
      const x = side ? 19 : 15; if (!up) dots('#fff0a0', x, 28, x + 1, 28, x, 29, x + 1, 29);
      break; }
    case 'plecak':
      if (side) { add(gEl(10.2, 26, 3.6, 5), 'd'); add(gLn(12, 22.5, 15, 22, 1.6), 'd', 'o'); }
      else if (up) { add(gEl(16.5, 26.5, 6, 5.6), 'd'); add(gRc(13.5, 27, 19.5, 30.5), 'd'); }
      else add(gRc(11.5, 21, 13.4, 29) | gRc(19.6, 21, 21.5, 29), 'd', 'oh');
      break;
    case 'torba':
      if (side) { add(gLn(13, 22, 18, 29, 1.6), 'd', 'os'); add(gRc(14, 28, 21, 33), 'd'); }
      else { add(up ? gLn(21, 22, 11, 30, 1.7) : gLn(12, 22, 22, 30, 1.7), 'd', 'os'); const x = up ? 6.5 : 20; add(gRc(x, 28, x + 6, 33), 'd'); }
      break;
    case 'krawat':
      if (side) add(gRc(19.5, 22, 21.2, 27.5), 'd', 'oh');
      else if (!up) add(gPg(15, 21, 18, 21, 17.3, 23, 18.6, 28, 16.5, 30, 14.4, 28, 15.7, 23), 'd', 'oh');
      break;
    case 'peleryna':
      if (side) add(gPg(12, 21, 16, 21, 13.5, 35, 6.5, 35), 'd');
      else if (up) add(gPg(10, 21, 23, 21, 25.5, 35.5, 7.5, 35.5), 'd');
      else { add(gPg(9, 21.5, 24, 21.5, 20, 25, 13, 25), 'd'); dots('#fff0a0', 16, 23, 16, 24); }
      break;
    case 'cien': {   // peleryna Klubu Cienia: czarna, z fioletowym brzegiem i srebrnym półksiężycem
      const edge = '#9a62e8', moon = (x, y, r) => add(gEl(x, y, r, r) & ~gEl(x + r * 0.62, y - r * 0.3, r * 0.8, r * 0.8), '#e4e8f4', 'osh');
      if (side) { add(gPg(12, 21, 16, 21, 13.5, 35, 6.5, 35), 'd'); add(gPg(7, 33, 13.8, 33, 13.5, 35, 6.5, 35), edge, 'os'); dots('#e4e8f4', 19, 25, 20, 25, 18, 26, 19, 26, 18, 27, 19, 27, 19, 28, 20, 28); }
      else if (up) { add(gPg(10, 21, 23, 21, 25.5, 35.5, 7.5, 35.5), 'd'); add(gPg(8, 33.5, 25, 33.5, 25.5, 35.5, 7.5, 35.5), edge, 'os'); moon(16.5, 28.3, 3.4); }
      else { add(gPg(8, 21.5, 25, 21.5, 21, 25.6, 12, 25.6), edge, 'h'); add(gPg(8, 21, 25, 21, 20, 24.4, 13, 24.4), 'd', 'o'); moon(16.5, 28.3, 3.4); }
      break; }
    case 'kamizelka':
      if (side) add(gRc(12, 22, 14.8, 31) | gRc(18.2, 22, 20, 31), 'd', 'h');
      else if (up) add(gRc(10.5, 21, 22.5, 31), 'd');
      else add(gPg(10.5, 21, 14, 21, 14.8, 31, 10.5, 31) | gPg(22.5, 21, 19, 21, 18.2, 31, 22.5, 31), 'd', 'h');
      break;
    case 'gwiazdki':
      for (const [x, y] of [[12, 25], [20, 27], [15, 30], [19, 33], [12, 33]]) if (!side || x < 14 || x > 18) add(gRc(Math.min(x, side ? 19 : x), y, Math.min(x, side ? 19 : x) + 2, y + 2), 'd', 'os');
  }
}); }

function chHead(kind, dir) { return chLayer((add, dots) => {
  const down = dir === 'down', up = dir === 'up', side = dir === 'side', all = list => list.reduce((a, b) => a | b, 0n);
  const head = gEl(16.5, 13.5, 9, 8.5), bald = kind === 'lyse' || kind === 'irokez'; let strands = 0n;
  // to, co jest za głową
  if (kind === 'kucyk') { if (side) add(gPg(9, 8, 4, 9, 2.5, 15, 4.5, 22, 6.5, 17, 10, 13), 'h'); else if (down) add(gEl(25.5, 9, 3.6, 4.6, 0.5), 'h'); }
  if (kind === 'kok' && !up) add(side ? gEl(9.5, 5.5, 4.2, 3.6) : gEl(16.5, 4.2, 4.2, 3.6), 'h');
  if (kind === 'loki') add(all((side ? [[9, 8], [13, 5], [18, 4.6], [22.5, 7], [8, 13], [9.5, 18]] : [[9, 8], [13, 5], [18, 4.6], [23, 7], [25.5, 12], [24.5, 17], [8, 12.5], [8.5, 17]]).map(([x, y]) => gEl(x, y, 4.3, 4.1))), 'h');
  if (kind === 'jeze') add(all([[9, 11, 4, 5], [12, 8, 9, 1], [16.5, 7, 17, 0], [21, 8, 25, 1.5], [24, 11, 29, 6]].map(([x, y, a, b]) => gPg(x - 4, y + 2, a, b, x + 4, y + 1))), 'h');
  if (kind === 'kitki') {
    if (side) add(gEl(8, 12, 3.6, 3.4) | gPg(5, 12, 11, 12, 9, 23, 6, 22), 'h');
    else for (const d of [-1, 1]) add(gEl(16.5 + d * 10.6, 11.5, 3.6, 3.4) | gPg(16.5 + d * 8.5, 12, 16.5 + d * 13.8, 12, 16.5 + d * 12.8, 22, 16.5 + d * 10, 21), 'h');
  }
  // pasma w jednej części z głową, bez szwu
  if (kind === 'dlugie') strands = up ? gPg(8, 13, 25, 13, 24, 26, 16.5, 29.5, 9, 26)
    : down ? gPg(7.6, 12, 11.5, 14, 11, 26, 9.5, 28.5, 7.5, 26.5) | gPg(25.4, 12, 21.5, 14, 22, 26, 23.5, 28.5, 25.5, 26.5) : gPg(8, 11, 15, 12, 13.5, 26, 11, 28.5, 8, 26);
  if (kind === 'bob') strands = up ? gRc(7, 13, 26, 21.5) | gEl(16.5, 21, 9.4, 2.4)
    : down ? gPg(7, 11, 11.3, 13, 11.6, 22, 7, 22.5) | gPg(26, 11, 21.7, 13, 21.4, 22, 26, 22.5) : gPg(7.2, 11, 16, 12, 15.5, 22, 7, 22.5);
  if (kind === 'warkocz' && side) strands = gPg(8, 11, 13, 12, 12, 20, 8, 20);
  if (kind === 'grzywka') strands = gEl(15,8,8.6,5,-0.26) | gPg(6,7,10,6,9,3,14,4,17,2,22,1,20,5,25,5,24,7,28,10,23,10,15,7,8,12,4,11,8,9) | gEl(21,8.5,4.5,4);
  add(head | strands, bald ? 's' : 'h');
  if (kind === 'lyse') add(head & gRc(0, 12, 32, 19) & (down ? gRc(0, 0, 9.5, 40) | gRc(23.5, 0, 32, 40) : up ? gRc(0, 0, 32, 40) : gRc(0, 0, 13, 40)), 'h', 'h');   // wianuszek włosów
  if (kind === 'irokez') add(side ? gPg(7, 14, 5, 8, 8, 7, 8, 2.5, 12, 4, 14, 0.5, 17.5, 3, 21, 1, 22.5, 5, 25, 5.5, 24, 9, 18, 7, 12, 8.5) : gRc(14, 2, 19, up ? 18 : 9.5) | gEl(16.5, 3, 2.6, 2.6), 'h');
  if (!up) {
    if (!bald) {
      const hairline = side ? (kind === 'bob' ? [10, 13, 14, 11, 20, 12.6, 26, 12.6, 26, 5, 10, 5] : [10, 13, 14, 9.5, 20, 11, 26, 9.5, 26, 5, 10, 5])
        : { przedzialek: [8, 14, 12, 8.6, 25, 12.5, 25, 6, 8, 6], bob: [8, 12.6, 25, 12.6, 25, 6, 8, 6], kok: [8, 11, 16.5, 8.5, 25, 11, 25, 6, 8, 6], kucyk: [8, 11, 20, 8.5, 25, 13, 25, 6, 8, 6],
            grzywka:[8,14,14,11,13,13,18,11,20,9,24,13,25,6,8,6], krotkie: [8, 12, 11, 10, 14, 11.4, 17, 10, 20, 11.4, 22, 9.8, 25, 12, 25, 6, 8, 6] }[kind] || [8, 12, 11, 9.5, 16.5, 11, 22, 9.5, 25, 12, 25, 6, 8, 6];
      add(gEl(side ? 18 : 16.5, 15.5, 7, 5.8) & head & ~strands & ~gPg(...hairline), 's', 'oh');
    }
    for (const x of down ? [12, 19] : [21]) { dots('#241a30', x + 1, 14, x, 15, x + 1, 15, x, 16, x + 1, 16); dots('#ffffff', x, 14); }
    if (down) { dots('#f4a0a8', 10, 18, 11, 18, 21, 18, 22, 18); dots('#a04a52', 15, 19, 16, 19, 17, 19); } else { dots('#f4a0a8', 18, 18, 19, 18); dots('#a04a52', 23, 19); }
  }
  if (kind==='grzywka') {
    dots('#535064',9,9,10,8,11,7,12,7,13,6,14,6,16,6,21,7,22,8);
    if(down) dots('#853335',14,18,15,18,18,19);
    if(down) dots('#272334',11,12,12,11,13,11,14,11,14,12,15,12,16,11,17,11,18,10,19,9);
  }
  // to, co jest przed głową
  if (up && kind === 'kok') add(gEl(16.5, 7, 4.6, 4), 'h');
  if (up && kind === 'kucyk') add(gPg(14, 10, 19, 10, 20, 21, 16.5, 26, 13, 21), 'h');
  if (kind === 'warkocz') { const x = up ? 16.5 : side ? 9.5 : 23.5; [20, 23.5, 27].forEach((y, i) => add(gEl(x, y, 2.7 - i * 0.3, 2.3), 'h')); add(gRc(x - 1.5, 28.5, x + 1.5, 30), 'd', 'oh'); }
  const ties = { kucyk: { down: [[23, 9]], up: [[16.5, 10.5]], side: [[8.5, 9.5]] }, kitki: { down: [[7.6, 11], [25.4, 11]], up: [[7.6, 11], [25.4, 11]], side: [[9.8, 11]] } }[kind];   // gumki
  if (ties) for (const [x, y] of ties[dir]) add(gEl(x, y, 1.7, 1.9), 'd', 'h');
}); }

function chFace(kind, dir) { return chLayer((add, dots) => {
  const side = dir === 'side'; if (dir === 'up') return;
  if (kind === 'wasy') add(side ? gPg(20, 17.5, 25.5, 17.5, 25.5, 19.5, 21, 20) : gEl(14, 18.6, 2.9, 1.4, -0.2) | gEl(19, 18.6, 2.9, 1.4, 0.2), 'h', 'oh');
  if (kind === 'broda') {
    add((side ? gEl(19.5, 19, 6.4, 5) & gRc(13, 16, 27, 26) : gEl(16.5, 18.5, 8, 6) & gRc(0, 16.5, 32, 27)) & ~(side ? gRc(21.5, 15, 26, 17.5) : gEl(16.5, 16, 5.6, 1.8)), 'h', 'h');
    if (side) dots('#a04a52', 23, 19); else dots('#a04a52', 15, 19, 16, 19, 17, 19);
  }
  if (kind === 'okulary' || kind === 'ciemne') {
    const c = '#3a3040';
    for (const x of side ? [20] : [11, 18]) {
      if (kind === 'okulary') for (let i = 0; i < 4; i++) { dots(c, x + i, 13, x + i, 17); if (i) dots(c, x - 1, 13 + i, x + 4, 13 + i); }
      else { for (let i = 0; i < 4; i++) dots('#1a1a2a', x + i, 14, x + i, 15, x + i, 16); dots('#8ab0e0', x, 14, x + 1, 14); }
    }
    dots(c, 16, 14); if (side) dots(c, 17, 14, 18, 14);
  }
}); }

function chHat(kind, dir) { return chLayer((add, dots) => {
  const down = dir === 'down', up = dir === 'up', side = dir === 'side', top = gEl(16.5, 12, 9.6, 8.6) & gRc(0, 0, 32, 10.5);
  switch (kind) {
    case 'czapka': add(top, 'c'); if (down) add(gEl(16.5, 10.6, 7.6, 2), 'd'); if (side) add(gEl(25, 10.3, 5.5, 1.6), 'd'); if (up) add(gRc(13, 8.5, 20, 10.5), 'd', 'h'); break;
    case 'slomkowy': add(gEl(16.5, 9.6, 14.5, 2.9), 'c'); add(gEl(16.5, 6.6, 7.4, 5.4) & gRc(0, 0, 32, 9.5), 'c'); add(gRc(9.6, 7, 23.4, 9), 'd', 'oh'); break;
    case 'kapelusz': add(gEl(16.5, 9.6, 12.8, 2.9), 'c'); add(gPg(9.5, 9, 10.5, 2, 14, 1, 16.5, 2.4, 19, 1, 22.5, 2, 23.5, 9), 'c'); add(gRc(9.8, 7, 23.2, 9), 'd', 'oh'); break;
    case 'pompon': add(top, 'c'); add(gRc(7, 8.6, 26, 11.6), 'd'); add(gEl(16.5, 3.4, 3, 2.7), 'd'); break;
    case 'kucharska': add(gEl(11.5, 4.8, 4.4, 3.8) | gEl(21.5, 4.8, 4.4, 3.8) | gEl(16.5, 4.2, 5, 3.6), 'c'); add(gRc(9, 6.4, 24, 10.5), 'c'); break;
    case 'opaska':
      add(gEl(16.5, 13.5, 9.2, 8.7) & gRc(0, 8.4, 32, 10.8), 'd', 'h');
      if (up) add(gPg(16, 9, 12, 15, 15, 15) | gPg(17, 9, 21, 15, 18, 15), 'd', 'h'); if (side) add(gPg(8.5, 9, 3.5, 13, 6.5, 15), 'd', 'h'); break;
    case 'kask': { add(top, 'c'); add(gRc(6, 9, 27, 11), 'c'); const x = side ? 24 : 16.5; if (!up) { add(gEl(x, 6.4, 2.8, 2.6), '#fff3a0'); dots('#ffffff', Math.floor(x), 5); } break; }
    case 'kaptur': {
      let m = gEl(16.5, 13.2, 10.4, 10) | gPg(12, 5, 16.5, 1, 21, 5);
      if (down) m &= ~gEl(16.5, 16, 7, 6.6); if (side) m &= ~(gEl(20.5, 16, 6.6, 6.4) | gRc(24, 10, 32, 24));
      add(up ? m | gRc(8, 18, 25, 23) : m, 'c'); break; }
    case 'beret': add(gEl(up ? 18 : 15, 7.4, 10.4, 4.4, up ? 0.12 : -0.12), 'c'); add(gRc(15.6, 1.6, 17.6, 4), 'c', 'h'); break;
    case 'marynarska': {
      add(gEl(16.5, 6, 10.2, 3.8), '#f4f6fa'); add(gRc(8, 7, 25, 10.4), 'c');
      const x = side ? 23 : 16; if (!up) dots('#ffe070', x, 8, x + 1, 8, x, 9, x + 1, 9);
      if (side) add(gEl(25, 10.5, 4, 1.3), '#2a2a3a'); if (down) add(gEl(16.5, 10.8, 6.5, 1.4), '#2a2a3a'); break; }
    case 'gogle':
      add(gEl(16.5, 13.5, 9.2, 8.7) & gRc(0, 7, 32, 9.6), 'c', 'h');
      if (!up) for (const x of side ? [22.5] : [12.5, 20.5]) { add(gEl(x, 8.2, 3.4, 2.8), 'c'); add(gEl(x, 8.2, 2.1, 1.6), '#a8e4f8', 'o'); } break;
    case 'kwiat': {
      const x = side ? 11 : down ? 23 : 10; let m = 0n;
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - 1.57; m |= gEl(x + Math.cos(a) * 2.5, 8 + Math.sin(a) * 2.5, 2, 2); }
      add(m, 'c'); add(gEl(x, 8, 1.4, 1.4), '#ffe070', 'o'); break; }
    case 'cylinder': add(gRc(10.5, 1, 22.5, 9), 'c'); add(gEl(16.5, 9.4, 11, 2), 'c'); add(gRc(11.5, 6, 21.5, 8.2), 'd', 'oh'); break;
    case 'czarodziej':
      add(gPg(9, 9.5, 14, 2, up ? 13.5 : 19.5, 0.5, 24, 9.5), 'c'); add(gEl(16.5, 9.8, 13, 2.5), 'c'); add(gRc(10, 6.8, 23, 8.8), 'd', 'oh');
      if (!up) dots('#ffe070', 16, 4, 15, 5, 16, 5, 17, 5); break;
    case 'korona': add(gPg(9, 9.5, 8, 2.5, 12.5, 6, 16.5, 1.5, 20.5, 6, 25, 2.5, 24, 9.5), 'c'); if (!up) { dots('#e8344e', 16, 7, 17, 7, 16, 6, 17, 6); dots('#3a8ae0', 12, 7, 21, 7); } break;
    case 'czepek': add(gPg(10, 8.5, 9, 3, 24, 3, 23, 8.5), 'c'); if (!up) dots('#e8344e', 16, 4, 16, 5, 16, 6, 15, 5, 17, 5); break;
    case 'helm': {
      let m = gEl(16.5, 12.8, 10, 9.6);
      if (down) m &= ~(gRc(10, 12.5, 23, 18) | gRc(13, 17, 20, 24)); if (side) m &= ~(gRc(18, 12.5, 32, 18) | gRc(20, 17, 32, 24));
      add(m, 'c'); add(gEl(side ? 13.5 : 16.5, 3, 3.4, 2.4), 'd'); }
  }
}); }

// Gotowe warstwy są wspólne dla wszystkich postaci; kolory nakłada się dopiero przy składaniu
const CH_CACHE = {}, CH_DRAW = { l: chLegs, t: chTorso, o: chOver, h: chHead, f: chFace, n: chHat };
const chGet = (what, kind, dir, f = 0) => { const k = what + kind + dir + f; return CH_CACHE[k] || (CH_CACHE[k] = CH_DRAW[what](kind, dir, f)); };
function makeCharacter(look) {
  const up = look.up || 0, colors = [0];   // up: o ile pikseli wyższy (dzieci: ujemne)
  for (const part of CH_PARTS) for (const v of VARIANTS) { const c = v(keyRgb(look.pal[part] || '#888888')); colors.push((c[0] << 16) + (c[1] << 8) + c[2]); }
  const out = {}, outline = keyRgb(CH_OUT);
  for (const [dir, src, flip] of [['down', 'down', 0], ['up', 'up', 0], ['right', 'side', 0], ['left', 'side', 1]])
    for (let f = 0; f < 3; f++) {
      const buf = new Uint32Array(CH_W * CH_H);
      const put = (L, dy) => { for (let y = 0; y < CH_H; y++) { const ty = y + dy; if (ty >= 0 && ty < CH_H) for (let x = 0; x < CH_W; x++) if (L[y * CH_W + x]) buf[ty * CH_W + x] = L[y * CH_W + x]; } };
      const over = look.over || [];
      put(chGet('l', look.legs || 'spodnie', src, f), 0);
      put(chGet('t', look.torso || 'bluza', src, f), -up);
      for (const o of over) put(chGet('o', o, src), -up);
      put(chGet('h', look.hair || 'krotkie', src), -up);
      for (const o of look.face || []) put(chGet('f', o, src), -up);
      if (look.hat) put(chGet('n', look.hat, src), -up);
      const c = document.createElement('canvas'); c.width = CH_W; c.height = CH_H;
      const g = c.getContext('2d'), d = g.createImageData(CH_W, CH_H), a = d.data;
      for (let y = 0; y < CH_H; y++) for (let x = 0; x < CH_W; x++) {
        const i = y * CH_W + x, v = buf[i], o = (y * CH_W + (flip ? CH_W - 1 - x : x)) * 4;
        if (v) { const rgb = v >= 0x1000000 ? v - 0x1000000 : colors[v]; a[o] = rgb >> 16; a[o + 1] = rgb >> 8 & 255; a[o + 2] = rgb & 255; a[o + 3] = 255; }
        else if ((x && buf[i - 1]) || (x < CH_W - 1 && buf[i + 1]) || (y && buf[i - CH_W]) || (y < CH_H - 1 && buf[i + CH_W])) { a[o] = outline[0]; a[o + 1] = outline[1]; a[o + 2] = outline[2]; a[o + 3] = 255; }
      }
      g.putImageData(d, 0, 0); out[dir + f] = c;
    }
  return out;
}
const HERO_LOOK = { hair: 'dlugie', pal: { h: '#6b3a1f', s: '#f2c29b', r: '#e0443a', b: '#3a5bd0', k: '#333' } };
let PLAYER_SPRITES = null;
const playerSprites = () => PLAYER_SPRITES || (PLAYER_SPRITES = makeCharacter(HERO_LOOK));
function spritesOf(n) {
  const free = n.id === 'nico' && !!state.beaten.sombra;   // Nico odszedł z Klubu i zdjął pelerynę
  if (!n.sprites || n.free !== free) { n.free = free; n.sprites = makeCharacter(lookOf(n)); }
  return n.sprites;
}
