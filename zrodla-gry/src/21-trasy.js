// =====================================================================
//  TRASY Z KLOCKÓW
//  Każda trasa to stos fragmentów 20 × n pól (SEC), od wejścia (dół) do wyjścia (góra).
//  Fragmenty łączą się w kolumnach 8–11 (ścieżka w kolumnach 9–10).
//  Potem cała trasa jest obracana w stronę, w którą się nią idzie (N, S, E, W).
//  Znaki jak w 20-tiles.js, a do tego:
//   v  murek: można z niego tylko zeskoczyć w dół, czyli z powrotem w stronę wejścia
//   :  głęboki piasek (nie da się biec)     I  lód (ślizg aż do przeszkody)
//   *  podmuch wiatru na ziemi  +  podmuch na ścieżce (kierunek: wind)     0  głaz do przepchnięcia
//   1 2 3 4  trener patrzący w prawo / lewo / w dół / w górę
//   $  przedmiot    @  postać z fabuły    S  tabliczka    D  drzwi domu (tylko na trasach na północ)
// =====================================================================
const SEC = {
  start: { rows: [
    '#........==........#',
    '#.,......==......,.#',
    '#....S...==....&...#',
    '#........==........#',
    '#..&.....==.....,..#',
    '#........==........#'] },
  // pas wysokiej trawy w poprzek drogi: nie da się go obejść
  trawa: { rows: [
    '#........==........#',
    '#..,.....==.....,..#',
    '#..####..==..####..#',
    '#""""""""""""""""""#',
    '#""""""""""""""""""#',
    '#""""""""""""""""""#',
    '#..####..==..####..#',
    '#....$...==....j...#',
    '#........==........#'] },
  zakret: { rows: [
    '#........==........#',
    '#....""..==..""""..#',
    '#....""..==..""""..#',
    '#..=======...""""..#',
    '#..==.2.....""""...#',
    '#..==..............#',
    '#..==...####.......#',
    '#..==...####...,...#',
    '#..=======.........#',
    '#.....$..==...""".j#',
    '#........==..."""..#',
    '#........==........#'] },
  // murek: z powrotem można zeskoczyć, a naprzód trzeba obejść przez wysoką trawę
  murki: { rows: [
    '#........==........#',
    '#..,.....=======...#',
    '#..............==..#',
    '#.....1......."""""#',
    '#............."""""#',
    '#vvvvvvvvvvvvv"""""#',
    '#............."""""#',
    '#..,.....=======...#',
    '#.......$==........#',
    '#..j.....==........#',
    '#........==........#'] },
  staw: { rows: [
    '#........==........#',
    '#.....=====........#',
    '#.....==..~~~~~~...#',
    '#.....==..~~~~~~...#',
    '#.,...==..~~~~~~.$.#',
    '#.....==..~~~~~~...#',
    '#.....==...........#',
    '#..j..=====........#',
    '#........==........#'] },
  aleja: { rows: [
    '#........==........#',
    '#..,.....==.....,..#',
    '#...##...==..2.##..#',
    '#...##...==....##..#',
    '#..""""..==..""""..#',
    '#..""""..==..""""..#',
    '#...##.1.==....##..#',
    '#...##...==....##..#',
    '#........==..$.....#',
    '#........==........#'] },
  polana: { rows: [
    '#........==........#',
    '#.""""...==..."""".#',
    '#.""""..1==...""""$#',
    '#.""""...==..."""".#',
    '#........==........#',
    '#..,.....==2.......#',
    '#.""""...==..."""".#',
    '#.""""...==...""""j#',
    '#........==........#'] },
  // przystanek z dwiema postaciami z fabuły
  postoj: { rows: [
    '#........==........#',
    '#..,.....==........#',
    '#.....@..==..@.....#',
    '#........==........#',
    '#..""""..==..""""..#',
    '#..""""..==..""""..#',
    '#........==....$...#',
    '#........==........#'] },
  // Most Pięciu Kafelków: pięciu trenerów pod rząd
  most: { base: '=', must: true, rows: [
    '#........==........#',
    '#~~~~~~~====~~~~~~~#',
    '#~~~~~~~1===~~~~~~~#',
    '#~~~~~~~====~~~~~~~#',
    '#~~~~~~~===2~~~~~~~#',
    '#~~~~~~~====~~~~~~~#',
    '#~~~~~~~1===~~~~~~~#',
    '#~~~~~~~====~~~~~~~#',
    '#~~~~~~~===2~~~~~~~#',
    '#~~~~~~~====~~~~~~~#',
    '#~~~~~~~1===~~~~~~~#',
    '#~~~~~~~====~~~~~~~#',
    '#........==........#'] },
  dom: { mirror: false, rows: [
    '#........==........#',
    '#..RRRR..==........#',
    '#..RRRR..==..,.....#',
    '#..HDHH..==........#',
    '#...======.........#',
    '#........==...&....#',
    '#..j.....==........#',
    '#........==........#'] },
  // podmuchy wiatru przy wiatrakach spychają w bok
  wiatr: { wind: 'left', rows: [
    '#........==........#',
    '#..&.....==.....&..#',
    '#........==........#',
    '#********++********#',
    '#""""""""==""""""""#',
    '#""""""""==""""""""#',
    '#********++********#',
    '#........==....$...#',
    '#..&.....==.....&..#',
    '#........==........#'] },
  // wydmy: głęboki piasek i zjazdy; naprzód tylko przez trawę w przerwie
  wydmy: { rows: [
    '#........==........#',
    '#..:::::.==.::::...#',
    '#.::::::::::::::::.#',
    '#.:::::"""":::::::.#',
    '#vvvvvv""""vvvvvvvv#',
    '#......""""........#',
    '#......""""..2.....#',
    '#..$...::::........#',
    '#.......:==:.......#',
    '#........==........#',
    '#........==........#'] },
  // lodowa ślizgawka: 9 ruchów w każdą stronę (sprawdzone)
  lod: { rows: [
    '#........==........#',
    '#IIIIIIA.AAAIIIIIII#',
    '#IIIIIIIIIIIIIIIIII#',
    '#IIIIIIIIIIIIAIIIII#',
    '#IIIIIIIIIIIIIIIIII#',
    '#IIIIIIIIIIIAIIIIII#',
    '#IIIIIIIIIIIIIIIIII#',
    '#IIIIIAIIIIIIIIIIIA#',
    '#IIIIAIAAIIIIIAIIII#',
    '#IIIIIIAAIIIIIIIIII#',
    '#........==........#'] },
  // głaz w przejściu: trzeba go zepchnąć w bok
  glazy: { rows: [
    '#........==........#',
    '#..................#',
    '#AAAAAAAA.AAAAAAAAA#',
    '#........0.........#',
    '#..................#',
    '#....."""""""".....#',
    '#.....""""""""..$..#',
    '#..................#',
    '#........==........#'] },
  // głaz w wąskim korytarzu: pchnij go dwa razy
  glazy2: { rows: [
    '#........==........#',
    '#..................#',
    '#AAAAAAAAA.AAAAAAAA#',
    '#AAAAAAAAA0AAAAAAAA#',
    '#..................#',
    '#.0..""""""""..0...#',
    '#..................#',
    '#AAAAAAA.AAAAAAAAAA#',
    '#.......0..........#',
    '#..................#',
    '#........==........#'] },
};
const MIRROR_CH = { 1: '2', 2: '1', '<': '>', '>': '<' };
const OPP_DIR = { up: 'down', down: 'up', left: 'right', right: 'left' };

