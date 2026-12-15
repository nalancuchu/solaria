// Sterowanie dotykowe używa tych samych akcji co klawiatura.
const padMedia = matchMedia('(any-pointer:coarse), (max-width:760px)');
const touchLayout = () => padMedia.matches;
const padKeys = [...document.querySelectorAll('#controls .keys button')];
const activePointers = new Map();
const padEvent = (code, down, repeat = false) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',
  {code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code, repeat, cancelable:true}));
function updateControls() {
  if (!touchLayout()) return;
  const labels = mode === 'title' ? ['Eksport','Import','Wróć','OK','Imię','Usuń']
    : ['Menu','Mapa','Wróć','OK','Dziennik','Bieg'];
  padKeys.forEach((b,i) => {
    if (b.textContent !== labels[i]) b.textContent = labels[i];
    b.classList.toggle('active', i === 5 && mode !== 'title' && !!state.autoRun);
  });
}
function releasePad(id) {
  const item = activePointers.get(id);
  if (!item) return;
  clearTimeout(item.timer);
  item.button.classList.remove('pressed');
  activePointers.delete(id);
  padEvent(item.code,false);
}
function pressPad(button,id) {
  const code = (mode === 'title' && ({KeyM:'KeyE',KeyP:'KeyI',KeyJ:'KeyR',Run:'KeyX'})[button.dataset.k]) || button.dataset.k;
  const item = {button,code};
  activePointers.set(id,item);
  button.classList.add('pressed');
  if (code === 'Run') {
    if (mode === 'world' && !dialog) { state.autoRun = !state.autoRun; save(); }
    return;
  }
  if (KEY_DIR[code] && mode==='world' && !dialog && !P.moving && !warp && !trans && !cutscene && !healAnim) tapDir=KEY_DIR[code];
  padEvent(code,true);
  if (mode === 'title' && title.step === 'name' && (code === 'Enter' || code === 'KeyR')) {
    releasePad(id);
    const value = prompt('Imię trenerki (do 12 znaków)',title.name);
    if (value !== null) title.name = value.replace(/[^\p{L}\p{N} -]/gu,'').slice(0,NAME_MAX);
    const k = value === null ? 'Escape' : 'Enter';
    padEvent(k,true); padEvent(k,false);
  }
  if (KEY_DIR[code] && mode !== 'world') {
    const initial = mode;
    function tick() {
      if (mode !== initial || dialog || saveIO.open) return;
      padEvent(code,true,true);
      item.timer = setTimeout(tick,120);
    }
    item.timer = setTimeout(tick,360);
  }
}
const controls = document.getElementById('controls');
controls.oncontextmenu = e => e.preventDefault();
controls.onpointerdown = e => {
  const button = e.target.closest('button');
  if (!button || saveIO.open) return;
  e.preventDefault();
  controls.setPointerCapture(e.pointerId);
  pressPad(button,e.pointerId);
};
controls.onpointermove = e => {
  const item = activePointers.get(e.pointerId);
  if (!item || !KEY_DIR[item.code]) return;
  const next = document.elementFromPoint(e.clientX,e.clientY);
  if (next !== item.button && next && KEY_DIR[next.dataset.k]) {
    releasePad(e.pointerId); pressPad(next,e.pointerId);
  }
};
for (const name of ['pointerup','pointercancel','lostpointercapture']) controls.addEventListener(name,e=>releasePad(e.pointerId));
addEventListener('blur',()=>activePointers.forEach((v,k)=>releasePad(k)));
function textSpeed() { return state.fastText ? 220 : 55; }

let settingIndex = 0;
const settingsList = () => [
  ['Wspólne doświadczenie','expShare'],['Muzyka',null,sound.music],['Dźwięki',null,sound.sfx],
  ['Szybsze walki','fastBattle'],['Szybsze dialogi','fastText'],['Stały bieg','autoRun'],
  ['Bez błysków przy wejściu do walki','noFlash'],['Pobierz kopię zapisu'],['Ukryj Solka na mapie','hideBuddy'],['Wróć']
];
MODE_KEYS.settings = e => {
  const list = settingsList();
  settingIndex = listNav(e,settingIndex,list.length);
  if (isBack(e) || e.code==='KeyM') { mode='menu'; return; }
  if (!isOk(e) || e.repeat) return;
  const k = list[settingIndex][1];
  if (k) { if(k==='hideBuddy')trail=null; state[k] = !state[k]; save(); }
  else if (settingIndex === 1) toggleSound('music');
  else if (settingIndex === 2) toggleSound('sfx');
  else if (settingIndex === 7) openSaveExport(0,snapshot());
  else mode='menu';
};
function pagePanel(title) {
  ctx.setTransform(2,0,0,2,0,0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0,0,480,352);
  box(20,14,440,324,12,'#fffaf0','#c0501f');
  panelTitle(title,38,25);
}
function renderSettings() {
  pagePanel('Ustawienia');
  settingsList().forEach(([name,k,status],i)=>{
    const y=54+i*26;
    if (settingIndex===i) box(32,y-4,416,25,6,'#ffe6c7','#c0501f');
    text(name,44,y,'bold 14px','#52361e');
    if (k||i===1||i===2) text((k ? state[k] : status) ? 'Tak' : 'Nie',430,y,'bold 14px','#186751','right');
  });
  footer('↑ ↓ wybierz · Enter zmień · Esc wróć');
}

