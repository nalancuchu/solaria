// =====================================================================
//  KAFELKI – jak wygląda każdy znak na mapie
//   .  ziemia/trawa      ,  kwiatki         =  ścieżka         "  wysoka trawa (dzikie Solki)
//   #  drzewo krainy     T  drzewko pomar.  Y  drzewo oliwne   A  głaz
//   &  ozdoba krainy     B  zamknięta trawa N n  wyjścia z mapy
//   R  dach domu  U dach Domu Uzdrowiciela  C dach sklepu  Z dach Areny  M dach labu
//   H  ściana     D  drzwi    L ściana labu   S tabliczka   F płotek   W fontanna
//   Wnętrza: o podłoga  O jasna podłoga  r dywan  X ściana  E wyjście  K półka
//            k lada/kuchnia  V telewizor  b łóżko  t stół  p roślinka  Q maszyna
// =====================================================================
const TILE = 32;
const VIEW_W = 15, VIEW_H = 11;
const SCREEN_W = VIEW_W * TILE, SCREEN_H = VIEW_H * TILE;

const THEMES = {
  gaj:      { ground: ['#86cf6e', '#6db35a'], path: ['#ead9a6', '#d6c08a'], tall: ['#5dbb55', '#3f9a3f'], tree: 'oliwka', deco: 'fontanna' },
  wiatraki: { ground: ['#b8cf6e', '#9fb45a'], path: ['#ead9a6', '#d6c08a'], tall: ['#9cb84e', '#7a9a3a'], tree: 'oliwka', deco: 'wiatrak' },
  plaza:    { ground: ['#f0dca0', '#e0c882'], path: ['#e2cfa8', '#cdb98d'], tall: ['#7cc56a', '#4f9a3f'], tree: 'palma', deco: 'woda' },
  grota:    { ground: ['#7a6a5a', '#665848'], path: ['#958570', '#7f705c'], tall: ['#5c4f42', '#3e332a'], tree: 'skala', deco: 'krysztal' },
  fiesta:   { ground: ['#e3b07a', '#cf9a63'], path: ['#f0d9b0', '#dcc18f'], tall: ['#8bbf5a', '#5f9a3a'], tree: 'pomarancza', deco: 'lampion' },
  azulejo:  { ground: ['#9fd3a0', '#86bd88'], path: ['#d6e6f5', '#3a7bd0'], tall: ['#5dbb55', '#3f9a3f'], tree: 'palma', deco: 'mozaika' },
  las:      { ground: ['#5f9a4a', '#4e8a3c'], path: ['#c9b48a', '#b09a70'], tall: ['#3f8a3a', '#24602a'], tree: 'las', deco: 'pien' },
  noc:      { ground: ['#4f6f7a', '#3f5f6a'], path: ['#8a8aa0', '#76768c'], tall: ['#3a5a5a', '#223c3c'], tree: 'noc', deco: 'latarnia' },
  zamek:    { ground: ['#8a8a7a', '#77776a'], path: ['#b0aa98', '#9a9482'], tall: ['#6a7a5a', '#46563a'], tree: 'las', deco: 'posag' },
  snieg:    { ground: ['#eef5fa', '#d5e3ee'], path: ['#c9d7e3', '#b3c4d3'], tall: ['#d0e6f0', '#9cc0d6'], tree: 'sosna', deco: 'balwan' },
};