// Klasy trenerów pasujące do krainy: [nazwa, zaczepka, po przegranej]
const THEME_CLASSES = {
  plaza: [['Rybak', ['Złowiłem dziś wielkiego Solka!', 'Teraz złowię zwycięstwo!'], ['Uciekło mi jak ryba z haczyka...']],
          ['Pływaczka', ['Pływam szybciej niż Mewka!'], ['Chyba muszę odpocząć na plaży.']]],
  grota: [['Górnik', ['W grocie ja tu rządzę!'], ['Twoje Solki są twardsze niż skała!']],
          ['Badaczka', ['Badam kryształy. I silnych trenerów!'], ['Zapiszę to w notesie: przegrałam.']]],
  las:   [['Łowca owadów', ['Mam siatkę i mam Solki!', 'Złapałem Cię!'], ['Ojej, wymknęłaś mi się!']],
          ['Grzybiarka', ['Szukam grzybów... a znalazłam Ciebie!'], ['Same muchomory dziś...']]],
  noc:   [['Astronom', ['Gwiazdy mówią, że wygram!'], ['Chyba źle odczytałem gwiazdy.']],
          ['Lunatyczka', ['Chodzę nocą... i walczę nocą!'], ['Ziew... Idę spać.']]],
  snieg: [['Narciarz', ['Zjeżdżam prosto na Ciebie!'], ['Wywrotka!']],
          ['Łyżwiarka', ['Moje Solki tańczą na lodzie!'], ['Poślizgnęłam się...']]],
  fiesta:[['Tancerka', ['Ole! Zatańczymy walkę?'], ['Co za taniec! Wygrałaś.']]],
  zamek: [['Rycerz', ['Stój! Kto idzie do zamku?'], ['Przepuszczam Cię, dzielna trenerko.']]],
};