function storyGoal() {
  const f=state.flags, b=state.beaten;
  if (!state.starter) return ['town','Odwiedź laboratorium profesor Floresty w Naranji. Wybierz swojego Solka.'];
  if (!state.leoBattle) return ['town','Porozmawiaj z Leo w laboratorium i stocz pierwszy pojedynek.'];
  if (f.champion) return state.caught.solarion ? [null,'Jesteś Mistrzynią! Sprawdź w Albumie, jakich Solków jeszcze szukasz.'] : ['city12','Jesteś Mistrzynią! Poszukaj niezwykłego Solka na szczycie Cumbre.'];
  for (let ci=2;ci<=11;ci++) {
    if (ci===8 && !b.cien_bosque) return ['city8','Pokonaj Kapitana Klubu Cienia przy zachodnim wyjściu z Bosque.'];
    if (ci===10 && !b.sombra) {
      if (!f.haslo && !f.posterunek && !state.visited.city10) return ['trasa10','Znajdź Nico na Gwiezdnej Polanie. Zna hasło do posterunku.'];
      return ['city10', !b.leo4 ? 'Spotkaj się z Leo pod zamkiem w Castillo.' : castleHint()];
    }
    if (CITIES[ci].gym && !state.badges.includes(state_badgeIndex(ci)))
      return ['city'+ci,'Kierunek '+CITIES[ci].name+'! W Arenie czeka '+CITIES[ci].gym.leader+'. Zdobądź odznakę.'];
  }
  return ['city12',b.leo5 ? 'Wygraj Wielki Turniej na szczycie Cumbre!' : 'Spotkaj się z Leo przed Wielkim Turniejem w Cumbre.'];
}
function tasks() {
  const f=state.flags, a=state.bag, done=[], active=[];
  function task(name,finished,started,hint) {
    if (finished) done.push([name,'Ukończone']);
    else if (started) active.push([name,hint]);
  }
  task('Paczka dla Almy',f.paczka || a.mapa,a.paczka,'Oddaj paczkę kartografce w Alcantarze.');
  task('Zaginiony Ćwirek',f.cwirek_dar,f.ines_molinos || f.cwirek_found,f.cwirek_found?'Wróć do Inés w Molinos.':'Szukaj niebieskiej wstążki na Trasie 2.');
  task('List do Faro',f.list && !a.list,a.list,'Latarnia stoi na wschodzie Port Marisol.');
  task('Lampiony',f.lampiony,a.lampiony || f.festyn,a.lampiony?'Oddaj lampiony organizatorce w Fieście.':'Poszukaj Klubu Cienia na Trasie 5.');
  task('Narciarz Pepe',f.narciarz,f.ratownik,'Pomóż Pepe na Trasie 12.');
  task('Teleskop',f.teleskop,f.astronomka || a.odlamek,'Gwiezdna Polana · odłamki '+a.odlamek+'/3. Wróć do Estrelli.');
  task('Mrokoperz Noemi',f.noemi_dar || f.noemi_borowka,f.noemi,state.beaten.sombra?'Odwiedź Noemi w Lunie.':'Zanieś Borówkę Noemi w Lunie.');
  task('Nieznajoma',f.uratowany,f.nieznajoma && !state.beaten.sombra,'Przynieś Borówkę do Zielonego Lasu.');
  task('Schronisko',f.schronisko,f.schroniskoStart,'Zanieś 2 Malinki do domu pod Uzdrowicielem w Lunie.');
  task('Kołysanka',f.melodia,f.nuty,f.maNuty?'Wróć do schroniska w Lunie.':'Poproś Faro w Port Marisol o nuty.');
  const bridge=MAPS.trasa7.bridge||[], left=bridge.filter(id=>!state.beaten[id]).length;
  task('Błękitny Most',f.most_nagroda,f.mostStart||left<bridge.length,left?'Trasa 7 · trenerzy do pokonania: '+left:'Odbierz nagrodę od Kapitanki Mostu na Trasie 7.');
  return {active,done};
}
const journal={from:'world',sel:0};
function openJournal(from) { Object.assign(journal,{from,sel:0}); mode='journal'; }
MODE_KEYS.journal=e=>{
  if (isBack(e)||isOk(e)||['KeyM','KeyJ'].includes(e.code)) {mode=journal.from; return;}
  const {active,done}=tasks();
  journal.sel=listNav(e,journal.sel,active.length+done.length);
};
function renderJournal() {
  pagePanel('Dziennik przygód');
  const {active,done}=tasks(), rows=active.concat(done);
  box(34,54,412,72,8,'#fff0c8');
  text('★  Główna przygoda',46,62,'bold 14px','#974915');
  ctx.font='14px '+FONT;
  wrap(storyGoal()[1],385).forEach((line,i)=>text(line,46,83+17*i,'14px','#50321e'));
  text('Aktywne · '+active.length+'       Ukończone · '+done.length,38,137,'bold 14px','#186751');
  if (!rows.length) text('Porozmawiaj z mieszkańcami, żeby poznać ich historie.',38,181,'13px','#67472f');
  const top=Math.max(0,journal.sel-3);
  rows.slice(top,top+4).forEach(([name,hint],i)=>{
    const y=161+i*38, finished=top+i>=active.length;
    if(top+i===journal.sel) box(34,y-2,412,36,6,'#ffe6c7','#cb672b');
    text((finished?'✓  ':'•  ')+name,44,y+1,'bold 13px',finished?'#186751':'#73330c');
    text(hint,57,y+17,'12px','#52361e');
  });
  footer('↑ ↓ przewijaj · Esc wróć');
}

