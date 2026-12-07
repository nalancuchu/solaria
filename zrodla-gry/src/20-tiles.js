// =====================================================================
//  KAFELKI – jak wygląda każdy znak na mapie
//   .  ziemia/trawa      ,  kwiatki         =  ścieżka         "  wysoka trawa (dzikie Solki)
//   #  drzewo krainy     T  drzewko pomar.  Y  drzewo oliwne   A  głaz
//   &  ozdoba krainy     B  zamknięta trawa N n  wyjścia z mapy
//   R  dach domu  U dach Domu Uzdrowiciela  C dach sklepu  Z dach Areny  M dach labu
//   H  ściana     D  drzwi    L ściana labu   S tabliczka   F płotek   W fontanna
//   Wnętrza: o podłoga  O jasna podłoga  r dywan  X ściana  E wyjście  K półka
//            k lada/kuchnia  V telewizor  b łóżko  t stół  p roślinka  Q maszyna
//            Areny: G g ozdoby żywiołu  P basen/lawa/przepaść  + mostek  c kabel  (podłoga O w barwach żywiołu)
//   %  duży wiatrak (2×2 pola)
//   Teren:  v ^ < >  murek (zeskok tylko w tę stronę)   :  głęboki piasek   I  lód   l  pusty pień (tunel)
// =====================================================================
const TILE = 32;
const VIEW_W = 15, VIEW_H = 11;
const SCREEN_W = VIEW_W * TILE, SCREEN_H = VIEW_H * TILE;


