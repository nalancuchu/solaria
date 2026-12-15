// =====================================================================
//  STAN GRY (zapisywany w przeglądarce)
// =====================================================================
const state = {
  starter: null, rival: null, metProf: false, cake: false, team: [], box: [], leoBattle: null, leoWins: 0,
  gotBag: false, bag: { solkula: 0, superkula: 0, sok: 0, duzysok: 0, odzywka: 0 }, beaten: {},
  money: 1000, badges: [], seen: {}, caught: {}, expShare: true, taken: {}, flags: {}, respawn: null, hall: null,
};
const COUNTER = { oliwek: 'torus', torus: 'pulpi', pulpi: 'oliwek' };

// Teksty dla rodzajów kafelków
const TILE_TEXT = {
  T: ['Drzewko pomarańczowe. Wisi na nim mnóstwo pomarańczy!'],
  W: ['Woda w fontannie błyszczy w słońcu.', 'Ktoś wrzucił do niej monetę na szczęście.'],
  F: ['Drewniany płotek. Ktoś pomalował go w kwiatki.'],
  H: ['Biała ściana, ciepła od słońca.'],
  L: ['Przez okno widać półki pełne książek i dziwnych urządzeń.'],
  K: ['Półka pełna książek: „Solki z całej Solarii”, „Jak zaprzyjaźnić się z kotkiem”...'],
  k: ['Lada. Pachnie pomarańczami i cynamonem.'],
  V: ['W telewizji leci program „Solki z bliska”.'],
  b: ['Mięciutkie łóżko. Aż chce się poleżeć!'],
  t: ['Drewniany stół.'],
  p: ['Roślinka w doniczce. Ktoś o nią dba.'],
  Q: ['Maszyna mruga kolorowymi światełkami. Bip, bip!'],
  Y: ['Drzewo oliwne. Ma pewnie ze sto lat!'],
  A: ['Wielki głaz. Ani drgnie.'],
  '%': ['Wielki wiatrak. Skrzydła skrzypią i mielą mąkę na chleb.'],
  U: ['Dom Uzdrowiciela. Tu wyleczysz swoje Solki.'],
  C: ['Sklep. Kupisz tu Solkule i soki.'],
  Z: ['Arena! Tu walczy się o odznaki.'],
};
function closedRouteText() {
  return state.starter
    ? ['Wysoka trawa szeleści...', 'To Trasa 1 – Gaj Oliwny.', 'Leo chce się z Tobą zmierzyć, zanim pójdziesz dalej!']
    : ['Wysoka trawa szeleści...', 'Za nią zaczyna się Trasa 1 – Gaj Oliwny.', 'Bez własnego Solka lepiej tam jeszcze nie chodzić!'];
}

// =====================================================================
//  GRACZ, ZAPIS
// =====================================================================
const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const P = { x: 8, y: 3, dir: 'down', moving: false, t: 0, fx: 0, fy: 0, tx: 0, ty: 0, px: 0, py: 0, walk: 0, turnHold: 0 };
cur = MAPS.home;
let dialog = null;
let mode = 'title';   // world, battle, team, menu, bag, album, badges, shop, box, evolve, ending
let banner = 3.5;
let warp = null;
let bumped = null;
let firstVisit = true;
let pushLock = 0;

// Zapisy: 5 miejsc. Miejsce 1 to dawny zapis (ten sam klucz co wcześniej).
const SLOT_COUNT = 5;
const slotKey = i => i === 0 ? 'solaria-zapis-2' : `solaria-zapis-slot${i + 1}`;
const LAST_SLOT_KEY = 'solaria-ostatni-zapis';
let SAVE_KEY = null;       // ustawiany po wyborze zapisu na ekranie startowym
let saveName = '';
let resetting = false;   // po wybraniu "Nowa gra" niczego już nie zapisujemy
let saveError = false;
function snapshot() {
  return { lastPlayed: Date.now(), name: saveName, map: cur.id, x: P.x, y: P.y, dir: P.dir, state };
}
function save() {
  if (resetting || !SAVE_KEY) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); saveError = false; } catch (e) { saveError = true; }
}
function readSlot(i) { try { return JSON.parse(localStorage.getItem(slotKey(i))); } catch (e) { return null; } }
function fixState() {
  const fresh = {}; for (const k in ITEMS) fresh[k] = 0;
  state.bag = Object.assign(fresh, state.bag || {});
  for (const k of ['beaten', 'seen', 'caught', 'taken', 'flags']) state[k] = state[k] || {};
  state.badges = state.badges || [];
  state.worldVer = 3;
  if (!state.story11 && (state.beaten.sombra || (state.beaten.city10_hq_g0 && state.beaten.city10_hq_g1))) state.flags.pieczec=true;
  state.story11=true;
  if (!state.visited) seedVisited();
  // przedmioty fabularne dla zapisów sprzed dłuższych tras
  if (state.gotBag && !state.flags.paczka && !state.bag.paczka && !state.bag.mapa) state.bag.paczka = 1;
  if (state.badges.length >= 3 && !state.bag.latarenka) { state.bag.latarenka = 1; state.flags.latarenka = true; }
  if (state.beaten.cien_r5b && !state.flags.lampiony && !state.bag.lampiony) state.bag.lampiony = 1;
  if (typeof state.money !== 'number') state.money = 1000;
  if (typeof state.expShare !== 'boolean') state.expShare = true;
  state.team = (state.team || []).filter(m => CREATURES[m.id]);
  state.box = (state.box || []).filter(m => CREATURES[m.id]);
  if (state.starter && !state.team.length) state.team = [makeMon(state.starter, 5)];
  if (state.leoBattle && !state.gotBag) { state.gotBag = true; state.bag.solkula += 5; state.bag.sok += 3; }
  [...state.team, ...state.box].forEach(m => { meetFriend(m,true); delete m.cond; state.seen[m.id] = true; state.caught[m.id] = true;
    m.hp = Math.min(m.hp, statsOf(m).maxHp); if (m.xp < xpFor(m.level)) m.xp = xpFor(m.level); });
  if (state.respawn && !MAPS[state.respawn.map]) state.respawn = null;
  [...state.team, ...state.box].forEach(m => { if (m.held && !ITEMS[m.held]) delete m.held; if (m.tm && !MOVES[m.tm]) delete m.tm; });
  // nagrody za walki wygrane przed dodaniem przedmiotów do noszenia
  for (const id in NPCS) {
    const tr = NPCS[id].trainer;
    if (!tr || !state.beaten[id] || !tr.reward) continue;
    for (const k in tr.reward) if ((ITEMS[k].hold || ITEMS[k].tm) && !state.flags['dar_' + id]) { state.bag[k] += tr.reward[k]; state.flags['dar_' + id] = true; }
  }
}
function startSlot(i, name) {
  trail=null; joy=null; state.hideBuddy=false;
  SAVE_KEY = slotKey(i);
  try { localStorage.setItem(LAST_SLOT_KEY, String(i)); } catch (e) {}
  const s = readSlot(i);
  saveName = (s && s.name) || name || `Zapis ${i + 1}`;
  if (s && s.state) {
    Object.assign(state, s.state);
    // zapis sprzed dwuwymiarowej krainy: trasy wschód-zachód są obrócone
    if (!s.state.worldVer && MAPS[s.map] && MAPS[s.map].horizontal) [s.x, s.y] = [s.y, s.x];
    if (/_heal$/.test(s.map || '') && s.y <= 3) { s.x = 7; s.y = 5; }
    // jeśli w miejscu zapisu pojawiła się np. woda, stań na najbliższym wolnym polu
    if (MAPS[s.map] && SOLID.has(tileOf(MAPS[s.map], s.x, s.y))) {
      const m = MAPS[s.map]; let best = null;
      for (let r = 1; r < 8 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r && !best; dx++) {
        const x = s.x + dx, y = s.y + dy;
        if (x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1 && !SOLID.has(tileOf(m, x, y)) && !m.warps[x + ',' + y]) best = [x, y];
      }
      if (best) [s.x, s.y] = best;
    }
    // zapis z trasy, której już nie ma (stara kraina): wróć do ostatniego Domu Uzdrowiciela
    if (!MAPS[s.map] || ((s.state.worldVer || 0) < 3 && /^route([2-9]|1[01])$/.test(s.map))) {
      const r = s.state.respawn && MAPS[s.state.respawn.map] ? s.state.respawn : { map: 'town', x: 14, y: 8, dir: 'down' };
      Object.assign(s, { map: r.map, x: r.x, y: r.y, dir: r.dir });
    }
    if (MAPS[s.map] && !SOLID.has(tileOf(MAPS[s.map], s.x, s.y))) { cur = MAPS[s.map]; P.x = s.x; P.y = s.y; P.dir = s.dir || 'down'; }
    firstVisit = false;
  }
  fixState();
  P.px = P.x * TILE; P.py = P.y * TILE; resetBoulders(cur);
  mode = 'world'; banner = 3.5;
  save();
  if (firstVisit) openDialog([`Dzień dobry, ${saveName}! Dziś wielki dzień – dostaniesz swojego pierwszego Solka!`,
    touchLayout() ? 'Przytrzymaj strzałkę, żeby iść. OK służy do rozmowy i wyboru. Wróć zamyka okna.' : 'Chodź strzałkami, a przyciskiem Enter rozmawiaj z ludźmi i oglądaj rzeczy.',
    'W menu znajdziesz Dziennik przygód. Najpierw przywitaj się z mamą.']);
  else if (s.lastPlayed && Date.now()-s.lastPlayed>86400000) openDialog(['Witaj z powrotem, '+saveName+'!',storyGoal()[1]]);
}
P.px = P.x * TILE; P.py = P.y * TILE;
function healTeam() { state.team.forEach(m => { m.hp = statsOf(m).maxHp; }); save(); }

