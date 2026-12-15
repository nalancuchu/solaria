// =====================================================================
//  MENU (klawisz M): Drużyna, Plecak, Album, Odznaki, Wspólne doświadczenie, Muzyka, Dźwięki, Nowa gra
// =====================================================================
const menu = { sel: 0 };
const MENU_ITEMS = () => ['Drużyna', 'Plecak', 'Album Solków', 'Odznaki', 'Tabela żywiołów',
  'Dziennik przygód', 'Mapa Solarii', 'Ustawienia', 'Zmień zapis', 'Nowa gra', 'Zamknij'];
function openMenu() { mode = 'menu'; }
function panelTitle(t, x, y) { text(t, x, y, 'bold 18px', '#7a2e10'); }
function footer(t) { text(t, 38, SCREEN_H - 34, '12px', '#7a6a55'); }

MODE_KEYS.menu = e => {
  if (dialog) return dialogKey(e);
  const items = MENU_ITEMS();
  menu.sel = listNav(e, menu.sel, items.length);
  if (isBack(e) || e.code === 'KeyM') { mode = 'world'; return; }
  if (!isOk(e) || e.repeat) return;
  switch (menu.sel) {
    case 0:
      if (!state.team.length) return openDialog(['Nie masz jeszcze żadnego Solka. Odwiedź profesor Florestę!']);
      return openTeam('world');
    case 1: bag.category = bag.sel = 0; mode = 'bag'; return;
    case 2: resetAlbum(); mode = 'album'; return;
    case 3: mode = 'badges'; return;
    case 4: mode = 'types'; return;
    case 5: return openJournal('menu');
    case 6: return showMap('menu');
    case 7: settingIndex=0; mode='settings'; return;
    case 8:
      if(saveError) return openDialog(['Postęp nie został zapisany. Pobierz kopię w Ustawieniach przed zmianą zapisu.']);
      return openDialog([`Teraz grasz na zapisie: ${saveName}. Gra zapisuje się sama.`, 'Wrócić do ekranu wyboru zapisu?'], {
        choice: ['Nie', 'Tak, zmień zapis'], sel: 0,
        onChoice: i => { if (i === 1) { save(); resetting = true; location.reload(); } } });
    case 9:
      return openDialog([`Czy na pewno chcesz zacząć nową grę na zapisie: ${saveName}?`,
        'Ten zapis zniknie (inne zapisy zostają): Solki, odznaki, pieniądze i Album. Tego nie da się cofnąć!'], {
        choice: ['Nie, gram dalej', 'Tak, zacznij od nowa'], sel: 0,
        onChoice: i => {
          if (i !== 1) return;
          openDialog(['Ostatnie pytanie: na pewno usunąć zapis i zacząć od początku?'], {
            choice: ['Nie', 'Tak, usuń zapis'], sel: 0,
            onChoice: j => {
              if (j !== 1) return;
              resetting = true;
              try { localStorage.removeItem(SAVE_KEY); } catch (err) {}
              location.reload();
            } });
        } });
    case 10: mode = 'world'; return;
  }
};
function renderMenu(time) {
  const items = MENU_ITEMS();
  const w = 220, h = items.length * 25 + 64, x = SCREEN_W - w - 12, y = 10;
  box(x, y, w, h, 12, '#fffaf0', '#c0501f');
  text('Menu', x + 16, y + 12, 'bold 17px', '#7a2e10');
  text(`${state.money} monet`, x + w - 16, y + 15, 'bold 13px', '#b07a10', 'right');
  items.forEach((t, i) => {
    const iy = y + 38 + i * 25;
    if (i === menu.sel) box(x + 8, iy, w - 16, 24, 6, '#ffe6c7', '#c0501f');
    text((i === menu.sel ? '▶ ' : '') + t, x + 18, iy + 12, 'bold 14px', i === 9 ? '#b0302a' : '#2a1f14', 'left', 'middle');
  });
  text(`${saveName} · Odznaki: ${state.badges.length}/8 · Album: ${Object.keys(state.caught).length}/150`, x + 16, y + h - 20, '11px', '#7a6a55');
  if (dialog) drawDialog(time);
}