let building = null;      // mapa, którą akurat rysujemy
let cur = null;           // mapa, na której jesteśmy
const tileOf = (m, x, y) => (x < 0 || y < 0 || y >= m.rows.length || x >= m.rows[0].length) ? m.edge : m.rows[y][x];
const at = (x, y) => tileOf(building || cur, x, y);
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// --- kawałki z atlasu grafiki (16-otoczenie.js) ---
function spr(g, name, x = 0, y = 0) {
  const p = OT.place[name]; if (!p) return false;
  g.drawImage(OT.img, p[0], p[1], p[2], p[3], x + p[4], y + p[5], p[2], p[3]);
  return true;
}
const themeOf = m => (m.theme && OT.themes[m.theme]) ? m.theme : 'gaj';
const isPathCh = c => c === '=' || c === 'N' || c === 'n';
const ROOF_CH = 'RUCMZ', WALL_CH = 'HDL';
const inMap = (m, x, y) => x >= 0 && y >= 0 && y < m.rows.length && x < m.rows[0].length;
// maska sąsiadów (n=1, e=2, s=4, w=8); poza mapą: `outside`
function maskOf(m, x, y, same, outside = false) {
  let k = 0;
  [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => {
    const ok = inMap(m, x + dx, y + dy) ? same(tileOf(m, x + dx, y + dy)) : outside;
    if (ok) k |= 1 << i;
  });
  return k;
}
function innerCorners(g, m, x, y, same, prefix, outside) {
  const c = (dx, dy) => inMap(m, x + dx, y + dy) ? same(tileOf(m, x + dx, y + dy)) : outside;
  if (c(0, -1) && c(-1, 0) && !c(-1, -1)) spr(g, prefix + 'nw');
  if (c(0, -1) && c(1, 0) && !c(1, -1)) spr(g, prefix + 'ne');
  if (c(0, 1) && c(-1, 0) && !c(-1, 1)) spr(g, prefix + 'sw');
  if (c(0, 1) && c(1, 0) && !c(1, 1)) spr(g, prefix + 'se');
}
function drawGround(g, x, y) {
  const t = themeOf(building), h = hash(x, y, 3);
  spr(g, `g_${t}_${h < 0.55 ? 0 : h < 0.7 ? 1 : h < 0.85 ? 2 : 3}`);
}
function drawLightFloor(g) {
  const c = building.floorColor || ['#e9eef2', '#dde4ea'];
  rect(g, 0, 0, 32, 32, c[0]); rect(g, 0, 0, 16, 16, c[1]); rect(g, 16, 16, 16, 16, c[1]);
}
function floorUnder(g, x, y) {
  if (building.gymDeco) gymFloor(g, x, y);
  else if (building.floor === 'O') drawLightFloor(g); else spr(g, `fw_${(x + y) % 2}`);
}
// --- Areny: podłoga, baseny/lawa/przepaście, mostki i kable w barwach żywiołu Mistrza ---
const gymKind = m => GYM_DECO[m.gymDeco][0];
function gymFloor(g, x, y) {
  const h = hash(x, y, 11);
  spr(g, `gf_${gymKind(building)}_${h < 0.72 ? 0 : h < 0.93 ? 1 : 2}`);
}
const isHazard = ch => ch === 'P' || ch === '+';
function drawCable(g, m, x, y) {
  gymFloor(g, x, y);
  const link = ch => ch === 'c' || ch === 'G' || ch === 'g';
  const col = '#3a3a44', glow = '#ffd84a';
  [[0, -1, 14, 0, 4, 16], [1, 0, 16, 14, 16, 4], [0, 1, 14, 16, 4, 16], [-1, 0, 0, 14, 16, 4]].forEach(([dx, dy, rx, ry, rw, rh]) => {
    if (!link(tileOf(m, x + dx, y + dy))) return;
    rect(g, rx, ry, rw, rh, col); rect(g, rx + (rw === 4 ? 1 : 0), ry + (rh === 4 ? 1 : 0), rw === 4 ? 2 : rw, rh === 4 ? 2 : rh, glow);
  });
  rect(g, 12, 12, 8, 8, col); rect(g, 14, 14, 4, 4, glow);
}
const bitsWE = (m, x, y, same) => (same(tileOf(m, x - 1, y)) ? 1 : 0) | (same(tileOf(m, x + 1, y)) ? 2 : 0);
function roofAbove(m, x, y) {   // jaki dach jest nad tą ścianą (od niego zależą okna i drzwi)
  for (let yy = y - 1; yy >= 0; yy--) { const c = tileOf(m, x, yy); if (ROOF_CH.includes(c)) return c; if (!WALL_CH.includes(c)) break; }
  return 'R';
}
// pierwsza warstwa: to, co leży płasko
function drawBase(g, m, x, y) {
  const c = tileOf(m, x, y), t = themeOf(m);
  switch (c) {
    case ',': drawGround(g, x, y); spr(g, `fl_${t}_${hash(x, y, 7) < 0.5 ? 0 : 1}`); return;
    case '=': case 'N': case 'n':
      spr(g, `p_${t}_${maskOf(m, x, y, isPathCh, true)}`); innerCorners(g, m, x, y, isPathCh, `pc_${t}_`, true); return;
    case '~': {
      const w = ch => ch === '~';
      spr(g, `w_${t}_${maskOf(m, x, y, w, true)}`); innerCorners(g, m, x, y, w, `wc_${t}_`, true); return;
    }
    case '"': case 'B': spr(g, `tall_${t}`); return;
    case 'v': case '^': case '<': case '>': spr(g, `ledge_${t}_${LEDGE_SPR[c]}`); return;
    case ':': spr(g, `sand_${t}`); return;
    case 'I': spr(g, 'ice'); return;
    case '#': if (OT.themes[t].tree === 'skala') { spr(g, `rockwall_${hash(x, y, 5) < 0.15 ? 1 : 0}`); return; } break;
    case 'R': case 'U': case 'C': case 'M': case 'Z': {
      drawGround(g, x, y);
      const k = maskOf(m, x, y, ch => ch === c, false);
      if (c !== 'Z' || !spr(g, `roof_Z${(m.gymColor || '#b08a3a').slice(1).toLowerCase()}_${k}`)) spr(g, `roof_${c === 'Z' ? 'R' : c}_${k}`);
      return;
    }
    case 'H': case 'L': case 'D': {
      drawGround(g, x, y);
      const lab = c === 'L' || (c === 'D' && (tileOf(m, x - 1, y) === 'L' || tileOf(m, x + 1, y) === 'L'));
      spr(g, `wall_${lab ? 1 : 0}_${bitsWE(m, x, y, ch => WALL_CH.includes(ch))}`);
      const roof = roofAbove(m, x, y);
      if (c === 'D') spr(g, `door_${lab ? 'M' : roof}`);
      else spr(g, `win_${lab ? 'M' : 'R'}`);
      return;
    }
    case 'F': drawGround(g, x, y); spr(g, `fence_${bitsWE(m, x, y, ch => ch === 'F')}`); return;
    case 'o': spr(g, `fw_${(x + y) % 2}`); return;
    case 'O': if (m.gymDeco) gymFloor(g, x, y); else drawLightFloor(g); return;
    case 'P': spr(g, `gp_${gymKind(m)}_${maskOf(m, x, y, isHazard, false)}`); return;
    case '+': spr(g, `gb_${gymKind(m)}_${isHazard(tileOf(m, x, y - 1)) && isHazard(tileOf(m, x, y + 1)) ? 'h' : 'v'}`); return;
    case 'c': drawCable(g, m, x, y); return;
    case 'X': spr(g, `iw_${tileOf(m, x, y + 1) !== 'X' && tileOf(m, x, y + 1) !== 'E' ? 1 : 0}`); return;
    case 'r': floorUnder(g, x, y); spr(g, `rug_${maskOf(m, x, y, ch => ch === 'r')}`); return;
    case 't': floorUnder(g, x, y); spr(g, `table_${maskOf(m, x, y, ch => ch === 't')}`); return;
    case 'b': floorUnder(g, x, y); spr(g, `bed_${maskOf(m, x, y, ch => ch === 'b')}`); return;
    case 'k': case 'q': floorUnder(g, x, y); spr(g, `ctr_${bitsWE(m, x, y, ch => ch === 'k' || ch === 'q')}`); if (c === 'q') spr(g, 'healm'); return;
    case 'K': floorUnder(g, x, y); spr(g, `shelf_${Math.floor(hash(x, y, 2) * 3)}`); return;
    case 'V': floorUnder(g, x, y); spr(g, 'tv'); return;
    case 'p': floorUnder(g, x, y); spr(g, 'plant'); return;
    case 'Q': floorUnder(g, x, y); spr(g, 'machine'); return;
    case 'E': floorUnder(g, x, y); spr(g, 'exit'); return;
    case 'm': floorUnder(g, x, y); spr(g, 'mat'); return;
    case 'G': case 'g': floorUnder(g, x, y); return;
  }
  drawGround(g, x, y);
}
// druga warstwa: to, co stoi (drzewa wystają w górę nad sąsiedni kafelek)
function drawUpper(g, m, x, y) {
  const c = tileOf(m, x, y), th = OT.themes[themeOf(m)];
  if (m.wallMap === x + ',' + y) return drawWallMap(g);
  switch (c) {
    case '#': if (th.tree !== 'skala') spr(g, `tree_${th.tree}`); return;
    case 'T': spr(g, 'tree_pomarancza'); return;
    case 'Y': spr(g, 'tree_oliwka'); return;
    case 'A': spr(g, 'rock'); return;
    case '&': spr(g, `deco_${th.deco}`); return;
    case '%': if (tileOf(m, x - 1, y) !== '%' && tileOf(m, x, y + 1) !== '%') spr(g, 'mill_big'); return;   // lewy dolny róg wiatraka 2×2
    case 'j': spr(g, 'bush'); return;
    case 'l': spr(g, 'hollow'); return;
    case 'S': spr(g, 'signpost'); return;
    case 'G': case 'g': spr(g, `gd_${gymKind(m)}_${c === 'g' ? 1 : 0}`); return;   // ozdoba areny
    case 'W': if (tileOf(m, x - 1, y) !== 'W' && tileOf(m, x, y - 1) !== 'W') spr(g, 'fountain'); return;
    case 'U': case 'C': {   // znak na dole dachu, pośrodku budynku
      if (tileOf(m, x, y + 1) === c || tileOf(m, x - 1, y) === c) return;
      let r = x; while (tileOf(m, r + 1, y) === c) r++;
      spr(g, `emb_${c}`, ((r - x + 1) * TILE) / 2 - 10, 10);
      return;
    }
  }
}
const LEDGE_SPR = { v: 'd', '^': 'u', '<': 'l', '>': 'r' };
const LEDGE_DIR = { v: 'down', '^': 'up', '<': 'left', '>': 'right' };
const SOLID = new Set(['%', 'v', '^', '<', '>', 'l', '~', 'j', '#', 'T', 'Y', 'A', '&', 'H', 'R', 'U', 'C', 'Z', 'M', 'D', 'L', 'F', 'W', 'S', 'B',
                       'X', 'K', 'k', 'V', 'b', 't', 'p', 'Q', 'E', 'q', 'G', 'g', 'P']);

// Mapa jest rysowana raz, przy pierwszym wejściu
function mapCanvas(m) {
  if (m.canvas) return m.canvas;
  m.canvas = document.createElement('canvas');
  m.canvas.width = m.w * TILE; m.canvas.height = m.h * TILE;
  const g = m.canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  building = m;
  for (const layer of [drawBase, drawUpper])
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      g.save(); g.translate(x * TILE, y * TILE);
      layer(g, m, x, y);
      g.restore();
    }
  building = null;
  return m.canvas;
}