const visible = n => !(n.hideIf && n.hideIf()) && (!n.showIf || n.showIf());
function npcsHere() { return cur.npcs.map(id => NPCS[id]).filter(visible); }
function npcAt(x, y) { return npcsHere().find(n => n.x === x && n.y === y); }
function itemAt(x, y) { return cur.items.find(i => i.x === x && i.y === y && !state.taken[i.key]); }
function blocked(x, y) { return SOLID.has(tileOf(cur, x, y)) || !!npcAt(x, y) || !!itemAt(x, y) || !!boulderAt(x, y); }
// Głazy do przepychania: wracają na miejsce po każdym wejściu na mapę
function resetBoulders(m) { m.bpos = (m.boulders || []).map(b => ({ x: b.x, y: b.y })); }
function boulderAt(x, y) { return (cur.bpos || []).find(b => b.x === x && b.y === y); }
function boulderFree(x, y) {
  const c = tileOf(cur, x, y);
  return !SOLID.has(c) && c !== 'I' && c !== 'N' && c !== 'n' && !npcAt(x, y) && !itemAt(x, y) && !boulderAt(x, y) && !cur.warps[x + ',' + y];
}
// Czy da się samemu (bez zeskoku) wejść na pole – do ślizgania i wiatru
function canSlide(x, y) { return !blocked(x, y) && !cur.warps[x + ',' + y]; }
// Pole, na które ślizg/wiatr zepchnie bohaterkę (albo null)
function forcedDir(lastDir) {
  const here = tileOf(cur, P.x, P.y);
  if (here === 'I' && lastDir) { const [dx, dy] = DV[lastDir]; if (canSlide(P.x + dx, P.y + dy)) return lastDir; }
  const w = cur.winds && cur.winds[P.x + ',' + P.y];
  if (w) { const [dx, dy] = DV[w]; if (canSlide(P.x + dx, P.y + dy)) return w; }
  return null;
}
function startMove(d, kind) {
  followStep();
  const [dx, dy] = DV[d], n = kind === 'jump' ? 2 : 1;
  if (kind === 'jump') sfx('jump');
  P.previousDir = P.mdir;
  P.moving = true; P.t = 0; P.fx = P.x; P.fy = P.y; P.tx = P.x + dx * n; P.ty = P.y + dy * n; P.mdir = d; P.kind = kind || 'walk';
}

// =====================================================================
//  OKIENKA Z TEKSTEM
//  openDialog(linie, { name, creature, choice: [...], sel, onChoice(i), onEnd() })
// =====================================================================
function openDialog(lines, opts = {}) { dialog = Object.assign({ lines, i: 0, shown: 0, sel: 0 }, opts); }
function dialogAtChoice() {
  return !!(dialog && dialog.choice && dialog.i === dialog.lines.length - 1 && dialog.shown >= dialogLength(dialog));
}
function advance() {
  const d = dialog;
  if (d.shown < dialogLength(d)) { d.shown = dialogLength(d); return; }
  if (dialogAtChoice()) { dialog = null; d.onChoice && d.onChoice(d.sel); return; }
  d.i++; d.shown = 0;
  if (d.i===d.songLine) sfx('kolysanka');
  if (d.i >= d.lines.length) { dialog = null; d.onEnd && d.onEnd(); }
}

// =====================================================================
//  WYBÓR PIERWSZEGO SOLKA
// =====================================================================
function lookAtBall(id) {
  const c = CREATURES[id];
  if (state.starter) {
    if (id === state.starter || id === state.rival) return openDialog(['Pusta Solkula.']);
    return openDialog([`W tej Solkuli śpi ${c.name}. Zostanie u profesor Floresty.`]);
  }
  if (!state.metProf) return openDialog(['Zaczekaj! Najpierw porozmawiaj ze mną.'], { name: 'Profesor Floresta' });
  state.seen[id] = true;
  openDialog([`To ${c.name}, ${c.type.toLowerCase()} Solek.`, c.desc, `Czy wybierasz ${c.acc}?`], {
    creature: id, choice: ['Tak, wybieram!', 'Jeszcze pomyślę'], sel: 1, onChoice: i => { if (i === 0) chooseStarter(id); } });
}
function chooseStarter(id) {
  state.starter = id; state.rival = COUNTER[id]; state.team = [makeMon(id, 5)];
  meetFriend(state.team[0]);
  state.seen[id] = state.caught[id] = true; state.seen[state.rival] = true; save();
  const me = CREATURES[id], rival = CREATURES[state.rival];
  openDialog([`Hurra! ${me.name} jest teraz Twoim Solkiem!`, `${me.name} wyskakuje z Solkuli i mruga do Ciebie.`], {
    creature: id,
    onEnd: () => {
      NPCS.leo.dir = 'left';
      openDialog([`To ja biorę ${rival.acc}!`, `${rival.type} wygrywa z ${me.type.toLowerCase().replace(/y$/, 'ym')}, hehe!`,
                  'Mój Solek też ma swoje mocne strony!'], {
        name: 'Leo', creature: state.rival,
        onEnd: () => openDialog(['Wspaniale! Opiekujcie się swoimi Solkami.',
          'Otwórz Menu (M) i wybierz Drużynę, a potem „Pobaw się”. Możesz też odwrócić się do Solka i zagadać!'], {
          name: 'Profesor Floresta',
          onEnd: () => { const c = leoChallenge(); openDialog(c.lines, Object.assign({ name: 'Leo' }, c.opts)); },
        }),
      });
    },
  });
}

