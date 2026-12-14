// =====================================================================
//  MAPA SOLARII – schemat świata (z plecaka i na ścianie Domów Uzdrowiciela)
// =====================================================================
// miasta na siatce (x w prawo, y w dół); trasy i ścieżki liczą się z łańcuchów
const MAP_CITY_POS = { 1: [2, 11], 2: [2, 8], 3: [5, 8], 4: [5, 11], 5: [8, 11], 6: [8, 8],
  7: [8, 5], 8: [5, 5], 9: [2, 5], 10: [2, 2], 11: [5, 2], 12: [5, 0] };
const MAP_THEME_COL = { gaj: '#6aa84f', wiatraki: '#e0b040', plaza: '#3a9ad9', grota: '#9a6ad0', fiesta: '#e0603a',
  azulejo: '#2f6fd0', las: '#2d8a4a', noc: '#5a4aa0', zamek: '#7a7a8a', snieg: '#7ab8d8' };
const SIDE_VEC = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
let WMAP = null;
function buildWorldMapData() {
  const nodes = {}, links = [];
  const cityId = ci => ci === 1 ? 'town' : 'city' + ci;
  for (let ci = 1; ci <= 12; ci++) {
    const id = cityId(ci), m = MAPS[id];
    nodes[id] = { id, kind: 'city', ci, name: ci === 1 ? 'Naranja' : CITIES[ci].name, pos: MAP_CITY_POS[ci],
      col: MAP_THEME_COL[ci === 1 ? 'gaj' : CITIES[ci].theme] || '#c08040', tagline: ci === 1 ? 'miasteczko, w którym mieszkasz' : CITIES[ci].tagline };
  }
  // odcinki tras między dwoma punktami (równo rozłożone)
  const chain = (a, b, ids, lvOf) => {
    const A = nodes[a].pos, B = nodes[b].pos;
    let prev = a;
    ids.forEach((id, i) => {
      const f = (i + 1) / (ids.length + 1), m = MAPS[id];
      nodes[id] = { id, kind: 'route', name: m.name, pos: [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f],
        lv: lvOf ? lvOf(id) : m.lv, col: MAP_THEME_COL[m.theme] || '#b09060' };
      links.push([prev, id]); prev = id;
    });
    links.push([prev, b]);
  };
  chain('town', 'city2', ['route1'], () => [2, 5]);
  CHAINS.forEach(C => chain(cityId(C.from), cityId(C.to), C.parts));
  chain('city2', 'city9', [SHORTCUT.id], () => SHORTCUT.lv);
  chain('city3', 'city6', [THORNS.id], () => THORNS.lv);
  nodes[ICEPASS.id] = { id: ICEPASS.id, kind: 'route', name: ICEPASS.name, pos: [8, 2], lv: ICEPASS.lv, col: MAP_THEME_COL.snieg };
  links.push(['city11', ICEPASS.id], [ICEPASS.id, 'city7']);
  BRANCHES.forEach(B => {
    const from = B.attach || cityId(B.city), p = nodes[from].pos, v = SIDE_VEC[B.dir];
    const d = v[0] ? 1.6 : 1.3;
    nodes[B.id] = { id: B.id, kind: 'side', name: B.name, pos: [p[0] + v[0] * d, p[1] + v[1] * d], lv: B.lv, col: MAP_THEME_COL[B.theme] || '#b09060' };
    links.push([from, B.id]);
  });
  WMAP = { nodes, links, list: Object.values(nodes) };
  return WMAP;
}
// który punkt mapy odpowiada danej mapie gry (wnętrza: przez ich wyjście)
function mapNodeOf(id, depth = 0) {
  const W = WMAP || buildWorldMapData();
  if (!id || depth > 3) return null;
  if (W.nodes[id]) return id;
  let best = null;
  for (const n in W.nodes) if (id.startsWith(n + '_') && (!best || n.length > best.length)) best = n;
  if (best) return best;
  const m = MAPS[id];
  if (m) for (const k in m.warps) { const r = mapNodeOf(m.warps[k].map, depth + 1); if (r) return r; }
  return null;
}
// zapamiętywanie odwiedzonych miejsc
let visitNoted = null;
function noteVisit() {
  if (!cur || cur === visitNoted || !state.visited) return;
  visitNoted = cur;
  const n = mapNodeOf(cur.id);
  if (n && !state.visited[n]) state.visited[n] = true;
}
// starsze zapisy: odtwórz, gdzie gracz już był (miasta po kolei aż do najdalszego)
function seedVisited() {
  state.visited = { town: true };
  let far = 1;
  state.badges.forEach(b => { far = Math.max(far, BADGE_CITIES[b - 1] || 1); });
  if (state.beaten.sombra) far = Math.max(far, 10);
  for (const id of [state.respawn && state.respawn.map, cur && cur.id]) { const n = id && mapNodeOf(id); const m = n && /^city(\d+)$/.exec(n); if (m) far = Math.max(far, +m[1]); }
  if (far >= 2) state.visited.route1 = true;
  for (let ci = 2; ci <= far; ci++) state.visited['city' + ci] = true;
  CHAINS.forEach(C => { if (C.to <= far) C.parts.forEach(p => { state.visited[p] = true; }); });
}

