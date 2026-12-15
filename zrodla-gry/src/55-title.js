// =====================================================================
//  EKRAN STARTOWY: wybór jednego z 5 zapisów
// =====================================================================
const title = { sel: 0, step: 'list', name: '', confirm: 0, slots: [] };
function refreshSlots() { title.slots = Array.from({ length: SLOT_COUNT }, (_, i) => readSlot(i)); }
refreshSlots();
try { const l = parseInt(localStorage.getItem(LAST_SLOT_KEY), 10); if (l >= 0 && l < SLOT_COUNT) title.sel = l; } catch (e) {}
const NAME_MAX = 12;

MODE_KEYS.title = e => {
  const s = title.slots[title.sel];
  if (title.step === 'name') {
    if (e.code === 'Escape') { title.step = 'list'; return; }
    if (e.code === 'Backspace') { title.name = title.name.slice(0, -1); return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      const name = title.name.trim() || `Zapis ${title.sel + 1}`;
      if (title.rename && s) {   // tylko zmiana imienia istniejącego zapisu
        s.name = name; try { localStorage.setItem(slotKey(title.sel), JSON.stringify(s)); } catch (err) { alert("Nie udało się zmienić imienia."); }
        refreshSlots(); title.step = 'list'; return;
      }
      startSlot(title.sel, name); return;
    }
    if (e.key.length === 1 && /[\p{L}\p{N} \-]/u.test(e.key) && title.name.length < NAME_MAX) title.name += e.key;
    return;
  }
  if (title.step === 'delete') {
    const d = KEY_DIR[e.code];
    if (d === 'up' || d === 'down') title.confirm = 1 - title.confirm;
    if (isBack(e)) title.step = 'list';
    if (isOk(e) && !e.repeat) {
      if (title.confirm === 1) { try { localStorage.removeItem(slotKey(title.sel)); } catch (err) { alert("Nie udało się usunąć zapisu."); } refreshSlots(); }
      title.step = 'list';
    }
    return;
  }
  title.sel = listNav(e, title.sel, SLOT_COUNT);
  if (e.code === 'KeyE' && s && s.state) { openSaveExport(title.sel); return; }
  if (e.code === 'KeyI') { openSaveImport(title.sel); return; }
  if (e.code === 'KeyR' && s) { title.step = 'name'; title.rename = true; title.name = s.name || ''; return; }
  if ((e.code === 'Delete' || e.code === 'Backspace' || e.code === 'KeyX') && s) { title.step = 'delete'; title.confirm = 0; return; }
  if (!isOk(e) || e.repeat) return;
  if (s && s.state) startSlot(title.sel);
  else { title.step = 'name'; title.rename = false; title.name = ''; }
};

