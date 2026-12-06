// =====================================================================
//  OBRAZKI SOLKÓW
//  Każdy Solek to rysunek 16×16. Część jest narysowana ręcznie (startowe
//  i pierwsze dzikie), reszta powstaje z "szablonów" ciała (kot, ptak,
//  ryba...) + kolory żywiołu + ozdoby (rogi, korona, płomień...).
//  Litery w szablonach: O obrys, b ciało, c brzuszek, a dodatki, e oczy, w biel
// =====================================================================
function hsl(h, s, l, a = 1) { return `hsla(${((h % 360) + 360) % 360},${Math.max(0, Math.min(100, s))}%,${Math.max(0, Math.min(100, l))}%,${a})`; }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function circle(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }

const TEMPLATES = {
  kot: { hx: 8, hy: 3, tx: 14, ty: 11, rows: [
    '................', '..OO........OO..', '..ObO......ObO..', '..ObbOOOOOObbO..',
    '..ObbbbbbbbbbO..', '.ObbbbbbbbbbbbO.', '.ObbebbbbbbebbO.', '.ObbbbbaabbbbbO.',
    '..ObbbccccbbbO..', '...OObbbbbbOO...', '...ObccccccbO...', '..ObccccccccbO..',
    '..ObccccccccbO..', '..ObbbbbbbbbbO..', '..ObbO.OO.ObbO..', '...OO......OO...'] },
  ptak: { hx: 8, hy: 1, tx: 14, ty: 10, rows: [
    '................', '.......OO.......', '......ObbO......', '....OObbbbOO....',
    '...ObbbbbbbbO...', '..ObbebbbbebbO..', '..ObbbbaabbbbO..', '..ObbccccccbbO..',
    '.OObccccccccbOO.', 'OaObccccccccbOaO', '.OObccccccccbOO.', '..ObbccccccbbO..',
    '...ObbbbbbbbO...', '....OOOOOOOO....', '.....a....a.....', '....aa....aa....'] },
  ryba: { hx: 8, hy: 3, tx: 15, ty: 6, rows: [
    '................', '................', '................', '......OOOO......',
    '....OObbbbOO....', '...ObbbbbbbbO..O', '..ObebbbbbbbbOOa', '.ObbbbbbbbbbbOaa',
    '.OccccccccccbOaa', '..OcccccccccOOOa', '...OccccccccO..a', '....OOcccOOO....',
    '......OOO.......', '................', '................', '................'] },
  jaszczurka: { hx: 4, hy: 4, tx: 15, ty: 10, rows: [
    '................', '................', '................', '................',
    '..OOOO..........', '.ObbbaO.........', 'ObaebbbO........', 'ObbbbbbOOOOO....',
    '.ObbbbbbbbabbO..', '..ObbabbbbbbbbO.', '..OccccccccbbOO.', '...ObO....ObO.OO',
    '...OO......OO...', '................', '................', '................'] },
  kulka: { hx: 8, hy: 3, tx: 14, ty: 11, rows: [
    '................', '................', '................', '.....OOOOOO.....',
    '...OObbbbbbOO...', '..ObbbbbbbbbbO..', '.ObbbbbbbbbbbbO.', '.ObbbebbbbebbbO.',
    '.ObbbbbaabbbbbO.', 'ObccbbbbbbbbccbO', 'ObbbbbbbbbbbbbbO', 'ObbbbbbbbbbbbbbO',
    '.ObbbbbbbbbbbbO.', '..OOOOOOOOOOOO..', '................', '................'] },
  owad: { hx: 8, hy: 3, tx: 8, ty: 13, rows: [
    '................', '....O......O....', '.....O....O.....', '.....OOOOOO.....',
    '....ObebbebO....', '....ObbbbbbO....', '.OO..OOOOOO..OO.', 'OaaO.ObaabO.OaaO',
    'OaaaOObaabOOaaaO', '.OaaObbaabbOaaO.', '..OOObbaabbOOO..', '....ObbaabbO....',
    '...O.ObbbbO.O...', '..O...OOOO...O..', '................', '................'] },
  pies: { hx: 8, hy: 1, tx: 14, ty: 10, rows: [
    '................', '....OOOOOOOO....', '..OOObbbbbbOOO..', '.OaaObbbbbbOaaO.',
    '.OaaObebbebOaaO.', '.OaaObbbbbbOaaO.', '..OOObccccbOOO..', '....ObcaacbO....',
    '....OOccccOO....', '...ObbbbbbbbO...', '..ObbccccccbbO..', '..ObbccccccbbO..',
    '..ObbbbbbbbbbO..', '..ObbOOOOOObbO..', '..OOO......OOO..', '................'] },
  krolik: { hx: 8, hy: 4, tx: 13, ty: 12, rows: [
    '....OO....OO....', '...ObaO..ObaO...', '...ObaO..ObaO...', '...ObaO..ObaO...',
    '...ObbOOOObbO...', '..ObbbbbbbbbbO..', '..ObebbbbbbebO..', '..ObbbbaabbbbO..',
    '...ObccccccbO...', '....OOccccOO....', '...ObbccccbbO...', '..ObbbccccbbbO..',
    '..ObbbbbbbbbbO..', '...ObbOOOObbO...', '...OOO....OOO...', '................'] },
  waz: { hx: 7, hy: 2, tx: 14, ty: 12, rows: [
    '................', '................', '.....OOOO.......', '....ObbbbO......',
    '...ObebbebO.....', '...ObbaabbO.....', '....ObbbbO......', '.....ObbO.......',
    '...OOObbOOOO....', '..ObbbbbbbbbO...', '.ObbccccccbbbO..', '.ObccccccccbbbO.',
    '.ObbbbbbbbbbbOaO', '..OOOOOOOOOOOOO.', '................', '................'] },
  grzyb: { hx: 8, hy: 1, tx: 14, ty: 5, rows: [
    '................', '.....OOOOOO.....', '...OOaaaaaaOO...', '..OaawaaaawaaO..',
    '.OaaaaawaaaaaaO.', '.OaawaaaaaawaaO.', '.OOOOOOOOOOOOOO.', '....ObbbbbbO....',
    '....ObebbebO....', '....ObbccbbO....', '...ObbbbbbbbO...', '...ObccccccbO...',
    '...ObccccccbO...', '....ObbOObbO....', '....OOO..OOO....', '................'] },
  zolw: { hx: 8, hy: 3, tx: 14, ty: 9, rows: [
    '................', '................', '................', '......OOOO......',
    '.....OebbeO.....', '.....OOOOOO.....', '...OOaaaaaaOO...', '..OaaOaaaaOaaO..',
    '.OaaaaOaaOaaaaO.', '.OaaaaaOOaaaaaO.', '.OccccccccccccO.', '..ObbO....ObbO..',
    '..OOO......OOO..', '................', '................', '................'] },
  nietoperz: { hx: 8, hy: 2, tx: 8, ty: 11, rows: [
    '................', '................', '......O..O......', '.O....OOOO....O.',
    'OaO..ObbbbO..OaO', 'OaaaObebbebOaaaO', 'OaaaaObaabOaaaaO', 'OaaaaObccbOaaaaO',
    '.OaaOObccbOOaaO.', '..OO.ObbbbO.OO..', '......OOOO......', '......O..O......',
    '................', '................', '................', '................'] },
  krab: { hx: 8, hy: 5, tx: 8, ty: 12, rows: [
    '................', '................', '.OO..........OO.', 'OaaO........OaaO',
    'OaO..........OaO', '.OO...O..O...OO.', '..O...e..e...O..', '...OOOOOOOOOO...',
    '..ObbbbbbbbbbO..', '.ObbbbbaabbbbbO.', '.ObccccccccccbO.', '..OOOOOOOOOOOO..',
    '..O.O.O..O.O.O..', '................', '................', '................'] },
  mis: { hx: 8, hy: 3, tx: 14, ty: 12, rows: [
    '................', '..OOO......OOO..', '.ObaaO....OaabO.', '.ObbbOOOOOObbbO.',
    '..ObbbbbbbbbbO..', '.ObbbebbbbebbbO.', '.ObbbbbccbbbbbO.', '.ObbbbcaacbbbbO.',
    '..ObbbbccbbbbO..', '..OObbbbbbbbOO..', '.ObbOccccccObbO.', '.ObbOccccccObbO.',
    '..OOccccccccOO..', '...ObbbbbbbbO...', '...ObbO..ObbO...', '...OOO....OOO...'] },
  duszek: { hx: 8, hy: 1, tx: 14, ty: 9, rows: [
    '................', '.....OOOOOO.....', '...OObbbbbbOO...', '..ObbbbbbbbbbO..',
    '.ObbbbbbbbbbbbO.', '.ObbeebbbbeebbO.', '.ObbeebbbbeebbO.', '.ObbbbbbbbbbbbO.',
    '.ObbbbbaabbbbbO.', 'ObbbbbbbbbbbbbbO', 'ObbbbbbbbbbbbbbO', 'ObbbbbbbbbbbbbbO',
    'ObbObbbObbbObbbO', 'OO..OO..OO..OO..', '................', '................'] },
  gwiazda: { hx: 8, hy: 0, tx: 13, ty: 12, rows: [
    '.......OO.......', '......ObbO......', '......ObbO......', '.....ObbbbO.....',
    'OOOOOObbbbOOOOOO', '.ObbbbbbbbbbbbO.', '..ObbebbbbebbO..', '...ObbbaabbbO...',
    '....ObbbbbbO....', '...ObbbbbbbbO...', '..ObbbOOOObbbO..', '..ObbO....ObbO..',
    '.ObbO......ObbO.', '.OOO........OOO.', '................', '................'] },
};