// =====================================================================
//  KLAWIATURA
// =====================================================================
const KEY_DIR = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
                  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const isOk = e => e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter';
const isBack = e => e.code === 'Escape' || e.code === 'Backspace';
const held = [];
let running = false;
let tapDir = null;

addEventListener('keydown', e => {
  if (saveIO.open) return;
  if (mode === 'world' && !dialog && !warp && !P.moving && !cutscene && !trans && !healAnim && !e.repeat && ['KeyP','KeyJ'].includes(e.code)) {
    held.length = 0;
    return e.code === 'KeyP' ? showMap('world') : openJournal('world');
  }   // okno eksportu/importu zapisu – klawisze idą do pola tekstowego
  if (KEY_DIR[e.code] || e.code === 'Space' || e.code === 'Backspace') e.preventDefault();
  const handler = MODE_KEYS[mode];
  if (handler) return handler(e);
  // tryb chodzenia
  if ((e.code === 'KeyM' || e.code === 'Escape') && !dialog && !warp && !P.moving && !cutscene && !trans && !healAnim && !e.repeat) {
    held.length = 0;
    return openMenu();
  }
  const d = KEY_DIR[e.code];
  if (d) {
    if (dialogAtChoice()) {
      if (!e.repeat && (d === 'up' || d === 'down'))
        dialog.sel = (dialog.sel + (d === 'down' ? 1 : -1) + dialog.choice.length) % dialog.choice.length;
      return;
    }
    if (!held.includes(d)) held.push(d);
  }
  if (e.key === 'Shift') running = true;
  if (isOk(e) && !e.repeat) action();
  if (e.code === 'Escape' && dialog && !dialog.choice && !dialog.noSkip) {
    const d2 = dialog; dialog = null;
    if (d2.onEnd) d2.onEnd();
  }
});
addEventListener('keyup', e => {
  const d = KEY_DIR[e.code];
  if (d) { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); }
  if (e.key === 'Shift') running = false;
});
addEventListener('blur', () => { held.length = 0; tapDir=null; running = false; });

function talkTo(npc) {
  npc.dir = OPPOSITE[P.dir];
  if (npc.trainer) return trainerTalk(npc);
  if (['ines_molinos','festyn','astronomka','ratownik','noemi','nieznajoma','most_nagroda'].includes(npc.id)) {
    state.flags[npc.id==='most_nagroda'?'mostStart':npc.id]=true; save();
  }
  const r = npc.talk();
  const name = npc.creature ? null : npc.name;
  return Array.isArray(r) ? openDialog(r, { name, speaker:npc }) : openDialog(r.lines, Object.assign({ name, speaker:npc, creature: npc.creature }, r.opts));
}
function action() {
  if (warp || cutscene || trans || healAnim) return;
  if (dialog) return advance();
  if (P.moving) return;
  const [dx, dy] = DV[P.dir];
  const x = P.x + dx, y = P.y + dy, key = x + ',' + y;
  const npc = npcAt(x, y);
  if (npc) return talkTo(npc);
  const tile = tileOf(cur, x, y);
  if (tile === 'k') { const far = npcAt(x + dx, y + dy); if (far) return talkTo(far); }
  const it = itemAt(x, y);
  if (it) {
    state.taken[it.key] = true; state.bag[it.item]++; if(state.team.length)cheer(monName(state.team[0])+' cieszy się ze znaleziska!'); save(); sfx('item');
    return openDialog([`Znajdujesz: ${ITEMS[it.item].name}!`, `${ITEMS[it.item].name} ląduje w plecaku.`]);
  }
  const bush = (cur.bushes || []).find(bu => bu.x === x && bu.y === y);
  if (bush) return pickBush(bush);
  if (cur.id === 'lab' && BALLS[key]) return lookAtBall(BALLS[key]);
  if (cur.boxAt === key) return openDialog(cur.texts[key], { onEnd: openBox });
  if (cur.texts[key]) {
    const t = typeof cur.texts[key] === 'function' ? cur.texts[key]() : cur.texts[key];
    return Array.isArray(t) ? openDialog(t) : openDialog(t.lines, t.opts || {});
  }
  if (tile === 'B' && !state.leoBattle) return openDialog(closedRouteText());
  if (tile === '~') return goFishing();
  if ((tile === 'G' || tile === 'g') && cur.gymDeco) return openDialog(GYM_DECO[cur.gymDeco][1]);
  if (tile === 'P' && cur.gymDeco) return openDialog(GYM_HAZARD_TEXT[gymKind(cur)] || ['Nie da się tędy przejść.']);
  if(buddyHere(x,y))return openCare(state.team[0],'world',true);
  const t = TILE_TEXT[tile];
  if (t) openDialog(t);
}
// Wędkowanie: ok. 40% szans, że coś chwyci; rzadsze Solki biorą rzadziej
function goFishing() {
  if (!state.bag.wedka) return openDialog(['Woda jest czysta i głęboka. Coś w niej pływa...', 'Gdybyś miała wędkę, można by tu łowić!']);
  if (!cur.fish || !cur.fish.length) return openDialog(['Zarzucasz wędkę... Chyba nic tu nie pływa.']);
  if (!state.team.some(m => m.hp > 0)) return openDialog(['Twoje Solki są zmęczone. Najpierw je wylecz!']);
  sfx('splash');
  if (Math.random() >= 0.4) return openDialog(['Zarzucasz wędkę...', '...', 'Nic nie bierze. Spróbuj jeszcze raz!']);
  const table = cur.fish.filter(r => !r[4] || r[4]()), total = table.reduce((a, r) => a + r[3], 0);
  let roll = Math.random() * total, pick = table[0];
  for (const r of table) { roll -= r[3]; if (roll < 0) { pick = r; break; } }
  const level = pick[1] + Math.floor(Math.random() * (pick[2] - pick[1] + 1));
  openDialog(['Zarzucasz wędkę...', '...', 'Coś złapało haczyk!'], { onEnd: () =>
    enterBattle({ wild: true, fished: true, foes: [makeMon(pick[0], level)], onEnd: res => { if (res === false) whiteout(); } }, 'trainer') });
}

// Krzaki z jagodami odrastają po 1500 krokach
const BUSH_REGROW = 1500;
function bushReady(bu) { const t = state.picked && state.picked[bu.key]; return t === undefined || (state.steps || 0) - t >= BUSH_REGROW; }
function pickBush(bu) {
  if (!bushReady(bu)) return openDialog(['Na krzaku nie ma jeszcze owoców.', 'Pochodź trochę po świecie i wróć później!']);
  const n = bu.berry === 'figa' ? 1 : 1 + Math.floor(Math.random() * 2);
  state.picked = state.picked || {}; state.picked[bu.key] = state.steps || 0;
  state.bag[bu.berry] += n; if(state.team.length)cheer(monName(state.team[0])+' węszy przy koszyku!'); save(); sfx('item');
  openDialog([`Zrywasz z krzaka: ${ITEMS[bu.berry].name} ×${n}!`, ITEMS[bu.berry].desc, 'Krzak odrośnie, kiedy trochę pochodzisz.']);
}

