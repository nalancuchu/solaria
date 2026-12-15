// =====================================================================
//  WALKA
// =====================================================================
let battle = null;
const MAIN_MENU = ['Atak', 'Drużyna', 'Plecak', 'Uciekaj'];
const BAG_ORDER = Object.keys(ITEMS);
const ownedItems = () => BAG_ORDER.filter(k => state.bag[k] > 0);   // w plecaku widać tylko to, co masz
const BAG_ROWS = 6;   // ile przedmiotów widać naraz (reszta po przewinięciu)
const scrollTop = (sel, top, rows) => sel < top ? sel : sel >= top + rows ? sel - rows + 1 : top;

// Trener wysyła Solka (sekundy): zamach, rzut, Solkula ląduje i się otwiera, koniec.
// lead – ile wcześniej trener musi dopiero wejść na ekran (przy kolejnych Solkach)
const SEND = { throw: 0.25, pop: 1.0, end: 1.5, lead: 0.45 };

// startBattle({ trainer: 'Imię', npc: postać z mapy (duży obrazek na początku) lub wild: true, foes: [Solki], onEnd(wynik) })
// wynik: true – wygrana, false – przegrana, 'run' – ucieczka, 'caught' – złapany
function startBattle(opts) {
  held.length = 0; dialog = null;
  const me = state.team.find(m => m.hp > 0) || state.team[0];
  const foe = opts.foes[0];
  battle = Object.assign({ me, foe, turn:0, foeIndex: 0, queue: [], cur: null, menu: null, sel: 0, used: new Set([me]),
    friends:new Set([me]), bondUsed:new Set(),
    // ostatnie wybory gracza: kursor wraca na nie w kolejnej turze
    last: { main: 0, moves: new Map(), bag: null, bagIdx: 0 },
    show: { me: me.hp, foe: foe.hp }, shake: null, faint: { me: 0, foe: 0 }, intro: 0, ball: null, caught: false,
    theme: cur.theme || (cur.floorColor ? 'hala' : 'gaj'), floorColor: cur.floorColor,
    view: { me, foe }, stages: { me: freshStages(), foe: freshStages() }, showStages: { me: freshStages(), foe: freshStages() }, showCond: { me: null, foe: null }, sashUsed: new Set() }, opts);
  battle.foeOut = !battle.npc;   // Solek trenera czeka w Solkuli, dziki jest od razu
  mode = 'battle';
  state.seen[foe.id] = true;
  if (battle.duo) {
    battle.partner=makeMon(rivalAt(3),42);
    battle.other=battle.foes[1];
    state.seen[battle.other.id]=true;
    say('Leo wysyła do walki: '+CREATURES[battle.partner.id].name+'! Razem przeciw dwóm strażnikom!');
  }
  const fc = CREATURES[foe.id];
  if (opts.legend) say(`Legendarny Solek ${fc.name} staje do walki!`);
  else if (opts.fished) say(`Na haczyku jest dziki Solek: ${fc.name}!`);
  else if (opts.wild) say(`Z wysokiej trawy wyskakuje dziki Solek: ${fc.name}!`);
  else { say(`${opts.trainer} chce się z Tobą zmierzyć!`); sendFoe(foe, 0); }
  say(`Naprzód, ${monName(me)}!`);
}
function say(t) { battle.queue.push({ say: t }); }
function push(item) { battle.queue.push(item); }
function sendFoe(m, lead) {
  const label = `${battle.trainer} wysyła do walki: ${monName(m)}!`;
  if (battle.npc) push({ send: m, lead, label });
  push({ say: label, full: !!battle.npc });   // po rzucie napis już stoi i czeka na Enter
  if (!battle.npc) push({ fn: () => foeEnters(m) });
}
function foeEnters(m) {
  const b = battle;
  b.view.foe = m; b.show.foe = m.hp; b.faint.foe = 0; b.showStages.foe = freshStages(); b.showCond.foe = null; b.foeOut = true;
}

// Stopnie statystyk w walce (od −6 do +6). Znikają po zmianie Solka i po walce.
const freshStages = () => ({ atk: 0, def: 0, spd: 0, acc: 0 });
const stageMult = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const accMult = s => s >= 0 ? (3 + s) / 3 : 3 / (3 - s);
function battleStats(side) {
  const m = battle[side], st = statsOf(m), g = battle.stages[side], c = m.cond && m.cond.kind;
  return { maxHp: st.maxHp, atk: st.atk * stageMult(g.atk) * (c === 'burn' ? 0.75 : 1),
           def: st.def * stageMult(g.def), spd: st.spd * stageMult(g.spd) * (c === 'para' ? 0.5 : 1) };
}

// =====================================================================
//  STANY: zatrucie, poparzenie, paraliż, sen, zamrożenie
//  Czasem (rzadko) wywołują je ataki niektórych żywiołów. Mijają po walce.
// =====================================================================
const CONDS = {
  poison: { name: 'Zatruty',   color: '#8e5bd0', got: 'jest zatruty!',      tick: 1 / 8 },
  burn:   { name: 'Poparzony', color: '#e0562a', got: 'jest poparzony!',    tick: 1 / 16 },
  para:   { name: 'Paraliż',   color: '#d4a800', got: 'jest sparaliżowany! Może nie móc się ruszyć.' },
  sleep:  { name: 'Śpi',       color: '#6a7f99', got: 'zasypia!' },
  freeze: { name: 'Zamrożony', color: '#3aa3d0', got: 'zamarza w bryłę lodu!' },
};
// który żywioł wywołuje jaki stan i z jaką szansą (na trafienie)
const COND_BY_TYPE = { 'Owadzi': ['poison', 0.1], 'Cienisty': ['poison', 0.1], 'Ognisty': ['burn', 0.1],
  'Elektryczny': ['para', 0.1], 'Lodowy': ['freeze', 0.08], 'Gwiezdny': ['sleep', 0.08] };