// =====================================================================
//  DRUŻYNA: statystyki, zmiana kolejności, używanie przedmiotów
// =====================================================================
const team = { sel: 0, view: 'list', from: 'world', force: false, swap: null, sub: null, use: null, msg: null };
function openTeam(from = 'world', force = false, use = null) {
  Object.assign(team, { sel: 0, view: 'list', from, force, swap: null, sub: null, use, msg: null, hold: false, tm: false, special: null });
  if (force) team.sel = Math.max(0, state.team.findIndex(m => m.hp > 0));
  mode = 'team';
}
function closeTeam() {
  if (team.pendingEvo) { const m = team.pendingEvo; team.pendingEvo = null; return runEvolutions([m], () => { mode = 'bag'; }); }
  if (team.from === 'battle') mode = 'battle';
  else if (team.from === 'bag') mode = 'bag';
  else if (team.from === 'npc') mode = 'world';
  else mode = 'menu';
}
const TEAM_SUB = ['Statystyki', 'Pobaw się', 'Zamień miejscami', 'Daj przedmiot', 'Zabierz przedmiot', 'Anuluj'];
// co Solek może nosić: przedmioty do noszenia i jagody (oprócz Złotej Figi)
const holdables = () => BAG_ORDER.filter(k => state.bag[k] > 0 && (ITEMS[k].hold || (ITEMS[k].berry && !ITEMS[k].levelUp)));
function giveHeld(m, k) {
  if (m.held) state.bag[m.held]++;
  state.bag[k]--; m.held = k; save();
  return `${monName(m)} niesie teraz: ${ITEMS[k].name}.` + (ITEMS[k].berry ? ' Zje ją sam, gdy trzeba.' : '');
}
function useOutside(id, m) {
  const it = ITEMS[id], max = statsOf(m).maxHp;
  if (!state.bag[id]) return `Nie masz już: ${it.name}.`;
  if (it.heal) {
    if (m.hp === 0) return `${monName(m)} jest zmęczony. Najpierw potrzebuje Odżywki albo Domu Uzdrowiciela.`;
    if (m.hp >= max) return `${monName(m)} jest w pełni sił.`;
    state.bag[id]--; m.hp = Math.min(max, m.hp + it.heal); save(); sfx('heal');
    return it.berry ? `${monName(m)} zjada: ${it.name}. Mniam!` : `${monName(m)} wypija: ${it.name}. Pycha!`;
  }
  if (it.levelUp) {
    if (m.level >= 100) return `${monName(m)} ma już najwyższy poziom.`;
    state.bag[id]--;
    ownMoves(m);
    const before = movesOf(m), oldMax = statsOf(m).maxHp;
    m.level++; m.xp = Math.max(m.xp, xpFor(m.level));
    if (m.hp > 0) m.hp += statsOf(m).maxHp - oldMax;
    const learned = movesOf(m).filter(x => !before.includes(x)).map(x => MOVES[x].name);
    save();
    if (evolutionOf(m)) { team.pendingEvo = m; }
    const missed = missedMoves(m);
    if (missed.length) { m.pendingLearn = [...(m.pendingLearn || []), ...missed]; runPendingLearn(() => {}); }
    return `${monName(m)} zjada Złotą Figę i wskakuje na poziom ${m.level}!` + (learned.length ? ` Nowy ruch: ${learned.join(', ')}.` : '') + (evolutionOf(m) ? ' Coś się dzieje... (Esc)' : '');
  }
  if (it.boost) return 'Ta jagoda działa tylko w walce: daj ją Solkowi w Plecaku podczas walki.';
  if (it.revive) {
    if (m.hp > 0) return `${monName(m)} wcale nie jest zmęczony.`;
    state.bag[id]--; m.hp = Math.floor(max / 2); save();
    return `${monName(m)} zjada Odżywkę i znowu ma siłę!`;
  }
  return 'Tego nie można tu użyć.';
}
MODE_KEYS.team = e => {
  if (dialog) return dialogKey(e);
  const n = state.team.length;
  if (team.view === 'stats' || team.view === 'memories') {
    const dir=KEY_DIR[e.code];
    if(dir==='left'||dir==='right'){
      team.view=team.view==='stats'?'memories':'stats'; return;
    }
    if(team.view==='memories'&&(isBack(e)||isOk(e))){team.view='stats';return}
    if (isBack(e) || isOk(e) || e.code === 'KeyM') team.view = 'list';
    team.sel = listNav(e, team.sel, n);
    return;
  }
  if (team.view === 'give') {   // wybór przedmiotu do noszenia
    const list = holdables();
    team.giveSel = Math.min(listNav(e, team.giveSel, list.length), list.length - 1);
    if (isBack(e)) team.view = 'list';
    if (isOk(e) && !e.repeat && list.length) { team.msg = giveHeld(state.team[team.sel], list[team.giveSel]); team.view = 'list'; }
    return;
  }
  if (team.sub !== null) {   // małe menu przy Solku
    team.sub = listNav(e, team.sub, TEAM_SUB.length);
    if (isBack(e)) team.sub = null;
    if (isOk(e) && !e.repeat) {
      const s = team.sub; team.sub = null;
      if (s === 0) team.view = 'stats';
      if (s === 1) return openCare(state.team[team.sel]);
      if (s === 2) { team.swap = team.sel; team.msg = 'Wybierz, z kim zamienić miejsce (Enter).'; }
      const m = state.team[team.sel];
      if (s === 3) {
        if (!holdables().length) team.msg = 'Nie masz nic do noszenia. Zerwij jagody albo zdobądź przedmioty!';
        else { team.view = 'give'; team.giveSel = 0; }
      }
      if (s === 4) {
        if (!m.held) team.msg = `${monName(m)} nic nie niesie.`;
        else { team.msg = `Zabierasz: ${ITEMS[m.held].name}. Wraca do plecaka.`; state.bag[m.held]++; m.held = null; save(); }
      }
    }
    return;
  }
  team.sel = listNav(e, team.sel, n);
  if (isBack(e) || e.code === 'KeyM') {
    if (team.swap !== null) { team.swap = null; team.msg = null; return; }
    if (!team.force) closeTeam();
    return;
  }
  if (!isOk(e) || e.repeat) return;
  const m = state.team[team.sel];
  if (team.from === 'battle') {
    if (team.use) {
      if (m.hp) { team.msg = 'Wybierz zmęczonego Solka (0 HP).'; return; }
      mode='battle'; return useItem(team.use,m);
    }
    if (m !== battle.me) {
      if (m.hp > 0) { const forced = team.force; mode = 'battle'; battle.menu = null; switchTo(m, forced); }
      else team.msg = `${monName(m)} jest zmęczony i nie może walczyć.`;
    } else if (!team.force) team.view = 'stats';
    return;
  }
  if (team.from === 'bag' && team.tm) { teachTM(m, team.use, txt => { team.msg = txt; }); return; }
  if (team.from === 'npc' && team.special) return zapominajkaPick(m);
  if (team.from === 'bag') { team.msg = team.hold ? (state.bag[team.use] ? giveHeld(m, team.use) : `Nie masz już: ${ITEMS[team.use].name}.`) : useOutside(team.use, m); return; }
  if (team.swap !== null) {
    if (team.swap !== team.sel) {
      const a = state.team[team.swap]; state.team[team.swap] = state.team[team.sel]; state.team[team.sel] = a; save();
      team.msg = 'Zamienione! Pierwszy Solek na liście zaczyna każdą walkę.';
    } else team.msg = null;
    team.swap = null;
    return;
  }
  team.msg=null; team.sub = 0;
};
function renderTeam(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  if (team.view === 'memories') return memoryCard(state.team[team.sel]);
  if (team.view === 'stats') return drawStatsCard(state.team[team.sel]);
  if (team.view === 'give') {
    const list = holdables(), m = state.team[team.sel];
    box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#c0501f');
    panelTitle(`Co ma nieść ${monName(m)}?`, 38, 26);
    const top = scrollTop(team.giveSel, team.giveTop || 0, 6); team.giveTop = top;
    list.slice(top, top + 6).forEach((k, r) => {
      const i = top + r, y = 58 + r * 36, sel = i === team.giveSel;
      box(36, y, SCREEN_W - 72, 31, 8, sel ? '#ffe6c7' : '#f4ecdc', sel ? '#c0501f' : null);
      drawItemIcon(k, 56, y + 15);
      text(ITEMS[k].name, 80, y + 15, 'bold 14px', '#2a1f14', 'left', 'middle');
      text(`×${state.bag[k]}`, SCREEN_W - 52, y + 15, 'bold 14px', '#2a1f14', 'right', 'middle');
    });
    if (list[team.giveSel]) { ctx.font = `bold 12px ${FONT}`; wrap(ITEMS[list[team.giveSel]].desc, SCREEN_W - 90).slice(0, 2).forEach((ln, i) => text(ln, 40, 280 + i * 15, 'bold 12px', '#5a4a38')); }
    footer('Enter – daj · Esc – wróć');
    return;
  }
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#c0501f');
  panelTitle(team.special ? (team.special === 'forget' ? 'Który Solek ma zapomnieć ruch?' : 'Który Solek ma przypomnieć sobie ruch?') : team.from === 'bag' ? (team.tm ? `Kogo nauczyć: ${MOVES[ITEMS[team.use].tm].name}` : `${team.hold ? 'Kto ma nieść' : 'Komu dać'}: ${ITEMS[team.use].name} (×${state.bag[team.use]})`) : 'Twoja drużyna', 38, 26);
  for (let i = 0; i < 6; i++) {
    const y = 54 + i * 40, m = state.team[i];
    const selected = i === team.sel && m, swapping = team.swap === i;
    box(36, y, SCREEN_W - 72, 35, 8, swapping ? '#d6ecff' : selected ? '#ffe6c7' : m ? '#f4ecdc' : '#ece6da',
        swapping ? '#3a7bd0' : selected ? '#c0501f' : null);
    if (!m) { text('— wolne miejsce —', 90, y + 18, '13px', '#b0a690', 'left', 'middle'); continue; }
    const c = CREATURES[m.id], st = statsOf(m);
    text(String(i + 1), 46, y + 18, 'bold 12px', '#9a8a70', 'left', 'middle');
    ctx.drawImage(c.img, 56, y + 2, 32, 32);
    ctx.font = `bold 14px ${FONT}`;
    const name = monName(m);
    text(name, 94, y + 18, 'bold 14px', '#2a1f14', 'left', 'middle');
    typePill(222, y + 10, c.type);
    text(`Poz. ${m.level}`, 300, y + 13, 'bold 13px', '#2a1f14', 'left', 'middle');
    if (team.from === 'bag' && team.tm) {
      const knows = movesOf(m).includes(ITEMS[team.use].tm), ok = canLearnTM(m, team.use);
      text(knows ? 'już zna' : ok ? 'może' : 'nie może', 352, y + 18, 'bold 12px', knows ? '#7a6a55' : ok ? '#2a8a3a' : '#c05030', 'left', 'middle');
    }
    const tmMode = team.from === 'bag' && team.tm;
    if (battle && m === battle.me) text('w walce', 300, y + 27, 'bold 11px', '#c0501f', 'left', 'middle');
    else if (m.hp === 0) text('zmęczony', 300, y + 27, 'bold 11px', '#e8453a', 'left', 'middle');
    if (!tmMode) hpBar(352, y + 11, 60, 7, m.hp / st.maxHp);
    if (m.held) drawItemIcon(m.held, 428, y + 18);
    if (!tmMode) text(`${m.hp}/${st.maxHp}`, 352, y + 27, '12px', '#2a1f14', 'left', 'middle');
  }
  if (team.sub !== null) {
      const sx = 292, sy = Math.min(54+team.sel*40,146);
      box(sx, sy, 160, TEAM_SUB.length * 24 + 12, 8, '#fffaf0', '#3a2a1a');
      TEAM_SUB.forEach((t, k) => text((k === team.sub ? '▶ ' : '   ') + t, sx + 10, sy + 8 + k * 24, 'bold 13px', k === team.sub ? '#c0501f' : '#2a1f14'));
  }
  if (team.msg && team.sub===null) { box(36, SCREEN_H - 66, SCREEN_W - 72, 26, 8, '#fff3c4', '#d4a020'); text(team.msg, 46, SCREEN_H - 53, 'bold 12px', '#5a3a10', 'left', 'middle'); }
  footer(team.from === 'battle' && team.use ? 'Odżywka · Enter wybierz Solka z 0 HP · Esc wróć' : team.from === 'battle'
    ? (team.force ? 'Wybierz Solka, który walczy dalej (Enter)' : 'Enter – wyślij do walki · Esc – wróć')
    : team.special ? 'Enter – wybierz Solka · Esc – wyjdź'
    : team.from === 'bag' ? (team.tm ? 'Enter – naucz · Esc – wróć do plecaka' : 'Enter – użyj · Esc – wróć do plecaka')
    : team.swap !== null ? 'Enter – zamień tutaj · Esc – anuluj' : 'Enter – opieka, statystyki i inne · Esc – wróć');
  if (dialog) drawDialog(time);
}
function drawStatsCard(m) {
  const c = CREATURES[m.id], st = statsOf(m);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', c.typeColor);
  box(34, 28, 140, 140, 10, '#f1ead8');
  ctx.drawImage(c.img, 40, 34, 128, 128);
  text(heartLine(m), 438, 28, 'bold 17px','#af3348','right');
  text(monName(m), 34, 176, 'bold 18px', '#2a1f14');
  typePill(34, 200, c.type);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#5a4a38';
  wrap(c.desc, 145).slice(0, 7).forEach((ln, i) => ctx.fillText(ln, 34, 224 + i * 15));
  const x = 196;
  text(`Poziom ${m.level}`, x, 30, 'bold 15px', '#2a1f14');
  const next = xpFor(m.level + 1), prev = xpFor(m.level);
  text(m.level >= 100 ? 'Najwyższy poziom!' : `Doświadczenie: brakuje ${next - m.xp} pkt do poziomu ${m.level + 1}`, x, 50, '12px', '#5a4a38');
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, 67, 242, 6);
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x, 68, 240, 4);
  ctx.fillStyle = '#4aa3df'; ctx.fillRect(x, 68, Math.round(240 * Math.min(1, (m.xp - prev) / (next - prev))), 4);
  const evoTxt = (c.evo ? (m.held === 'spokoj' ? 'Kamień Spokoju wstrzymuje ewolucję' : `Ewoluuje na poziomie ${c.evo.level}`) : 'To ostatnia forma tego Solka');
  const rows = [['Zdrowie (HP)', m.hp, st.maxHp, '#3cc45a'], ['Atak', st.atk, Math.max(40, st.atk), '#e0703a'],
                ['Obrona', st.def, Math.max(40, st.def), '#d4a800'], ['Szybkość', st.spd, Math.max(40, st.spd), '#4aa3df']];
  const scale = Math.max(60, st.atk, st.def, st.spd);
  rows.forEach(([label, v, max, col], i) => {
    const y = 82 + i * 21;
    text(label, x, y, 'bold 13px', '#2a1f14');
    text(i === 0 ? `${v}/${max}` : String(v), x + 98, y, 'bold 13px', '#2a1f14');
    const bx = x + 150, bw = 90;
    ctx.fillStyle = '#e8e0cc'; ctx.fillRect(bx, y + 3, bw, 9);
    ctx.fillStyle = col; ctx.fillRect(bx, y + 3, Math.round(bw * Math.min(1, i === 0 ? v / max : v / scale)), 9);
  });
  text(evoTxt, x, 168, 'italic 12px', '#7a6a55');
  if (m.held) { drawItemIcon(m.held, x + 6, 160); text(`Niesie: ${ITEMS[m.held].name}`, x + 16, 154, 'bold 12px', '#7a2e10'); }
  text('Ruchy', x, 186, 'bold 14px', '#7a2e10');
  movesOf(m).forEach((id, i) => {
    const mv = MOVES[id], y = 204 + i * 25;
    box(x, y, 244, 22, 6, '#f1ead8');
    text(mv.name, x + 8, y + 11, 'bold 13px', '#2a1f14', 'left', 'middle');
    typePill(x + 130, y + 3, mv.type);
    text(mv.status ? 'Efekt' : `Moc ${mv.power}`, x + 196, y + 11, '12px', mv.status ? '#8e5bd0' : '#2a1f14', 'left', 'middle');
  });
  text('← → Pamiątki   ↑ ↓ Inny Solek   Esc Wróć', 196, SCREEN_H - 34, '12px', '#7a6a55');
}