// =====================================================================
//  TRENERZY, DZIKIE SOLKI, PRZEJŚCIA
// =====================================================================
let cutscene = null;
function trainerSees() {
  for (const n of npcsHere()) {
    if (!n.trainer || n.wait || state.beaten[n.id]) continue;
    const [dx, dy] = DV[n.dir];
    for (let i = 1; i <= (n.sight || 4); i++) {
      const x = n.x + dx * i, y = n.y + dy * i;
      if (x === P.x && y === P.y) return n;
      if (blocked(x, y)) break;
    }
  }
  return null;
}
let quietSteps = 0;
function afterStep() {
  const n = trainerSees();
  if (n) { held.length = 0; if (n.hx === undefined) { n.hx = n.x; n.hy = n.y; } cutscene = { npc: n, t: 0, phase: 'alert', w: 0 }; sfx('alert'); return true; }
  if (castleStep()) return true;
  if (quietSteps > 0) { quietSteps--; return false; }
  if (cur.wild && cur.wild.length && tileOf(cur, P.x, P.y) === '"' && state.team.some(m => m.hp > 0) && Math.random() < 0.1) {
    held.length = 0; startWild(); return true;
  }
  return false;
}
function startWild() {
  const table = cur.wild.filter(r => !r[4] || r[4]()), total = table.reduce((a, r) => a + r[3], 0);
  let r = Math.random() * total, pick = table[0];
  for (const row of table) { r -= row[3]; if (r < 0) { pick = row; break; } }
  const level = pick[1] + Math.floor(Math.random() * (pick[2] - pick[1] + 1));
  if (state.steps <= state.repelUntil && level < state.team.find(m => m.hp > 0).level) return;
  enterBattle({ wild: true, foes: [makeMon(pick[0], level)], onEnd: res => { if (res === false) whiteout(); } }, 'wild');
}
// Przejście do walki: trawa się trzęsie (dzikie), błyski i paski zasłaniające ekran
let trans = null;
const TRANS_LEN = { wild: 1.75, trainer: 1.0 };
function enterBattle(opts, kind = 'trainer') {
  held.length = 0;
  let grass = null;
  if (kind === 'wild') {
    const near = [[0, 0], ...Object.values(DV)].map(([dx, dy]) => [P.x + dx, P.y + dy]).filter(([x, y]) => (x !== P.x || y !== P.y) && tileOf(cur, x, y) === '"');
    grass = near.length ? near[Math.floor(Math.random() * near.length)] : [P.x, P.y];
  }
  trans = { t: 0, opts, kind, grass }; sfx('start', kind === 'wild' ? 0.7 : 0);
}
function updateTrans(dt) {
  trans.t += dt;
  if (trans.t >= TRANS_LEN[trans.kind]) { const o = trans.opts; trans = null; startBattle(o); }
}
function renderTrans(time, camX, camY) {
  const T = trans, start = T.kind === 'wild' ? 0.75 : 0;
  if (T.grass && T.t < start) {
    const [gx, gy] = T.grass, sx = gx * TILE - camX, sy = gy * TILE - camY;
    const sh = Math.sin(time * 34) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(sx + 2, sy + 26, 28, 5);
    for (let i = 0; i < 7; i++) {
      const sway = Math.sin(time * 34 + i * 1.3) * 5 + sh, bx = sx - 1 + i * 5, by = sy + 31, hgt = 20 + (i % 3) * 4;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 3 + sway, by - hgt); ctx.lineTo(bx + 7, by); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#2f7a2c' : '#3e9a36'; ctx.fill();
      ctx.strokeStyle = 'rgba(20,50,20,.6)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.fillStyle = '#5fc24a';
    for (let i = 0; i < 4; i++) { const k = (T.t * 2.5 + i / 4) % 1; ctx.fillRect(sx + 4 + i * 8 + Math.sin(time * 20 + i) * 5, sy + 6 - k * 18, 4, 3); }
    const px = P.px - camX, py = P.py - camY - 30;
    box(px + 8, py, 16, 18, 4, '#ffffff', '#3a2a1a'); text('!', px + 16, py + 10, 'bold 14px', '#e8453a', 'center', 'middle');
    return;
  }
  const k = T.t - start;
  if (k < 0.3) { if (!state.noFlash && Math.floor(k / 0.075) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H); } return; }
  const c = Math.min(1, (k - 0.3) / 0.6), rows = 8, h = SCREEN_H / rows;
  ctx.fillStyle = '#111';
  for (let r = 0; r < rows; r++) {
    const w = SCREEN_W * Math.min(1, c * 1.15 - r * 0.02);
    if (w <= 0) continue;
    if (r % 2) ctx.fillRect(0, r * h, w, h + 1); else ctx.fillRect(SCREEN_W - w, r * h, w, h + 1);
  }
}
function resetMovedNpcs() { for (const id in NPCS) { const n = NPCS[id]; if (n.hx !== undefined) { n.x = n.hx; n.y = n.hy; } } }
function trainerTeam(tr) { return (typeof tr.team === 'function' ? tr.team() : tr.team).map(([id, l]) => trainerMon(id, l)); }
function trainerTalk(n) {
  const tr = n.trainer;
  if (state.beaten[n.id]) return openDialog(tr.after, { speaker:n, name: n.name });
  const left = (tr.needs || []).filter(h => !state.beaten[h]);
  if (left.length) return openDialog([left.length > 1 ? `Najpierw pokonaj moich pomocników! Zostało ich jeszcze: ${left.length}.` : 'Najpierw pokonaj mojego ostatniego pomocnika!',
    'Wróć, kiedy będziesz gotowa.'], { speaker:n, name: n.name });
  if (n.id==='sombra' && !state.flags.pieczec) return openDialog([castleHint()],{name:'Leo'});
  const challenge = tr.duo && state.flags.wsparcie ? [
    state.flags.wsparcie==='zwiad' ? 'Leo: Mój zwiad się opłacił. Za strażnikami są dwa znaki, słońce i księżyc!' : 'Leo: Pamiętasz nasz trening w Bosque? Powtórzmy to razem!',
    ...tr.challenge] : n.id==='sombra' && state.flags.nieznajoma
    ? [state.flags.uratowany ? 'Poznajesz mnie? Ten Mrokoperz z lasu wyzdrowiał dzięki Twojej Borówce.' : 'Poznajesz mój szalik? Spotkałyśmy się w lesie przy rannym Mrokoperzu.', ...tr.challenge] : tr.challenge;
  openDialog(challenge, { speaker:n, name: n.name, noSkip: true, onEnd: () => enterBattle({ trainer: n.name, npc: n, leader: !!tr.onWin || !!tr.leo,
    foes: trainerTeam(tr), duo:tr.duo, onEnd: win => {
      if (!win && tr.leo) {
        healTeam();
        return openDialog(['Hehe, tym razem ja wygrałem!', 'Twoje Solki odpoczęły. Spróbuj jeszcze raz, kiedy zechcesz!'], { speaker:n, name: n.name });
      }
      if (!win) return whiteout();
      state.beaten[n.id] = true;
      const amulet = state.team.some(m => m.held === 'amulet');
      const money = (tr.money !== undefined ? tr.money : 300) * (amulet ? 2 : 1);
      state.money += money;
      const lines = [...tr.lose];
      if (money) lines.push(`Dostajesz ${money} monet!${amulet ? ' (Amulet Monet podwaja nagrodę)' : ''}`);
      for (const k in tr.reward || {}) { state.bag[k] += tr.reward[k]; if (ITEMS[k].hold) state.flags['dar_' + n.id] = true; if (ITEMS[k].hold) lines.push(`Dostajesz przedmiot: ${ITEMS[k].name}! ${ITEMS[k].desc}`); if (ITEMS[k].tm) { state.flags['dar_' + n.id] = true; lines.push(`Dostajesz ${ITEMS[k].name}! ${ITEMS[k].desc}`); } }
      if (tr.onWin) { tr.onWin(); sfx('badge'); }
      const songLine = n.id==='sombra' ? lines.length : null;
      if (tr.winExtra) lines.push(...tr.winExtra);
      if (tr.healAfter) { healTeam(); lines.push('Twoje Solki zostają uleczone przed następną walką.'); }
      save();
      openDialog(lines, { speaker:n, name: n.name, songLine, onEnd: () => { if (tr.after_battle) tr.after_battle(); } });
    } }) });
}
function whiteout() {
  trail=null;
  healTeam();
  const r = state.respawn || { map: 'home', x: 5, y: 6, dir: 'up' };
  resetMovedNpcs();
  cur = MAPS[r.map]; P.x = r.x; P.y = r.y; P.dir = r.dir; P.moving = false;
  P.px = P.x * TILE; P.py = P.y * TILE; banner = 2.5; save();
  openDialog(state.respawn
    ? ['Twoje Solki są zmęczone...', 'Szybko wracasz do Domu Uzdrowiciela.', 'Pielęgniarka Sola leczy Twoje Solki. Znowu są pełne sił!']
    : ['Twoje Solki są zmęczone...', 'Szybko wracasz do domu.', 'Mama opiekuje się Solkami. Znowu są pełne sił!']);
}
function startWarp(to) { if (!cur.theme || !(MAPS[to.map] || {}).theme) sfx('door'); warp = { t: 0, to, switched: false }; }
function teleport(map, x, y, dir) { startWarp({ map, x, y, dir }); }