// Trasa z fragmentów. spec: { id, name, theme, lv, sec: [od wejścia do wyjścia], t, items, npcs, berries, pool, fish, rest }
function buildRoute(spec) {
  const R = rng(spec.seed || [...spec.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 11)), W = 20;
  const rows = ['########NNNN########'], slots = [];
  [...spec.sec].reverse().forEach(name => {
    const S = SEC[name]; if (!S) throw new Error('Brak fragmentu trasy: ' + name);
    const mir = S.mirror !== false && R() < 0.5;
    S.rows.forEach(row => {
      if (row.length !== W) throw new Error(`Fragment ${name}: zła szerokość`);
      const y = rows.length; let out = '';
      [...(mir ? [...row].reverse().join('') : row)].forEach((c, x) => {
        if (mir && MIRROR_CH[c]) c = MIRROR_CH[c];
        const s = { x, y, sec: name, must: !!S.must };
        if ('1234'.includes(c)) { slots.push(Object.assign(s, { k: 't', dir: ['right', 'left', 'down', 'up'][+c - 1] })); c = S.base || '.'; }
        else if (c === '$') { slots.push(Object.assign(s, { k: 'i' })); c = '.'; }
        else if (c === '@') { slots.push(Object.assign(s, { k: 'n', dir: x < 10 ? 'right' : 'left' })); c = '.'; }
        else if (c === '*' || c === '+') { slots.push(Object.assign(s, { k: 'w', dir: mir ? OPP_DIR[S.wind] : S.wind })); c = c === '+' ? '=' : '.'; }
        else if (c === '0') { slots.push(Object.assign(s, { k: 'b' })); c = '.'; }
        else if (c === 'D' || c === 'S' || c === 'j') slots.push(Object.assign(s, { k: c }));
        out += c;
      });
      rows.push(out);
    });
  });
  rows.push('########nnnn########');
  const g = rows.map(r => r.split('')), H = g.length;
  const travel = k => slots.filter(s => s.k === k).sort((a, b) => b.y - a.y || a.x - b.x);
  const taken = new Set();
  const m = { id: spec.id, name: spec.name, theme: spec.theme, edge: '#', floor: '.', warps: {}, npcs: [], texts: {}, items: [], bushes: [],
    winds: null, boulders: [], dark: !!spec.dark, mist: !!spec.mist, dim: spec.dim || null, routeNo: spec.no, lv: spec.lv };
  // trenerzy: wszystkie miejsca z fragmentów "must", reszta równo rozłożona
  const ts = travel('t'), must = ts.filter(s => s.must), rest = ts.filter(s => !s.must);
  const nRest = Math.max(0, Math.min(rest.length, (spec.t ?? ts.length) - must.length));
  const chosen = new Set(must);
  for (let i = 0; i < nRest; i++) chosen.add(rest[Math.floor((i + 0.5) * rest.length / nRest)]);
  const classes = [...(THEME_CLASSES[spec.theme] || []), ...TRAINER_CLASSES];
  const pool = spec.trainerPool || spec.pool;
  let tk = 0;
  ts.filter(s => chosen.has(s)).forEach(s => {
    const k = tk++, cls = classes[(spec.no * 5 + k * 3) % classes.length];
    const name = `${cls[0]} ${FIRST_NAMES[(spec.no * 7 + k * 5) % FIRST_NAMES.length]}`;
    const n = 1 + ((spec.no + k) % 3 === 0 ? 2 : (spec.no + k) % 2);
    const team = [];
    for (let i = 0; i < n; i++) {
      const pick = pool[Math.floor(R() * pool.length)] || ['kicek'];
      team.push([pick[0], spec.lv[0] + Math.floor(R() * (spec.lv[1] - spec.lv[0] + 2))]);
    }
    const id = `${spec.id}_t${k}`;
    addNpc(id, { x: s.x, y: s.y, dir: s.dir, name, trainer: { team, money: team.reduce((a, t) => a + t[1], 0) * 25,
      challenge: cls[1], lose: cls[2], after: cls[2] } });
    m.npcs.push(id); taken.add(s.x + ',' + s.y);
    if (s.sec === 'most') (m.bridge = m.bridge || []).push(id);
  });
  travel('i').forEach((s, k) => { const item = (spec.items || [])[k]; if (item) { m.items.push({ x: s.x, y: s.y, item, key: `${spec.id}_i${k}` }); taken.add(s.x + ',' + s.y); } });
  travel('n').forEach((s, k) => {
    const id = (spec.npcs || [])[k]; if (!id) return;
    Object.assign(NPCS[id], { x: s.x, y: s.y, dir: s.dir }); m.npcs.push(id); taken.add(s.x + ',' + s.y);
  });
  const berries = spec.berries || [];
  travel('j').forEach((s, k) => { if (berries[k]) m.bushes.push({ x: s.x, y: s.y, berry: berries[k], key: `${spec.id}_b${k}` }); else g[s.y][s.x] = '.'; });
  const winds = travel('w'); if (winds.length) m.windList = winds.map(s => ({ x: s.x, y: s.y, dir: s.dir }));
  m.boulders = travel('b').map(s => ({ x: s.x, y: s.y }));
  m.signList = travel('S').map(s => ({ x: s.x, y: s.y }));
  m.doorList = travel('D').map(s => ({ x: s.x, y: s.y }));
  // kwiatki dla urozmaicenia (nigdy przy ścieżce ani na miejscach postaci)
  const nearPath = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((g[y + dy] || [])[x + dx] === '=') return true; return false; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
    if (g[y][x] === '.' && !taken.has(x + ',' + y) && !nearPath(x, y) && R() < 0.05) g[y][x] = ',';
  m.rows = g.map(r => r.join(''));
  if (m.doorList.length && spec.dir !== 'N') throw new Error(`${spec.id}: domy tylko na trasach na północ`);
  orientMap(m, spec.dir);
  m.winds = null;
  if (m.windList) { m.winds = {}; m.windList.forEach(w => { m.winds[w.x + ',' + w.y] = w.dir; }); }
  m.wild = spec.pool;
  if (spec.fish) m.fish = spec.fish.map(([sp, w]) => [sp, spec.lv[0], spec.lv[1], w]);
  m.doorList.forEach((d, k) => makeRest(`${spec.id}_dom${k}`, spec.rest, m, d));
  MAPS[spec.id] = m;
  return m;
}
// Obrót trasy: wejście (dół) ląduje po przeciwnej stronie niż kierunek marszu
const ORIENT = {
  N: { p: (x, y) => [x, y], d: { up: 'up', down: 'down', left: 'left', right: 'right' }, c: {} },
  S: { p: (x, y, W, H) => [W - 1 - x, H - 1 - y], d: { up: 'down', down: 'up', left: 'right', right: 'left' }, c: { v: '^', '^': 'v', '<': '>', '>': '<' } },
  W: { p: (x, y) => [y, x], d: { up: 'left', down: 'right', left: 'up', right: 'down' }, c: { v: '>', '^': '<', '<': '^', '>': 'v' } },
  E: { p: (x, y, W, H) => [H - 1 - y, x], d: { up: 'right', down: 'left', left: 'up', right: 'down' }, c: { v: '<', '^': '>', '<': '^', '>': 'v' } },
};
function orientMap(m, dir) {
  const O = ORIENT[dir], W = m.rows[0].length, H = m.rows.length;
  const pts = [...m.npcs.map(id => NPCS[id]), ...m.items, ...m.bushes, ...m.boulders, ...(m.windList || []), ...m.signList, ...m.doorList];
  if (dir === 'N') return;
  const W2 = dir === 'S' ? W : H, H2 = dir === 'S' ? H : W, out = Array.from({ length: H2 }, () => Array(W2).fill('#'));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [nx, ny] = O.p(x, y, W, H), c = m.rows[y][x]; out[ny][nx] = O.c[c] || c; }
  m.rows = out.map(r => r.join(''));
  pts.forEach(o => { [o.x, o.y] = O.p(o.x, o.y, W, H); if (o.dir) o.dir = O.d[o.dir]; });
}
// Dom odpoczynku przy trasie (gospoda): ktoś leczy Solki
function makeRest(id, R, m, door) {
  const host = addNpc(id + '_host', { x: 3, y: 2, dir: 'down', name: R.host, long: true, pal: R.pal,
    talk: () => ({ lines: R.lines, opts: { onEnd: healTeam } }) });
  const npcs = [host];
  if (R.pet) npcs.push(petNpc(id + '_pet', R.pet, 4, 2, 'down', 'Mruu...'));
  interior(id, { name: R.name, floor: 'o',
    rows: ['XXXXXXXXXXXX', 'XkkkVooopbbX', 'XoooooooobbX', 'XoottooooooX', 'XoottrrooooX', 'XpooorrooooX', 'XoooooooooKX', 'XXXXXEXXXXXX'],
    warps: { '5,7': { map: m.id, x: door.x, y: door.y + 1, dir: 'down' } }, npcs });
  m.warps[door.x + ',' + door.y] = { map: id, x: 5, y: 6, dir: 'up' };
}