// =====================================================================
//  PLECAK
// =====================================================================
const bag = { sel: 0, category:0 };
const bagTabs=['Wszystko','Solkule','Leczenie','Jagody','Zwoje','Do noszenia','Przygoda'];
function bagItems() {
  return ownedItems().filter(id=>{
    const it=ITEMS[id];
    return !bag.category || bag.category === (it.ball?1:it.keyItem?6:it.berry?3:it.tm?4:it.hold?5:2);
  });
}
MODE_KEYS.bag = e => {
  if (dialog) return dialogKey(e);
  const d=KEY_DIR[e.code];
  if (d==='left'||d==='right') {
    do { bag.category=(bag.category+(d==='left'?-1:1)+bagTabs.length)%bagTabs.length; }
    while(bag.category && !bagItems().length);
    bag.sel=bag.top=0;
  }
  bag.sel = Math.max(0, Math.min(bagItems().length-1,listNav(e, bag.sel, bagItems().length)));
  if (isBack(e) || e.code === 'KeyM') { mode = 'menu'; return; }
  if (!isOk(e) || e.repeat) return;
  const id = bagItems()[bag.sel], it = ITEMS[id];
  if (!id) return;
  if (!state.bag[id]) return openDialog([`Nie masz jeszcze: ${it.name}. Kupisz w sklepie!`]);
  if (id==='aromat') {
    state.bag[id]--; state.repelUntil=Math.max(state.steps||0,state.repelUntil||0)+100; save();
    return openDialog(['Zapach cytrusów odstrasza słabsze dzikie Solki przez 100 kroków.']);
  }
  if (it.ball) return openDialog(['Solkule rzucasz w czasie walki z dzikim Solkiem.', 'Najłatwiej złapać zmęczonego Solka!']);
  if (!state.team.length) return openDialog(['Nie masz jeszcze żadnego Solka.']);
  const holdIt = () => { openTeam('bag', false, id); team.hold = true; };
  if (it.hold) return openDialog([`${it.name}: ${it.desc}`, 'Dać go Solkowi do niesienia?'], { choice: ['Tak, wybierz Solka', 'Nie'], onChoice: i => { if (i === 0) holdIt(); } });
  if (it.berry && !it.levelUp) return openDialog([`${it.name}: ${it.desc}`, 'Co zrobić z jagodą?'], { choice: ['Nakarm teraz', 'Daj do niesienia', 'Nic'],
    onChoice: i => { if (i === 0) openTeam('bag', false, id); if (i === 1) holdIt(); } });
  if (id === 'mapa') return openWorldMap('bag');
  if (it.keyItem) return openDialog([`${it.name}: ${it.desc}`]);
  if (it.tm) { openTeam('bag', false, id); team.tm = true; return; }
  if (it.cure) return openDialog(['Lekarstw używa się w walce, w Plecaku.', 'Po walce stany i tak same mijają.', 'Borówkę możesz też dać Solkowi do niesienia: zje ją sam, kiedy dostanie zły stan.']);
  if (!state.team.length) return openDialog(['Nie masz jeszcze żadnego Solka.']);
  openTeam('bag', false, id);
};
function renderBag(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#c0501f');
  panelTitle('Plecak  ‹ '+bagTabs[bag.category]+' ›', 38, 26);
  text(`${state.money} monet`, SCREEN_W - 38, 30, 'bold 14px', '#b07a10', 'right');
  bag.sel = Math.max(0, Math.min(bag.sel, bagItems().length - 1));
  bag.top = scrollTop(bag.sel, bag.top || 0, BAG_ROWS);
  if (bag.top > 0) text('▲', SCREEN_W / 2, 48, 'bold 10px', '#c0501f', 'center');
  if (bag.top + BAG_ROWS < bagItems().length) text('▼', SCREEN_W / 2, 284, 'bold 10px', '#c0501f', 'center');
  bagItems().slice(bag.top, bag.top + BAG_ROWS).forEach((k, r) => {
    const i = bag.top + r, y = 60 + r * 37, sel = i === bag.sel;
    box(36, y, SCREEN_W - 72, 32, 8, sel ? '#ffe6c7' : '#f4ecdc', sel ? '#c0501f' : null);
    if (ITEMS[k].ball) drawBall(40, y + 2, k); else drawItemIcon(k, 56, y + 16);
    text(ITEMS[k].name, 80, y + 16, 'bold 15px', state.bag[k] ? '#2a1f14' : '#b0a690', 'left', 'middle');
    text(`×${state.bag[k] || 0}`, SCREEN_W - 52, y + 16, 'bold 15px', '#2a1f14', 'right', 'middle');
  });
  box(36, 284, SCREEN_W - 72, 28, 8, '#f1ead8');
  if (!bagItems().length) text(bag.category?'Tu już nic nie ma. Zmień kategorię strzałkami.':'Plecak jest pusty. Kup coś w sklepie albo zerwij jagody!', 46, 80, 'bold 14px', '#7a6a55');
  else {
    ctx.font='12px '+FONT;
    const desc=wrap(ITEMS[bagItems()[bag.sel]].desc,388);
    desc.slice(0,2).forEach((line,i)=>text(line,46,desc.length===1?292:285+i*13,'12px','#5a4a38'));
  }
  footer('← → kategoria · Enter użyj · Esc wróć');
  if (dialog) drawDialog(time);
}
function itemIconName(k) {
  const it = ITEMS[k];
  if (['wedka', 'odzywka', 'sok', 'duzysok', 'paczka', 'list', 'latarenka', 'lampiony', 'odlamek', 'mapa'].includes(k)) return k;
  if (it.tm) return 'tm_' + OT.typeKeys[MOVES[it.tm].type];
  if (it.berry) return 'berry_' + it.berry.slice(1).toLowerCase();
  if (it.hold) return it.boostType ? 'hold_' + OT.typeKeys[it.boostType] : 'hold';
  if (it.cure) return 'cure_' + it.cure;
  return it.heal >= 60 ? 'duzysok' : 'sok';
}
function drawItemIcon(k, x, y) { spr(ctx, 'icon_' + itemIconName(k), Math.round(x - 12), Math.round(y - 12)); }