// Animacja leczenia: Solkule pojawiają się po kolei na maszynie, potem migają
let healAnim = null;
function startHealAnim(onDone) { held.length = 0; healAnim = { t: 0, n: Math.max(1, state.team.length), onDone }; sfx('healMachine', 0.2); }
function healAnimLen(h) { return h.n * 0.4 + 1.5; }
function renderHealAnim(camX, camY) {
  const h = healAnim; let mx = -1, my = -1;
  for (let y = 0; y < cur.h && mx < 0; y++) for (let x = 0; x < cur.w; x++) if (tileOf(cur, x, y) === 'q') { mx = x; my = y; break; }
  if (mx < 0) return;
  const shown = Math.min(h.n, Math.floor(h.t / 0.4) + 1), flashing = h.t > h.n * 0.4 + 0.2;
  for (let i = 0; i < shown; i++) {
    const bx = mx * TILE - camX + 9 + (i % 3) * 7, by = my * TILE - camY + 5 + Math.floor(i / 3) * 5;
    const on = flashing && Math.floor(h.t * 8) % 2 === 0;
    circle(ctx, bx, by, 3, on ? '#ffffff' : '#e8453a'); rect(ctx, bx - 3, by, 6, 1, '#333'); circle(ctx, bx, by, 1, '#fff');
  }
  if (flashing) { ctx.fillStyle = `rgba(255,190,215,${0.25 + 0.2 * Math.sin(h.t * 12)})`; ctx.fillRect(mx * TILE - camX - 8, my * TILE - camY - 8, TILE + 16, TILE + 8); }
}
function update(dt) {
  if (healAnim) {
    healAnim.t += dt;
    if (healAnim.t >= healAnimLen(healAnim)) { const f = healAnim.onDone; healAnim = null; f(); }
    return;
  }
  if (warp) {
    warp.t += dt * 3.5;
    if (warp.t >= 1 && !warp.switched) {
      warp.switched = true;
      const to = warp.to;
      const prev = cur;
      P.mdir=null; trail=null; resetMovedNpcs();
      cur = MAPS[to.map]; P.x = to.x; P.y = to.y; P.dir = to.dir; P.moving = false;
      P.px = P.x * TILE; P.py = P.y * TILE;
      resetBoulders(cur);
      if (prev.name !== cur.name) banner = 2.5;
      save();
    }
    if (warp.t >= 2) {
      warp = null;
      const scene = storyArrival();
      noteVisit(); save();
      if (scene) return;
      if (cur.onEnter) { const t = cur.onEnter(); if (t) openDialog(t); }
    }
    return;
  }
  if (trans) return updateTrans(dt);
  if (cutscene) {
    const cs = cutscene, n = cs.npc;
    cs.t += dt;
    if (cs.phase === 'alert') {
      if (cs.t > 0.8) { cs.phase = 'walk'; cs.steps = Math.abs(P.x - n.x) + Math.abs(P.y - n.y) - 1; cs.w = 0; }
    } else {
      if (cs.steps > 0) {
        cs.w += dt * 4;
        if (cs.w >= 1) { const [dx, dy] = DV[n.dir]; n.x += dx; n.y += dy; cs.steps--; cs.w = 0; }
      }
      if (cs.steps <= 0) { cutscene = null; P.dir = OPPOSITE[n.dir]; trainerTalk(n); }
    }
    return;
  }
  if (banner > 0 && !dialog) banner -= dt;
  if (dialog) { dialog.shown = Math.min(dialogLength(dialog), dialog.shown + dt * textSpeed()); return; }

  for (const b of cur.bpos || []) if (b.anim) { b.anim.t += dt * 5; if (b.anim.t >= 1) b.anim = null; }
  if (pushLock > 0) { pushLock -= dt; return; }
  if (P.moving) {
    const sand = tileOf(cur, P.tx, P.ty) === ':' || tileOf(cur, P.fx, P.fy) === ':';
    const speed = P.kind === 'slide' ? 9 : P.kind === 'jump' ? 3.4 : sand ? 3 : running || state.autoRun ? 8 : 4.5;   // kafelki na sekundę
    P.t += dt * speed; if (P.kind === 'walk') P.walk += dt * speed;
    if (P.t >= 1) {
      P.moving = false; P.x = P.tx; P.y = P.ty; bumped = null; state.steps = (state.steps || 0) + 1; journey(); save();
      P.px = P.x * TILE; P.py = P.y * TILE;
      const f = forcedDir(P.mdir);
      if (f) { startMove(f, 'slide'); return; }
      P.kind = 'walk';
      if (afterStep()) return;
    } else { P.px = (P.fx + (P.tx - P.fx) * P.t) * TILE; P.py = (P.fy + (P.ty - P.fy) * P.t) * TILE; }
  }
  if (!P.moving) {
    P.px = P.x * TILE; P.py = P.y * TILE;
    const d = held[held.length - 1] || tapDir;
    if(tapDir && tapDir===P.dir) P.turnHold=0;
    tapDir=null;
    if (!d) { P.walk = 0; P.turnHold=0; return; }
    if (d !== P.dir) { P.dir = d; P.turnHold = 0.08; return; }   // krótkie stuknięcie = tylko obrót
    if (P.turnHold > 0) { P.turnHold -= dt; return; }
    const [dx, dy] = DV[d];
    const nx = P.x + dx, ny = P.y + dy, key = nx + ',' + ny;
    const w = cur.warps[key];
    if (w) {
      P.walk = 0;
      if (!w.need || w.need()) {
        // pierwsze przejście przez odblokowaną drogę: krótka scenka
        if (w.unlock && !state.flags[w.unlock.flag]) {
          state.flags[w.unlock.flag] = true; held.length = 0;
          openDialog(w.unlock.lines, { onEnd: () => startWarp(w) }); return;
        }
        return startWarp(w);
      }
      if (bumped !== key) {
        bumped = key; held.length = 0;
        const txt = typeof w.locked === 'function' ? w.locked() : w.locked;
        openDialog(txt || closedRouteText());
      }
      return;
    }
    // murek: zeskok o dwa pola w jego stronę
    if (LEDGE_DIR[tileOf(cur, nx, ny)] === d && canSlide(nx + dx, ny + dy)) { held.length = 0; return startMove(d, 'jump'); }
    // głaz: przepchnij, jeśli za nim jest miejsce
    const bo = boulderAt(nx, ny);
    if (bo) {
      P.walk = 0;
      if (boulderFree(nx + dx, ny + dy)) { bo.anim = { fx: bo.x, fy: bo.y, t: 0 }; bo.x += dx; bo.y += dy; pushLock = 0.22; sfx('push'); }
      else if (bumped !== key) { bumped = key; held.length = 0; openDialog(['Głaz ani drgnie. Za nim nie ma miejsca.']); }
      return;
    }
    if (blocked(nx, ny)) {
      P.walk = 0;
      if (tileOf(cur, nx, ny) === 'B' && bumped !== key) { bumped = key; held.length = 0; openDialog(closedRouteText()); }
      return;
    }
    startMove(d, 'walk');
  }
}