// Solek nie dostaje stanu swojego żywiołu (ognisty się nie poparzy itd.)
const COND_IMMUNE = { poison: ['Owadzi', 'Cienisty'], burn: ['Ognisty'], para: ['Elektryczny'], freeze: ['Lodowy'], sleep: ['Gwiezdny'] };
function showCond(side) { const m = battle[side], c = m.cond ? m.cond.kind : null; push({ fn: () => { battle.showCond[side] = c; } }); }
function tryCondition(defSide, mv) {
  const rule = COND_BY_TYPE[mv.type], def = battle[defSide];
  if (!rule || def.hp <= 0 || def.cond || Math.random() >= rule[1]) return;
  const kind = rule[0];
  if (COND_IMMUNE[kind].includes(CREATURES[def.id].type)) return;
  def.cond = { kind, turns: kind === 'sleep' ? 1 + Math.floor(Math.random() * 3) : kind === 'freeze' ? 3 : 0 };
  push({ fx: defSide, up: false });
  showCond(defSide);
  say(`${sideLabel(defSide)} ${CONDS[kind].got}`);
  if (def.held && ITEMS[def.held].cure === 'all') {
    say(`${sideLabel(defSide)} zjada niesioną jagodę: ${ITEMS[def.held].name}!`);
    def.held = null; def.cond = null; showCond(defSide);
    push({ fx: defSide, up: true, heal: true }); say('Już po kłopocie!');
  }
}
// Czy Solek może się ruszyć w tej turze? (sen, zamrożenie, paraliż)
function canAct(side) {
  const m = battle[side], c = m.cond;
  if (!c) return true;
  const who = sideLabel(side);
  if (c.kind === 'sleep') {
    if (c.turns > 0) { c.turns--; say(`${who} śpi smacznie... Zzz...`); return false; }
    m.cond = null; showCond(side); say(`${who} budzi się!`); return true;
  }
  if (c.kind === 'freeze') {
    if (c.turns > 0 && Math.random() > 0.3) { c.turns--; say(`${who} jest zamrożony i nie może się ruszyć!`); return false; }
    m.cond = null; showCond(side); say(`${who} rozmarza!`); return true;
  }
  if (c.kind === 'para' && Math.random() < 0.25) { say(`${who} jest sparaliżowany i nie może się ruszyć!`); return false; }
  return true;
}
// Niesiona jagoda: Solek zjada ją sam, kiedy jej potrzebuje (nie traci przy tym tury)
function checkBerry(side) {
  const m = battle[side];
  if (!m.held || m.hp <= 0) return;
  const it = ITEMS[m.held], max = statsOf(m).maxHp;
  if (!it.berry) return;
  if (it.heal && m.hp <= max / 2) {
    m.hp = Math.min(max, m.hp + it.heal); m.held = null;
    say(`${sideLabel(side)} zjada niesioną jagodę: ${it.name}. Mniam!`);
    push({ fx: side, up: true, heal: true }); push({ hp: side, to: m.hp });
  } else if (it.boost && m.hp <= max / 3) {
    m.held = null;
    say(`${sideLabel(side)} zjada niesioną jagodę: ${it.name}. Mniam!`);
    for (const k in it.boost) changeStage(side, k, it.boost[k]);
  }
}
// Koniec tury: trucizna i oparzenie zabierają trochę zdrowia. Zwraca stronę, która padła.
function endOfTurn() {
  for (const side of ['foe', 'me']) {
    const m = battle[side];
    if (m.held === 'koszyk' && m.hp > 0 && m.hp < statsOf(m).maxHp) {
      m.hp = Math.min(statsOf(m).maxHp, m.hp + Math.max(1, Math.floor(statsOf(m).maxHp / 16)));
      say(`${sideLabel(side)} podjada z Koszyka Piknikowego.`); push({ hp: side, to: m.hp });
    }
  }
  for (const side of ['foe', 'me']) {
    const m = battle[side], c = m.cond;
    if (!c || !CONDS[c.kind].tick || m.hp <= 0) continue;
    m.hp = Math.max(0, m.hp - Math.max(1, Math.floor(statsOf(m).maxHp * CONDS[c.kind].tick)));
    say(`${sideLabel(side)} ${c.kind === 'poison' ? 'cierpi od trucizny' : 'cierpi od oparzenia'}!`);
    push({ hp: side, to: m.hp });
    if (m.hp === 0) { push({ faint: side }); say(`${monName(m)} nie może dalej walczyć!`); return side; }
    checkBerry(side);
  }
  return null;
}
function damage(att, def, mv) {
  const a = battleStats(att === battle.me ? 'me' : 'foe'), d = battleStats(def === battle.me ? 'me' : 'foe');
  const eff = effectiveness(mv.type, CREATURES[def.id].type);
  const same = (mv.type === CREATURES[att.id].type ? 1.2 : 1) * (att.held && ITEMS[att.held].boostType === mv.type ? 1.2 : 1);
  const base = ((2 * att.level / 5 + 2) * mv.power * a.atk / d.def) / 50 + 2;
  return { dmg: Math.max(1, Math.floor(base * eff * same * (0.85 + Math.random() * 0.15))), eff };
}
function foeMove() {
  const b = battle, moves = movesOf(b.foe);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const useful = id => {   // nie ma sensu leczyć się przy pełnym zdrowiu ani podnosić czegoś bez końca
    const mv = MOVES[id];
    if (mv.heal) return b.foe.hp < statsOf(b.foe).maxHp * 0.6;
    if (mv.self) return Object.keys(mv.self).some(k => b.stages.foe[k] < 4);
    if (mv.foe) return Object.keys(mv.foe).some(k => b.stages.me[k] > -4);
    return false;
  };
  const status = moves.filter(id => MOVES[id].status && useful(id));
  const attacks = moves.filter(id => !MOVES[id].status);
  const healNow = status.some(id => MOVES[id].heal);
  if (status.length && Math.random() < (healNow ? 0.5 : 0.3)) return pick(status);
  if (!attacks.length) return pick(moves);
  if (!b.wild && Math.random() < 0.6) {   // trenerzy często wybierają najlepszy ruch
    const score = id => MOVES[id].power * effectiveness(MOVES[id].type, CREATURES[b.me.id].type) * (MOVES[id].type === CREATURES[b.foe.id].type ? 1.2 : 1);
    return attacks.slice().sort((x, y) => score(y) - score(x))[0];
  }
  return pick(attacks);
}
function sideLabel(side) { return side === 'me' ? monName(battle.me) : foeLabel(); }
function changeStage(side, stat, n) {
  const b = battle, now = b.stages[side][stat], next = Math.max(-6, Math.min(6, now + n));
  const who = sideLabel(side), name = STAT_NAMES[stat];
  if (next === now) { say(`${who}: ${name} nie może już bardziej ${n > 0 ? 'wzrosnąć' : 'spaść'}!`); return; }
  b.stages[side][stat] = next;
  push({ fx: side, up: n > 0 });
  push({ fn: () => { b.showStages[side][stat] = next; } });
  const big = Math.abs(next - now) >= 2;
  say(`${who}: ${name} ${n > 0 ? (big ? 'mocno rośnie' : 'rośnie') : (big ? 'mocno spada' : 'spada')}!`);
}
function useStatusMove(side, mv) {
  const b = battle, defSide = side === 'me' ? 'foe' : 'me', att = b[side];
  if (mv.heal) {
    const max = statsOf(att).maxHp;
    if (att.hp >= max) { say(`${sideLabel(side)} jest w pełni sił. Nic się nie dzieje.`); return; }
    att.hp = Math.min(max, att.hp + Math.ceil(max * mv.heal));
    push({ fx: side, up: true, heal: true });
    push({ hp: side, to: att.hp });
    say(`${sideLabel(side)} odzyskuje siły!`);
  }
  for (const k in mv.self || {}) changeStage(side, k, mv.self[k]);
  for (const k in mv.foe || {}) changeStage(defSide, k, mv.foe[k]);
}
function foeLabel() {
  const n = CREATURES[battle.foe.id].name;
  return battle.wild ? (battle.legend ? n : `Dziki ${n}`) : `${n} (${battle.trainer})`;
}
// Atak jednej strony. Zwraca stronę, która padła ('me' / 'foe'), albo null.
function attack(side, moveId) {
  const att = battle[side], defSide = side === 'me' ? 'foe' : 'me', def = battle[defSide];
  const mv = MOVES[moveId];
  if (!canAct(side)) return null;
  if(moveId==='blaskWiezi')battle.bondUsed.add(att);
  say(`${side === 'me' ? monName(att) : foeLabel()} używa: ${mv.name}!`);
  const selfOnly = mv.status && !mv.foe;
  if (!selfOnly && Math.random() * 100 >= mv.acc * accMult(battle.stages[side].acc)) {
    push({ anim: moveId, side, miss: true }); say('Pudło! Atak nie trafił.'); return null;
  }
  if (!mv.heal || att.hp < statsOf(att).maxHp) push({ anim: moveId, side });   // leczenie przy pełnym zdrowiu nic nie robi
  if (mv.status) { useStatusMove(side, mv); return null; }
  const { dmg, eff } = damage(att, def, mv);
  const wasFull = def.hp >= statsOf(def).maxHp;
  def.hp = Math.max(0, def.hp - dmg);
  let sash = false;
  if (def.hp === 0 && wasFull && def.held === 'pas' && !battle.sashUsed.has(def)) { def.hp = 1; battle.sashUsed.add(def); sash = true; }
  push({ shake: defSide, eff });
  push({ hp: defSide, to: def.hp });
  if (eff > 1) say('Super skuteczne!');
  if (eff < 1) say('Mało skuteczne...');
  if (sash) say(`${sideLabel(defSide)} wytrzymuje cios dzięki Pasowi Wytrwałości!`);
  if (att.held === 'muszla' && att.hp > 0 && att.hp < statsOf(att).maxHp) {
    att.hp = Math.min(statsOf(att).maxHp, att.hp + Math.max(1, Math.floor(dmg / 8)));
    push({ hp: side, to: att.hp }); say(`Dzwoniąca Muszla: ${sideLabel(side)} odzyskuje trochę zdrowia.`);
  }
  if (def.hp > 0) { tryCondition(defSide, mv); checkBerry(defSide); return null; }
  push({ faint: defSide });
  say(`${monName(def)} nie może dalej walczyć!`);
  return defSide;
}
// Druga para w zamku działa samodzielnie. Ocalały Solek pomaga przy pierwszym rywalu.
function pairTurn() {
  const b=battle;
  const hit=(a,d,who)=>{
    if(!a.hp || !d.hp) return;
    const move=movesOf(a).map(k=>MOVES[k]).filter(m=>!m.status && m.power).sort((x,y)=>y.power-x.power)[0];
    const power=move ? move.power : 35;
    const mult=move ? effectiveness(move.type,CREATURES[d.id].type) : 1;
    const value=Math.max(1,Math.floor(((2*a.level/5+2)*power*statsOf(a).atk/statsOf(d).def/50+2)*mult));
    d.hp=Math.max(0,d.hp-value);
    if(d===b.me || d===b.foe) {
      say(who+' pomaga! '+monName(d)+' traci '+value+' HP.');
      const side=d===b.me?'me':'foe';
      push({hp:side,to:d.hp});
      if(!d.hp) push({faint:side});
      else checkBerry(side);
    }
    if(d===b.other && d.hp===0) say('Leo: Teraz pomogę Tobie!');
    if(!d.hp) say(monName(d)+' nie ma już siły!');
  };
  if(b.partner.hp && b.other && b.other.hp) {
    hit(b.partner,b.other,'Leo');
    hit(b.other,b.partner,'Strażnik');
  } else if(b.partner.hp) hit(b.partner,b.foe,'Leo');
  else if(b.other && b.other.hp) hit(b.other,b.me,'Strażnik');
  return !b.foe.hp?'foe':!b.me.hp?'me':null;
}
function afterFaint(side) {
  if(!side && battle.duo) side=pairTurn();
  if (side === 'foe') return foeFainted();
  if (side === 'me') return meFainted();
}
function foeTurn() { battle.turn = (battle.turn || 0) + 1; afterFaint(attack('foe', foeMove()) || endOfTurn()); }
function playTurn(moveId) {
  battle.menu = null; battle.turn = (battle.turn || 0) + 1;
  const fm = foeMove();
  const meFirst = battleStats('me').spd >= battleStats('foe').spd;
  const order = meFirst ? [['me', moveId], ['foe', fm]] : [['foe', fm], ['me', moveId]];
  for (const [side, mv] of order) {
    const fallen = attack(side, mv);
    if (fallen) return afterFaint(fallen);
  }
  afterFaint(endOfTurn());
}
function giveXp(m, gain, quiet) {
  if (m.level >= 100) return;
  if (m.held === 'okulary') gain = Math.floor(gain * 1.5);
  if (!quiet) say(`${monName(m)} zdobywa ${gain} punktów doświadczenia!${m.held === 'okulary' ? ' (Okulary Mędrca)' : ''}`);
  m.xp += gain;
  if (m.xp >= xpFor(m.level + 1)) ownMoves(m);   // Solek gracza: własny zestaw ruchów
  while (m.level < 100 && m.xp >= xpFor(m.level + 1)) {
    const before = movesOf(m), oldMax = statsOf(m).maxHp;
    m.level++;
    if (m.hp > 0) m.hp += statsOf(m).maxHp - oldMax;
    const hpNow = m.hp;
    if (m === battle.me) push({ hp: 'me', to: hpNow });
    if (!quiet) push({ fn: () => sfx('level') });
    if (!quiet || m.level >= 100 || m.xp < xpFor(m.level + 1)) say(`Twój ${monName(m)} wskakuje na poziom ${m.level}!`);   // reszta drużyny: tylko ostatni z kilku awansów naraz
    movesOf(m).filter(x => !before.includes(x)).forEach(x => say(`Twój ${monName(m)} uczy się nowego ruchu: ${MOVES[x].name}!`));
    missedMoves(m).forEach(x => { m.pendingLearn = m.pendingLearn || []; if (!m.pendingLearn.includes(x)) m.pendingLearn.push(x);
      say(`${monName(m)} chce nauczyć się ruchu ${MOVES[x].name}! Po walce zdecydujesz, który ruch zastąpić.`); });
  }
}
function xpGain(foe) {
  // jak w Pokemonach: baza × poziom / 7 (trenerzy ×1,5)
  return Math.floor((CREATURES[foe.id].baseExp * foe.level / 7 + 10) * (battle.wild ? 1 : 1.5));
}
// Podział doświadczenia jak w Pokémon Let's Go: im niższy poziom Solka wobec pokonanego rywala, tym więcej
// punktów, a im wyższy, tym mniej. Kto nie walczył, dostaje połowę, ale najsłabsi w drużynie nadrabiają:
// przy 10 poziomach różnicy do najsilniejszego Solka dostają cały udział.
function xpShare(m, foe, fought) {
  const level = Math.max(0.15, Math.min(3, ((2 * foe.level + 10) / (foe.level + m.level + 10)) ** 2.5));
  const gap = Math.max(...state.team.map(t => t.level)) - m.level;
  return Math.max(1, Math.floor(xpGain(foe) * level * (fought ? 1 : 0.5 + 0.5 * Math.min(1, gap / 10))));
}
function foeFainted() {
  const b = battle;
  const fighters = [...b.used].filter(m => m.hp > 0 && state.team.includes(m));
  const others = state.expShare ? state.team.filter(m => !fighters.includes(m) && m.hp > 0 && m.level < 100) : [];
  const gains = new Map([...fighters, ...others].map(m => [m, xpShare(m, b.foe, fighters.includes(m))]));   // liczone przed awansami
  fighters.forEach(m => giveXp(m, gains.get(m)));
  if (others.length) {
    const top = others.reduce((a, m) => gains.get(m) > gains.get(a) ? m : a);
    say(others.length === 1 ? `Wspólne doświadczenie: ${monName(top)} dostaje ${gains.get(top)} punktów!`
      : `Wspólne doświadczenie dla reszty drużyny! Najwięcej dostaje ${monName(top)}: ${gains.get(top)} punktów.`);
    others.forEach(m => giveXp(m, gains.get(m), true));
  }
  const next = b.foes[b.foeIndex + 1];
  if (next && next.hp>0) {
    b.foeIndex++;
    if (b.duo) { b.other=null; say('Został drugi strażnik!'); }
    b.foe = next; b.used = new Set([b.me]); b.stages.foe = freshStages(); state.seen[next.id] = true;
    sendFoe(next, SEND.lead);
    return;
  }
  if (!b.wild) push({ fn: () => sfx('win') });
  say(b.wild ? (b.legend ? `${CREATURES[b.foe.id].name} odlatuje... Może jeszcze wróci?` : `Wygrana! Dziki Solek ucieka do ${b.fished ? 'wody' : 'trawy'}.`) : 'Wygrana!');
  push({ end: true });
}
function meFainted() {
  if (state.team.some(m => m.hp > 0)) { say('Wybierz, kto walczy dalej!'); push({ forceSwitch: true }); return; }
  say('Wszystkie Twoje Solki są zmęczone...');
  push({ end: false });
}
function switchTo(m, forced) {
  const b = battle;
  if (!forced) say(`Wracaj, ${monName(b.me)}!`);
  b.me = m; b.used.add(m); b.friends.add(m); b.stages.me = freshStages();
  const mc = m.cond ? m.cond.kind : null;
  push({ fn: () => { b.view.me = m; b.show.me = m.hp; b.faint.me = 0; b.showStages.me = freshStages(); b.showCond.me = mc; } });
  say(`Naprzód, ${monName(m)}!`);
  if (!forced) foeTurn();
}
function addCaught(mon) {
  meetFriend(mon); delete mon.cond;
  state.caught[mon.id] = true; state.seen[mon.id] = true;
  const name = CREATURES[mon.id].name;
  if (state.team.length < 6) { state.team.push(mon); return `${name} dołącza do Twojej drużyny!`; }
  state.box.push(mon); return `Drużyna jest pełna, więc ${name} trafia do Skrzynki Solków. Zabierzesz go w Domu Uzdrowiciela.`;
}
function catchChance(b,it) {
  if(it.ball==='zlota') return 1;
  const st = statsOf(b.foe), sp = CREATURES[b.foe.id];
  const night = ['noc', 'grota'].includes(b.theme);
  const mult = typeof it.ball === 'number' ? it.ball
    : it.ball === 'szybka' ? (b.turn === 0 ? 4 : 1)
    : it.ball === 'nocna' ? (night ? 3 : 1)
    : it.ball === 'morska' ? (['Wodny', 'Owadzi'].includes(sp.type) ? 3 : 1) : 1;
  const lvl = sp.legend ? 1 : Math.max(0.35, Math.min(1, 1 - (b.foe.level - 8) / 55));   // wyższy poziom = trudniej złapać
  const chance = Math.min(0.98, (0.3 + 0.65 * (1 - b.foe.hp / st.maxHp)) * sp.rate * lvl * mult * (b.foe.cond ? (['sleep', 'freeze'].includes(b.foe.cond.kind) ? 1.5 : 1.2) : 1));
  return chance;
}
function useItem(id,target) {
  const b = battle; b.menu = null;
  const it = ITEMS[id];
  if (!state.bag[id]) return say(`Nie masz już: ${it.name}.`);
  if (it.levelUp) return say(`${it.name} najlepiej smakuje w spokoju. Daj ją Solkowi po walce, w Plecaku.`);
  if (id==='aromat' || it.keyItem) return say('Tego nie używa się w walce.');
  if (it.tm) return say('Zwoje czyta się w spokoju, po walce. Otwórz je w Plecaku.');
  if (it.hold) return say('Przedmioty do noszenia daje się Solkom po walce, w Plecaku.');
  if (it.boost) {
    state.bag[id]--;
    say(`${monName(b.me)} zjada: ${it.name}. Mniam!`);
    for (const k in it.boost) changeStage('me', k, it.boost[k]);
    return foeTurn();
  }
  if (it.cure) {
    const c = b.me.cond, name = monName(b.me);
    if (!c) return say(`${name} czuje się dobrze. ${it.name} się jeszcze przyda!`);
    if (it.cure !== 'all' && it.cure !== c.kind) return say(`${it.name} nie pomoże. ${name}: ${CONDS[c.kind].name.toLowerCase()}.`);
    state.bag[id]--;
    b.me.cond = null; showCond('me');
    push({ fx: 'me', up: true, heal: true });
    say(`${name} dostaje: ${it.name}. Już po kłopocie!`);
    return foeTurn();
  }
  if (it.heal) {
    const max = statsOf(b.me).maxHp;
    if (b.me.hp >= max) return say(`${monName(b.me)} jest w pełni sił. ${it.name} się jeszcze przyda!`);
    state.bag[id]--;
    b.me.hp = Math.min(max, b.me.hp + it.heal);
    push({ fn: () => sfx('heal') });
    say(it.berry ? `${monName(b.me)} zjada: ${it.name}. Mniam!` : `${monName(b.me)} wypija: ${it.name}. Pycha!`);
    push({ hp: 'me', to: b.me.hp });
    return foeTurn();
  }
  if (it.revive) {
    const m = target || state.team.find(x => x.hp === 0);
    if (!m) return say('Żaden Solek nie jest zmęczony. Odżywka się jeszcze przyda!');
    if (!target) { b.menu='bag'; openTeam('battle',false,id); team.sel=state.team.indexOf(m); return; }
    state.bag[id]--;
    m.hp = Math.floor(statsOf(m).maxHp / 2); delete m.cond;
    say(`${monName(m)} zjada Odżywkę i znowu ma siłę!`);
    return foeTurn();
  }
  if (it.ball) {
    if (!b.wild) return say('Nie można łapać Solków, które mają już trenera!');
    state.bag[id]--;
    const sp=CREATURES[b.foe.id], chance=catchChance(b,it);
    const ok = it.ball === 'zlota' || Math.random() < chance;
    if (ok) b.turn++;
    const name = sp.name;
    say(`Rzucasz: ${it.name}!`);
    push({ ball: ok ? 3 : 1 + Math.floor(Math.random() * 2), caught: ok, kind: id });
    if (!ok) { say(`Och nie! ${name} wyskakuje z Solkuli!`); return foeTurn(); }
    say(`Hurra! ${name} jest złapany!`);
    if (it.healCaught) { b.foe.hp = statsOf(b.foe).maxHp; say(`Kwiatowa Solkula leczy: ${name} jest w pełni sił!`); }
    if (!state.caught[b.foe.id]) say(`${name} zostaje zapisany w Albumie!`);
    say(addCaught(b.foe));
    push({ end: 'caught' });
  }
}