const wmapUi = { sel: null, from: 'world' };
function openWorldMap(from) {
  buildWorldMapData();
  noteVisit();
  wmapUi.from = from; wmapUi.sel = mapNodeOf(cur.id) || 'town';
  mode = 'mapa';
}
MODE_KEYS.mapa = e => {
  if (dialog && isBack(e)) {dialog=null; return;}
  if (dialog) return dialogKey(e);
  if (isOk(e) && !e.repeat) return travel();
  if (isBack(e) || e.code === 'KeyP' || e.code === 'KeyM') { mode = wmapUi.from; return; }
  const d = KEY_DIR[e.code]; if (!d) return;
  const [vx, vy] = DV[d], here = WMAP.nodes[wmapUi.sel].pos;
  let best = null, bestS = Infinity;
  for (const n of WMAP.list) {
    const dx = n.pos[0] - here[0], dy = n.pos[1] - here[1], along = dx * vx + dy * vy;
    if (along <= 0.05) continue;
    const side = Math.abs(dx * vy - dy * vx);
    if (side > along * 1.2) continue;          // tylko mniej więcej w tę stronę
    const s = along + side * 2.5;
    if (s < bestS) { bestS = s; best = n.id; }
  }
  if (best) wmapUi.sel = best;
};
const WM = { x0: 52, y0: 42, sx: 36, sy: 18.5 };
const wmPx = p => [WM.x0 + p[0] * WM.sx, WM.y0 + p[1] * WM.sy];
function renderWorldMap(t) {
  const W = WMAP || buildWorldMapData(), V = state.visited || {}, here = mapNodeOf(cur.id);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = 'rgba(20,30,45,.55)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  box(8, 6, SCREEN_W - 16, SCREEN_H - 12, 12, '#f6ecd2', '#a0703a');
  // delikatna kratka jak na starej mapie
  ctx.strokeStyle = 'rgba(160,112,58,.12)'; ctx.lineWidth = 1;
  for (let x = 20; x < SCREEN_W - 12; x += 24) { ctx.beginPath(); ctx.moveTo(x + .5, 30); ctx.lineTo(x + .5, 290); ctx.stroke(); }
  for (let y = 30; y < 292; y += 24) { ctx.beginPath(); ctx.moveTo(14, y + .5); ctx.lineTo(SCREEN_W - 14, y + .5); ctx.stroke(); }
  text('Mapa Solarii', 20, 12, 'bold 16px', '#7a2e10');
  // róża wiatrów
  { const cx = SCREEN_W - 40, cy = 52;
    ctx.fillStyle = '#a0703a'; ctx.beginPath(); ctx.moveTo(cx, cy - 15); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx, cy + 15); ctx.lineTo(cx - 4, cy); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 15, cy); ctx.lineTo(cx, cy - 4); ctx.lineTo(cx + 15, cy); ctx.lineTo(cx, cy + 4); ctx.fill();
    text('N', cx, cy - 26, 'bold 9px', '#7a2e10', 'center'); }
  // drogi
  W.links.forEach(([a, b]) => {
    const A = wmPx(W.nodes[a].pos), B = wmPx(W.nodes[b].pos), known = V[a] && V[b];
    ctx.setLineDash(known ? [] : [3, 4]);
    ctx.strokeStyle = known ? '#c8955a' : 'rgba(150,120,90,.45)'; ctx.lineWidth = known ? 5 : 2;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
  });
  ctx.setLineDash([]);
  // punkty
  W.list.forEach(n => {
    const [x, y] = wmPx(n.pos), seen = !!V[n.id], col = seen ? n.col : '#cfc4ae';
    if (n.kind === 'city') {
      box(x - 8, y - 8, 16, 16, 4, col, seen ? '#5a3a1a' : '#a89c88');
      if (seen) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - 4, y - 4, 3, 3); ctx.fillRect(x + 1, y - 4, 3, 3); ctx.fillRect(x - 4, y + 1, 3, 3); ctx.fillRect(x + 1, y + 1, 3, 3); }
      const label = seen ? n.name : '???';
      ctx.font = `bold 9px ${FONT}`; const tw = ctx.measureText(label).width;
      // etykieta tam, gdzie nie wychodzi żadna droga: pod, nad, w prawo albo w lewo
      const ways = W.links.filter(l => l.includes(n.id)).map(l => { const o = W.nodes[l[0] === n.id ? l[1] : l[0]].pos; return [o[0] - n.pos[0], o[1] - n.pos[1]]; });
      const free = f => !ways.some(([dx, dy]) => f(dx, dy));
      let lx = x - tw / 2, ly = y + 10;
      if (!free((dx, dy) => dy > 0 && Math.abs(dx) < dy)) {
        if (free((dx, dy) => dy < 0 && Math.abs(dx) < -dy)) ly = y - 21;
        else if (free((dx, dy) => dx > 0 && Math.abs(dy) < dx)) { lx = x + 11; ly = y - 5; }
        else if (free((dx, dy) => dx < 0 && Math.abs(dy) < -dx)) { lx = x - 11 - tw; ly = y - 5; }
        else { lx = x + 10; ly = y - 21; }   // wszędzie drogi: ukośnie nad miastem
      }
      if (n.id === here && ly < y - 10 && lx < x) { lx = x + 10; }   // nie pod pinezką
      ctx.fillStyle = 'rgba(246,236,210,.85)'; ctx.fillRect(lx - 2, ly, tw + 4, 11);
      text(label, lx, ly + 1, 'bold 9px', seen ? '#4a2a10' : '#9a8e78');
    } else if (n.kind === 'side') {
      ctx.fillStyle = col; ctx.strokeStyle = seen ? '#5a3a1a' : '#a89c88'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = col; ctx.strokeStyle = seen ? '#5a3a1a' : '#a89c88'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  });
  const goal=W.nodes[storyGoal()[0]];
  if(goal) {
    const [gx,gy]=wmPx(goal.pos);
    text('★',gx-10,gy-14,'bold 17px','#af490b','center','middle');
    text('★  Cel: '+goal.name,323,12,'bold 11px','#924510','right');
  }
  // Jesteś tutaj: czerwona pinezka
  if (here && W.nodes[here]) {
    const [x, y] = wmPx(W.nodes[here].pos), b = Math.abs(Math.sin(t * 4)) * 3;
    ctx.fillStyle = '#d8302a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y - 16 - b, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 3, y - 13 - b); ctx.lineTo(x, y - 7 - b); ctx.lineTo(x + 3, y - 13 - b); ctx.fill();
  }
  // kursor
  const s = W.nodes[wmapUi.sel];
  if (s) {
    const [x, y] = wmPx(s.pos), r = (s.kind === 'city' ? 12 : 9) + Math.sin(t * 6) * 1.2;
    ctx.strokeStyle = '#1f6fd0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }
  // opis wybranego miejsca
  box(16, 292, SCREEN_W - 32, 46, 8, '#fffaf0', '#c0501f');
  if (s) {
    const seen = !!V[s.id];
    text(seen ? s.name : '??? – tu jeszcze nie byłaś', 26, 299, 'bold 12px', '#7a2e10');
    let info;
    if (!seen) info = s.kind === 'city' ? 'Nieznane miasto.' : 'Nieznana droga.';
    else if (s.kind === 'city') {
      info = s.tagline[0].toUpperCase() + s.tagline.slice(1) + '.';
      const g = s.ci > 1 && CITIES[s.ci].gym;
      if (g) info += state.badges.includes(state_badgeIndex(s.ci)) ? ` Arena: ${g.badge} ✓` : ` Arena: ${g.type.toLowerCase()} – ${g.leader}.`;
    } else info = `${s.kind === 'side' ? 'Boczna ścieżka. ' : ''}Dzikie Solki: poziom ${s.lv[0]}–${s.lv[1]}.`;
    if (seen && s.kind!=='city') {
      const ids=habitat(s.id);
      if(ids.length) info += '  ·  Widziane '+ids.filter(id=>state.seen[id]).length+'/'+ids.length;
    } else if (seen && s.kind==='city') info += state.badges.length>=2?'  ·  Enter: podróż':'  ·  Podróż od 2 odznak';
    text(info, 26, 317, '10px', '#5a4a3a');
  }
  text(here === wmapUi.sel ? 'Jesteś tutaj' : '← ↑ → ↓ wybór · Esc zamknij', SCREEN_W - 26, 299, here === wmapUi.sel ? 'bold 10px' : '9px', here === wmapUi.sel ? '#d8302a' : '#9a8a75', 'right');
  if(dialog) drawDialog(t);
}
function showMap(from) {
  if (!state.bag.mapa) return openDialog(['Zanieś paczkę kartografce Almie w Alcantarze, żeby otrzymać mapę. Mapy wiszą też w Domach Uzdrowiciela.']);
  openWorldMap(from);
}
function travel() {
  const n=WMAP.nodes[wmapUi.sel];
  if (!n || n.kind!=='city' || !state.visited[n.id]) return openDialog(['Możesz podróżować do odwiedzonych miast.']);
  if(state.badges.length<2) return openDialog(['Podróże odblokujesz po zdobyciu drugiej odznaki.']);
  if(cur.id.endsWith('_turniej')) return openDialog(['Najpierw wyjdź z Turnieju.']);
  openDialog(['Wyruszyć do miasta '+n.name+'?'],{choice:['Tak','Nie'],onChoice:i=>{
    if(i) return;
    mode='world'; held.length=0;
    if(n.ci===1) teleport('town',4,6,'down');
    else teleport(n.id+'_heal',7,9,'up');
  }});
}
document.getElementById('game').addEventListener('pointerdown',e=>{
  if(mode!=='mapa'||dialog||!WMAP) return;
  const r=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-r.left)*SCREEN_W/r.width, y=(e.clientY-r.top)*SCREEN_H/r.height;
  let best=19;
  for(const n of WMAP.list) {
    const [nx,ny]=wmPx(n.pos), dist=Math.hypot(nx-x,ny-y);
    if(dist<best) { best=dist; wmapUi.sel=n.id; }
  }
});
// mała mapa w ramce na ścianie (rysowana na kafelku ściany)
function drawWallMap(g) {
  rect(g, 5, 7, 22, 18, '#7a4a22'); rect(g, 7, 9, 18, 14, '#f6ecd2');
  rect(g, 9, 12, 6, 2, '#c8955a'); rect(g, 14, 12, 2, 7, '#c8955a'); rect(g, 14, 18, 8, 2, '#c8955a');
  rect(g, 8, 11, 3, 3, '#6aa84f'); rect(g, 13, 16, 3, 3, '#3a9ad9'); rect(g, 20, 17, 3, 3, '#e0603a');
  rect(g, 19, 10, 2, 2, '#d8302a');
}