// =====================================================================
//  RYSOWANIE ŚWIATA
// =====================================================================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const FONT = '"Trebuchet MS", Verdana, sans-serif';

function wrap(text, maxW) {
  const words = String(text).split(' '), lines = []; let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
function box(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function text(t, x, y, font, color, align = 'left', base = 'top') {
  if (touchLayout() && typeof t === 'string') t = t.replace(/Enter/g,'OK').replace(/Esc\b/g,'Wróć').replace(/Wróć (?:– )?wróć/gi,'Wróć').replace('M (Menu)','Menu');
  ctx.font = `${font} ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(t, x, y); ctx.textAlign = 'left';
}
function camAxis(p, mapPx, screen) {
  if (mapPx <= screen) return Math.round((mapPx - screen) / 2);
  return Math.round(Math.max(0, Math.min(mapPx - screen, p + 16 - screen / 2)));
}
const BALL_COLORS = { solkula: ['#e8761a', '#ffa53a'], superkula: ['#2a6ad0', '#4f9aff'], hiperkula: ['#2a2a2a', '#ffd447'],
  szybkakula: ['#d4a800', '#fff06a'], nocnakula: ['#1a2050', '#5a5aa0'], sieckula: ['#1f8a8a', '#5fd0c8'],
  leczkula: ['#d04a8a', '#ff9ac8'], zlotakula: ['#b07a10', '#ffe066'] };
function drawBall(sx, sy, kind) {   // Solkula: każdy rodzaj ma swój kolor
  ctx.fillStyle = 'rgba(20,16,40,.25)'; ctx.fillRect(sx + 10, sy + 19, 12, 2); ctx.fillRect(sx + 11, sy + 21, 10, 1);
  spr(ctx, `ball_${BALL_COLORS[kind] ? kind : 'solkula'}`, sx + 8, sy + 5);
}
function hpBar(x, y, w, h, frac) {
  frac = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frac > 0.5 ? '#3cc45a' : frac > 0.2 ? '#f2b630' : '#e8453a';
  ctx.fillRect(x, y, Math.round(w * frac), h);
}
function typePill(x, y, type) {
  ctx.font = `bold 11px ${FONT}`;
  const w = ctx.measureText(type).width + 14;
  box(x, y, w, 17, 8, TYPE_COLORS[type] || '#888');
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(type, x + 7, y + 9);
  return w;
}

function render(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const camX = camAxis(P.px, cur.w * TILE, SCREEN_W), camY = camAxis(P.py, cur.h * TILE, SCREEN_H);
  paintWorld(time,camX,camY);

  // migocząca woda
  const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE));
  for (let y = y0; y < Math.min(cur.h, y0 + VIEW_H + 2); y++) for (let x = x0; x < Math.min(cur.w, x0 + VIEW_W + 2); x++) {
    if (tileOf(cur, x, y) !== 'W' && tileOf(cur, x, y) !== '~') continue;
    for (let i = 0; i < 3; i++) {
      const a = Math.sin(time * 3 + hash(x, y, i) * 6.28);
      if (a < 0.3) continue;
      ctx.fillStyle = `rgba(255,255,255,${(a - 0.3) * 0.9})`;
      ctx.fillRect(x * TILE - camX + 7 + hash(x, y, i + 5) * 16, y * TILE - camY + 8 + hash(x, y, i + 7) * 14, 5, 2);
    }
  }
  if (cur.id === 'lab') for (const key in BALLS) {
    const id = BALLS[key];
    if (id === state.starter || id === state.rival) continue;
    const [bx, by] = key.split(',').map(Number);
    drawBall(bx * TILE - camX, by * TILE - camY);
  }
  for (const it of cur.items) if (!state.taken[it.key]) drawBall(it.x * TILE - camX, it.y * TILE - camY + 6, ITEMS[it.item].ball ? it.item : null);
  for (const b of cur.bpos || []) {
    const k = b.anim ? b.anim.t : 1, bx = b.anim ? b.anim.fx + (b.x - b.anim.fx) * k : b.x, by = b.anim ? b.anim.fy + (b.y - b.anim.fy) * k : b.y;
    spr(ctx, 'boulder', Math.round(bx * TILE - camX), Math.round(by * TILE - camY));
  }
  if (cur.winds) drawWinds(time, camX, camY);
  // krzaki z jagodami: owoce widać, kiedy krzak odrósł
  for (const bu of cur.bushes || []) if (bushReady(bu)) {
    const col = ITEMS[bu.berry].berry, sx = bu.x * TILE - camX, sy = bu.y * TILE - camY;
    [[6, 9], [17, 6], [11, 15], [19, 15], [5, 18]].forEach(([dx, dy]) => spr(ctx, `bb_${col.slice(1).toLowerCase()}`, sx + dx, sy + dy));
  }

  // postacie (od góry do dołu, żeby się dobrze zasłaniały)
  drawSeal(camX,camY);
  const people = npcsHere().map(n => {
    const walking = cutscene && cutscene.npc === n && cutscene.phase === 'walk' && cutscene.steps > 0;
    const [dx, dy] = walking ? DV[n.dir] : [0, 0], w = walking ? cutscene.w : 0;
    return { n, px: (n.x + dx * w) * TILE, py: (n.y + dy * w) * TILE, dir: n.dir, frame: walking ? [0, 1, 0, 2][Math.floor(cutscene.w * 4) % 4] : 0 };
  });
  if (cur.id==='las' && state.flags.wspolnyLas && !state.visited.city8 && P.mdir) {
    const dir=P.moving && P.previousDir ? P.previousDir : P.mdir;
    const [dx,dy]=DV[dir], t=P.moving?P.t:1;
    const x=P.fx-dx*(1-t), y=P.fy-dy*(1-t);
    if(!blocked(Math.round(x),Math.round(y))) people.push({n:NPCS.leo_las,px:x*TILE,py:y*TILE,dir,frame:P.moving?1:0});
  }
  addBuddy(people);
  people.push({ player: true, px: P.px, py: P.py, dir: P.dir, frame: P.moving && P.kind === 'walk' ? [0, 1, 0, 2][Math.floor(P.walk * 2) % 4] : 0 });
  people.sort((a, b) => a.py - b.py);
  for (const p of people) {
    const sx = Math.round(p.px - camX), sy = Math.round(p.py - camY);
    if(p.buddy){drawBuddy(p.buddy,sx,sy,time);continue}
    if (p.n && p.n.creature) {   // legendarny Solek stoi na mapie
      const img = CREATURES[p.n.creature].img;
      if (p.n.pet) {   // zwykły Solek obok właściciela: mniejszy, podskakuje
        const hop = Math.max(0, Math.sin(time * 4 + p.n.x * 1.7)) * 3;
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx + 16, sy + 27, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save(); if (p.n.dir === 'left') { ctx.translate(sx * 2 + 32, 0); ctx.scale(-1, 1); }
        ctx.drawImage(img, sx + 2, sy - 2 - hop, 28, 28); ctx.restore();
        continue;
      }
      const bob = Math.sin(time * 3) * 2;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx + 16, sy + 28, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, sx - 8, sy - 20 + bob, 48, 48);
      continue;
    }
    ctx.fillStyle = 'rgba(20,16,40,.25)';
    ctx.beginPath(); ctx.ellipse(sx + 16, sy + 26, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    const hop = p.player && P.moving && P.kind === 'jump' ? Math.round(Math.sin(P.t * Math.PI) * 12) : 0;
    ctx.drawImage((p.player ? playerSprites() : spritesOf(p.n))[p.dir + p.frame], sx, sy - 12 - hop);
    if (p.player) {
      const stX = P.moving && P.t > 0.5 ? P.tx : P.x, stY = P.moving && P.t > 0.5 ? P.ty : P.y;
      if (tileOf(cur, stX, stY) === '"') {
        grassFront(sx,sy+18);
      }
    }
  }
  if (cur.dim) { ctx.fillStyle = cur.dim; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H); }
  if (cur.fireflies) drawFireflies(time, camX, camY);
  if (cur.mist) drawMist(time, camX, camY);
  if (cur.dark) drawDark(camX, camY);
  if (cur.theme === 'noc' || cur.theme === 'grota') { ctx.fillStyle = cur.theme === 'noc' ? 'rgba(20,20,70,.22)' : 'rgba(30,10,40,.18)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H); }
  if (cur.theme === 'snieg') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 40; i++) {
      const fx = (hash(i, 1) * SCREEN_W + time * 12 * (0.5 + hash(i, 2))) % SCREEN_W;
      const fy = (hash(i, 3) * SCREEN_H + time * 30 * (0.6 + hash(i, 4))) % SCREEN_H;
      ctx.fillRect(fx, fy, 2, 2);
    }
  }
  // wykrzyknik nad trenerem, który Cię zobaczył
  if (cutscene && cutscene.phase === 'alert') {
    const n = cutscene.npc, sx = n.x * TILE - camX, sy = n.y * TILE - camY - 30;
    box(sx + 8, sy, 16, 18, 4, '#ffffff', '#3a2a1a');
    text('!', sx + 16, sy + 10, 'bold 14px', '#e8453a', 'center', 'middle');
  }
  // nazwa miejsca
  if (banner > 0) {
    ctx.globalAlpha = Math.min(1, banner);
    ctx.font = `bold 15px ${FONT}`;
    const w = ctx.measureText(cur.name).width + 26;
    box(8, 8, w, 30, 8, '#fffaf0', '#c0501f');
    text(cur.name, 21, 24, 'bold 15px', '#7a2e10', 'left', 'middle');
    ctx.globalAlpha = 1;
  }
  // pierwszy Solek z drużyny (prawy górny róg)
  const m = state.team[0];
  if (m) {
    const c = CREATURES[m.id];
    ctx.font = `bold 13px ${FONT}`;
    const w = ctx.measureText(monName(m)).width + 50;
    box(SCREEN_W - w - 8, 8, w, 36, 8, 'rgba(255,250,240,.92)', c.typeColor);
    ctx.drawImage(c.img, SCREEN_W - w, 10, 32, 32);
    text(monName(m), SCREEN_W - w + 36, 21, 'bold 13px', '#2a1f14', 'left', 'middle');
    hpBar(SCREEN_W - w + 36, 31, w - 46, 5, m.hp / statsOf(m).maxHp);
  }
  if (healAnim && mode === 'world') renderHealAnim(camX, camY);
  buddyNews(time);
  if (dialog && mode === 'world') drawDialog(time);
  if (trans && mode === 'world') renderTrans(time, camX, camY);
  if (warp) {
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0, warp.t < 1 ? warp.t : 2 - warp.t)})`;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }
}

// --- efekty terenu ---
function drawWinds(time, camX, camY) {
  // w Arenie podłoga jest jasna jak chmurki, więc wiatr jest tu niebieski i wyraźniejszy
  const gym = !!cur.gymDeco, n = gym ? 3 : 2;
  ctx.strokeStyle = gym ? 'rgba(40,110,190,.85)' : 'rgba(255,255,255,.75)'; ctx.lineWidth = gym ? 2 : 1.5;
  for (const k in cur.winds) {
    const [x, y] = k.split(',').map(Number), sx = x * TILE - camX, sy = y * TILE - camY;
    if (sx < -TILE || sy < -TILE || sx > SCREEN_W || sy > SCREEN_H) continue;
    const [dx, dy] = DV[cur.winds[k]];
    if (gym) { ctx.fillStyle = `rgba(90,160,230,${0.16 + 0.06 * Math.sin(time * 4 + x + y)})`; ctx.fillRect(sx, sy, TILE, TILE); }
    for (let i = 0; i < n; i++) {
      const o = ((time * 70 + hash(x, y, i) * 32) % 40) - 4, a = 6 + hash(x, y, i + 3) * 18;
      const px = sx + (dx ? (dx > 0 ? o : 32 - o) : a), py = sy + (dy ? (dy > 0 ? o : 32 - o) : a);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - dx * 9, py - dy * 9); ctx.stroke();
    }
  }
}
function drawFireflies(time, camX, camY) {
  for (const [x, y] of cur.fireflies) for (let i = 0; i < 3; i++) {
    const a = 0.5 + 0.5 * Math.sin(time * 3 + hash(x, y, i) * 9);
    const fx = x * TILE - camX + 6 + hash(x, y, i + 1) * 20 + Math.sin(time * 1.3 + i) * 4;
    const fy = y * TILE - camY + 2 + hash(x, y, i + 2) * 16 + Math.cos(time * 1.7 + i) * 4;
    ctx.fillStyle = `rgba(255,240,120,${0.25 * a})`; ctx.fillRect(fx - 2, fy - 2, 6, 6);
    ctx.fillStyle = `rgba(255,250,190,${0.9 * a})`; ctx.fillRect(fx, fy, 2, 2);
  }
}
let fxCanvas = null;
function overlayWithHole(color, r0, r1) {
  if (!fxCanvas) { fxCanvas = document.createElement('canvas'); fxCanvas.width = SCREEN_W; fxCanvas.height = SCREEN_H; }
  const g = fxCanvas.getContext('2d'), camX = camAxis(P.px, cur.w * TILE, SCREEN_W), camY = camAxis(P.py, cur.h * TILE, SCREEN_H);
  const cx = P.px - camX + 16, cy = P.py - camY + 10;
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SCREEN_W, SCREEN_H);
  g.fillStyle = color; g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  g.globalCompositeOperation = 'destination-out';
  const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.drawImage(fxCanvas, 0, 0);
}
// Grota: bez Latarenki widać tylko kawałek wokół bohaterki
function drawDark() { state.bag.latarenka ? overlayWithHole('rgba(10,4,20,.45)', 110, 260) : overlayWithHole('rgba(8,4,16,.95)', 24, 64); }
// Mgła: gęstnieje i rzednie, kiedy zawieje wiatr
function drawMist(time) {
  const clear = Math.max(0, Math.sin(time * 0.45)) ** 3;
  overlayWithHole(`rgba(222,226,238,${(0.9 - clear * 0.55).toFixed(3)})`, 30 + clear * 60, 96 + clear * 120);
}