function renderTitle(time) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
  g.addColorStop(0, '#ffb35a'); g.addColorStop(0.6, '#ffe2a8'); g.addColorStop(1, '#86cf6e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  circle(ctx, 400, 50, 30 + Math.sin(time * 2) * 2, 'rgba(255,240,150,.6)'); circle(ctx, 400, 50, 22, '#fff3a0');
  text('SOLARIA', 30, 14, 'bold 30px', '#7a2e10');
  text('1.2 • Mój najlepszy przyjaciel', 32, 48, 'bold 13px', '#9a4a20');
  const x = 30, w = SCREEN_W - 60;
  title.slots.forEach((s, i) => {
    const y = 74 + i * 46, sel = i === title.sel;
    box(x, y, w, 40, 9, sel ? '#ffe6c7' : 'rgba(255,250,240,.92)', sel ? '#c0501f' : '#d8c8a8');
    text(`${i + 1}.`, x + 12, y + 20, 'bold 14px', '#9a8a70', 'left', 'middle');
    if (!s || !s.state) { text('— pusty zapis: Enter zaczyna nową grę —', x + 36, y + 20, 'bold 13px', '#a09070', 'left', 'middle'); return; }
    const st = s.state, lead = (st.team || []).find(m => CREATURES[m.id]);
    if (lead) ctx.drawImage(CREATURES[lead.id].img, x + 32, y + 4, 32, 32);
    text(s.name || `Zapis ${i + 1}`, x + 72, y + 13, 'bold 15px', '#2a1f14', 'left', 'middle');
    const where = MAPS[s.map] ? MAPS[s.map].name : '';
    text(where, x + 72, y + 29, '11px', '#7a6a55', 'left', 'middle');
    text(`Odznaki: ${(st.badges || []).length}/8`, x + w - 12, y + 13, 'bold 12px', '#b07a10', 'right', 'middle');
    text(`Album: ${Object.keys(st.caught || {}).length}/150`, x + w - 12, y + 29, '11px', '#5a4a38', 'right', 'middle');
  });
  text(touchLayout() ? '↑ ↓  Wybierz miejsce i naciśnij OK, żeby zagrać.' : '↑ ↓ wybierz · Enter graj · R zmień imię · Delete lub X usuń', SCREEN_W / 2, SCREEN_H - 34, 'bold 12px', '#2a4a1a', 'center');
  text(touchLayout() ? 'Eksport zachowuje kopię. Import wczytuje ją na tym urządzeniu.' : 'E eksportuj zapis do pliku · I importuj zapis z pliku', SCREEN_W / 2, SCREEN_H - 17, 'bold 12px', '#2a4a1a', 'center');
  if (title.step === 'name') {
    ctx.fillStyle = 'rgba(20,30,45,.5)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    box(60, 110, SCREEN_W - 120, 120, 12, '#fffaf0', '#c0501f');
    text(title.rename ? `Nowe imię dla zapisu ${title.sel + 1}` : `Nowa gra na miejscu ${title.sel + 1}`, 80, 124, 'bold 16px', '#7a2e10');
    text('Wpisz imię gracza i wciśnij Enter:', 80, 150, '13px', '#5a4a38');
    box(80, 172, SCREEN_W - 160, 30, 6, '#ffffff', '#3a2a1a');
    const cursor = Math.floor(time * 2) % 2 ? '|' : '';
    text(title.name + cursor, 92, 187, 'bold 16px', '#2a1f14', 'left', 'middle');
    text('Esc – wróć', SCREEN_W - 80, 212, '11px', '#7a6a55', 'right');
  }
  if (title.step === 'delete') {
    const s = title.slots[title.sel];
    ctx.fillStyle = 'rgba(20,30,45,.5)'; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    box(60, 100, SCREEN_W - 120, 140, 12, '#fffaf0', '#b0302a');
    text(`Usunąć zapis: ${s.name || 'Zapis ' + (title.sel + 1)}?`, 80, 116, 'bold 16px', '#b0302a');
    text('Tego nie da się cofnąć. Inne zapisy zostają.', 80, 142, '13px', '#5a4a38');
    ['Nie, zostaw', 'Tak, usuń ten zapis'].forEach((t, k) =>
      text((k === title.confirm ? '▶ ' : '   ') + t, 90, 172 + k * 26, 'bold 15px', k === title.confirm ? '#c0501f' : '#2a1f14'));
  }
}

// =====================================================================
//  EKSPORT I IMPORT ZAPISU (plik .json albo kod do skopiowania)
// =====================================================================
const saveIO = { open: false, el: null };
const SAVE_FILE_TAG = 'solaria-zapis';

function saveIOClose() {
  if (saveIO.el) saveIO.el.remove();
  saveIO.el = null; saveIO.open = false;
  held.length = 0;
  const c = document.getElementById('game'); if (c) c.focus();
}

function saveIOPanel(titleTxt, infoTxt) {
  saveIOClose();
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;background:rgba(20,30,45,.65);display:flex;align-items:center;justify-content:center;z-index:50';
  const box = document.createElement('div');
  box.style.cssText = 'background:#fffaf0;color:#2a1f14;border:3px solid #c0501f;border-radius:14px;padding:18px 20px;max-height:90dvh;overflow:auto;box-sizing:border-box;width:min(92vw,560px);font-family:inherit;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  box.innerHTML = '<div style="font-weight:bold;font-size:20px;color:#7a2e10;margin-bottom:6px"></div><div style="font-size:14px;margin-bottom:10px;line-height:1.4"></div>';
  box.children[0].textContent = titleTxt; box.children[1].textContent = infoTxt;
  const ta = document.createElement('textarea');
  ta.style.cssText = 'width:100%;box-sizing:border-box;height:120px;font-family:monospace;font-size:11px;border:2px solid #d8c8a8;border-radius:8px;padding:6px;resize:vertical';
  ta.spellcheck = false;
  const msg = document.createElement('div');
  msg.style.cssText = 'min-height:20px;font-size:14px;font-weight:bold;margin:6px 0';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end';
  box.append(ta, msg, row); wrap.append(box);
  wrap.addEventListener('keydown', e => { if (e.code === 'Escape') { e.preventDefault(); saveIOClose(); } });
  document.body.append(wrap);
  saveIO.el = wrap; saveIO.open = true;
  const btn = (label, fn, main) => {
    const b = document.createElement('button'); b.textContent = label;
    b.style.cssText = `font-weight:bold;font-size:14px;font-family:inherit;padding:8px 14px;border-radius:8px;cursor:pointer;border:2px solid #c0501f;background:${main ? '#c0501f' : '#ffe6c7'};color:${main ? '#fff' : '#7a2e10'}`;
    b.onclick = fn; row.append(b); return b;
  };
  const say = (t, ok) => { msg.textContent = t; msg.style.color = ok ? '#2a7a2a' : '#b0302a'; };
  return { ta, btn, say };
}