MODE_KEYS.battle = function battleKey(e) {
  const b = battle, d = KEY_DIR[e.code];
  if (b.cur && b.cur.say !== undefined) {
    if (isOk(e) && !e.repeat) {
      if (b.cur.shown < b.cur.say.length) b.cur.shown = b.cur.say.length; else b.cur = null;
    }
    return;
  }
  if (b.cur && b.cur.send && isOk(e) && !e.repeat) { b.cur.t = 99; return; }   // Enter pomija też rzut Solkulą
  if (b.cur && b.cur.anim && isOk(e) && !e.repeat) { b.cur.t = 99; return; }   // Enter pomija animację ataku
  if (!b.menu) return;
  if (b.menu === 'bag') {
    b.sel = listNav(e, b.sel, ownedItems().length);
    b.sel = Math.max(0, Math.min(b.sel, ownedItems().length - 1));
    if (isBack(e)) { b.menu = 'main'; b.sel = 2; }
    if (isOk(e) && !e.repeat && ownedItems().length) {
      b.last.bag = ownedItems()[b.sel]; b.last.bagIdx = b.sel;
      useItem(ownedItems()[b.sel]);
    }
    return;
  }
  const n = b.menu === 'main' ? 4 : combatMoves(b).length;
  if (d) {
    const col = b.sel % 2, row = Math.floor(b.sel / 2);
    let s = b.sel;
    // siatka 2×2 też się zapętla: z prawej kolumny w prawo wraca na lewą, z dołu w dół na górę
    if (d === 'left' || d === 'right') s = row * 2 + (1 - col);
    if (d === 'up' || d === 'down') s = (1 - row) * 2 + col;
    if (s >= n && (d === 'up' || d === 'down')) s = col;   // brak pozycji pod spodem (np. 3 ruchy)
    if (n===5 && (d==='up'||d==='down')) s=Math.min(4,((row+(d==='down'?1:2))%3)*2+col);
    if (s >= 0 && s < n) b.sel = s;
  }
  if (isBack(e) && b.menu !== 'main') { b.menu = 'main'; b.sel = 0; }
  if (!isOk(e) || e.repeat) return;
  if (b.menu === 'moves') { b.last.moves.set(b.me, b.sel); return playTurn(combatMoves(b)[b.sel]); }
  const choice = MAIN_MENU[b.sel];
  b.last.main = b.sel;
  if (choice === 'Atak') { b.menu = 'moves'; b.sel = Math.min(b.last.moves.get(b.me) || 0, combatMoves(b).length - 1); }
  if (choice === 'Drużyna') openTeam('battle');
  if (choice === 'Plecak') { if (!ownedItems().length) { b.menu = null; return say('Plecak jest pusty!'); } b.menu = 'bag'; b.sel = bagStartSel(b); }
  if (choice === 'Uciekaj') {
    b.menu = null;
    if (b.wild) { say('Udało się uciec!'); push({ end: 'run' }); }
    else say('Z walki z trenerem nie można uciec!');
  }
};