// =====================================================================
//  ALBUM SOLKÓW (150)
// =====================================================================
function renderAlbum() {
  if (album.detail) return renderDexDetail();
  const ids = album.ids;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#c0501f');
  panelTitle('Album Solków', 38, 24);
  text(`Widziane: ${Object.keys(state.seen).length} · Złapane: ${Object.keys(state.caught).length} / ${DEX.length}`, SCREEN_W - 38, 28, 'bold 12px', '#5a4a38', 'right');
  for (let r = 0; r < ALBUM_ROWS; r++) {
    const i = album.top + r; if (i >= ids.length) break;
    const id = ids[i], y = 50 + r * 21, sel = i === album.sel;
    if (sel) box(34, y, 196, 20, 5, '#ffe6c7', '#c0501f');
    const seen = state.seen[id], caught = state.caught[id];
    text(String(DEX.indexOf(id)+1).padStart(3, '0'), 42, y + 10, 'bold 12px', '#9a8a70', 'left', 'middle');
    if (caught) circle(ctx, 78, y + 10, 4, '#e8761a');
    text(seen ? CREATURES[id].name : '? ? ?', 88, y + 10, 'bold 13px', seen ? '#2a1f14' : '#b0a690', 'left', 'middle');
  }
  // przewijanie
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(234, 50, 4, ALBUM_ROWS * 21);
  ctx.fillStyle = '#c0501f'; ctx.fillRect(234, 50 + (album.top / ids.length) * ALBUM_ROWS * 21, 4, Math.max(8, ALBUM_ROWS / ids.length * ALBUM_ROWS * 21));
  const id = ids[album.sel], c = CREATURES[id], seen = state.seen[id], caught = state.caught[id];
  const px = 250;
  box(px, 48, 196, 128, 10, '#f1ead8');
  if (seen) ctx.drawImage(c.img, px + 42, 50, 112, 112);
  else text('?', px + 98, 112, 'bold 60px', '#c8bea8', 'center', 'middle');
  text(`Nr ${DEX.indexOf(id)+1}`, px, 184, 'bold 12px', '#9a8a70');
  if (seen) {
    text(c.name, px, 198, 'bold 16px', '#2a1f14');
    text(caught ? 'Złapany' : 'Widziany', px + 196, 198, 'bold 11px', caught ? '#e8761a' : '#7a8aa0', 'right');
    typePill(px, 220, c.type);
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#5a4a38'; ctx.textBaseline = 'top';
    if (caught) wrap(c.desc, 196).slice(0, 4).forEach((ln, i) => ctx.fillText(ln, px, 242 + i * 15));
    else wrap('Widziany w walce. Złap go, żeby przeczytać więcej!', 196).forEach((ln, i) => ctx.fillText(ln, px, 242 + i * 15));
  } else text('Jeszcze go nie spotkałaś.', px, 200, '13px', '#7a6a55');
  footer('← → filtr: '+album.filterName+' · Enter szczegóły · Esc wróć');
}