let building = null;      // mapa, którą akurat rysujemy
let cur = null;           // mapa, na której jesteśmy
const tileOf = (m, x, y) => (x < 0 || y < 0 || y >= m.rows.length || x >= m.rows[0].length) ? m.edge : m.rows[y][x];
const at = (x, y) => tileOf(building || cur, x, y);
const TH = () => THEMES[(building || cur).theme || 'gaj'];
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function drawGround(g, x, y) {
  const t = TH();
  rect(g, 0, 0, 32, 32, t.ground[0]);
  for (let i = 0; i < 3; i++) {
    const bx = Math.floor(hash(x, y, i) * 26) + 2, by = Math.floor(hash(x, y, i + 9) * 24) + 4;
    rect(g, bx, by, 2, 4, t.ground[1]); rect(g, bx + 3, by + 1, 2, 3, t.ground[1]);
  }
}
function drawFlowers(g, x, y) {
  drawGround(g, x, y);
  const colors = ['#ff6b8b', '#ffd447', '#ffffff', '#c77dff'];
  for (let i = 0; i < 4; i++) {
    const fx = Math.floor(hash(x, y, i + 20) * 24) + 4, fy = Math.floor(hash(x, y, i + 30) * 24) + 4;
    const c = colors[Math.floor(hash(x, y, i + 40) * colors.length)];
    rect(g, fx - 2, fy, 6, 2, c); rect(g, fx, fy - 2, 2, 6, c); rect(g, fx, fy, 2, 2, '#f39c12');
  }
}
function drawPath(g, x, y) {
  const t = TH();
  rect(g, 0, 0, 32, 32, t.path[0]);
  if ((building || cur).theme === 'azulejo') {   // niebieskie kafelki
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j + x + y) % 2 === 0) {
      rect(g, i * 16 + 3, j * 16 + 3, 10, 10, t.path[1]); rect(g, i * 16 + 6, j * 16 + 6, 4, 4, '#ffffff');
    }
    return;
  }
  for (let i = 0; i < 4; i++) {
    const px = Math.floor(hash(x, y, i + 50) * 28) + 2, py = Math.floor(hash(x, y, i + 60) * 28) + 2;
    rect(g, px, py, 3, 2, t.path[1]);
  }
}
function drawTallGrass(g) {
  const t = TH();
  rect(g, 0, 0, 32, 32, t.tall[0]);
  g.fillStyle = t.tall[1];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    const bx = i * 8 + (row ? 4 : 0), by = row * 16 + 14;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 3, by - 12); g.lineTo(bx + 6, by); g.fill();
  }
}
function treeShadow(g) { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(16, 28, 12, 4, 0, 0, Math.PI * 2); g.fill(); }
const TREES = {
  pomarancza(g, x, y) {
    treeShadow(g); rect(g, 13, 18, 6, 11, '#7a4a25');
    circle(g, 16, 13, 13, '#2f8a3e'); circle(g, 12, 10, 8, '#3fa04c');
    [[9, 15], [20, 8], [22, 17], [14, 20], [16, 6]].forEach(([ox, oy], i) => { if (hash(x, y, i + 70) > 0.25) circle(g, ox, oy, 2.5, '#ff9a1f'); });
  },
  oliwka(g, x, y) {
    treeShadow(g); rect(g, 12, 17, 4, 12, '#6b4a2e'); rect(g, 16, 19, 4, 10, '#5a3d25');
    circle(g, 16, 12, 13, '#6f8a4a'); circle(g, 11, 10, 8, '#86a35c'); circle(g, 21, 9, 6, '#7d9955');
    [[9, 14], [19, 6], [22, 15], [14, 18]].forEach(([ox, oy], i) => { if (hash(x, y, i + 80) > 0.3) circle(g, ox, oy, 1.6, '#3b3b2a'); });
  },
  palma(g) {
    treeShadow(g); rect(g, 14, 10, 4, 19, '#a0703a'); rect(g, 14, 14, 4, 2, '#7a522a'); rect(g, 14, 20, 4, 2, '#7a522a');
    g.fillStyle = '#3a9a4a';
    [[-12, 4], [12, 4], [-9, -6], [9, -6], [0, -10]].forEach(([dx, dy]) => {
      g.beginPath(); g.moveTo(16, 10); g.quadraticCurveTo(16 + dx * 0.6, 4 + dy * 0.6, 16 + dx, 10 + dy); g.lineTo(16 + dx * 0.8, 12 + dy); g.fill();
    });
    circle(g, 15, 11, 2, '#7a522a'); circle(g, 18, 11, 2, '#7a522a');
  },
  skala(g, x, y) {
    rect(g, 0, 0, 32, 32, '#4a3e34');
    rect(g, 2, 2, 13, 12, '#5c4f42'); rect(g, 17, 4, 13, 11, '#5c4f42'); rect(g, 4, 17, 12, 12, '#5c4f42'); rect(g, 18, 18, 12, 11, '#5c4f42');
    if (hash(x, y) > 0.7) { rect(g, 20, 8, 3, 3, '#c58bff'); }
  },
  las(g) {
    treeShadow(g); rect(g, 13, 18, 6, 11, '#5a3a20');
    circle(g, 16, 13, 14, '#1f6a2e'); circle(g, 12, 9, 8, '#2f7f3a'); circle(g, 21, 12, 6, '#2a7535');
  },
  noc(g) {
    treeShadow(g); rect(g, 13, 18, 6, 11, '#3a2a30');
    circle(g, 16, 13, 13, '#2a4a5a'); circle(g, 12, 10, 8, '#35596a'); circle(g, 20, 8, 1.5, '#fff6a0');
  },
  sosna(g) {
    treeShadow(g); rect(g, 14, 22, 4, 8, '#5a3a20');
    g.fillStyle = '#2f6a4a';
    [[4, 24, 28], [7, 16, 25], [10, 9, 22]].forEach(([l, top, bot]) => { g.beginPath(); g.moveTo(16, top - 8); g.lineTo(32 - l, bot); g.lineTo(l, bot); g.fill(); });
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(16, 1); g.lineTo(20, 7); g.lineTo(12, 7); g.fill();
    rect(g, 8, 23, 5, 2, '#ffffff'); rect(g, 19, 16, 5, 2, '#ffffff');
  },
};
function drawThemeTree(g, x, y) { drawGround(g, x, y); TREES[TH().tree](g, x, y); }
function drawOrangeTree(g, x, y) { drawGround(g, x, y); TREES.pomarancza(g, x, y); }
function drawOliveTree(g, x, y) { drawGround(g, x, y); TREES.oliwka(g, x, y); }
function drawRock(g, x, y) {
  drawGround(g, x, y);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(16, 27, 13, 4, 0, 0, Math.PI * 2); g.fill();
  circle(g, 16, 17, 12, '#8d887c'); circle(g, 13, 14, 8, '#a8a397'); rect(g, 18, 18, 6, 2, '#6b675d');
}
const DECOS = {
  fontanna(g) { circle(g, 16, 18, 13, '#b9b2a3'); circle(g, 16, 18, 10, '#4fb3e8'); rect(g, 14, 6, 4, 12, '#b9b2a3'); circle(g, 16, 6, 4, '#8fd3ff'); },
  wiatrak(g) {
    rect(g, 10, 12, 12, 18, '#f7f2e4'); rect(g, 10, 12, 12, 2, '#bfb49a'); rect(g, 14, 22, 4, 8, '#8b4a22');
    g.fillStyle = '#d4643c'; g.beginPath(); g.moveTo(8, 13); g.lineTo(16, 5); g.lineTo(24, 13); g.fill();
    g.strokeStyle = '#7a4a25'; g.lineWidth = 2;
    [[0, -11], [11, 0], [0, 11], [-11, 0]].forEach(([dx, dy]) => { g.beginPath(); g.moveTo(16, 11); g.lineTo(16 + dx, 11 + dy); g.stroke(); });
  },
  woda(g) { rect(g, 1, 1, 30, 30, '#d8c48c'); rect(g, 3, 3, 26, 26, '#3a9ad9'); rect(g, 7, 9, 8, 2, '#8fd3ff'); rect(g, 17, 19, 8, 2, '#8fd3ff'); },
  krysztal(g) {
    g.fillStyle = '#a64fc4'; g.beginPath(); g.moveTo(16, 3); g.lineTo(23, 16); g.lineTo(16, 29); g.lineTo(9, 16); g.fill();
    g.fillStyle = '#d9a0f0'; g.beginPath(); g.moveTo(16, 3); g.lineTo(19, 16); g.lineTo(16, 29); g.fill();
    g.fillStyle = '#7fd6ff'; g.beginPath(); g.moveTo(25, 12); g.lineTo(29, 20); g.lineTo(25, 28); g.lineTo(21, 20); g.fill();
  },
  lampion(g) {
    rect(g, 15, 8, 2, 22, '#5a3216'); rect(g, 8, 6, 16, 2, '#5a3216');
    circle(g, 9, 12, 4, '#ff5a3a'); circle(g, 23, 12, 4, '#ffd447'); circle(g, 9, 12, 2, '#ffe9a0'); circle(g, 23, 12, 2, '#fff6c8');
  },
  mozaika(g) {
    rect(g, 3, 3, 26, 26, '#ffffff');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(g, 5 + i * 8, 5 + j * 8, 6, 6, (i + j) % 2 ? '#3a7bd0' : '#ffd447');
  },
  pien(g) { circle(g, 16, 20, 10, '#7a522a'); circle(g, 16, 18, 9, '#c4945a'); circle(g, 16, 18, 5, '#a8784a'); circle(g, 16, 18, 2, '#c4945a'); },
  latarnia(g) { rect(g, 14, 8, 4, 22, '#3a3a4a'); circle(g, 16, 8, 6, '#fff6a0'); circle(g, 16, 8, 3, '#ffffff'); },
  posag(g) { rect(g, 8, 24, 16, 6, '#8d887c'); rect(g, 12, 10, 8, 14, '#a8a397'); circle(g, 16, 8, 5, '#a8a397'); rect(g, 10, 14, 12, 3, '#a8a397'); },
  balwan(g) { circle(g, 16, 22, 8, '#ffffff'); circle(g, 16, 11, 6, '#ffffff'); rect(g, 13, 9, 2, 2, '#222'); rect(g, 18, 9, 2, 2, '#222'); rect(g, 15, 12, 4, 2, '#ff9a1f'); rect(g, 11, 2, 10, 4, '#3a3a4a'); },
};
function drawDeco(g, x, y) { drawGround(g, x, y); DECOS[TH().deco](g, x, y); }