// Portret używa tego samego wyglądu co postać na mapie i podczas walki.
// W scenach z kilkoma rozmówcami wybieramy postać dla konkretnej kwestii.
const sceneSpeakers=new Map([
  ['Leo',NPCS.leo],['Profesor',NPCS.profesor],['Sombra',NPCS.sombra],['Astronomka',NPCS.astronomka],
  ['Członek Klubu Cienia',NPCS.posterunek],['Strażnik Bramy Odznak',NPCS.straznik_bramy],
  ['Strażnik drogi',{id:'szlak_dyzur',name:'Strażnik drogi'}],
  ['Strażnik',{id:'turniej_dyzur',name:'Strażnik'}],
  ['Robotnik',{id:'remont_drogi',name:'Robotnik'}]
]);
function dialogSpeaker(d) {
  if(d.portraitLine===d.i) return d.portrait;
  d.portraitLine=d.i;
  const line=d.lines[d.i], colon=line.indexOf(': ');
  const prefix=colon>0 ? line.slice(0,colon) : '';
  const cue=sceneSpeakers.get(prefix);
  let n=cue || d.voices?.[d.i] || d.speaker;
  if(!n && d.name) {
    // Starsze sceny po walce, leczeniu i zakupach podają tylko nazwę.
    n=cur.npcs.map(id=>NPCS[id]).find(p=>p.name===d.name)
      || Object.values(NPCS).find(p=>p.name===d.name);
  }
  if(!n || n.creature) return d.portrait=null;
  const name=cue ? (prefix==='Sombra' ? prefix : n.name) : d.name || n.name;
  return d.portrait={npc:n,name,line:cue ? line.slice(colon+2) : line};
}
function dialogLength(d) {
  const speaker=dialogSpeaker(d);
  return (speaker ? speaker.line : d.lines[d.i]).length;
}
// Osobna pamięć dla rozmów. Nie trzeba renderować dwóch póz bojowych,
// kiedy gracz tylko rozmawia z mieszkańcem.
const dialogueArt=new Map();
function portraitOf(n) {
  const id=/^leo/.test(n.id) ? 'leo' : n.id+(n.free ? '+' : '');
  if(!dialogueArt.has(id)) {
    const img=paintTrainer(lookOf(n),id,n.id==='profesor'||isWoman(n),0,true);
    dialogueArt.set(id,img);
  }
  return dialogueArt.get(id);
}
function drawSpeaker(s,bx,by) {
  const img=portraitOf(s.npc);
  const ink='#3a2a1a', paper='#fffaf0', x=bx+9, bottom=by-15;
  ctx.font='bold 14px '+FONT;
  const w=Math.min(180,Math.max(104,Math.ceil(ctx.measureText(s.name).width)+18));
  const mid=x+Math.floor(w/2);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  box(mid-51,bottom-91,102,100,10,paper,ink);
  box(mid-47,bottom-87,94,92,7,'#ffe7b0');
  // Kadr kończy się tuż poniżej barków. Wysokość zależy m.in. od wieku postaci.
  ctx.drawImage(img,TP_CX-33,img.shoulderY-49,66,60,mid-49,bottom-90,99,90);
  box(x,bottom-2,w,24,6,'#ad441e',ink);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=paper;
  ctx.fillText(s.name,mid,bottom+10,w-12);
  ctx.restore();
}