// =====================================================================
//  TABELA ŻYWIOŁÓW
// =====================================================================
MODE_KEYS.types = e => { if (isBack(e) || isOk(e) || e.code === 'KeyM') mode = 'menu'; };
function renderTypes() {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(10, 6, SCREEN_W - 20, SCREEN_H - 12, 12, '#fffaf0', '#c0501f');
  text('Tabela żywiołów', 22, 12, 'bold 16px', '#7a2e10');
  text('Atak tego żywiołu jest:', SCREEN_W - 22, 15, 'bold 11px', '#7a6a55', 'right');
  text('▲ super skuteczny (×2) na', 108, 36, 'bold 10px', '#2a7a30');
  text('▼ mało skuteczny (×½) na', 300, 36, 'bold 10px', '#a04a28');
  TYPES.forEach((t, i) => {
    const y = 50 + i * 23;
    if (i % 2 === 0) { ctx.fillStyle = '#f4ecdc'; ctx.fillRect(16, y - 2, SCREEN_W - 32, 23); }
    typePill(20, y + 1, t);
    const strong = TYPES.filter(d => effectiveness(t, d) > 1), weak = TYPES.filter(d => effectiveness(t, d) < 1);
    text(strong.join(', ') || '—', 108, y + 10, 'bold 9px', '#2a7a30', 'left', 'middle');
    text(weak.join(', ') || '—', 300, y + 10, 'bold 9px', '#a04a28', 'left', 'middle');
  });
  text('Esc – wróć', SCREEN_W - 22, SCREEN_H - 22, '10px', '#7a6a55', 'right');
}