// =====================================================================
//  ZIELONY LAS – labirynt (narysowany ręcznie)
//  Wejście od wschodu (z Trasy 8), wyjście na zachód (do Bosque).
//  Klub Cienia poprzekręcał dwa drogowskazy. Przez północną ścianę polany
//  prowadzi tylko pusty pień (l), a dobrą drogę znaczą świetliki.
// =====================================================================
const LAS_ROWS = [
  '########################################',
  '########################################',
  '########################################',
  '####....###.."""""###.............######',
  'n.......###.."""""###...""""""....l#####',
  'n===."""###..########...""""""....######',
  'n===."""###..########...""""""....######',
  'n...."""###..########.............######',
  '####....S##..########..#########..######',
  '####.........########..#########..##l###',
  '####....#############..#########..##..##',
  '##......#############""#########..##..##',
  '##......#############""#########""##..##',
  '##..##l##############""#########""######',
  '##..######l##########""#########""######',
  '##..####......#######..#########..######',
  '##""####......#######..#########..######',
  '##""####."""".#######..#########..######',
  '##""####."""".#######..#S#####.........#',
  '##""####."""".######..........."""""...n',
  '##..####......""""""......====."""""===n',
  '##..####......................."""""===n',
  '##..####."""..################."""""...n',
  '##..####."""..################.........#',
  '##..####......##########################',
  '#########.....""""...###################',
  '#########.....""""...###################',
  '########################################'];