function drawRoof(g, x, y, base, line, ridge) {
  rect(g, 0, 0, 32, 32, base);
  for (let yy = 6; yy < 32; yy += 8) rect(g, 0, yy, 32, 2, line);
  for (let yy = 0; yy < 32; yy += 8) for (let xx = (yy / 8 % 2) * 8; xx < 32; xx += 16) rect(g, xx, yy, 2, 6, line);
  const me = at(x, y);
  if (at(x, y - 1) !== me) rect(g, 0, 0, 32, 4, ridge);
  if (at(x - 1, y) !== me) rect(g, 0, 0, 3, 32, ridge);
  if (at(x + 1, y) !== me) rect(g, 29, 0, 3, 32, ridge);
}
function drawHealRoof(g, x, y) {
  drawRoof(g, x, y, '#e0574f', '#c4433c', '#9a2f2a');
  // biały znak serca na środku dachu
  const m = building || cur;
  let left = x; while (at(left - 1, y) === 'U') left--;
  let right = x; while (at(right + 1, y) === 'U') right++;
  const mid = (left + right) / 2;
  if (at(x, y - 1) !== 'U' && Math.abs(x - mid) < 0.6) { rect(g, 10, 10, 12, 4, '#ffffff'); rect(g, 14, 6, 4, 12, '#ffffff'); }
  if (at(x, y - 1) !== 'U' && Math.abs(x - mid) === 0.5) { rect(g, x < mid ? 26 : -6, 10, 12, 4, '#ffffff'); rect(g, x < mid ? 30 : -2, 6, 4, 12, '#ffffff'); }
}
function drawGymRoof(g, x, y) {
  const c = (building || cur).gymColor || '#b08a3a';
  drawRoof(g, x, y, c, 'rgba(0,0,0,.18)', 'rgba(0,0,0,.35)');
  if (at(x, y - 1) !== 'Z') rect(g, 0, 4, 32, 3, '#ffd447');
}
function wallEdges(g, x, y) {
  const isWall = c => 'HDL'.includes(c);
  if (!isWall(at(x - 1, y))) rect(g, 0, 0, 2, 32, '#bfb49a');
  if (!isWall(at(x + 1, y))) rect(g, 30, 0, 2, 32, '#bfb49a');
  rect(g, 0, 28, 32, 4, '#cfc3a6');
}
function drawHouseWall(g, x, y) {
  rect(g, 0, 0, 32, 32, '#f7f2e4');
  rect(g, 8, 6, 16, 14, '#8b5a2b'); rect(g, 10, 8, 12, 10, '#8fd3ff');
  rect(g, 15, 8, 2, 10, '#8b5a2b'); rect(g, 10, 12, 12, 2, '#8b5a2b');
  rect(g, 7, 20, 18, 4, '#a0522d');
  rect(g, 9, 18, 3, 2, '#ff6b8b'); rect(g, 15, 18, 3, 2, '#ffd447'); rect(g, 20, 18, 3, 2, '#ff6b8b');
  wallEdges(g, x, y);
}
function drawLabWall(g, x, y) {
  rect(g, 0, 0, 32, 32, '#eef3f7');
  rect(g, 3, 5, 26, 17, '#6a7f99'); rect(g, 5, 7, 22, 13, '#a9e0ff'); rect(g, 7, 9, 4, 4, '#d8f2ff');
  wallEdges(g, x, y);
}
function drawDoor(g, x, y) {
  const lab = at(x - 1, y) === 'L' || at(x + 1, y) === 'L';
  rect(g, 0, 0, 32, 32, lab ? '#eef3f7' : '#f7f2e4');
  wallEdges(g, x, y);
  rect(g, 7, 5, 18, 27, '#5a3216');
  rect(g, 9, 7, 14, 25, lab ? '#4f6d93' : '#8b4a22');
  rect(g, 11, 10, 10, 8, lab ? '#a9e0ff' : '#a65d2e');
  circle(g, 20, 22, 1.5, '#ffd447');
}
function drawFence(g, x, y) {
  drawGround(g, x, y);
  rect(g, 0, 12, 32, 4, '#b9834d'); rect(g, 0, 21, 32, 4, '#b9834d');
  rect(g, 4, 8, 6, 20, '#a5713f'); rect(g, 22, 8, 6, 20, '#a5713f');
}
function drawSign(g, x, y) {
  drawGround(g, x, y);
  rect(g, 14, 18, 4, 12, '#7a4a25');
  rect(g, 4, 5, 24, 15, '#7a4a25'); rect(g, 6, 7, 20, 11, '#c48a4e');
  rect(g, 9, 10, 14, 2, '#7a4a25'); rect(g, 9, 14, 10, 2, '#7a4a25');
}
function drawFountain(g, x, y) {
  rect(g, 0, 0, 32, 32, '#b9b2a3');
  const w = c => c === 'W';
  const l = w(at(x - 1, y)) ? 0 : 5, r = w(at(x + 1, y)) ? 32 : 27;
  const t = w(at(x, y - 1)) ? 0 : 5, b = w(at(x, y + 1)) ? 32 : 27;
  rect(g, l, t, r - l, b - t, '#4fb3e8');
}
// --- wnętrza ---
function drawFloor(g, x, y) {
  rect(g, 0, 0, 32, 32, '#d9a66b');
  for (let yy = 7; yy < 32; yy += 8) rect(g, 0, yy, 32, 1, '#c48f55');
  for (let row = 0; row < 4; row++) rect(g, Math.floor(hash(x, y, row) * 28) + 2, row * 8, 1, 7, '#c48f55');
}
function drawLightFloor(g) {
  const c = (building || cur).floorColor || ['#e9eef2', '#dde4ea'];
  rect(g, 0, 0, 32, 32, c[0]);
  rect(g, 0, 0, 16, 16, c[1]); rect(g, 16, 16, 16, 16, c[1]);
}
function drawRug(g, x, y) {
  rect(g, 0, 0, 32, 32, '#c94a3a');
  if (at(x, y - 1) !== 'r') rect(g, 0, 0, 32, 3, '#f3c560');
  if (at(x, y + 1) !== 'r') rect(g, 0, 29, 32, 3, '#f3c560');
  if (at(x - 1, y) !== 'r') rect(g, 0, 0, 3, 32, '#f3c560');
  if (at(x + 1, y) !== 'r') rect(g, 29, 0, 3, 32, '#f3c560');
  rect(g, 14, 14, 4, 4, '#f3c560');
}
function drawInnerWall(g, x, y) {
  rect(g, 0, 0, 32, 32, '#e8d2a8');
  rect(g, 0, 0, 32, 3, '#d4b98a');
  if (at(x, y + 1) !== 'X' && at(x, y + 1) !== 'E') rect(g, 0, 24, 32, 8, '#a87a4a');
}
function floorUnder(g, x, y) { (DRAW[(building || cur).floor] || drawFloor)(g, x, y); }
function drawShelf(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 2, 0, 28, 30, '#7a4a25'); rect(g, 2, 28, 28, 2, '#5a3216');
  for (const sy of [3, 15]) {
    rect(g, 4, sy + 10, 24, 2, '#5a3216');
    for (let i = 0; i < 6; i++) {
      const c = ['#e0443a', '#3a5bd0', '#3aa35b', '#ffd447', '#8e5bd0', '#ff9a1f'][Math.floor(hash(x, y, i + sy) * 6)];
      const dip = Math.floor(hash(x, y, i + 3 + sy) * 3);
      rect(g, 5 + i * 4, sy + 1 + dip, 3, 9 - dip, c);
    }
  }
}
function drawCounter(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 0, 2, 32, 26, '#8d6e63'); rect(g, 0, 2, 32, 8, '#cfd8dc');
  rect(g, 4, 14, 10, 10, '#795548'); rect(g, 18, 14, 10, 10, '#795548');
  rect(g, 12, 18, 2, 2, '#ffd447'); rect(g, 26, 18, 2, 2, '#ffd447');
}
function drawHealMachine(g, x, y) {   // maszyna lecząca na ladzie (sześć gniazd na Solkule)
  drawCounter(g, x, y);
  rect(g, 3, 0, 26, 14, '#ff8fb1'); rect(g, 5, 2, 22, 10, '#fff0f4');
  for (let i = 0; i < 6; i++) circle(g, 9 + (i % 3) * 7, 5 + Math.floor(i / 3) * 5, 2, '#e8c0cc');
}
function drawMat(g, x, y) {   // miejsce, w którym staje się przed pielęgniarką
  drawLightFloor(g, x, y);
  rect(g, 3, 4, 26, 24, '#ff8fb1'); rect(g, 5, 6, 22, 20, '#ffc2d4');
  rect(g, 14, 9, 4, 14, '#ffffff'); rect(g, 9, 14, 14, 4, '#ffffff');
}
function drawTV(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 4, 18, 24, 10, '#6d4c41');
  rect(g, 6, 4, 20, 15, '#222'); rect(g, 8, 6, 16, 11, '#3a6ea5'); rect(g, 10, 8, 5, 3, '#8fd3ff');
}
function drawBed(g, x, y) {
  floorUnder(g, x, y);
  const top = at(x, y - 1) !== 'b', bot = at(x, y + 1) !== 'b', left = at(x - 1, y) !== 'b', right = at(x + 1, y) !== 'b';
  const x0 = left ? 2 : 0, x1 = right ? 30 : 32, y0 = top ? 2 : 0, y1 = bot ? 30 : 32;
  rect(g, x0, y0, x1 - x0, y1 - y0, '#8b5a2b');
  rect(g, x0 + (left ? 2 : 0), y0 + (top ? 2 : 0), x1 - x0 - (left ? 2 : 0) - (right ? 2 : 0), y1 - y0 - (top ? 2 : 0) - (bot ? 2 : 0), '#ff9a6b');
  if (top) rect(g, x0 + (left ? 4 : 0), 6, x1 - x0 - (left ? 4 : 0) - (right ? 4 : 0), 10, '#ffffff');
}
function drawTable(g, x, y) {
  floorUnder(g, x, y);
  const left = at(x - 1, y) !== 't', right = at(x + 1, y) !== 't', top = at(x, y - 1) !== 't', bot = at(x, y + 1) !== 't';
  const x0 = left ? 3 : 0, x1 = right ? 29 : 32, y0 = top ? 6 : 0, y1 = bot ? 26 : 32;
  rect(g, x0, y0, x1 - x0, y1 - y0, '#8b4a22');
  rect(g, x0 + (left ? 1 : 0), y0 + (top ? 1 : 0), x1 - x0 - (left ? 1 : 0) - (right ? 1 : 0), y1 - y0 - (bot ? 5 : 0) - (top ? 1 : 0), '#b5652f');
}
function drawPlant(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 10, 18, 12, 11, '#c0501f'); rect(g, 9, 17, 14, 3, '#d9682f');
  circle(g, 16, 12, 8, '#2f8a3e'); circle(g, 11, 9, 5, '#3fa04c'); circle(g, 21, 10, 5, '#3fa04c');
}
function drawMachine(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 2, 2, 28, 28, '#78909c'); rect(g, 4, 4, 24, 12, '#263238'); rect(g, 6, 6, 20, 8, '#1de9b6');
  rect(g, 6, 20, 4, 4, '#ff5252'); rect(g, 13, 20, 4, 4, '#ffd447'); rect(g, 20, 20, 4, 4, '#69f0ae');
}
function drawExit(g, x, y) {
  floorUnder(g, x, y);
  rect(g, 3, 4, 26, 22, '#6a9a4a'); rect(g, 5, 6, 22, 18, '#7fb35a');
  g.fillStyle = '#f5ead0'; g.beginPath(); g.moveTo(10, 12); g.lineTo(22, 12); g.lineTo(16, 20); g.fill();
}