// =====================================================================
//  ODZNAKI
// =====================================================================
MODE_KEYS.badges = e => { if (isBack(e) || isOk(e) || e.code === 'KeyM') mode = 'menu'; };
function drawBadge(x, y, r, type, got) {
  const col = got ? TYPE_COLORS[type] : '#d8d0c0';
  ctx.fillStyle = got ? '#b07a10' : '#c0b8a8';
  ctx.beginPath();
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? r * 0.82 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.fill();
  circle(ctx, x, y, r * 0.68, col);
  if (got) { circle(ctx, x - r * 0.25, y - r * 0.25, r * 0.18, 'rgba(255,255,255,.7)'); }
}
function renderBadges() {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#c0501f');
  panelTitle(`Odznaki: ${state.badges.length} z 8`, 38, 26);
  BADGE_INFO.forEach((b, i) => {
    const got = state.badges.includes(i + 1);
    const x = 80 + (i % 4) * 106, y = 100 + Math.floor(i / 4) * 120;
    drawBadge(x, y, 26, b.type, got);
    ctx.font = `bold 11px ${FONT}`;
    text(got ? b.name.replace('Odznaka ', '') : '???', x, y + 34, 'bold 12px', got ? '#2a1f14' : '#b0a690', 'center');
    text(b.city, x, y + 50, '11px', '#7a6a55', 'center');
    if (got) text(b.leader, x, y + 64, '10px', '#9a8a70', 'center');
  });
  footer(state.badges.length >= 8 ? 'Masz wszystkie odznaki! Ruszaj na Wielki Turniej na Szczycie Cumbre.' : 'Każdą odznakę zdobywasz w Arenie. Esc – wróć');
}

// =====================================================================
//  SKLEP
// =====================================================================
const shop = { sel: 0, msg: null, tab: 'buy' };
const shopList = () => Object.keys(ITEMS).filter(k => ITEMS[k].price > 0 && (ITEMS[k].minBadges || 0) <= state.badges.length);
const sellList = () => BAG_ORDER.filter(k => state.bag[k] > 0 && sellPrice(k) > 0);
const SHOP_ROWS = 6;
function openShop() { shop.sel = 0; shop.top = 0; shop.tab = 'buy'; shop.msg = 'Enter kupuje jedną sztukę. ← → zmienia: kupuj / sprzedaj.'; mode = 'shop'; }
MODE_KEYS.shop = e => {
  const d = KEY_DIR[e.code];
  if (d === 'left' || d === 'right') {
    shop.tab = shop.tab === 'buy' ? 'sell' : 'buy'; shop.sel = 0; shop.top = 0;
    shop.msg = shop.tab === 'buy' ? 'Enter kupuje jedną sztukę.' : 'Enter sprzedaje jedną sztukę. Sklep płaci połowę ceny.';
    return;
  }
  const LIST = shop.tab === 'buy' ? shopList() : sellList();
  shop.sel = listNav(e, shop.sel, LIST.length + 1);
  if (isBack(e)) return closeShop();
  if (!isOk(e)) return;
  if (shop.sel >= LIST.length) return closeShop();
  const id = LIST[shop.sel], it = ITEMS[id];
  if (shop.tab === 'sell') {
    const p = sellPrice(id);
    state.bag[id]--; state.money += p; save();
    shop.msg = `Sprzedajesz: ${it.name} za ${p} monet. Zostało: ${state.bag[id]}.`;
    shop.sel = Math.min(shop.sel, sellList().length);
    return;
  }
  if (it.tm && state.bag[id]) { shop.msg = 'Masz już ten zwój. Zwój się nie zużywa!'; return; }
  if (state.money < it.price) { shop.msg = `Masz za mało monet na: ${it.name}.`; return; }
  state.money -= it.price; state.bag[id]++; save();
  shop.msg = `Kupujesz: ${it.name}. Masz teraz ${state.bag[id]}.`;
};
function closeShop() { mode = 'world'; openDialog(['Dziękujemy! Zapraszamy ponownie!'], { name: 'Sprzedawca' }); }
function renderShop() {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.45)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#3aa3b0');
  const buy = shop.tab === 'buy';
  // zakładki
  [['Kupuj', true], ['Sprzedaj', false]].forEach(([t, b], i) => {
    const on = b === buy, x = 34 + i * 92;
    box(x, 20, 86, 24, 8, on ? '#3aa3b0' : '#e6f3f5', on ? null : '#3aa3b0');
    text(t, x + 43, 32, 'bold 14px', on ? '#ffffff' : '#2a4f5a', 'center', 'middle');
  });
  text(`Twoje monety: ${state.money}`, SCREEN_W - 38, 30, 'bold 14px', '#b07a10', 'right');
  const LIST = buy ? shopList() : sellList(), all = [...LIST, null];
  shop.top = scrollTop(shop.sel, shop.top || 0, SHOP_ROWS);
  if (shop.top > 0) text('▲', SCREEN_W / 2, 46, 'bold 10px', '#c0501f', 'center');
  if (shop.top + SHOP_ROWS < all.length) text('▼', SCREEN_W / 2, 58 + SHOP_ROWS * 34 - 4, 'bold 10px', '#c0501f', 'center');
  all.slice(shop.top, shop.top + SHOP_ROWS).forEach((k, r) => {
    const i = shop.top + r, y = 58 + r * 34, sel = i === shop.sel;
    box(36, y, SCREEN_W - 72, 29, 8, sel ? '#ffe6c7' : '#f4ecdc', sel ? '#c0501f' : null);
    if (!k) return text(!buy && !LIST.length ? 'Nie masz nic na sprzedaż · Wyjdź' : 'Wyjdź ze sklepu', 56, y + 15, 'bold 14px', '#2a1f14', 'left', 'middle');
    const name = ITEMS[k].name.length > 24 ? ITEMS[k].name.slice(0, 23) + '…' : ITEMS[k].name;
    text(name, 56, y + 15, 'bold 14px', '#2a1f14', 'left', 'middle');
    text(`masz ×${state.bag[k]}`, 270, y + 15, '12px', '#7a6a55', 'left', 'middle');
    const price = buy ? ITEMS[k].price : sellPrice(k);
    text(`${buy ? '' : '+'}${price} monet`, SCREEN_W - 52, y + 15, 'bold 14px', !buy || state.money >= price ? '#2a1f14' : '#c05030', 'right', 'middle');
  });
  const k = LIST[shop.sel];
  text(k ? ITEMS[k].desc : 'Do zobaczenia!', 40, 270, 'bold 12px', '#5a4a38');
  if (shop.msg) { box(36, SCREEN_H - 64, SCREEN_W - 72, 26, 8, '#fff3c4', '#d4a020'); text(shop.msg, 46, SCREEN_H - 51, 'bold 12px', '#5a3a10', 'left', 'middle'); }
  text(`Enter – ${buy ? 'kup' : 'sprzedaj'} · ← → – kupuj / sprzedaj · Esc – wyjdź`, 38, SCREEN_H - 32, '11px', '#7a6a55');
}