// Kursor w plecaku: na ostatnio użytym przedmiocie, a gdy się skończył – w tym samym miejscu listy
function bagStartSel(b) {
  const list = ownedItems(), i = list.indexOf(b.last.bag);
  return i >= 0 ? i : Math.max(0, Math.min(b.last.bagIdx, list.length - 1));
}

function updateBattle(dt) {
  const textDelta=dt*textSpeed();
  if(state.fastBattle) dt*=2;
  const b = battle;
  b.intro = Math.min(1, b.intro + dt * 1.5);
  if (!b.cur) {
    b.cur = b.queue.shift() || null;
    if (!b.cur) { if (!b.menu) { b.menu = 'main'; b.sel = b.last ? b.last.main : 0; } return; }
    b.cur.t = 0; b.cur.shown = b.cur.full ? b.cur.say.length : 0; battleSfx(b.cur);
  }
  const it = b.cur;
  it.t += dt;
  if (it.say !== undefined) { it.shown = Math.min(it.say.length, it.shown + textDelta); return; }
  if (it.fn) { it.fn(); b.cur = null; return; }
  if (it.send) {
    const t = it.t - it.lead;
    if (!it.started) { it.started = true; b.foeOut = false; }
    if (t >= SEND.pop && !b.foeOut) { foeEnters(it.send); sfx('pop'); }
    if (t >= SEND.end) b.cur = null;
    return;
  }
  if (it.anim) { b.anim = it; if (it.t > moveAnim(it.anim).dur) { b.anim = null; b.cur = null; } return; }
  if (it.shake) { b.shake = it.shake; if (it.t > 0.45) { b.shake = null; b.cur = null; } return; }
  if (it.hp) {
    const c = b.show[it.hp], step = dt * Math.max(25, statsOf(b.view[it.hp]).maxHp * 0.8);
    b.show[it.hp] = c > it.to ? Math.max(it.to, c - step) : Math.min(it.to, c + step);
    if (b.show[it.hp] === it.to) b.cur = null;
    return;
  }
  if (it.fx) { b.fx = it; if (it.t > 0.7) { b.fx = null; b.cur = null; } return; }
  if (it.faint) { b.faint[it.faint] = Math.min(1, it.t / 0.6); if (it.t > 0.6) b.cur = null; return; }
  if (it.ball) {
    b.ball = { t: it.t, wobbles: it.ball, caught: it.caught, kind: it.kind };
    const dur = 0.5 + it.ball * 0.55;
    if (it.t > dur) { b.ball = it.caught ? { t: 99, wobbles: 0, caught: true, kind: it.kind } : null; if (it.caught) b.caught = true; b.cur = null; }
    return;
  }
  if (it.forceSwitch) { b.cur = null; openTeam('battle', true); return; }
  if (it.end !== undefined) {
    const onEnd = b.onEnd, res = it.end;
    finishFriendBattle(b,res);
    state.team.forEach(m => { delete m.cond; });   // stany mijają po walce
    if(b.wild) quietSteps=4;
    battle = null; mode = 'world'; save();
    // po walce: ewolucje, potem dalszy ciąg historii
    runEvolutions(state.team.filter(m => evolutionOf(m)), () => runPendingLearn(() => { onEnd && onEnd(res); if(res==='caught')offerName(b.foe); }));
  }
}