function saveFileName(s, i) {
  const n = (s.name || `zapis${i + 1}`).replace(/[^\p{L}\p{N}\-]+/gu, '-');
  const d = new Date(), z = v => String(v).padStart(2, '0');
  return `solaria-${n}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`;
}

function openSaveExport(i, s = readSlot(i)) {
  if (!s) return;
  const json = JSON.stringify({ gra: SAVE_FILE_TAG, wersja: 1, zapisano: new Date().toISOString(), zapis: s });
  const p = saveIOPanel(`Eksport zapisu: ${s.name || 'Zapis ' + (i + 1)}`,
    'Pobierz plik z zapisem. Jeśli pobieranie nie działa, skopiuj cały kod z pola poniżej i zachowaj go, na przykład w notatkach.');
  p.ta.value = json; p.ta.readOnly = true;
  p.btn('Zamknij', saveIOClose);
  p.btn('Kopiuj kod', () => {
    p.ta.focus(); p.ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    if (navigator.clipboard) navigator.clipboard.writeText(json).then(() => p.say('Skopiowano do schowka.', true), () => { if (!ok) p.say('Nie udało się skopiować. Zaznacz kod i wciśnij Cmd+C.'); });
    if (ok) p.say('Skopiowano do schowka.', true);
  });
  p.btn('Pobierz plik', () => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = saveFileName(s, i); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      p.say('Plik powinien być w folderze Pobrane.', true);
    } catch (e) { p.say('Pobieranie nie działa tutaj. Użyj przycisku Kopiuj kod.'); }
  }, true);
}

function parseSaveText(txt) {
  let o; try { o = JSON.parse(String(txt).trim()); } catch (e) { return null; }
  if (o && o.gra === SAVE_FILE_TAG && o.zapis) o = o.zapis;
  if (!o || typeof o !== 'object' || !o.state || !Array.isArray(o.state.team) || typeof o.map !== 'string') return null;
  return o;
}

function openSaveImport(i) {
  const old = readSlot(i), taken = old && old.state;
  const p = saveIOPanel(`Import zapisu na miejsce ${i + 1}`,
    'Wybierz plik z zapisem albo wklej skopiowany kod do pola poniżej.' +
    (taken ? ` Uwaga: zastąpi to obecny zapis „${old.name || 'Zapis ' + (i + 1)}” na tym miejscu.` : ''));
  p.ta.placeholder = 'Tutaj wklej kod zapisu…';
  const file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json,text/plain'; file.style.display = 'none';
  saveIO.el.append(file);
  file.onchange = () => {
    const f = file.files && file.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { p.ta.value = r.result; p.say(parseSaveText(r.result) ? `Wczytano plik ${f.name}.` : 'To nie wygląda na zapis Solarii.', !!parseSaveText(r.result)); };
    r.readAsText(f);
  };
  p.btn('Anuluj', saveIOClose);
  p.btn('Wybierz plik…', () => file.click());
  p.btn(taken ? `Zastąp zapis ${i + 1}` : `Wczytaj na miejsce ${i + 1}`, () => {
    const s = parseSaveText(p.ta.value);
    if (!s) { p.say('To nie wygląda na zapis Solarii. Sprawdź, czy skopiowany jest cały kod.'); return; }
    try { localStorage.setItem(slotKey(i), JSON.stringify(s)); }
    catch (e) { p.say('Nie udało się zapisać w przeglądarce.'); return; }
    refreshSlots(); title.sel = i; saveIOClose();
  }, true);
  setTimeout(() => p.ta.focus(), 0);
}