function drawDialog(time) {
  const d = dialog;
  if (d.creature) {   // karta Solka
    const c = CREATURES[d.creature];
    const cw = 150, ch = 150, cx = (SCREEN_W - cw) / 2, cy = 30;
    box(cx, cy, cw, ch, 12, '#fffaf0', c.typeColor);
    ctx.drawImage(c.img, cx + 27, cy + 8, 96, 96);
    text(c.name, cx + cw / 2, cy + 106, 'bold 16px', '#2a1f14', 'center');
    text(c.type, cx + cw / 2, cy + 127, 'bold 12px', c.typeColor, 'center');
  }
  const bx = 8, by = SCREEN_H - 84, bw = SCREEN_W - 16, bh = 76;
  box(bx, by, bw, bh, 10, '#fffaf0', '#3a2a1a');
  const speaker = dialogSpeaker(d);
  if(speaker) drawSpeaker(speaker,bx,by);
  else if (d.name) {
    ctx.font = `bold 13px ${FONT}`;
    const nw = ctx.measureText(d.name).width + 20;
    box(bx + 12, by - 14, nw, 22, 6, '#c0501f');
    text(d.name, bx + 22, by - 3, 'bold 13px', '#fffaf0', 'left', 'middle');
  }
  ctx.font = `bold 15px ${FONT}`; ctx.textBaseline = 'top'; ctx.fillStyle = '#2a1f14';
  const lines = wrap(speaker ? speaker.line : d.lines[d.i], bw - 36);
  let left = Math.floor(d.shown);
  lines.forEach((ln, i) => {
    if (left <= 0) return;
    ctx.fillText(ln.slice(0, left), bx + 16, by + 12 + i * 21);
    left -= ln.length + 1;
  });
  if (dialogAtChoice()) {
    ctx.font = `bold 15px ${FONT}`;
    const MAXC = 7, n = Math.min(MAXC, d.choice.length);
    d.ctop = Math.max(0, Math.min(d.ctop || 0, d.sel, d.choice.length - n)); if (d.sel >= d.ctop + n) d.ctop = d.sel - n + 1;
    const cw = Math.max(...d.choice.map(o => ctx.measureText(o).width)) + 44, chh = n * 26 + 14;
    const cx = bx + bw - cw, cy = by - chh - 8;
    box(cx, cy, cw, chh, 10, '#fffaf0', '#3a2a1a');
    d.choice.slice(d.ctop, d.ctop + n).forEach((o, r) => { const i = d.ctop + r;
      text((i === d.sel ? '▶ ' : '   ') + o, cx + 14, cy + 10 + r * 26, 'bold 15px', i === d.sel ? '#c0501f' : '#2a1f14'); });
    if (d.ctop > 0) text('▲', cx + cw - 16, cy + 6, 'bold 10px', '#c0501f', 'center');
    if (d.ctop + n < d.choice.length) text('▼', cx + cw - 16, cy + chh - 14, 'bold 10px', '#c0501f', 'center');
  } else if (d.shown >= dialogLength(d) && Math.floor(time * 2.5) % 2 === 0) {
    ctx.fillStyle = '#c0501f';
    ctx.beginPath(); ctx.moveTo(bx + bw - 26, by + bh - 20); ctx.lineTo(bx + bw - 14, by + bh - 20);
    ctx.lineTo(bx + bw - 20, by + bh - 12); ctx.fill();
  }
}
// Klawisze dla trybów innych niż chodzenie (uzupełniane w kolejnych plikach)
const MODE_KEYS = {};
// Wspólne strzałki w pionowych listach. Lista jest zapętlona: z pierwszej pozycji
// strzałka w górę idzie na ostatnią, z ostatniej w dół na pierwszą. Przytrzymany
// klawisz zatrzymuje się na końcu listy, przeskok robi dopiero nowe wciśnięcie.
function listNav(e, sel, n) {
  const d = KEY_DIR[e.code];
  if (!d || n <= 0) return sel;
  return wrapStep(sel, d === 'down' ? 1 : d === 'up' ? -1 : 0, n, e.repeat);
}
function wrapStep(sel, step, n, held) {
  if (!step || n <= 0) return sel;
  const next = sel + step;
  if (next >= 0 && next < n) return next;
  return held ? sel : (next + n) % n;
}
// Dialog używany też w trybach menu (klawisze dialogu)
function dialogKey(e) {
  const d = KEY_DIR[e.code];
  if (d && dialogAtChoice() && !e.repeat && (d === 'up' || d === 'down'))
    dialog.sel = (dialog.sel + (d === 'down' ? 1 : -1) + dialog.choice.length) % dialog.choice.length;
  if (isOk(e) && !e.repeat) advance();
}