const BATTLE_BG = {
  gaj: ['#8fd0ff', '#fff1d0', '#a7dc8f', '#6fb85a', '#86cf6e'],
  wiatraki: ['#9fd8ff', '#fff4d0', '#cfe08a', '#9fb45a', '#b8cf6e'],
  plaza: ['#7fd0ff', '#fff6dc', '#f0dca0', '#d8c080', '#f2e2b0'],
  grota: ['#3a2f40', '#6a5a6a', '#7a6a5a', '#5a4c3e', '#8a7a68'],
  fiesta: ['#ffb07a', '#ffe8c0', '#e3b07a', '#c08a55', '#e8c090'],
  azulejo: ['#8fd0ff', '#eaf6ff', '#9fd3a0', '#3a7bd0', '#d6e6f5'],
  las: ['#7fbf9a', '#d8f0c8', '#5f9a4a', '#3e7a32', '#6fae55'],
  noc: ['#1a2050', '#4a4a8a', '#3f5f6a', '#2a4a55', '#4f6f7a'],
  zamek: ['#5a5070', '#a89ab0', '#8a8a7a', '#66665a', '#9a9a8a'],
  snieg: ['#a8d0f0', '#ffffff', '#eef5fa', '#c0d4e4', '#ffffff'],
};
function renderBattle(time) {
  const b = battle;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = false;
  let bg = BATTLE_BG[b.theme] || BATTLE_BG.gaj;
  if (b.theme === 'hala') bg = ['#f5ead0', '#fffaf0', b.floorColor[0], b.floorColor[1], b.floorColor[0]];
  const bgSpr = OT.bgPlace['bg_' + b.theme];
  let pad;
  if (b.theme==='gaj') pad=paintScene(time);
  else if (bgSpr) {   // tło krainy z atlasu (pasy nieba jak na Game Boyu, płaskie wzgórza, podesty z obrysem)
    ctx.drawImage(OT.bgImg, bgSpr[0], bgSpr[1], bgSpr[2], bgSpr[3], 0, 0, bgSpr[2], bgSpr[3]);
    pad = (x, y, rx) => { const p = OT.bgPlace[`pad_${b.theme}_${rx}`]; ctx.drawImage(OT.bgImg, p[0], p[1], p[2], p[3], Math.round(x - p[2] / 2), Math.round(y - p[3] / 2), p[2], p[3]); };
  } else {       // hala (wnętrze): proste pasy w kolorach podłogi
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? bg[1] : bg[0]; ctx.fillRect(0, i * 25, SCREEN_W, 25); }
    ctx.fillStyle = bg[2]; ctx.fillRect(0, 150, SCREEN_W, 202);
    ctx.fillStyle = bg[3]; ctx.fillRect(0, 150, SCREEN_W, 2);
    pad = (x, y, rx) => { ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.ellipse(x, y, rx + 1, rx * 0.24 + 1, 0, 0, Math.PI * 2); ctx.fill();
                          ctx.fillStyle = bg[3]; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.24, 0, 0, Math.PI * 2); ctx.fill();
                          ctx.fillStyle = bg[4]; ctx.beginPath(); ctx.ellipse(x, y - 2, rx - 6, rx * 0.24 - 4, 0, 0, Math.PI * 2); ctx.fill(); };
  }
  if (b.theme!=='gaj') orchard.backdrop(b,time);
  const slide = (1 - b.intro) * 300;
  const V = b.view, fc = CREATURES[V.foe.id], mc = CREATURES[V.me.id], meSize = Math.round(mc.size * 1.2);
  const an = b.anim, af = an && animFrame(an, { me: meSize, foe: fc.size }), quake = af ? animQuake(af) : 0;   // animacja ataku
  pad(350 + slide, 128 + quake, 72); pad(130 - slide, 252 + quake, 82);
  const drawMon = (side, c, cx, bottom, size, flip) => {
    if (b.faint[side] >= 1) return;
    if(!b.anim && !b.shake) bottom-=Math.max(0, Math.round(2*Math.sin(time*3+(side==='me'?0:2))));
    let ox = 0;
    if (b.shake === side) { ox = Math.sin(time * 60) * 4; if (Math.floor(time * 16) % 2) return; }
    ctx.save(); ctx.globalAlpha = 1 - b.faint[side];
    if (af) {
      const o = animBody(an, af, side), my = bottom - size / 2;
      ctx.translate(cx + o.x, my + o.y + quake); ctx.rotate(o.rot || 0); ctx.scale(o.s || 1, o.s || 1); ctx.translate(-cx, -my);
    }
    ctx.translate(cx - size / 2 + ox + (flip ? size : 0), bottom - size + b.faint[side] * 30);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(c.img, 0, 0, size, size); ctx.restore();
  };
  const send = b.cur && b.cur.send ? b.cur : null, sendT = send ? send.t - send.lead : 0;
  if (!b.foeOut) drawTrainer(b, send, sendT, slide);
  else if (!b.ball && !b.caught) {
    const grow = send ? Math.min(1, (sendT - SEND.pop) / 0.28) : 1, k = 0.15 + 0.85 * (1 - (1 - grow) ** 2);   // Solek wyskakuje z Solkuli
    ctx.save(); ctx.translate(350, 132); ctx.scale(k, k); ctx.translate(-350, -132);
    drawMon('foe', fc, 350 + slide, 134, fc.size, false); ctx.restore();
    if (send) drawPop(350, 108, (sendT - SEND.pop) / (SEND.end - SEND.pop));
  }
  if (b.ball) {
    const bt = b.ball.t;
    let bx = 350, by = 104, rot = 0;
    if (bt < 0.5) { const k = bt / 0.5; bx = 110 + (350 - 110) * k; by = 240 - 260 * k + 220 * k * k; rot = k * 12; }
    else if (bt < 90) rot = Math.sin((bt - 0.5) * 11) * 0.5 * (Math.floor((bt - 0.5) / 0.55) < b.ball.wobbles ? 1 : 0);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rot); drawBall(-16, -13, b.ball.kind); ctx.restore();
    if (b.caught) { ctx.fillStyle = '#ffd447'; [[-22, -18], [20, -22], [26, 6]].forEach(([dx, dy]) => {
      ctx.fillRect(bx + dx - 1, by + dy - 4, 3, 9); ctx.fillRect(bx + dx - 4, by + dy - 1, 9, 3); }); }
  }
  drawMon('me', mc, 130 - slide, 262, meSize, true);
  if (af) drawMoveAnim(af);
  if (b.fx) {   // strzałki przy zmianie statystyk, iskierki przy leczeniu
    const f = b.fx, k = Math.min(1, f.t / 0.7), cx = f.fx === 'me' ? 130 : 350, base = f.fx === 'me' ? 230 : 110;
    const col = f.heal ? '#3cc45a' : f.up ? '#ff8a2a' : '#3a7bd0';
    ctx.globalAlpha = 1 - k * 0.6;
    for (let i = 0; i < 5; i++) {
      const ax = cx - 40 + i * 20, ay = base + (f.up ? -k * 50 : k * 50) + (i % 2) * 14 - 20;
      ctx.fillStyle = col; ctx.beginPath();
      if (f.heal) { ctx.fillRect(ax - 1, ay - 5, 3, 11); ctx.fillRect(ax - 5, ay - 1, 11, 3); continue; }
      if (f.up) { ctx.moveTo(ax - 6, ay + 2); ctx.lineTo(ax, ay - 6); ctx.lineTo(ax + 6, ay + 2); }
      else { ctx.moveTo(ax - 6, ay - 2); ctx.lineTo(ax, ay + 6); ctx.lineTo(ax + 6, ay - 2); }
      ctx.fill(); if (!f.heal) ctx.fillRect(ax - 2, f.up ? ay + 2 : ay - 8, 4, 6);
    }
    ctx.globalAlpha = 1;
  }
  const stagePills = (side, x, y) => {   // stan (np. "Śpi") i zmiany statystyk (np. "Atak ▲2")
    const g = b.showStages[side], c = b.showCond[side];
    let yy = y;
    if (c) { box(x, yy, 62, 16, 7, CONDS[c].color); text(CONDS[c].name, x + 31, yy + 8, 'bold 10px', '#fff', 'center', 'middle'); yy += 19; }
    for (const k of ['atk', 'def', 'spd', 'acc']) {
      if (!g[k]) continue;
      const t = `${STAT_SHORT[k]} ${g[k] > 0 ? '▲' : '▼'}${Math.abs(g[k])}`;
      box(x, yy, 62, 16, 7, g[k] > 0 ? '#ff8a2a' : '#3a7bd0');
      text(t, x + 31, yy + 8, 'bold 10px', '#fff', 'center', 'middle');
      yy += 19;
    }
  };
  const info = (m, side, x, y, showNum) => {
    const c = CREATURES[m.id], st = statsOf(m);
    box(x, y, 200, showNum ? 62 : 48, 10, '#fffaf0', '#3a2a1a');
    text(monName(m), x + 12, y + 8, 'bold 15px', '#2a1f14');
    text(`Poz. ${m.level}`, x + 150, y + 10, 'bold 12px', '#2a1f14');
    if (side === 'foe' && state.caught[m.id]) circle(ctx, x + 140, y + 17, 4, '#e8761a');
    text('HP', x + 12, y + 30, 'bold 10px', '#c0501f');
    hpBar(x + 32, y + 31, 154, 7, b.show[side] / st.maxHp);
    if (showNum) {
      text(`${Math.ceil(b.show[side])} / ${st.maxHp}`, x + 120, y + 43, 'bold 12px', '#2a1f14');
      const prev = xpFor(m.level), next = xpFor(m.level + 1);
      ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x + 12, y + 57, 176, 3);
      ctx.fillStyle = '#4aa3df'; ctx.fillRect(x + 12, y + 57, Math.round(176 * Math.min(1, (m.xp - prev) / (next - prev))), 3);
    }
  };
  if (b.foeOut) info(V.foe, 'foe', 16 - slide, 16, false);
  else {   // zamiast paska zdrowia: kto walczy i ile ma Solków
    box(16 - slide, 16, 200, 48, 10, '#fffaf0', '#3a2a1a');
    text(b.trainer, 28 - slide, 24, `bold ${b.trainer.length > 20 ? 13 : 15}px`, '#2a1f14');
    b.foes.forEach((f, i) => circle(ctx, 34 + i * 15 - slide, 51, 5, f.hp > 0 ? '#e8761a' : '#9a9080'));
  }
  info(V.me, 'me', 266 + slide, 188, true);
  stagePills('foe', 222 - slide, 18);
  stagePills('me', 198 + slide, 188);
  if (!b.wild && b.foeOut) {   // ile Solków zostało trenerowi
    b.foes.forEach((f, i) => circle(ctx, 30 + i * 12 - slide, 72, 4, f.hp > 0 ? '#e8761a' : '#9a9080'));
  }
  if(b.duo && b.foeOut) {
    for(const [m,x,y,label] of [[b.partner,12,175,'Leo'],[b.other,408,51,'Klub']]) {
      if(!m || !m.hp) continue;
      box(x,y,60,78,8,'#fffaf0','#705130');
      text(label,x+30,y+3,'bold 11px','#52361e','center');
      ctx.drawImage(CREATURES[m.id].img,x+6,y+16,48,48);
      hpBar(x+6,y+65,48,6,m.hp/statsOf(m).maxHp);
    }
  }
  const by = SCREEN_H - 84;
  box(8, by, SCREEN_W - 16, 76, 10, '#fffaf0', '#3a2a1a');
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#2a1f14'; ctx.textBaseline = 'top';
  if (b.cur && b.cur.say !== undefined) {
    let left = Math.floor(b.cur.shown);
    ctx.font = `bold 15px ${FONT}`;
    wrap(b.cur.say, SCREEN_W - 52).forEach((ln, i) => { ctx.fillStyle = '#2a1f14'; if (left > 0) ctx.fillText(ln.slice(0, left), 24, by + 14 + i * 21); left -= ln.length + 1; });
    if (b.cur.shown >= b.cur.say.length && Math.floor(time * 2.5) % 2 === 0) {
      ctx.fillStyle = '#c0501f'; ctx.beginPath(); ctx.moveTo(SCREEN_W - 34, by + 56); ctx.lineTo(SCREEN_W - 22, by + 56); ctx.lineTo(SCREEN_W - 28, by + 64); ctx.fill();
    }
  } else if (b.cur && b.cur.send) {
    ctx.font = `bold 15px ${FONT}`; wrap(b.cur.label, SCREEN_W - 52).forEach((ln, i) => text(ln, 24, by + 14 + i * 21, 'bold 15px', '#2a1f14'));
  } else if (b.cur && b.cur.anim) {
    text(`${MOVES[b.cur.anim].name}!`, 24, by + 14, 'bold 15px', '#2a1f14');
  } else if (b.menu === 'main') {
    text(`Co zrobi ${monName(V.me)}?`, 24, by + 16, 'bold 15px', '#2a1f14');
    drawGrid(MAIN_MENU.map(t => ({ t })), b.sel, SCREEN_W - 236, by + 6, 220);
  } else if (b.menu === 'bag') {
    const px = SCREEN_W - 250, py = 70;
    b.bagTop = scrollTop(b.sel, b.bagTop || 0, BAG_ROWS);
    box(px, py - 50, 236, BAG_ROWS * 28 + 16, 10, '#fffaf0', '#3a2a1a');
    if (b.bagTop > 0) text('▲', px + 118, py - 50, 'bold 10px', '#c0501f', 'center');
    if (b.bagTop + BAG_ROWS < ownedItems().length) text('▼', px + 118, py - 50 + BAG_ROWS * 28 + 6, 'bold 10px', '#c0501f', 'center');
    ownedItems().slice(b.bagTop, b.bagTop + BAG_ROWS).forEach((k, r) => {
      const i = b.bagTop + r, y = py - 42 + r * 28;
      if (i === b.sel) box(px + 6, y, 224, 26, 6, '#ffe6c7', '#c0501f');
      text(`${i === b.sel ? '▶ ' : ''}${ITEMS[k].name}`, px + 14, y + 13, 'bold 14px', state.bag[k] ? '#2a1f14' : '#b0a690', 'left', 'middle');
      text(`×${state.bag[k] || 0}`, px + 220, y + 13, 'bold 14px', '#2a1f14', 'right', 'middle');
    });
    if (ownedItems()[b.sel]) text(ITEMS[ownedItems()[b.sel]].desc, 24, by + 16, 'bold 14px', '#2a1f14');
    const it=ITEMS[ownedItems()[b.sel]];
    const chance=b.wild && it && it.ball ? '  ·  Szansa: '+Math.round(catchChance(b,it)*100)+'%' : '';
    text('Enter – użyj · Esc – wróć'+chance, 24, by + 50, '12px', '#7a6a55');
  } else if (b.menu === 'moves') {
    const moves = combatMoves(b).map(id => MOVES[id]);
    drawGrid(moves.map(mv => ({ t: mv.name, c: TYPE_COLORS[mv.type] })), b.sel, 18, by + 6, 300);
    const mv = moves[b.sel];
    const eff = effectiveness(mv.type, fc.type);
    typePill(340, by + 10, mv.type);
    if (mv.status) { ctx.font = `bold 11px ${FONT}`; wrap(mv.desc, 130).forEach((ln, i) => text(ln, 340, by + 32 + i * 13, 'bold 11px', '#5a4a38')); }
    else text(`Moc ${mv.power}`, 340, by + 32, 'bold 13px', '#2a1f14');
    if(mv===MOVES.blaskWiezi) text('♥ Raz na walkę',340,by+50,'bold 12px','#ab3458');
    else if (!mv.status && (state.caught[b.foe.id] || state.seen[b.foe.id])) text(eff > 1 ? 'Super skuteczne!' : eff < 1 ? 'Mało skuteczne' : '', 340, by + 50, 'bold 11px', eff > 1 ? '#2a9a3a' : '#a05030');
    if (!mv.status) text('Esc – wróć', 410, by + 32, '11px', '#7a6a55');
  }
  // otwarcie walki: czarne pasy rozsuwają się na boki
  if (b.intro < 0.55) {
    const k = b.intro / 0.55, e = 1 - (1 - k) * (1 - k), hh = SCREEN_H / 2 * (1 - e);
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, SCREEN_W, hh); ctx.fillRect(0, SCREEN_H - hh, SCREEN_W, hh);
  }
}
// Trener na początku walki i przy wysyłaniu Solka: wchodzi, rzuca Solkulę i schodzi na bok
function drawTrainer(b, send, t, slide) {
  const art = trainerArt(b.npc), top = 136 - TP_FEET, ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  let x = 350 + slide, pose = 0;
  if (send) {
    if (t < 0) x += 200 * (1 - ease(1 + t / send.lead));
    else { pose = t > SEND.throw - 0.08 ? 1 : 0; x += 200 * ease((t - SEND.throw - 0.15) / 0.5); }
  }
  ctx.drawImage(art[pose], Math.round(x - TP_CX), top);
  if (send && t >= SEND.throw) {
    const k = Math.min(1, (t - SEND.throw) / (SEND.pop - SEND.throw)), [hx, hy] = art[1].hand, ax = 350 - TP_CX + hx, ay = top + hy;
    const bx = ax + (350 - ax) * k, y = ay + (118 - ay) * k - Math.sin(k * Math.PI) * 34;
    ctx.save(); ctx.translate(bx, y); ctx.rotate(k * 12); spr(ctx, 'ball_solkula', -8, -8); ctx.restore();
  }
}
function drawPop(x, y, k) {   // błysk otwieranej Solkuli
  if (k < 0 || k >= 1) return;
  ctx.save(); ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, 14 + k * 50, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3, r = 12 + k * 62; ctx.fillStyle = i % 2 ? '#ffffff' : '#ffd447'; const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r); ctx.fillRect(px - 1, py - 4, 3, 9); ctx.fillRect(px - 4, py - 1, 9, 3); }
  ctx.restore();
}
function drawGrid(items, sel, x, y, w) {
  const row=items.length>4?22:32;
  items.forEach((it, i) => {
    const cx = x + (i % 2) * (w / 2), cy = y + Math.floor(i / 2) * row;
    if (i === sel) box(cx, cy + 2, w / 2 - 6, row-4, 6, '#ffe6c7', '#c0501f');
    text((i === sel ? '▶ ' : '') + it.t, cx + 10, cy + row/2, row<32?'bold 13px':'bold 14px', it.c || '#2a1f14', 'left', 'middle');
  });
}