// Ręcznie narysowane Solki (z wcześniejszych kroków gry)
const HAND_ART = {
  oliwek: { hx: 7, hy: 4, tx: 14, ty: 11,
    pal: { g: '#5cb85c', d: '#2e7d32', l: '#9be15d', e: '#222222', p: '#ff8fa3' },
    rows: ['................', '..d.........d...', '.dgd.......dgd..', '.dggd.....dggd..', '.dgggdddddgggd..',
      '.dggggggggggggd.', '.dgggeggggegggd.', '.dggggggggggggd.', '.dggggggpgggggd.', '..dggggggggggd..',
      '...ddggggggdd...', '...dggggggggd.ll', '..dggggggggggdl.', '..dggggggggggd..', '..dggd.dd.dggd..',
      '...dd......dd...'] },
  torus: { hx: 8, hy: 4, tx: 14, ty: 12,
    pal: { r: '#e0443a', D: '#8e2a1f', y: '#ffd447', c: '#f5d3b3', e: '#222222' },
    rows: ['................', '.y............y.', '.yy..........yy.', '..yD........Dy..', '...DDDDDDDDDD...',
      '..DrrrrrrrrrrD..', '..DrrerrrrerrD..', '..DrrrrrrrrrrD..', '...DrccccccrD...', '...DcDccccDcD...',
      '....DccccccD....', '...DrrrrrrrrD...', '..DrrrrrrrrrrD..', '..DrrrrrrrrrrD..', '..DrD.DrrD.DrD..',
      '...D...DD...D...'] },
  pulpi: { hx: 8, hy: 1, tx: 14, ty: 9,
    pal: { t: '#3cc7c0', T: '#1f8a86', p: '#ff8fb1', e: '#222222' },
    rows: ['................', '.....TTTTTT.....', '....TttttttT....', '...TttttttttT...', '..TttttttttttT..',
      '..TtteetteettT..', '..TttttttttttT..', '..TttttppttttT..', '...TttttttttT...', '..pppppppppppp..',
      '.pTtTtTttTtTtTp.', '.Tt.Tt.tt.tT.tT.', '.T..T..tt..T..T.', 'TT.TT..TT..TT.TT', '................',
      '................'] },
  pomaranczka: { hx: 8, hy: 3, tx: 14, ty: 9,
    pal: { o: '#ff9a1f', O: '#c96a0c', g: '#3f9a3f', y: '#ffd447', e: '#222222' },
    rows: ['................', '.......gg.......', '......gg........', '....OOOOOOOO....', '...OooooooooO...',
      '..OooeooooeooO..', '..OooooyyooooO..', '..OooooooooooO..', '.OOooooooooooOO.', '.OOooooooooooOO.',
      '..OooooooooooO..', '...OooooooooO...', '....OOOOOOOO....', '.....y....y.....', '....yy....yy....',
      '................'] },
  sjestus: { hx: 8, hy: 1, tx: 14, ty: 8,
    pal: { b: '#8a5a3a', B: '#5a3a22', c: '#f5d9b3', e: '#222222', p: '#3a2a1a' },
    rows: ['................', '...B..B..B..B...', '..BbBBbBBbBBbB..', '..BbbbbbbbbbbB..', '.BbbbbbbbbbbbbB.',
      '.BbbccccccccbbB.', '.BbccccccccccbB.', '.BbcceecceeccbB.', '.BbccccppccccbB.', '.BbccccccccccbB.',
      '..BbccccccccbB..', '...BBccccccBB...', '....BBBBBBBB....', '....cc....cc....', '................',
      '................'] },
  kamyczak: { hx: 4, hy: 4, tx: 15, ty: 11,
    pal: { s: '#a8a397', S: '#6b675d', m: '#6fa85a', e: '#222222', y: '#ffd447' },
    rows: ['................', '................', '................', '................', '..SSSS..........',
      '.SsssmS.........', 'SsyesssS........', 'SssssssSSSSS....', '.SsssssssmssS...', '..SssmssssssssS.',
      '..SsssssssmssSS.', '...SsS....SsS.SS', '...SS......SS...', '................', '................',
      '................'] },
};

// Kolory Solka z szablonu: żywioł + wariant (0, 1, 2) + etap ewolucji
function templatePalette(type, variant, stage, gold) {
  const [h0, s] = TYPE_HUE[type];
  const h = h0 + [0, 14, -14][variant % 3];
  const shift = [35, 180, -45][variant % 3];
  const dl = stage === 3 ? -6 : 0;
  if (gold) return { O: '#7a5410', b: '#f2c230', d: '#d9a520', c: '#fff0a8', a: '#e0443a', h: '#fff6d0', e: '#222222', w: '#ffffff' };
  return { O: hsl(h, s, 20 + dl), b: hsl(h, s, 56 + dl), d: hsl(h, s, 46 + dl), c: hsl(h, s * 0.6, 82), a: hsl(h + shift, Math.min(95, s + 25), 50 + dl),
           h: hsl(h + 30, 35, 86), e: '#222222', w: '#ffffff' };
}
function shadePal(pal, dl) {   // przyciemnia kolory ręcznie rysowanego Solka (dla ewolucji)
  const out = {};
  for (const k in pal) {
    const c = pal[k];
    if (c === '#222222') { out[k] = c; continue; }
    const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v * (1 + dl)))).toString(16).padStart(2, '0');
    out[k] = '#' + f(r) + f(g) + f(b);
  }
  return out;
}