function buildForest(spec) {
  const m = { id: spec.id, name: spec.name, theme: 'las', edge: '#', floor: '.', rows: LAS_ROWS.slice(),
    warps: {}, npcs: [], texts: {}, items: [], bushes: [], boulders: [], routeNo: spec.no, lv: spec.lv, dim: 'rgba(10,40,20,.2)', wild: spec.pool };
  const log = (a, b, fa, fb, da, db) => {   // dwa puste pnie połączone tunelem
    m.warps[a.join(',')] = { map: m.id, x: fb[0], y: fb[1], dir: db };
    m.warps[b.join(',')] = { map: m.id, x: fa[0], y: fa[1], dir: da };
  };
  log([10, 14], [6, 13], [10, 15], [6, 12], 'down', 'up');      // polana <-> północny zachód (dobra droga)
  log([34, 4], [36, 9], [33, 4], [36, 10], 'left', 'down');      // pokój NE <-> ukryta kieszeń
  m.fireflies = [[28, 20], [22, 21], [16, 21], [12, 18], [10, 15], [6, 11], [5, 8], [2, 6]];
  const sign = (x, y, flag, wrong, right) => {
    m.texts[x + ',' + y] = () => state.flags[flag] ? right
      : { lines: [...wrong, 'Drogowskaz jest przekręcony. Ktoś przy nim majstrował...'],
          opts: { choice: ['Obróć drogowskaz', 'Zostaw'], onChoice: i => { if (i === 0) { state.flags[flag] = true; save(); openDialog(['Obracasz drogowskaz na właściwe miejsce. Zgrzyt!', ...right]); } } } };
  };
  sign(24, 18, 'las_znak1', ['ZIELONY LAS', 'Na północ: Bosque.'], ['ZIELONY LAS', 'Na zachód: Bosque. Za polaną szukaj pustego pnia!']);
  sign(8, 8, 'las_znak2', ['Na wschód: Bosque.'], ['Na zachód: Bosque. Już niedaleko!']);
  const T = [[30, 23, 'up'], [22, 9, 'down'], [13, 16, 'left'], [18, 26, 'left'], [7, 4, 'down']];
  const classes = [...THEME_CLASSES.las, ...TRAINER_CLASSES], R = rng(4242);
  T.forEach(([x, y, dir], k) => {
    const cls = classes[k % classes.length], n = 1 + (k % 3 === 0 ? 2 : k % 2), team = [];
    for (let i = 0; i < n; i++) { const pick = spec.pool[Math.floor(R() * spec.pool.length)]; team.push([pick[0], spec.lv[0] + Math.floor(R() * (spec.lv[1] - spec.lv[0] + 2))]); }
    const id = `${m.id}_t${k}`;
    addNpc(id, { x, y, dir, name: `${cls[0]} ${FIRST_NAMES[(k * 7 + 3) % FIRST_NAMES.length]}`,
      trainer: { team, money: team.reduce((a, t) => a + t[1], 0) * 25, challenge: cls[1], lose: cls[2], after: cls[2] } });
    m.npcs.push(id);
  });
  [[27, 4, 'odzywka'], [37, 11, 'zw_wodospad'], [20, 26, 'miod'], [2, 24, 'duzysok'], [17, 3, 'kokon']].forEach(([x, y, item], k) =>
    m.items.push({ x, y, item, key: `${m.id}_i${k}` }));
  (spec.npcs || []).forEach(([id, x, y, dir]) => { Object.assign(NPCS[id], { x, y, dir }); m.npcs.push(id); });
  MAPS[m.id] = m;
  return m;
}