function availableSpecies(map,kind) {
  return (map[kind]||[]).filter(r=>!r[4]||r[4]()).map(r=>r[0]);
}
function habitat(id) {
  const m=MAPS[id];
  return [...new Set([...availableSpecies(m,'wild'),...availableSpecies(m,'fish')])];
}
const album={}, ALBUM_ROWS=12;
function resetAlbum() {
  const local=habitat(cur.id);
  const filters=[['Wszystkie',DEX],['Tutaj',DEX.filter(id=>local.includes(id))],
    ['Złapane',DEX.filter(id=>state.caught[id])],['Brakujące',DEX.filter(id=>!state.caught[id])]];
  for(const type of Object.keys(TYPE_COLORS)) filters.push([type,DEX.filter(id=>CREATURES[id].type===type)]);
  Object.assign(album,{filters:filters.filter(f=>f[1].length),filter:0,sel:0,top:0,ids:DEX,filterName:'Wszystkie',detail:false});
}
MODE_KEYS.album=e=>{
  const d=KEY_DIR[e.code];
  if(isBack(e)||e.code==='KeyM') { if(album.detail) album.detail=false; else mode='menu'; return; }
  if(album.detail) {
    if(isOk(e)||d==='right'||d==='left') { album.tab=(album.tab+(d==='left'?2:1))%3; album.scroll=0; }
    else if(d) album.scroll=Math.max(0,Math.min(album.max,album.scroll+(d==='down'?1:-1)));
    return;
  }
  if(isOk(e)&&!e.repeat && state.seen[album.ids[album.sel]]) {
    album.detail=true; album.tab=album.scroll=album.max=0; return;
  }
  if(d==='left'||d==='right') {
    album.filter=wrapStep(album.filter,d==='left'?-1:1,album.filters.length,false);
    [album.filterName,album.ids]=album.filters[album.filter]; album.top=album.sel=0;
  }
  if(e.code==='PageDown'||e.code==='PageUp') album.sel=Math.max(0,Math.min(album.ids.length-1,album.sel+(e.code==='PageUp'?-1:1)*ALBUM_ROWS));
  else album.sel=listNav(e,album.sel,album.ids.length);
  album.top=scrollTop(album.sel,album.top,ALBUM_ROWS);
};
function renderDexDetail() {
  const id=album.ids[album.sel], c=CREATURES[id], rows=[];
  pagePanel(c.name+'   ·   '+c.type);
  ctx.drawImage(c.img,344,23,88,88);
  text('‹  '+['Gdzie szukać','Ewolucje','Ruchy'][album.tab]+'  ›',38,64,'bold 16px','#186751');
  if(album.tab===0) {
    for(const node of (WMAP||buildWorldMapData()).list) {
      if(!state.visited[node.id]) continue;
      for(const kind of ['wild','fish']) if(availableSpecies(MAPS[node.id],kind).includes(id))
        rows.push(node.name+(kind==='wild'?' · trawa':' · wędka'));
    }
    if(!rows.length) rows.push('Brak znanych siedlisk. Sprawdź też ewolucje i wymiany.');
  } else if(album.tab===1) {
    let first=c, prev;
    while((prev=Object.values(CREATURES).find(x=>x.evo && x.evo.to===first.id))) first=prev;
    while(first) {
      rows.push(first.name+(first.evo?'   →   poziom '+first.evo.level:'   ·   ostatnia forma'));
      first=first.evo && CREATURES[first.evo.to];
    }
  } else {
    if(!state.caught[id]) rows.push('Złap tego Solka, żeby poznać jego ruchy.');
    else for(const [lv,moves] of Object.entries(c.learn)) for(const k of moves)
      rows.push('Poz. '+lv+'   ·   '+MOVES[k].name+'   ·   '+MOVES[k].type);
  }
  album.max=Math.max(0,rows.length-8);
  rows.slice(album.scroll,album.scroll+8).forEach((row,i)=>{
    if(i%2===0) box(34,112+24*i,412,23,5,'#f4ecdc');
    text(row,41,117+24*i,'13px','#52361e');
  });
  footer('← → zakładka · ↑ ↓ przewijaj · Esc lista');
}