// =====================================================================
//  EWOLUCJA
// =====================================================================
let evo = null;
function runEvolutions(list, done) {
  const m = list.shift();
  if (!m) { mode = 'world'; return done(); }
  const from = m.id, to = evolutionOf(m);
  if (!to) return runEvolutions(list, done);
  mode = 'evolve';
  evo = { m, from, to, t: 0, phase: 0, done: () => runEvolutions(list, done) };
  openDialog([`Co się dzieje? ${monName(m)} świeci...`, `${monName(m)} ewoluuje!`], { noSkip: true, onEnd: () => { evo.phase = 1; evo.t = 0; sfx('glow'); } });
}
function updateEvolve(dt) {
  if (dialog) { dialog.shown = Math.min(dialogLength(dialog), dialog.shown + dt * textSpeed()); return; }
  if (!evo) return;
  evo.t += dt;
  if (evo.phase === 1 && evo.t > 3.2) {
    const m = evo.m, oldMax = statsOf(m).maxHp, before = movesOf(m);
    m.id = evo.to;
    if (m.hp > 0) m.hp = Math.max(1, m.hp + statsOf(m).maxHp - oldMax);
    state.seen[m.id] = state.caught[m.id] = true;
    evo.phase = 2; sfx('evolved');
    const a = m.nickname||CREATURES[evo.from].name, c = CREATURES[evo.to];
    const lines = [`Gratulacje! ${a} zmienia się w: ${c.name}!`];
    movesOf(m).filter(x => !before.includes(x)).forEach(x => lines.push(`${monName(m)} uczy się nowego ruchu: ${MOVES[x].name}!`));
    save();
    openDialog(lines, { creature: evo.to, onEnd: () => { const d = evo.done; evo = null; d(); } });
  }
}
function renderEvolve(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const g = ctx.createRadialGradient(SCREEN_W / 2, 130, 10, SCREEN_W / 2, 130, 300);
  g.addColorStop(0, '#fff6c8'); g.addColorStop(1, '#3a2a5a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  if (!evo) return;
  const a = CREATURES[evo.from], c = CREATURES[evo.to];
  let showNew = evo.phase === 2, sil = false;
  if (evo.phase === 1) { const speed = 2 + evo.t * 4; showNew = Math.floor(evo.t * speed) % 2 === 1; sil = true; }
  const sp = showNew ? c : a, size = 128;
  for (let i = 0; i < 12; i++) {
    const ang = time * 1.5 + i * Math.PI / 6, r = 90 + Math.sin(time * 3 + i) * 10;
    ctx.fillStyle = 'rgba(255,230,140,.8)'; ctx.fillRect(SCREEN_W / 2 + Math.cos(ang) * r, 130 + Math.sin(ang) * r * 0.6, 3, 3);
  }
  if (evo.phase !== 2 || !dialog || !dialog.creature) ctx.drawImage(sil ? sp.shadow : sp.img, SCREEN_W / 2 - size / 2, 130 - size / 2, size, size);
  if (dialog) drawDialog(time);
}
MODE_KEYS.evolve = e => { if (dialog) dialogKey(e); };

// Ruchy z awansu, które się nie zmieściły: po walce gracz wybiera, który ruch zastąpić
function runPendingLearn(done) {
  const m = state.team.find(x => x.pendingLearn && x.pendingLearn.length);
  if (!m) return done();
  const mv = m.pendingLearn.shift();
  if (!m.pendingLearn.length) delete m.pendingLearn;
  if (!MOVES[mv] || movesOf(m).includes(mv)) return runPendingLearn(done);
  learnMove(m, mv, txt => openDialog([txt], { onEnd: () => runPendingLearn(done) }));
}