const DRAW = {
  '.': drawGround, ',': drawFlowers, '=': drawPath, '"': drawTallGrass, 'B': drawTallGrass,
  '#': drawThemeTree, 'T': drawOrangeTree, 'Y': drawOliveTree, 'A': drawRock, '&': drawDeco,
  'N': drawPath, 'n': drawPath,
  'H': drawHouseWall, 'D': drawDoor, 'L': drawLabWall, 'F': drawFence, 'S': drawSign, 'W': drawFountain,
  'R': (g, x, y) => drawRoof(g, x, y, '#d4643c', '#b04e2c', '#8f3a1e'),
  'M': (g, x, y) => drawRoof(g, x, y, '#5b7fb0', '#4a6a98', '#3a557c'),
  'C': (g, x, y) => drawRoof(g, x, y, '#3aa3b0', '#2a8a96', '#1f6a74'),
  'U': drawHealRoof, 'Z': drawGymRoof,
  'o': drawFloor, 'O': drawLightFloor, 'r': drawRug, 'X': drawInnerWall, 'K': drawShelf,
  'k': drawCounter, 'V': drawTV, 'b': drawBed, 't': drawTable, 'p': drawPlant,
  'Q': drawMachine, 'E': drawExit, 'q': drawHealMachine, 'm': drawMat,
};
function drawBush(g, x, y) {   // krzak jagodowy (owoce dorysowuje się osobno)
  drawGround(g, x, y);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(16, 27, 12, 4, 0, 0, Math.PI * 2); g.fill();
  circle(g, 16, 16, 12, '#2f7a32'); circle(g, 11, 13, 7, '#3f9a3f'); circle(g, 21, 15, 7, '#3f9a3f'); circle(g, 15, 19, 7, '#4aa84a');
}
DRAW.j = drawBush;
// woda: stawy, jeziora i morze (Solki wodne łowi się wędką)
function drawWater(g, x, y) {
  const w = (dx, dy) => at(x + dx, y + dy) === '~';
  drawGround(g, x, y);
  const l = w(-1, 0) ? 0 : 4, r = w(1, 0) ? 32 : 28, t = w(0, -1) ? 0 : 4, b = w(0, 1) ? 32 : 28;
  rect(g, l, t, r - l, b - t, '#3a9ad9');
  if (!w(0, -1)) rect(g, l, t, r - l, 3, '#2a7ab8');
  rect(g, Math.max(l, 6), Math.max(t, 6) + 8, 9, 2, '#8fd3ff'); rect(g, 17, Math.min(b, 26) - 6, 8, 2, '#8fd3ff');
}
DRAW['~'] = drawWater;
const SOLID = new Set(['~', 'j', '#', 'T', 'Y', 'A', '&', 'H', 'R', 'U', 'C', 'Z', 'M', 'D', 'L', 'F', 'W', 'S', 'B',
                       'X', 'K', 'k', 'V', 'b', 't', 'p', 'Q', 'E', 'q']);

// Mapa jest rysowana raz, przy pierwszym wejściu
function mapCanvas(m) {
  if (m.canvas) return m.canvas;
  m.canvas = document.createElement('canvas');
  m.canvas.width = m.w * TILE; m.canvas.height = m.h * TILE;
  const g = m.canvas.getContext('2d');
  building = m;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    g.save(); g.translate(x * TILE, y * TILE);
    (DRAW[tileOf(m, x, y)] || drawGround)(g, x, y);
    g.restore();
  }
  building = null;
  return m.canvas;
}