// Ozdoby rysowane na gotowym obrazku. A = punkty zaczepienia (głowa hx,hy / ogon tx,ty)
const DECOR = {
  rogi: (set, A, c) => { [[-3, -1], [-3, -2], [2, -1], [2, -2]].forEach(([dx, dy]) => set(A.hx + dx, A.hy + dy, c.horn)); },
  korona: (set, A) => {
    for (let dx = -2; dx <= 1; dx++) set(A.hx + dx, A.hy - 1, '#ffd447');
    set(A.hx - 2, A.hy - 2, '#ffd447'); set(A.hx + 1, A.hy - 2, '#ffd447'); set(A.hx - 1, A.hy - 1, '#ff4f7a');
  },
  plomien: (set, A) => {
    set(A.tx, A.ty, '#ff5a1f'); set(A.tx, A.ty - 1, '#ffb02e'); set(A.tx - 1, A.ty - 1, '#ff5a1f');
    set(A.tx, A.ty - 2, '#ffd447'); set(A.tx - 1, A.ty, '#ffb02e');
  },
  lisc: (set, A) => {
    set(A.hx, A.hy - 1, '#2e7d32'); set(A.hx + 1, A.hy - 2, '#5cb85c'); set(A.hx + 1, A.hy - 1, '#3f9a3f');
    set(A.hx - 1, A.hy - 2, '#5cb85c'); set(A.hx + 2, A.hy - 3, '#9be15d');
  },
  gwiazdki: (set) => { [[1, 1], [14, 2], [1, 13], [14, 14], [12, 0]].forEach(([x, y]) => set(x, y, '#fff6a0')); },
  krople: (set) => { [[1, 3], [14, 5], [2, 12], [13, 1]].forEach(([x, y]) => { set(x, y, '#8fd3ff'); set(x, y + 1, '#4fb3e8'); }); },
  iskry: (set) => { [[0, 4], [15, 3], [1, 12], [14, 11]].forEach(([x, y]) => { set(x, y, '#fff27a'); set(x + (x < 8 ? 1 : -1), y + 1, '#ffd447'); }); },
  sniezynki: (set) => { [[1, 2], [14, 4], [2, 14], [13, 13]].forEach(([x, y]) => set(x, y, '#e8fbff')); },
  kolce: (set, A, c, grid) => {
    for (let x = 2; x <= grid.length - 3; x += 2) {
      let top = -1;
      for (let y = 0; y < grid.length; y++) if (grid[y][x]) { top = y; break; }
      if (top > 0) set(x, top - 1, c.dark);
    }
  },
  ogon: (set, A, c) => { set(A.tx, A.ty, c.accent); set(A.tx, A.ty - 1, c.accent); set(A.tx - 1, A.ty + 1, c.dark); },
};
const PATTERNS = {   // wzorki na ciele (tylko dla Solków z szablonów)
  kropki: (x, y) => (x * 3 + y * 5) % 7 === 0,
  paski: (x, y) => y % 3 === 0,
  laty: (x, y) => ((x >> 1) + (y >> 1)) % 3 === 0,
};

// Buduje siatkę 16×16 kolorów dla gatunku
function buildGrid(sp) {
  const grid = [];
  let A, colors;
  const [h, s] = TYPE_HUE[sp.type];
  colors = { horn: hsl(h + 30, 30, 85), dark: hsl(h, s, 25), accent: hsl(h + 35, Math.min(95, s + 25), 50), glow: hsl(h, s + 10, 70, 0.5) };
  const ET = sp.art.evo && EVO_TEMPLATES[sp.art.evo];
  const evoT = sp.stage >= 2 && ET && (ET[(sp.art.evoStage || sp.stage) - 1] || ET[sp.stage - 1]);
  if (evoT) {   // nowa forma: inny kształt ciała
    const pal = sp.art.hand ? HAND_EVO_PAL[sp.art.hand] : templatePalette(sp.type, sp.art.v || 0, sp.stage, sp.art.gold);
    A = evoT;
    const pat = sp.art.pattern && PATTERNS[sp.art.pattern];
    for (const row of evoT.rows) grid.push([...row].map((ch, x) => (ch === 'b' && pat && pat(x, grid.length)) ? pal.a : (pal[ch] || null)));
  } else if (sp.art.hand) {
    const H = HAND_ART[sp.art.hand];
    const pal = sp.art.shade ? shadePal(H.pal, sp.art.shade) : H.pal;
    A = H;
    for (let y = 0; y < 16; y++) grid.push([...H.rows[y]].map(ch => pal[ch] || null));
  } else {
    const T = TEMPLATES[sp.art.tpl];
    const pal = templatePalette(sp.type, sp.art.v || 0, sp.stage, sp.art.gold);
    A = T;
    const pat = sp.art.pattern && PATTERNS[sp.art.pattern];
    for (let y = 0; y < 16; y++) grid.push([...T.rows[y]].map((ch, x) => {
      if (ch === 'b' && pat && pat(x, y)) return pal.a;
      return pal[ch] || null;
    }));
  }
  const N = grid.length, set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) grid[y][x] = c; };
  (sp.art.decor || []).forEach(d => DECOR[d] && DECOR[d](set, A, colors, grid));
  if (sp.art.aura) {   // poświata wokół Solka (najsilniejsze formy)
    const copy = grid.map(r => r.slice());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (copy[y][x]) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => copy[y + dy] && copy[y + dy][x + dx]);
      if (near) grid[y][x] = colors.glow;
    }
  }
  return grid;
}
const RGBA_CACHE = new Map();
function gridCanvas(grid, silhouette) {
  const n = grid.length, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data;
  grid.forEach((row, y) => row.forEach((col, x) => {
    if (!col) return;
    const key = silhouette ? '#3a3550' : col;
    let v = RGBA_CACHE.get(key); if (!v) { v = parseCol(key); RGBA_CACHE.set(key, v); }
    const i = (y * n + x) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = Math.round(v[3] * 255);
  }));
  g.putImageData(img, 0, 0);
  return c;
}

// =====================================================================
//  WYGŁADZANIE: rysunek 16×16 → 32×32 (zaokrąglone krawędzie, cieńszy
//  obrys, cieniowanie, błysk w oczach i rumieńce)
// =====================================================================
function hexRgb(c) {
  if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1);
  const m = c.match(/hsla?\(([-\d.]+),([\d.]+)%,([\d.]+)%(?:,([\d.]+))?\)/);
  if (!m) return [128, 128, 128, 1];
  const h = ((+m[1] % 360) + 360) % 360 / 360, s = m[2] / 100, l = m[3] / 100, a = m[4] === undefined ? 1 : +m[4];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255)).concat(a);
}
function tint(c, k) {   // k > 0 rozjaśnia, k < 0 przyciemnia
  const [r, g, b, a] = hexRgb(c);
  const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}