// =====================================================================
//  SKRZYNKA SOLKÓW (w Domu Uzdrowiciela)
// =====================================================================
const boxUi = { col: 0, sel: [0, 0], top: 0, msg: null };
function openBox() { Object.assign(boxUi, { col: 0, sel: [0, 0], top: 0, sort:0,query:'',wasRight:false,msg:'W prawej kolumnie naciśnij →, aby zmienić sortowanie.' }); mode = 'box'; }
MODE_KEYS.box = e => {
  const d = KEY_DIR[e.code];
  if (d === 'left') boxUi.col = 0;
  if (d === 'right') boxUi.col = 1;
  if (e.code==='KeyM') {
    const q=prompt('Szukaj w Skrzynce po nazwie lub żywiole. Puste pole pokaże wszystko.',boxUi.query);
    if(q!==null) { boxUi.query=q.trim().toLocaleLowerCase('pl'); boxUi.col=1; boxUi.sel[1]=boxUi.top=0; }
    return;
  }
  if (d==='right' && boxUi.col===1 && boxUi.wasRight && !e.repeat) {
    boxUi.sort=(boxUi.sort+1)%3; boxUi.sel[1]=boxUi.top=0;
  }
  boxUi.wasRight=boxUi.col===1;
  const list = boxUi.col ? boxList() : state.team;
  boxUi.sel[boxUi.col] = Math.min(Math.max(0, list.length - 1), listNav(e, boxUi.sel[boxUi.col], list.length));
  if (boxUi.sel[1] < boxUi.top) boxUi.top = boxUi.sel[1];
  if (boxUi.sel[1] >= boxUi.top + 6) boxUi.top = boxUi.sel[1] - 5;
  if (isBack(e)) { mode = 'world'; save(); return; }
  if (!isOk(e) || e.repeat || !list.length) return;
  const i = boxUi.sel[boxUi.col], m = list[i];
  if (boxUi.col === 0) {
    if (state.team.length <= 1) { boxUi.msg = 'Musisz mieć w drużynie co najmniej jednego Solka!'; return; }
    state.team.splice(i, 1); m.hp = statsOf(m).maxHp; state.box.push(m);
    boxUi.msg = `${monName(m)} idzie odpocząć do skrzynki.`;
  } else {
    if (state.team.length >= 6) { boxUi.msg = 'Drużyna jest pełna (6 Solków). Najpierw odłóż kogoś.'; return; }
    state.box.splice(state.box.indexOf(m), 1); m.hp = statsOf(m).maxHp; state.team.push(m);
    boxUi.msg = `${monName(m)} dołącza do drużyny!`;
  }
  boxUi.sel[0] = Math.min(boxUi.sel[0], Math.max(0, state.team.length - 1));
  boxUi.sel[1] = Math.min(boxUi.sel[1], Math.max(0, boxList().length - 1));
  save();
};
function boxList() {
  const list=state.box.filter(m=>(monName(m)+' '+CREATURES[m.id].name+' '+CREATURES[m.id].type).toLocaleLowerCase('pl').includes(boxUi.query));
  if(boxUi.sort===1) list.sort((a,b)=>monName(a).localeCompare(monName(b),'pl'));
  if(boxUi.sort===2) list.sort((a,b)=>b.level-a.level);
  return list;
}
function renderBox() {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(20, 14, SCREEN_W - 40, SCREEN_H - 28, 12, '#fffaf0', '#8e5bd0');
  panelTitle('Skrzynka Solków', 38, 24);
  const col = (title, list, x, c, top) => {
    text(title, x, 50, 'bold 13px', '#5a4a38');
    for (let r = 0; r < 6; r++) {
      const i = top + r, m = list[i], y = 68 + r * 36;
      const sel = boxUi.col === c && boxUi.sel[c] === i && m;
      box(x, y, 196, 32, 7, sel ? '#ffe6c7' : m ? '#f4ecdc' : '#ece6da', sel ? '#c0501f' : null);
      if (!m) continue;
      const sp = CREATURES[m.id];
      ctx.drawImage(sp.img, x + 4, y + 1, 30, 30);
      text(monName(m), x + 38, y + 16, 'bold 13px', '#2a1f14', 'left', 'middle');
      text(`Poz. ${m.level}`, x + 188, y + 16, 'bold 12px', '#5a4a38', 'right', 'middle');
    }
  };
  col(`Drużyna (${state.team.length}/6)`, state.team, 36, 0, 0);
  col((boxUi.query?'Wyniki':'Skrzynka')+' ('+boxList().length+') · '+['kolejność','A–Z','poziom'][boxUi.sort], boxList(), 248, 1, boxUi.top);
  if (boxUi.msg) { box(36, SCREEN_H - 64, SCREEN_W - 72, 26, 8, '#fff3c4', '#d4a020'); text(boxUi.msg, 46, SCREEN_H - 51, 'bold 12px', '#5a3a10', 'left', 'middle'); }
  text('Enter przenieś · ← → kolumna / sortuj · M (Menu) szukaj · Esc wyjdź', 38, SCREEN_H - 32, '11px', '#7a6a55');
}