// =====================================================================
//  SPRAWDZENIE: czy każdą trasę da się przejść tam i z powrotem
//  (murki, lód, wiatr, tunele; głazy traktujemy jako do przepchnięcia)
// =====================================================================
function routeReach(m, from, goals) {
  const blockedAt = (x, y) => {
    const c = tileOf(m, x, y);
    if (SOLID.has(c) && !m.warps[x + ',' + y]) return true;
    return m.npcs.some(id => NPCS[id].x === x && NPCS[id].y === y && !NPCS[id].hideIf) || m.items.some(i => i.x === x && i.y === y);
  };
  const DV2 = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const seen = new Set(from.map(p => p.join(','))), q = [...from];
  while (q.length) {
    const [x, y] = q.shift();
    if (goals.has(x + ',' + y)) return true;
    for (const d in DV2) {
      const [dx, dy] = DV2[d]; let nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
      const c = tileOf(m, nx, ny), w = m.warps[nx + ',' + ny];
      if (w && w.map === m.id) { nx = w.x; ny = w.y; }
      else if (LEDGE_DIR[c]) { if (LEDGE_DIR[c] !== d || blockedAt(nx + dx, ny + dy)) continue; nx += dx; ny += dy; }
      else if (w) continue;
      else if (blockedAt(nx, ny)) continue;
      // ślizg po lodzie i spychanie przez wiatr
      for (let guard = 0; guard < 200; guard++) {
        const t = tileOf(m, nx, ny), wd = m.winds && m.winds[nx + ',' + ny];
        const sd = t === 'I' ? d : wd;
        if (!sd) break;
        const [sx, sy] = DV2[sd];
        if (blockedAt(nx + sx, ny + sy) || LEDGE_DIR[tileOf(m, nx + sx, ny + sy)]) break;
        nx += sx; ny += sy;
        if (t !== 'I' && !wd) break;
      }
      const k = nx + ',' + ny;
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return false;
}
function checkRoute(m, sideA, sideB) {
  m.w = m.rows[0].length; m.h = m.rows.length;
  const gates = side => gateTiles(m, side).map(([x, y, ix, iy]) => [ix, iy]);
  const A = gates(sideA), B = gates(sideB), set = a => new Set(a.map(p => p.join(',')));
  const ok1 = routeReach(m, A, set(B)), ok2 = routeReach(m, B, set(A));
  if (!ok1 || !ok2) console.warn(`Trasa ${m.id} (${m.name}) nie jest przechodnia: ${ok1 ? '' : 'tam '}${ok2 ? '' : 'z powrotem'}`);
  return ok1 && ok2;
}