const lum = c => { const [r, g, b] = hexRgb(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
function scale2x(g) {
  const n = g.length, out = Array.from({ length: n * 2 }, () => Array(n * 2).fill(null));
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n) ? null : g[y][x];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const P = g[y][x], A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
    let e0 = P, e1 = P, e2 = P, e3 = P;
    if (C === A && C !== D && A !== B) e0 = A;
    if (A === B && A !== C && B !== D) e1 = B;
    if (D === C && D !== B && C !== A) e2 = C;
    if (B === D && B !== A && D !== C) e3 = D;
    out[y * 2][x * 2] = e0; out[y * 2][x * 2 + 1] = e1; out[y * 2 + 1][x * 2] = e2; out[y * 2 + 1][x * 2 + 1] = e3;
  }
  return out;
}
function parseCol(c) {
  if (c[0] === 'r') { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]]; }
  return hexRgb(c);
}
const TINT_CACHE = new Map();
function tintC(c, k) { const key = c + k; let v = TINT_CACHE.get(key); if (!v) { v = tint(c, k); TINT_CACHE.set(key, v); } return v; }
const LUM_CACHE = new Map();
function lumC(c) { let v = LUM_CACHE.get(c); if (v === undefined) { v = lum(c); LUM_CACHE.set(c, v); } return v; }
function thinOutline(g, OUT, isFill) {   // linia 2 px → 1 px (zostaje zewnętrzna połowa)
  const N = g.length, src = g.map(r => r.slice());
  const get = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? null : src[y][x];
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const outer = (x, y) => get(x, y) === OUT && D8.some(([dx, dy]) => get(x + dx, y + dy) === null);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (src[y][x] !== OUT || outer(x, y)) continue;
    const fill = D4.map(([dx, dy]) => get(x + dx, y + dy)).find(isFill);
    if (!fill) continue;
    if (D4.some(([dx, dy]) => outer(x + dx, y + dy))) { g[y][x] = fill; continue; }   // wewnętrzna połowa obrysu
    const l = get(x - 1, y), r = get(x + 1, y), u = get(x, y - 1), d = get(x, y + 1);   // linia w środku ciała
    if (l === OUT && isFill(r) && get(x - 2, y) !== OUT) g[y][x] = r;
    else if (u === OUT && isFill(d) && get(x, y - 2) !== OUT) g[y][x] = d;
  }
}
// rysunek n×n → 4n×4n: zaokrąglone krawędzie, cieńszy obrys, cieniowanie, błysk w oczach, rumieńce
function refineGrid(base) {
  const EYE = '#222222', n = base.length;
  const cnt = {};
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = base[y][x]; if (!c || c === EYE) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !(base[y + dy] && base[y + dy][x + dx]))) cnt[c] = (cnt[c] || 0) + 1;
  }
  const OUT = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  const isFill = c => c && c !== OUT && c !== EYE;
  let g = scale2x(base);
  thinOutline(g, OUT, isFill);
  g = scale2x(g);
  const N = g.length, src = g.map(r => r.slice());
  const edge = (x, y) => { const c = src[y] && src[y][x]; return !c || c === OUT; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = src[y][x]; if (!isFill(c) || lumC(c) > 235) continue;
    if (edge(x, y + 1) || edge(x + 1, y + 1) || edge(x, y + 2) || edge(x + 2, y + 2) || edge(x, y + 3)) g[y][x] = tintC(c, -0.18);
    else if (edge(x, y + 4) || edge(x + 3, y + 3) || edge(x, y + 5)) g[y][x] = tintC(c, -0.08);
    else if (edge(x, y - 1) || edge(x - 1, y) || edge(x, y - 2) || edge(x - 2, y)) g[y][x] = tintC(c, 0.25);
  }
  // oczy: pojedyncze piksele oczu → wyższe oczy z białym błyskiem i rumieńce
  // grupy pikseli oka (np. 1×1 albo 2×2); kreski (zamknięte oczy) zostają bez zmian
  const seen = new Set(), eyes = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (base[y][x] !== EYE || seen.has(y * n + x)) continue;
    const st = [[x, y]], px = []; seen.add(y * n + x);
    while (st.length) { const [cx, cy] = st.pop(); px.push([cx, cy]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + dx, Y = cy + dy;
        if (base[Y] && base[Y][X] === EYE && !seen.has(Y * n + X)) { seen.add(Y * n + X); st.push([X, Y]); } } }
    const xs = px.map(p => p[0]), ys = px.map(p => p[1]);
    eyes.push({ x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 });
  }
  const put = (x, y, c, onlyFill) => { if (g[y] && x >= 0 && x < N && (!onlyFill || isFill(src[y][x]))) g[y][x] = c; };
  const open = eyes.filter(e => e.w <= 2 && e.h <= 2);
  if (eyes.length <= 4 && open.length === eyes.length) open.forEach(e => {
    const X = e.x0 * 4, Y = e.y0 * 4, W = e.w * 4, H = e.h * 4;
    if (e.h === 1) { for (let dy = H; dy < H + 2; dy++) for (let dx = 0; dx < W; dx++) put(X + dx, Y + dy, EYE, true); }
    const hs = e.w === 1 ? 2 : 3;
    for (let dy = 0; dy < hs; dy++) for (let dx = 0; dx < hs; dx++) put(X + dx + (e.w > 1 ? 1 : 0), Y + dy + (e.h > 1 ? 1 : 0), '#ffffff');
    put(X + W - 1 - (e.w > 1 ? 1 : 0), Y + H + (e.h === 1 ? 1 : -2), 'rgba(255,255,255,.8)');
  });
  if (open.length === 2 && eyes.length === 2) {
    const [l, r] = open[0].x0 < open[1].x0 ? open : [open[1], open[0]];
    for (const [e, side] of [[l, -1], [r, 1]]) {
      const cx = (side < 0 ? e.x0 * 4 : (e.x0 + e.w) * 4) + side * 4, cy = (e.y0 + e.h) * 4 + 3;
      for (let dy = 0; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(cx + dx, cy + dy, 'rgba(255,120,150,.7)', true);
    }
  }
  return g;
}
function addAura(g, h, s) {   // poświata wokół najsilniejszych form (2 piksele)
  const N = g.length;
  for (const a of [0.55, 0.45, 0.3, 0.15]) {
    const copy = g.map(r => r.slice());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (copy[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => copy[y + dy] && copy[y + dy][x + dx])) g[y][x] = hsl(h, s + 10, 72, a);
    }
  }
  return g;
}
// Wygląd 2. i 3. formy: inne kształty ciała (20×20 i 22×22)
const EVO_TEMPLATES = {
  kot: [null,
    { hx: 8, hy: 4, tx: 18, ty: 10, rows: [
      '....................',
      '..OO..........OO....',
      '..OaO........OaO....',
      '..OaaO......OaaO....',
      '..ObbbOOOOOOObbO....',
      '.ObbbbbbbbbbbbbbO...',
      '.ObbbbbbbbbbbbbbO...',
      '.ObbbebbbbbbebbbO...',
      '.ObbbbbbbbbbbbbbO.OO',
      '.ObbbbbbaabbbbbbOObO',
      '..ObbbbbbbbbbbbO.ObO',
      '...OObbccccbbOO..ObO',
      '....ObccccccbO..ObO.',
      '...ObbccccccbbO.ObO.',
      '..ObbbccccccbbbOObO.',
      '..ObObccccccbObObbO.',
      '..OO.ObbbbbbO.OObO..',
      '.....ObbOObbO..OO...',
      '....ObbO..ObbO......',
      '....OOO....OOO......',
    ] },
    { hx: 6, hy: 2, tx: 20, ty: 7, rows: [
      '......................',
      '....O....O............',
      '...OaO..OaO...........',
      '..OaaaOOaaaO..........',
      '.OabbbbbbbbaO.........',
      'OaabebbbbebbaO........',
      'OabbbbbbbbbbaO......O.',
      'OabbbbhhbbbbaO.....OaO',
      '.OabbbbbbbbaaOOOOOObaO',
      '..OaaccccaaabbbbbbbbO.',
      '...OaccccabbbbbbbbbbO.',
      '...ObcccbbbbbbbbbbbbO.',
      '...ObbbbbbbdbbbbdbbbO.',
      '...ObbbccccccccbbbbbO.',
      '...ObbObccccccObbObbO.',
      '...ObbO.OOOOOO.ObbObO.',
      '...ObbO........ObbOO..',
      '...OhhO........OhhO...',
      '....OO..........OO....',
      '......................',
      '......................',
      '......................',
    ] }],
  ptak: [null,
    { hx: 9, hy: 2, tx: 17, ty: 12, rows: [
      '....................',
      '........OOO.........',
      '.......OaaaO........',
      '......OObbbOO.......',
      '.....ObbbbbbbO......',
      '....ObbebbbebbO.....',
      '....ObbbbhhbbbO.....',
      '....ObbbbhhbbbO.....',
      '.OO..ObccccccO...OO.',
      'OaaOOObccccccbOOOaaO',
      'OaaabObccccccbObaaaO',
      '.OaaabbccccccbbaaaO.',
      '..OaabbccccccbbaaO..',
      '...OOObbccccbbOOO...',
      '.....ObbbbbbbbO.....',
      '......ObbbbbbO......',
      '......OOOOOOOO......',
      '.......hO..Oh.......',
      '......hhO..Ohh......',
      '....................',
    ] },
    { hx: 10, hy: 2, tx: 19, ty: 12, rows: [
      '.........OOO..........',
      '........OaaaO.........',
      '.......OaaOaaO........',
      '......OObbbbbOO.......',
      '.....ObbbbbbbbbO......',
      '.....ObebbbbbebO......',
      '.....ObbbhhhbbbO......',
      'O.....ObbbhbbbO......O',
      'OaO...ObccccccO....OaO',
      'OaaOOObccccccccbOOOaaO',
      'OaaabbbcccccccccbbaaaO',
      '.OaaabbcccccccccbbaaO.',
      '.OaaaabbcccccccbbaaaO.',
      '..OaaaabbcccccbbaaaO..',
      '...OOOObbbbbbbbbOOO...',
      '......ObbbbbbbbbO.....',
      '.......ObbOOObbO......',
      '.......OOaO.OaOO......',
      '........haO.Oah.......',
      '.......hhO...Ohh......',
      '......................',
      '......................',
    ] }],
  ryba: [null,
    { hx: 6, hy: 6, tx: 18, ty: 8, rows: [
      '....................',
      '.......OOO..........',
      '......OaaaO.........',
      '.....OaaaaaO........',
      '....OObbbbbOOO......',
      '...ObbbbbbbbbbOO..OO',
      '..ObebbbbbbbbbbbOOaO',
      '.ObbbbbbbbbbbdbbbaaO',
      'OhbbbbbbbbbbdbbbbaaO',
      '.OccccccccccdbbbbaaO',
      '..OcccccccccccbbOOaO',
      '...OcccccccccbOO..OO',
      '....OOccOcccOO......',
      '......OaaOaaO.......',
      '.......OO.OO........',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 6, hy: 6, tx: 20, ty: 9, rows: [
      '......................',
      '........O.............',
      '.......OaO..O.........',
      '......OaaaOOaO........',
      '.....OaaaaaaaaO.......',
      '....OObbbbbbbbbOOO....',
      '...ObbbbbbbbbbbbbbO..O',
      '..ObebbbbbbbbbbbbbbOOa',
      '.ObbbbbbbbbdbbbdbbbbaO',
      'OhhbbbbbbbbdbbbdbbbbaO',
      'OhhbbbbbbbbdbbbdbbbbaO',
      '.OccccccccccccccbbbbaO',
      '..OcccccccccccccbbbOOa',
      '...OccccccccccccbbO..O',
      '....OOccccccccccOO....',
      '......OOaaOOaaOO......',
      '.......OaaO.OaaO......',
      '........OO...OO.......',
      '......................',
      '......................',
      '......................',
      '......................',
    ] }],
  jaszczurka: [null,
    { hx: 4, hy: 5, tx: 18, ty: 12, rows: [
      '....................',
      '....................',
      '..OOOO..............',
      '.OaaaaO.............',
      'ObbbbbbO............',
      'ObebbbbbO...........',
      'ObbbbbbbO...........',
      '.ObhhbbbO...O.O.O...',
      '..OObbbbbOOOaOaOaO..',
      '....ObbbbbbbbbbbbbO.',
      '...ObcccbbbbdbbdbbbO',
      '...ObcccbbbbbbbbbbbO',
      '...ObccccbbbbbbbOOO.',
      '...ObbcccccbbbbbO...',
      '...ObbObbbbObbObO...',
      '...ObbO.OOO.ObbO....',
      '...OhhO.....OhhO....',
      '....OO.......OO.....',
      '....................',
      '....................',
    ] },
    { hx: 5, hy: 3, tx: 20, ty: 14, rows: [
      '......................',
      '....O.O...............',
      '...OaOaO..............',
      '..OaaaaaOO............',
      '.ObbbbbbbbO...........',
      'ObebbbbbbbbO..........',
      'ObbbbbbbbbbO..O.O.O...',
      '.OhOhOhbbbbOOOaOaOaO..',
      '..OOOOObbbbbbbbbbbbbO.',
      '......ObbbbbbbbbbbbbbO',
      '.....ObccccbbbdbbdbbbO',
      '....ObcccccbbbbbbbbbbO',
      '....ObccccccbbbbbbbbO.',
      '....ObcccccccbbbbbbO..',
      '....ObbcccccbbbbbOOaO.',
      '...ObbbObbbbbObbbOaO..',
      '...ObbbO.OOO.ObbbOO...',
      '...ObbbO.....ObbbO....',
      '...OhhhO.....OhhhO....',
      '....OOO.......OOO.....',
      '......................',
      '......................',
    ] }],
  kulka: [null,
    { hx: 10, hy: 3, tx: 17, ty: 14, rows: [
      '....................',
      '.......O....O.......',
      '......OaO..OaO......',
      '......OaaOOaaO......',
      '....OOObbbbbbOOO....',
      '...ObbbbbbbbbbbbO...',
      '..ObbbbbbbbbbbbbbO..',
      '.ObbbbebbbbbbebbbbO.',
      '.ObbbbbbbbbbbbbbbbO.',
      'ObbcbbbbbhhbbbbbcbbO',
      'ObbbbbbbbbbbbbbbbbbO',
      'ObbbbbccccccccbbbbbO',
      'ObbbbbccccccccbbbbbO',
      '.ObbbbbccccccbbbbbO.',
      '..ObbbbbbbbbbbbbbO..',
      '...OOObbbbbbbbOOO...',
      '....ObbO....ObbO....',
      '....OOO......OOO....',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 3, tx: 19, ty: 16, rows: [
      '......................',
      '.........OOOO.........',
      '........OaaaaO........',
      '.....O.OaaOOaaO.O.....',
      '....OaOObbbbbbOOaO....',
      '....OaObbbbbbbbbOaO...',
      '...OObbbbbbbbbbbbbOO..',
      '..ObbbbebbbbbbbebbbbO.',
      '.ObbbbbbbbbbbbbbbbbbbO',
      '.ObbcbbbbbbhhbbbbbcbbO',
      'ObbbbbbbbbbbbbbbbbbbbO',
      'ObdbbbbccccccccbbbbdbO',
      'ObdbbbcccccccccccbbdbO',
      'ObbbbbcccccccccccbbbbO',
      '.ObbbbbcccccccccbbbbO.',
      '.ObbbbbbbbbbbbbbbbbbO.',
      '..OObbbbbbbbbbbbbbOO..',
      '...ObbbOOOOOOOObbbO...',
      '...ObbbO......ObbbO...',
      '...OOOO........OOOO...',
      '......................',
      '......................',
    ] }],
  owad: [null,
    { hx: 10, hy: 3, tx: 10, ty: 16, rows: [
      '....................',
      '.....O........O.....',
      '......O......O......',
      '.......OOOOOO.......',
      '......ObebbebO......',
      '......ObbhhbbO......',
      '..OOO..OOOOOO..OOO..',
      '.OaaaO.ObbbbO.OaaaO.',
      'OaaaaaOObaabOOaaaaaO',
      'OaawaaaObaabOaaawaaO',
      'OaaaaaObbaabbOaaaaaO',
      '.OaaaOObbaabbOOaaaO.',
      '..OOOObcbaabcbOOOO..',
      '.....ObcbaabcbO.....',
      '.....ObcbaabcbO.....',
      '......ObcbbcbO......',
      '......ObbbbbbO......',
      '.......OOOOOO.......',
      '........O..O........',
      '....................',
    ] },
    { hx: 11, hy: 4, tx: 11, ty: 18, rows: [
      '......................',
      '.....OO........OO.....',
      '.......O......O.......',
      '....OO..OOOOOO..OO....',
      '...OaaO.ObebbeO.OaaO..',
      '..OaaaaOObhhbbOOaaaaO.',
      '.OaawaaaOOOOOOOaaawaaO',
      'OaaaaaaaOObbOOaaaaaaaO',
      'OaaawaaObbbaabbOaaawaO',
      'OaaaaaaObbbaabbOaaaaaO',
      '.OaaaaObbcbaabcbOaaaO.',
      '..OaaOObbcbaabcbbOaaO.',
      '...OO.ObbcbaabcbbOOO..',
      '.....ObbbcbaabcbbbO...',
      '....OaObbcbaabcbbOaO..',
      '...OaO.ObbcbbcbbO.OaO.',
      '...OO...ObbbbbbO...OO.',
      '........ObbbbbbO......',
      '.........OOOOOO.......',
      '..........O..O........',
      '......................',
      '......................',
    ] }],
  pies: [null,
    { hx: 6, hy: 3, tx: 18, ty: 8, rows: [
      '....................',
      '..OO.....OO.........',
      '.OaaO...OaaO........',
      '.OaabOOObbaaO.......',
      '..ObbbbbbbbbO.......',
      '..ObebbbbebbO.......',
      '..ObbbbbbbbbO.....O.',
      '..ObbbccccbbO....ObO',
      '...ObcchhccO.....ObO',
      '...OObccccOOOOOOObO.',
      '...ObbOOOObbbbbbbbO.',
      '..ObbbbbbbbbbbbbbbO.',
      '..ObcccbbbbbbdbbbbO.',
      '..ObcccbbbbbbbbbbbO.',
      '..ObbcccccbbbbbbbO..',
      '..ObbObbbbbbbObbO...',
      '..ObbO.OOOOO.ObbO...',
      '..OhhO.......OhhO...',
      '...OO.........OO....',
      '....................',
    ] },
    { hx: 7, hy: 3, tx: 20, ty: 7, rows: [
      '......................',
      '..O.......O...........',
      '.OaO.....OaO..........',
      '.OaaOOOOOaaO..........',
      '.ObbbbbbbbbbO.........',
      'OabbebbbbebbaO........',
      'OabbbbbbbbbbaO.......O',
      'OaabbbccccbbaaO.....Oa',
      '.OaaObchhcbOaaO....OaO',
      '..OaaOccccOaaOOOOOOaO.',
      '...OaaaaaaaabbbbbbbbO.',
      '...ObaaaaaabbbbbbbbbO.',
      '..ObbbbbbbbbbbdbbdbbO.',
      '..ObcccbbbbbbbbbbbbbO.',
      '..ObccccbbbbbbbbbbbO..',
      '..ObbcccccccbbbbbbbO..',
      '..ObbbObbbbbbbObbbO...',
      '..ObbbO.OOOOOO.ObbbO..',
      '..ObbbO........ObbbO..',
      '..OhhhO........OhhhO..',
      '...OOO..........OOO...',
      '......................',
    ] }],
  krolik: [null,
    { hx: 9, hy: 5, tx: 16, ty: 15, rows: [
      '....................',
      '....OO......OO......',
      '...ObaO....ObaO.....',
      '...ObaO....ObaO.....',
      '...ObaaO..OaabO.....',
      '....ObaO..OabO......',
      '....ObbOOOObbO......',
      '...ObbbbbbbbbbO.....',
      '..ObbebbbbbbebbO....',
      '..ObbbbbhhbbbbbO....',
      '..OabbbbbbbbbbaO....',
      '...OObbccccbbOO.....',
      '...ObbccccccbbO.....',
      '..ObbbccccccbbbO.OO.',
      '..ObbbccccccbbbOObO.',
      '..ObbbbccccbbbbO.OO.',
      '...ObbbbbbbbbbO.....',
      '..OhhbOOOOOObhhO....',
      '..OOOO......OOOO....',
      '....................',
    ] },
    { hx: 10, hy: 6, tx: 18, ty: 16, rows: [
      '......................',
      '...OO..........OO.....',
      '..ObaO........ObaO....',
      '..ObaaO......OaabO....',
      '..ObbaO......OabbO....',
      '...ObaaO....OaabO.....',
      '...OObbOOOOOObbOO.....',
      '...ObbbbbbbbbbbbO.....',
      '..ObbbebbbbbbebbbO....',
      '..ObbbbbbhhbbbbbbO....',
      '..OabbbbbbbbbbbbaO....',
      '..OaaObbbbbbbbOaaO....',
      '...OOObccccccbOOO.....',
      '...ObbbccccccbbbO.....',
      '..ObbbbccccccbbbbO.OO.',
      '..ObbbbccccccbbbbOObaO',
      '..ObbbbbccccbbbbbO.OO.',
      '..ObbbbbbbbbbbbbbO....',
      '..ObbbbOOOOOObbbbO....',
      '.OhhhhO......OhhhhO...',
      '.OOOOO........OOOOO...',
      '......................',
    ] }],
  waz: [null,
    { hx: 6, hy: 3, tx: 17, ty: 15, rows: [
      '....................',
      '....OOOOO...........',
      '...ObbbbbO..........',
      '..ObebbbebO.........',
      '..ObbbbbbbO.........',
      '..ObbhhhbbO.........',
      '...ObbbbbO..........',
      '....ObbbO...........',
      '....ObbbbO..........',
      '.....ObbbbO.........',
      '......ObbbbO........',
      '....OOObbbbbOOO.....',
      '...ObbbbbbbbbbbO....',
      '..ObbaccccccabbbO...',
      '..ObbcccccccccbbbO..',
      '..ObbaccccccccabbOO.',
      '...ObbbbbbbbbbbbbbaO',
      '....OOOOOOOOOOOOOOO.',
      '....................',
      '....................',
    ] },
    { hx: 6, hy: 3, tx: 20, ty: 16, rows: [
      '......................',
      '...OO..OO.............',
      '..OaaOOaaO............',
      '..ObbbbbbbO...........',
      '.ObebbbbbebO..........',
      '.ObbbbbbbbbO..........',
      '.ObbhhhhhbbO..........',
      '..ObbbbbbbO...........',
      '...ObbbbbO............',
      '...ObbbbbbO...........',
      '....ObbbbbbO..........',
      '.....ObbbbbbO.........',
      '....OOObbbbbbOOO......',
      '...ObbbbbbbbbbbbbO....',
      '..ObbacccccccabbbbO...',
      '..ObbcccccccccccbbbO..',
      '..ObbacccccccccabbbbO.',
      '..ObbbbbbbbbbbbbbbbbaO',
      '...OObbbbbbbbbbbbbOaaO',
      '.....OOOOOOOOOOOOOOOO.',
      '......................',
      '......................',
    ] }],
  grzyb: [null,
    { hx: 10, hy: 1, tx: 17, ty: 6, rows: [
      '....................',
      '.......OOOOOO.......',
      '....OOOaaaaaaOOO....',
      '...OaaawaaaaaaaaO...',
      '..OaawwaaaaawwaaaO..',
      '.OaaawaaaaaaawaaaaO.',
      '.OaaaaaaawaaaaaaaaO.',
      '.OOOOOOOOOOOOOOOOOO.',
      '.....ObbbbbbbbO.....',
      '.....ObebbbbebO.....',
      '.....ObbbhhbbbO.....',
      '....OObbbbbbbbOO....',
      '...ObOObccccbOObO...',
      '...OO.ObccccbO.OO...',
      '......ObccccbO......',
      '......ObbbbbbO......',
      '.....ObbOOOObbO.....',
      '.....OOO....OOO.....',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 1, tx: 19, ty: 6, rows: [
      '......................',
      '........OOOOOO........',
      '.....OOOaaaaaaOOO.....',
      '...OOaawwaaaaaawwaOO..',
      '..OaaaawwaaaaaawwaaaO.',
      '.OaaaaaaaaawwaaaaaaaaO',
      '.OawwaaaaaawwaaaaawwaO',
      '.OawwaaaaaaaaaaaaawwaO',
      '.OOOOOOOOOOOOOOOOOOOOO',
      '...O.ObbbbbbbbbbO.O...',
      '.....ObbebbbbebbO.....',
      '.....ObbbbhhbbbbO.....',
      '..OO.ObbbbbbbbbbO.OO..',
      '.ObbOObbccccccbbOObbO.',
      '.OObbbbccccccccbbbbOO.',
      '...OOObccccccccbOOO...',
      '.....ObccccccccbO.....',
      '.....ObbbbbbbbbbO.....',
      '....ObbbOOOOOObbbO....',
      '....OhhhO....OhhhO....',
      '....OOOO......OOOO....',
      '......................',
    ] }],
  zolw: [null,
    { hx: 4, hy: 6, tx: 18, ty: 12, rows: [
      '....................',
      '....................',
      '....................',
      '.........OOOOOO.....',
      '.......OOaaaaaaOO...',
      '..OOO.OaaOaaaaOaaO..',
      '.ObbbOOaaaOOOOaaaaO.',
      'ObebbbOaaOaaaaOaaaO.',
      'ObbbbbOaOaaaaaaOaaO.',
      'ObhhbbOaaOaaaaOaaaO.',
      '.ObbbOOOaaOOOOaaaOO.',
      '..OOObccccccccccccO.',
      '....ObbbbbbbbbbbbbaO',
      '....ObbO.ObbO.ObbOO.',
      '....OhhO.OhhO.OhhO..',
      '.....OO...OO...OO...',
      '....................',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 4, hy: 7, tx: 20, ty: 14, rows: [
      '......................',
      '............OO........',
      '...........OhhO.......',
      '.........OOOaaOOO.....',
      '.......OOaaaaaaaaOO...',
      '......OaaOaaaaaaOaaO..',
      '..OOO.OaaaOOOOOOaaaaO.',
      '.ObbbOOaaOaaaaaaOaaaO.',
      'ObebbbOaOaaaaaaaaOaaO.',
      'ObbbbbOaOaaaaaaaaOaaO.',
      'ObhhbbOaaOaaaaaaOaaaO.',
      'ObbbbbOOaaOOOOOOaaaOO.',
      '.ObbbOOOOOOOOOOOOOOOO.',
      '..OOObcccccccccccccccO',
      '....ObbbbbbbbbbbbbbbaO',
      '....ObbbO.ObbbO.ObbbO.',
      '....ObbbO.ObbbO.ObbbO.',
      '....OhhhO.OhhhO.OhhhO.',
      '.....OOO...OOO...OOO..',
      '......................',
      '......................',
      '......................',
    ] }],
  nietoperz: [null,
    { hx: 10, hy: 3, tx: 10, ty: 14, rows: [
      '....................',
      '....................',
      '.......O....O.......',
      '.O....OaOOOOaO....O.',
      'OaO...ObbbbbbO...OaO',
      'OaaO.ObbbbbbbbO.OaaO',
      'OaaaOObebbbbebOOaaaO',
      'OaaaaObbbhhbbbOaaaaO',
      'OaaaaObbbbbbbbOaaaaO',
      'OaaaaaObccccbOaaaaaO',
      'OaOaaaObccccbOaaaOaO',
      'OO.OaaObccccbOaaO.OO',
      '....OOObbbbbbOOO....',
      '.......ObbbbO.......',
      '.......OhOOhO.......',
      '........O..O........',
      '....................',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 4, tx: 11, ty: 18, rows: [
      '......................',
      '...O..............O...',
      '..OaO............OaO..',
      '..OaaO..OOOOOO..OaaO..',
      '..ObaaOObbbbbbOOaabO..',
      '...ObbbbbbbbbbbbbbO...',
      '...ObbebbbbbbbbebbO...',
      '...ObbbbbbhhbbbbbbO...',
      '...ObbbbbbbbbbbbbbO...',
      '..OOOObbbbbbbbbbOOOO..',
      '.OaaaaOObccccbOOaaaaO.',
      'OaaaaaaObccccbOaaaaaaO',
      'OaaaaaaObccccbOaaaaaaO',
      'OaaaaaaObccccbOaaaaaaO',
      'OaaaaaaObccccbOaaaaaaO',
      'OaaaaaaObbbbbbOaaaaaaO',
      'OaaOaaaObbbbbbOaaaOaaO',
      'OaO.OaaOObbbbOOaaO.OaO',
      'OO...OO.OhOOhO.OO...OO',
      '.........O..O.........',
      '......................',
      '......................',
    ] }],
  krab: [null,
    { hx: 10, hy: 6, tx: 10, ty: 14, rows: [
      '....................',
      '.OOO..........OOO...',
      'OaaaO........OaaaO..',
      'OaOaO........OaOaO..',
      'OaaO..........OaaO..',
      '.OaO...O..O...OaO...',
      '..OaO.OeOOeO.OaO....',
      '...OOObbbbbbOOO.....',
      '..ObbbbbbbbbbbbO....',
      '.ObbbbbbhhbbbbbbO...',
      'ObbdbbbbbbbbbbdbbO..',
      'ObcccccccccccccbbO..',
      '.OOOOOOOOOOOOOOOO...',
      '.O.O.O......O.O.O...',
      'O.O.O........O.O.O..',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 7, tx: 11, ty: 16, rows: [
      '......................',
      '.OOOO..........OOOO...',
      'OaaaaO........OaaaaO..',
      'OaaOaO........OaOaaO..',
      'OaaOO..........OOaaO..',
      'OaaO............OaaO..',
      '.OaaO...O..O...OaaO...',
      '..OaaO.OeOOeO.OaaO....',
      '...OOOObbbbbbOOOO.....',
      '..ObbbbbbbbbbbbbbO....',
      '.ObbbbbbbhhbbbbbbbO...',
      'ObbdbbdbbbbbbdbbdbbO..',
      'ObbbbbbbbbbbbbbbbbbO..',
      'ObcccccccccccccccbbO..',
      '.OOOOOOOOOOOOOOOOOOO..',
      '.O.O.O.O......O.O.O.O.',
      'O.O.O.O........O.O.O.O',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
    ] }],
  mis: [null,
    { hx: 10, hy: 4, tx: 17, ty: 15, rows: [
      '....................',
      '...OOO......OOO.....',
      '..ObaaO....OaabO....',
      '..ObbbOOOOOObbbO....',
      '...ObbbbbbbbbbO.....',
      '..ObbbebbbbebbbO....',
      '..ObbbbbccbbbbbO....',
      '..ObbbbchhcbbbbO....',
      '...ObbbbccbbbbO.....',
      '..OOObbbbbbbbOOO....',
      '.ObbbOccccccObbbO...',
      '.ObbbOccccccObbbO...',
      '.ObhhOccccccOhhbO...',
      '..OOOccccccccOOO....',
      '...ObbccccccbbO.....',
      '...ObbbbbbbbbbO.....',
      '..ObbbO....ObbbO....',
      '..OhhhO....OhhhO....',
      '...OOO......OOO.....',
      '....................',
    ] },
    { hx: 11, hy: 4, tx: 19, ty: 17, rows: [
      '......................',
      '...OOO........OOO.....',
      '..ObaaO......OaabO....',
      '..ObbbOOOOOOOObbbO....',
      '...ObbbbbbbbbbbbO.....',
      '..ObbbbebbbbbebbbO....',
      '..ObbbbbbccbbbbbbO....',
      '..ObbbbbchhcbbbbbO....',
      '..ObbbbbbccbbbbbbO....',
      '...OObbbbbbbbbbOO.....',
      '.OObbbbbbbbbbbbbbOO...',
      'ObbbOaaaaaaaaaaObbbO..',
      'ObbbOcccccccccOObbbO..',
      'ObbbOcccccccccccObbbO.',
      'OhhhOcccccccccccOhhhO.',
      '.OOOOcccccccccccOOOO..',
      '...ObbcccccccccbbO....',
      '...ObbbbbbbbbbbbbO....',
      '..ObbbbO.....ObbbbO...',
      '..OhhhhO.....OhhhhO...',
      '...OOOO.......OOOO....',
      '......................',
    ] }],
  duszek: [null,
    { hx: 10, hy: 2, tx: 17, ty: 10, rows: [
      '....................',
      '......OOOOOOO.......',
      '....OObbbbbbbOO.....',
      '...ObbbbbbbbbbbO....',
      '..ObbbbbbbbbbbbbO...',
      '..ObbebbbbbbebbbO...',
      '..ObbbbbbbbbbbbbO...',
      '..ObbbbbhhbbbbbbO...',
      '.OObbbbbbbbbbbbbOO..',
      'OaObbbbbbbbbbbbbOaO.',
      'OaaObbbbbbbbbbbOaaO.',
      '.OObbbbbbbbbbbbbOO..',
      '..ObbbbbbbbbbbbbbO..',
      '..ObbbbbbbbbbbbbbbO.',
      '...ObbbObbbbObbbbbbO',
      '....OOO.ObbO.OOObbO.',
      '.........OO.....OO..',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 3, tx: 19, ty: 12, rows: [
      '.....O.....O..........',
      '....OaO...OaO.........',
      '....OaaOOOaaO.........',
      '...OObbbbbbbOO........',
      '..ObbbbbbbbbbbO.......',
      '.ObbbbbbbbbbbbbO......',
      '.ObbbebbbbbbebbbO.....',
      '.ObbbbbbbbbbbbbbO.....',
      '.ObbbbbbhhbbbbbbO.....',
      'OObbbbbbbbbbbbbbbOO...',
      'OaOObbbbbbbbbbbbOOaO..',
      'OaaaObbbbbbbbbbOaaaO..',
      '.OaOObbbbbbbbbbOOaO...',
      '..O.ObbbbbbbbbbbO.....',
      '....ObbbbbbbbbbbbO....',
      '....ObbbbbbbbbbbbbO...',
      '.....ObbbObbbObbbbbO..',
      '......OOO.ObO.OOObbbO.',
      '...........O.....OObbO',
      '...................OO.',
      '......................',
      '......................',
    ] }],
  gwiazda: [null,
    { hx: 10, hy: 0, tx: 17, ty: 15, rows: [
      '.........OO.........',
      '........ObbO........',
      '........ObbO........',
      '.......ObbbbO.......',
      '.......ObbbbO.......',
      'OOOOOOObbbbbbOOOOOOO',
      '.ObbbbbbbbbbbbbbbbO.',
      '..ObbbebbbbbbebbbO..',
      '...ObbbbbhhbbbbbO...',
      '....ObbbbbbbbbbO....',
      '....ObbbbaabbbbO....',
      '...ObbbbbbbbbbbbO...',
      '...ObbbbOOOObbbbO...',
      '..ObbbbO....ObbbbO..',
      '..ObbbO......ObbbO..',
      '.ObbbO........ObbbO.',
      '.OOOO..........OOOO.',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 5, hy: 1, tx: 20, ty: 15, rows: [
      '......O...............',
      '.....ObO..............',
      '.....ObO..............',
      '....ObbbO.............',
      'OOOOObbbOOOOO.........',
      'ObbbbbbbbbbbbO........',
      '.ObbebbbbebbOaO.......',
      '..ObbbbhbbbOaaaO......',
      '...ObbbbbbOcaaaaO.....',
      '...ObbbbbbbOcaaaaO....',
      '..ObbbOOObbbOcaaaaO...',
      '..ObbO...ObbbOccaaaO..',
      '.ObO......ObbOOccaaaO.',
      '.OO........OO.OOccaaO.',
      '................OOccaO',
      '..................OOcO',
      '....................OO',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
    ] }],
  byk: [null,
    { hx: 10, hy: 3, tx: 17, ty: 14, rows: [
      '....................',
      '.hh............hh...',
      '..hO..........Oh....',
      '..hhO..OOOO..Ohh....',
      '...ObOObbbbOObO.....',
      '...ObbbbbbbbbbO.....',
      '..ObbebbbbbbebbO....',
      '..ObbbbbbbbbbbbO....',
      '..ObbccccccccbbO....',
      '...OccOccccOccO.....',
      '....OccccccccO......',
      '...OObbbbbbbbOO.....',
      '..ObbbbbbbbbbbbO....',
      '.ObbObccccccbObbO...',
      '.ObbObccccccbObbO.O.',
      '.OhhObbbbbbbbOhhOaO.',
      '..OOObbOOOObbOOO.O..',
      '....ObbO..ObbO......',
      '....OhhO..OhhO......',
      '....OOO....OOO......',
    ] },
    { hx: 7, hy: 4, tx: 20, ty: 7, rows: [
      '......................',
      '.hh.......hh..........',
      '.hhO.....Ohh..........',
      '..hhOOOOOhh...........',
      '..OaaaaaaaaaO.........',
      '.OaaObbbbbaaO.........',
      '.ObebbbbbebbaO........',
      '.ObbbbbbbbbbaaO.....OO',
      '.OccccccccbbaaOOOOOOaO',
      '..OccOccOcbbbbbbbbbbaO',
      '...OccccOObbbbbbbbbbO.',
      '...OObbbbbbbbbbbbbbbO.',
      '...ObbbbbbbbbbdbbbbbO.',
      '...ObbbbbbbbbbdbbbbbO.',
      '...ObccccccccccbbbbbO.',
      '...ObbObbbbbbbbbObbbO.',
      '...ObbO.OOOOOOO.ObbbO.',
      '...ObbO.........ObbbO.',
      '...OhhO.........OhhhO.',
      '....OO...........OOO..',
      '......................',
      '......................',
    ] }],
  osm: [null,
    { hx: 10, hy: 2, tx: 10, ty: 14, rows: [
      '....................',
      '......OOOOOOOO......',
      '....OObbbbbbbbOO....',
      '...ObbbbbbbbbbbbO...',
      '..ObbbbbbbbbbbbbbO..',
      '..ObbbebbbbbbebbbO..',
      '..ObbbbbbbbbbbbbbO..',
      '..ObbbbbbhhbbbbbbO..',
      '...ObbbbbbbbbbbbO...',
      '..aaaaaaaaaaaaaaaa..',
      '.aaaaaaaaaaaaaaaaaa.',
      '.ObObbObbObbObbObbO.',
      '.ObOObOObbOObOObObO.',
      'OObO.ObO.ObO.ObO.ObO',
      'OO..ObO..ObO..ObO.OO',
      '....OO...OO....OO...',
      '....................',
      '....................',
      '....................',
      '....................',
    ] },
    { hx: 11, hy: 1, tx: 11, ty: 16, rows: [
      '......O.O..O.O........',
      '.....OaOaOOaOaO.......',
      '.....OaaaaaaaaO.......',
      '....OObbbbbbbbOO......',
      '...ObbbbbbbbbbbbO.....',
      '..ObbbbbbbbbbbbbbO....',
      '..ObbbebbbbbbebbbO....',
      '..ObbbbbbbbbbbbbbO....',
      '..ObbbbbbhhbbbbbbO....',
      '...ObbbbbbbbbbbbO.....',
      '..aaaaaaaaaaaaaaaa....',
      '.aaaaaaaaaaaaaaaaaa...',
      'aaaaaaaaaaaaaaaaaaaa..',
      '.ObbObbObbObbObbObO...',
      '.ObOObOObbOObOObObO...',
      'OObO.ObO.ObO.ObO.ObO..',
      'ObO.ObO..ObO..ObO.ObO.',
      'OO..ObO..ObO...ObO.OO.',
      '....OO...ObO....OO....',
      '..........O...........',
      '......................',
      '......................',
    ] }],
  jez: [null,
    { hx: 10, hy: 2, tx: 17, ty: 12, rows: [
      '....................',
      '..........OO........',
      '.........OaaO.......',
      '........OaaaaO......',
      '...O..OOaaaaaaO.....',
      '..OdOOdaaaaaaaaOw...',
      '.OddddddOOOOOOOOww..',
      'OddbddbddbddbddbO...',
      'OdbbbbbbbbbbbbbbdO..',
      'ObbbccccccccccbbbO..',
      'ObbccccccccccccbbO..',
      'ObcceeecccceeeccbO..',
      'ObcccccccaacccccbO..',
      'ObbccccccccccccbbO..',
      '.ObbcccccccccccbO...',
      '..OObbbbbbbbbbOO....',
      '...OccO....OccO.....',
      '...OOO......OOO.....',
      '....................',
      '....................',
    ] }, null],
};

// Kolory nowych form ręcznie rysowanych Solków
const HAND_EVO_TPL = { oliwek: 'kot', torus: 'byk', pulpi: 'osm', kamyczak: 'jaszczurka', pomaranczka: 'ptak', sjestus: 'jez' };
const HAND_EVO_PAL = {
  oliwek: { O: '#245f27', b: '#5cb85c', d: '#469c46', c: '#c9efa0', a: '#8fd14f', h: '#ffe9a8', e: '#222222', w: '#ffffff' },
  torus: { O: '#7a2218', b: '#e0443a', d: '#bb352c', c: '#f5d3b3', a: '#ffa62e', h: '#ffd447', e: '#222222', w: '#ffffff' },
  pulpi: { O: '#176f6b', b: '#3cc7c0', d: '#2aa8a2', c: '#bff3ee', a: '#ff8fb1', h: '#ffffff', e: '#222222', w: '#ffffff' },
  kamyczak: { O: '#55514a', b: '#a8a397', d: '#8a867b', c: '#d8d3c6', a: '#6fa85a', h: '#ffd447', e: '#222222', w: '#ffffff' },
  pomaranczka: { O: '#a8560a', b: '#ff9a1f', d: '#e08214', c: '#ffe2ae', a: '#3f9a3f', h: '#ffd447', e: '#222222', w: '#ffffff' },
  sjestus: { O: '#4a2f1b', b: '#8a5a3a', d: '#6e4a2e', c: '#f5d9b3', a: '#5b7bd0', h: '#f5d9b3', e: '#222222', w: '#ffffff' },
};