// =====================================================================
//  ZAKOŃCZENIE: GALERIA SŁAW
// =====================================================================
const ending = { t: 0 };
function startEnding() {
  championFriends(); trail=null;
  state.hall = state.team.map(m => ({ id: m.id, nickname:m.nickname, level: m.level }));
  state.flags.champion = true; save();
  ending.t = 0; mode = 'ending';
}
MODE_KEYS.ending = e => {
  if (!isOk(e) || e.repeat || ending.t < 4) return;
  mode = 'world';
  cur = MAPS.city12; P.x = 7; P.y = 19; P.dir = 'down'; P.moving = false; P.px = P.x * TILE; P.py = P.y * TILE; banner = 2.5;
  state.respawn = { map: 'city12_heal', x: 5, y: 5, dir: 'up' };
  healTeam(); save();
  openDialog(['Gratulacje, Mistrzyni Solarii!', 'Twoje imię jest teraz w Galerii Sław na zawsze.',
    'Wielkie Słońce świeci nad Solarią jaśniej niż kiedykolwiek.',
    'Słychać plotki, że na szczycie pojawił się ktoś niezwykły... i że w całej Solarii wciąż czekają Solki do złapania!',
    'Gra trwa dalej. Spróbuj zebrać wszystkie 150 Solków w Albumie!'], { name: 'Profesor Floresta' });
};
function renderEnding(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
  g.addColorStop(0, '#2a1a4a'); g.addColorStop(1, '#d4702a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  // słońce
  circle(ctx, SCREEN_W / 2, 300, 60 + Math.sin(time) * 3, 'rgba(255,214,80,.5)'); circle(ctx, SCREEN_W / 2, 300, 44, '#ffd447');
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,240,180,${0.4 + 0.4 * Math.sin(time * 2 + i)})`; ctx.fillRect(hash(i, 3) * SCREEN_W, hash(i, 4) * 200, 2, 2); }
  const a = Math.min(1, ending.t / 1.5);
  ctx.globalAlpha = a;
  text('GALERIA SŁAW', SCREEN_W / 2, 22, 'bold 26px', '#ffd447', 'center');
  text('Nowa Mistrzyni Solarii!', SCREEN_W / 2, 56, 'bold 16px', '#fff6dc', 'center');
  const list = state.hall || [];
  list.forEach((m, i) => {
    const c = CREATURES[m.id], x = SCREEN_W / 2 + (i - (list.length - 1) / 2) * 76, y = 120 + Math.sin(time * 2 + i) * 4;
    const show = ending.t > 1 + i * 0.4;
    if (!show) return;
    box(x - 34, y - 34, 68, 92, 8, 'rgba(255,250,240,.9)', c.typeColor);
    ctx.drawImage(c.img, x - 28, y - 30, 56, 56);
    text(monName(m).length > 11 ? monName(m).slice(0, 10) + '…' : monName(m), x, y + 30, 'bold 10px', '#2a1f14', 'center');
    text(`Poz. ${m.level}`, x, y + 43, '10px', '#5a4a38', 'center');
  });
  text(`Odznaki: ${state.badges.length} · Złapane Solki: ${Object.keys(state.caught).length} / 150`, SCREEN_W / 2, 196, 'bold 13px', '#fff6dc', 'center');
  ctx.globalAlpha = 1;
  if (ending.t > 4 && Math.floor(time * 2) % 2 === 0) text('Enter – dalej', SCREEN_W / 2, SCREEN_H - 24, 'bold 13px', '#fff6dc', 'center');
}

// =====================================================================
//  PANI ZAPOMINAJKA – zapominanie i przypominanie ruchów
// =====================================================================
function openZapominajka(kind) { openTeam('npc'); team.special = kind; }
function zapominajkaPick(m) {
  if (team.special === 'forget') {
    const moves = ownMoves(m);
    if (moves.length <= 1) { team.msg = `${monName(m)} zna tylko jeden ruch. Nie może go zapomnieć!`; return; }
    openDialog([`Który ruch ma zapomnieć ${monName(m)}?`], { name: 'Pani Zapominajka',
      choice: [...moves.map(x => MOVES[x].name), 'Anuluj'],
      onChoice: i => { if (i >= moves.length) return; const old = MOVES[moves[i]].name; moves.splice(i, 1); save();
        team.msg = `${monName(m)} zapomina ruch: ${old}. Można go potem przypomnieć!`; } });
    return;
  }
  const rep = repertoire(m);
  if (!rep.length) { team.msg = `${monName(m)} nie ma żadnych ruchów do przypomnienia.`; return; }
  openDialog([`Który ruch ma sobie przypomnieć ${monName(m)}?`], { name: 'Pani Zapominajka',
    choice: [...rep.map(x => `${MOVES[x].name} (${MOVES[x].status ? 'efekt' : 'moc ' + MOVES[x].power})`), 'Anuluj'],
    onChoice: i => { if (i >= rep.length) return; learnMove(m, rep[i], txt => { team.msg = txt; }); } });
}
