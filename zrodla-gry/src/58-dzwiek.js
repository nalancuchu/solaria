// =====================================================================
//  DŹWIĘK – wszystko powstaje w przeglądarce (Web Audio), bez plików.
//  Ma być delikatnie: miękkie fale, wolne wejścia, filtr na wysokie tony,
//  żadnych dźwięków kroków ani pisania tekstu.
//  Głośność całości: VOL. Melodie: TRACKS. Efekty: SFX.
// =====================================================================
const VOL = { music: 0.6, sfx: 0.8 };
const SOUND_KEY = 'solaria-dzwiek';   // wspólne dla wszystkich zapisów
const sound = { music: true, sfx: true };
try { Object.assign(sound, JSON.parse(localStorage.getItem(SOUND_KEY)) || {}); } catch (e) {}
let AU = null;   // { ctx, music, sfx } – powstaje po pierwszym klawiszu, bo przeglądarki wcześniej blokują dźwięk

function makeAudio(ac) {
  const out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 6; out.connect(ac.destination);
  const bus = (vol, cut, echo) => { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = vol; g.connect(f); f.connect(out);
    if (echo) { const d = ac.createDelay(1), w = ac.createGain(), back = ac.createGain(); d.delayTime.value = 0.34; w.gain.value = 0.2; back.gain.value = 0.3; f.connect(d); d.connect(back); back.connect(d); d.connect(w); w.connect(out); }   // lekkie echo: melodia płynie
    return g; };
  return { ctx: ac, music: bus(VOL.music, 2800, true), sfx: bus(VOL.sfx, 4200) };
}
function wakeAudio() {
  try {
    if (!AU) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; AU = makeAudio(new AC()); AU.music.gain.value = sound.music ? VOL.music : 0; }
    if (AU.ctx.state === 'suspended' && !document.hidden) AU.ctx.resume();
  } catch (e) {}
}
addEventListener('pointerdown', wakeAudio);
document.addEventListener('visibilitychange', () => { if (!AU) return; if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); });
function toggleSound(kind) {
  sound[kind] = !sound[kind];
  try { localStorage.setItem(SOUND_KEY, JSON.stringify({ music: sound.music, sfx: sound.sfx })); } catch (e) {}
  if (AU && kind === 'music') AU.music.gain.setTargetAtTime(sound.music ? VOL.music : 0, AU.ctx.currentTime, 0.08);
}

// Jeden ton: f – częstotliwość, to – dokąd zjeżdża, a – czas narastania
function tone(dest, f, t, dur, vol, { type = 'triangle', to = 0, a = 0.012 } = {}) {
  const ac = dest.context, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.03));
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + Math.max(dur, a + 0.03) + 0.03);
}
// Szum przez filtr (wiatr, woda, piasek, uderzenia)
let noiseBuf = null;
function hiss(dest, t, dur, vol, f0, f1 = f0, { q = 0.8, a = 0.02, type = 'bandpass' } = {}) {
  const ac = dest.context;
  if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  vol *= 1.8;   // szum po filtrze jest dużo cichszy niż ton
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.03));
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + Math.max(dur, a + 0.03) + 0.03);
}

// =====================================================================
//  MELODIE (własne). Każda składa się z 4-taktowych fraz; form mówi, w jakiej
//  kolejności wracają: a – motyw, b/c – odpowiedzi (c kończy), d/e – środek.
//  Takt to 8 ósemek, "." – nuta wybrzmiewa dalej. tr – transpozycja w półtonach,
//  gap – takty ciszy przed powtórką, acc – akompaniament: arp (rozłożone
//  akordy), pad (długie tło), puls (walka)
// =====================================================================
const TRACKS = {
  miasto: { bpm: 96, tr: -5, gap: 1, acc: 'arp', form: 'abacdeac',
    a: ['C Am F G',  'E5 . F5 G5 . . E5 . | C5 . D5 E5 . . . . | A5 . G5 F5 . . A5 . | G5 . . . D5 . . .'],
    b: ['C Am Dm G', 'E5 . F5 G5 . . C6 . | B5 . A5 E5 . . . . | F5 . E5 D5 . . F5 . | B4 . C5 D5 . . . .'],
    c: ['C F G C',   'E5 . F5 G5 . . C6 . | A5 . . G5 F5 . E5 . | D5 . E5 F5 . D5 B4 . | C5 . . . . . . .'],
    d: ['F C Dm Am', 'A5 . A5 B5 C6 . A5 . | G5 . E5 . C5 . . . | F5 . F5 G5 A5 . F5 . | E5 . . . . . . .'],
    e: ['F Em Dm G', 'A5 . A5 B5 C6 . A5 . | B5 . G5 . E5 . . . | D5 . F5 . A5 . C6 . | B5 . . A5 G5 . F5 .'] },
  trasa: { bpm: 112, tr: -5, gap: 1, acc: 'arp', form: 'abacdeac',
    a: ['G C G D',   'D5 . G5 A5 B5 . G5 . | E5 . G5 . . . E5 . | D5 . G5 A5 B5 . D6 . | A5 . . . . . . .'],
    b: ['Em C Am D', 'B5 . A5 G5 E5 . G5 . | C6 . B5 A5 G5 . E5 . | A5 . B5 C6 . . B5 A5 | F#5 . . . D5 . . .'],
    c: ['Em C D G',  'B5 . A5 G5 E5 . G5 . | C6 . B5 A5 G5 . E5 . | F#5 . G5 A5 . . F#5 . | G5 . . . . . . .'],
    d: ['C D Bm Em', 'E5 . . G5 C6 . B5 . | A5 . . F#5 D5 . . . | D5 . . F#5 B5 . A5 . | G5 . . . E5 . . .'],
    e: ['C G Am D',  'E5 . . G5 C6 . B5 . | B5 . . A5 G5 . . . | E5 . A5 . C6 . B5 . | A5 . . . D5 . E5 F#5'] },
  las: { bpm: 84, tr: 0, gap: 1, acc: 'pad', form: 'abacdeac',
    a: ['Dm Gm C F',  'A4 . D5 . F5 . E5 D5 | D5 . . Bb4 G4 . . . | G4 . C5 . E5 . D5 C5 | C5 . . . A4 . . .'],
    b: ['Bb Gm A A',  'Bb4 . D5 . F5 . D5 . | G5 . F5 . D5 . Bb4 . | A4 . C#5 . E5 . . . | A5 . G5 . E5 . C#5 .'],
    c: ['Bb Gm A Dm', 'Bb4 . D5 . F5 . D5 . | G5 . F5 . E5 . D5 . | C#5 . . E5 A4 . C#5 . | D5 . . . . . . .'],
    d: ['F C Bb F',   'A5 . . G5 F5 . C5 . | G5 . . F5 E5 . C5 . | F5 . . E5 D5 . Bb4 . | C5 . . . F5 . . .'],
    e: ['F C Gm A',   'A5 . . G5 F5 . C5 . | G5 . . F5 E5 . C5 . | D5 . . E5 F5 . G5 . | E5 . . . C#5 . . .'] },
  grota: { bpm: 72, tr: 0, gap: 1, acc: 'pad', form: 'acdeac',
    a: ['Am F Dm E', 'E5 . . D5 C5 . A4 . | C5 . . . A4 . . . | D5 . . C5 D5 . F5 . | E5 . . . . . . .'],
    c: ['Am F E Am', 'E5 . . D5 C5 . A4 . | C5 . . D5 F5 . . . | E5 . D5 . B4 . G#4 . | A4 . . . . . . .'],
    d: ['F G C Am',  'A4 . C5 . F5 . . . | G5 . . F5 D5 . . . | E5 . G5 . C5 . . . | C5 . B4 . A4 . . .'],
    e: ['Dm Am F E', 'D5 . F5 . A5 . . . | A5 . . E5 C5 . . . | F5 . E5 . C5 . A4 . | B4 . . . G#4 . . .'] },
  snieg: { bpm: 92, tr: 0, gap: 1, acc: 'arp', bell: true, form: 'abacdeac',
    a: ['F Dm Bb C', 'C5 . F5 . A5 . G5 F5 | A5 . . F5 D5 . . . | D5 . F5 . Bb5 . A5 G5 | G5 . . . . . . .'],
    b: ['F Dm Gm C', 'C5 . F5 . A5 . C6 . | D6 . . C6 A5 . . . | Bb5 . A5 G5 . . D5 . | E5 . . . C5 . . .'],
    c: ['F Dm C F',  'C5 . F5 . A5 . C6 . | D6 . . A5 F5 . . . | G5 . A5 Bb5 . G5 E5 . | F5 . . . . . . .'],
    d: ['Bb F Gm Dm', 'D5 . F5 . Bb5 . . A5 | A5 . . F5 C5 . . . | Bb4 . D5 . G5 . . F5 | F5 . . . D5 . . .'],
    e: ['Bb F Gm C', 'D5 . F5 . Bb5 . . A5 | A5 . . G5 F5 . . . | G5 . Bb5 . D6 . Bb5 . | C6 . . . G5 . E5 .'] },
  walka: { bpm: 126, tr: -5, gap: 0, acc: 'puls', form: 'abacdeac',
    a: ['Em C D Em', 'E5 . E5 F#5 G5 . E5 . | C5 . D5 E5 . . C5 . | D5 . D5 E5 F#5 . A5 . | G5 . F#5 . E5 . . .'],
    b: ['Em C Am B', 'E5 . E5 F#5 G5 . B5 . | C6 . B5 . G5 . E5 . | A5 . G5 . F#5 . E5 . | D#5 . . . B4 . . .'],
    c: ['Em C B Em', 'E5 . E5 F#5 G5 . B5 . | C6 . B5 A5 G5 . E5 . | F#5 . A5 . B5 . D#5 . | E5 . . . . . . .'],
    d: ['G D Am Em', 'B5 . . A5 G5 . D5 . | A5 . . G5 F#5 . D5 . | C5 . E5 . A5 . . G5 | G5 . . . E5 . . .'],
    e: ['G D C B',   'B5 . . A5 G5 . D5 . | A5 . . F#5 D5 . F#5 . | G5 . E5 . C5 . E5 . | F#5 . . . D#5 . F#5 .'] },
  mistrz: { bpm: 132, tr: -3, gap: 0, acc: 'puls', form: 'abacdeac',
    a: ['Dm Bb C A',  'D5 . . A4 D5 . F5 . | F5 . E5 . D5 . Bb4 . | C5 . . G4 C5 . E5 . | E5 . . . C#5 . . .'],
    b: ['Dm Bb Gm A', 'D5 . . A4 D5 . A5 . | Bb5 . A5 . F5 . D5 . | G5 . F5 . E5 . D5 . | C#5 . E5 . A5 . . .'],
    c: ['Dm Bb A Dm', 'D5 . . A4 D5 . A5 . | Bb5 . A5 . G5 . F5 . | E5 . F5 . E5 . C#5 . | D5 . . . . . . .'],
    d: ['F C Gm Dm',  'C6 . . A5 F5 . A5 . | G5 . . E5 C5 . E5 . | Bb5 . . G5 D5 . G5 . | F5 . . . A5 . . .'],
    e: ['Bb C Dm A',  'D5 . F5 . Bb5 . . . | E5 . G5 . C6 . . . | A5 . F5 . D5 . F5 . | E5 . . . A4 . C#5 .'] },
};
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
for (const k in TRACKS) {
  const T = TRACKS[k], form = [...T.form];
  T.notes = form.flatMap(f => T[f][1].split(/[\s|]+/)).map(n => n === '.' ? null : PC[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1) + T.tr);
  T.ch = form.flatMap(f => T[f][0].split(/ +/)).map(c => { const minor = c.endsWith('m'), r = (PC[minor ? c.slice(0, -1) : c] + T.tr + 24) % 12; return [r, r + (minor ? 3 : 4), r + 7]; });
  // drugi głos (tercje i seksty pod melodią) dochodzi w środku i zostaje do końca
  const mid = form.indexOf('d'); T.duet = form.flatMap((f, i) => Array(4).fill(i >= mid));
  T.beat = 30 / T.bpm; T.len = T.notes.length + T.gap * 8;
}
// najbliższy dźwięk akordu od 3 do 9 półtonów pod melodią
function under(n, ch) { for (let p = n - 3; p >= n - 9; p--) if (ch.some(c => c % 12 === p % 12)) return p; return null; }
// Zagraj jedną ósemkę melodii (krok i) o czasie t
function playStep(T, i, t, dest) {
  if (i >= T.notes.length) return;
  const n = T.notes[i], b = T.beat, bar = Math.floor(i / 8), ch = T.ch[bar], s = i % 8;
  if (n !== null) {
    let l = 1; while (l < 8 && i + l < T.notes.length && T.notes[i + l] === null) l++;
    const d = Math.min(l * b + 0.45, 2.4), v = s === 0 ? 1 : s === 4 ? 0.92 : 0.82, two = T.duet[bar] && l > 1 ? under(n, ch) : null;
    if (T.bell) { tone(dest, hz(n), t, d + 0.5, 0.16 * v, { type: 'sine', a: 0.006 }); tone(dest, hz(n + 12), t, d * 0.5, 0.03, { type: 'sine' }); }
    else { tone(dest, hz(n), t, d, 0.17 * v, { a: 0.02 }); tone(dest, hz(n) * 1.004, t, d, 0.06 * v, { type: 'sine', a: 0.05 }); }
    if (two) tone(dest, hz(two), t, d, 0.065, { type: 'sine', a: 0.04 });
  }
  const root = 48 + ch[0] - (ch[0] > 7 ? 12 : 0), c3 = ch[1] - ch[0], c5 = 7;
  if (T.acc === 'arp') {
    const x = [0, c5, 12, 12 + c3, c5 + 12, 12 + c3, 12, c5][s];
    if (s) tone(dest, hz(root + x), t, b * 2.5, 0.034, { type: 'sine', a: 0.02 });
    if (s === 0 || s === 4) tone(dest, hz(s ? root + c5 - 12 < 40 ? root + c5 : root + c5 - 12 : root - 12 < 40 ? root : root - 12), t, b * 4.2, s ? 0.06 : 0.1, { type: 'sine', a: 0.03 });
  } else if (T.acc === 'pad') {
    if (s === 0) [0, c5, 12 + c3].forEach(x => tone(dest, hz(root + x), t, b * 9.5, 0.045, { type: 'sine', a: 0.4 }));
    if (s === 2 || s === 4 || s === 6) tone(dest, hz(root + 12 + [c3, c5, 12][s / 2 - 1]), t, b * 3, 0.026, { type: 'sine', a: 0.03 });
  } else {
    if (s % 2 === 0) tone(dest, hz(root - (root > 47 ? 12 : 0) + (s === 6 ? c5 : 0)), t, b * 1.7, 0.11, { a: 0.015 });
    else tone(dest, hz(root + 12 + (s % 4 === 1 ? c3 : c5)), t, b * 1.2, 0.035, { type: 'sine', a: 0.015 });
  }
}
// Która melodia pasuje do tego, co się dzieje
function wantedTrack() {
  if (mode === 'title' || mode === 'ending') return 'miasto';
  if (mode === 'evolve' || trans) return null;
  if (battle) return battle.leader || battle.legend ? 'mistrz' : 'walka';
  const th = cur.theme;   // wnętrza domów nie mają krainy
  if (th === 'zamek' || th === 'grota' || cur.id === 'city10_hq') return 'grota';
  if (cur.gymDeco) return 'trasa';
  if (!th || /^(town|city\d+)$/.test(cur.id)) return 'miasto';
  return th === 'snieg' ? 'snieg' : th === 'las' || th === 'noc' ? 'las' : 'trasa';
}
const player = { name: null, gain: null, next: 0, pos: {} };   // pos: gdzie przerwano melodię – po walce gra dalej od tego miejsca
function updateMusic() {
  if (!AU || AU.ctx.state !== 'running') return;
  const now = AU.ctx.currentTime, want = sound.music ? wantedTrack() : null;
  if (want !== player.name) {
    if (player.gain) { const g = player.gain; g.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => g.disconnect(), 4000); }
    player.name = want; player.gain = null;
    if (want) {
      const g = player.gain = AU.ctx.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 1.6); g.connect(AU.music);
      player.next = now + 0.5;
      if (TRACKS[want].acc === 'puls') player.pos[want] = 0;
      else player.pos[want] = Math.floor((player.pos[want] || 0) / 8) * 8;   // od początku taktu
    }
  }
  if (!want) return;
  const T = TRACKS[want];
  if (player.next < now) player.next = now + 0.05;   // karta była uśpiona
  while (player.next < now + 0.35) {
    playStep(T, player.pos[want], player.next, player.gain);
    player.next += T.beat; player.pos[want] = (player.pos[want] + 1) % T.len;
  }
}

// =====================================================================
//  EFEKTY: SFX[nazwa](d, t) – d to wyjście, t czas rozpoczęcia
// =====================================================================
const seq = (d, t, notes, step, dur, vol, o) => notes.forEach((n, i) => tone(d, hz(n), t + i * step, dur, vol, o));
const SFX = {
  fragment: (d,t) => seq(d,t,[69,74,76],0.36,0.82,0.105,{type:'sine',a:0.045}),
  kolysanka: (d,t) => {
    SFX.fragment(d,t);
    tone(d,hz(74),t+1.23,1.8,0.13,{type:'sine',a:0.08});
    tone(d,hz(62),t+1.23,1.8,0.065,{type:'triangle',a:0.1});
  },
  move:  (d, t) => tone(d, 520, t, 0.05, 0.05, { type: 'sine', a: 0.005 }),
  ok:    (d, t) => seq(d, t, [72, 76], 0.05, 0.11, 0.07, { type: 'sine' }),
  back:  (d, t) => seq(d, t, [72, 67], 0.05, 0.1, 0.06, { type: 'sine' }),
  coin:  (d, t) => seq(d, t, [79, 84], 0.07, 0.2, 0.08, { type: 'sine' }),
  item:  (d, t) => seq(d, t, [67, 71, 74, 79], 0.08, 0.25, 0.1, { type: 'sine' }),
  door:  (d, t) => { tone(d, 200, t, 0.16, 0.1, { to: 130, type: 'sine' }); tone(d, 260, t + 0.1, 0.16, 0.07, { to: 180, type: 'sine' }); },
  pop:   (d, t) => { hiss(d, t, 0.16, 0.12, 900, 1500, { a: 0.01 }); seq(d, t + 0.03, [72, 79], 0.07, 0.2, 0.09, { type: 'sine' }); },
  jump:  (d, t) => tone(d, 260, t, 0.2, 0.08, { to: 440, type: 'sine', a: 0.02 }),
  push:  (d, t) => hiss(d, t, 0.22, 0.16, 260, 160),
  splash: (d, t) => { hiss(d, t, 0.35, 0.1, 1400, 500); tone(d, 420, t + 0.06, 0.16, 0.07, { to: 240, type: 'sine' }); },
  alert: (d, t) => seq(d, t, [76, 81], 0.09, 0.2, 0.1, { type: 'sine' }),
  start: (d, t) => seq(d, t, [60, 64, 67, 72], 0.09, 0.28, 0.1),
  hit:   (d, t) => { tone(d, 170, t, 0.16, 0.22, { to: 80, type: 'sine', a: 0.005 }); hiss(d, t, 0.09, 0.14, 800, 400, { a: 0.005 }); },
  hitBig: (d, t) => { tone(d, 150, t, 0.28, 0.3, { to: 55, type: 'sine', a: 0.005 }); hiss(d, t, 0.18, 0.2, 1100, 300, { a: 0.005 }); },
  hitWeak: (d, t) => tone(d, 200, t, 0.1, 0.13, { to: 130, type: 'sine', a: 0.005 }),
  miss:  (d, t) => hiss(d, t, 0.3, 0.12, 500, 1600, { a: 0.1 }),
  heal:  (d, t) => seq(d, t, [72, 76, 79, 84], 0.09, 0.35, 0.08, { type: 'sine', a: 0.02 }),
  up:    (d, t) => seq(d, t, [67, 71, 74], 0.07, 0.18, 0.08, { type: 'sine' }),
  down:  (d, t) => seq(d, t, [67, 64, 60], 0.07, 0.18, 0.08, { type: 'sine' }),
  faint: (d, t) => tone(d, 330, t, 0.55, 0.12, { to: 110, type: 'sine', a: 0.03 }),
  wobble: (d, t) => seq(d, t, [64, 60], 0.09, 0.1, 0.1, { type: 'sine' }),
  caught: (d, t) => seq(d, t, [67, 72, 76, 79, 84], 0.11, 0.4, 0.1, { type: 'sine' }),
  level: (d, t) => seq(d, t, [67, 72, 76, 79], 0.1, 0.35, 0.1),
  win:   (d, t) => { seq(d, t, [67, 72, 76, 72, 79], 0.14, 0.4, 0.1); tone(d, hz(48), t, 1, 0.1, { type: 'sine' }); },
  badge: (d, t) => { seq(d, t, [67, 72, 76, 79, 76, 79, 84], 0.15, 0.5, 0.11); [60, 64, 67].forEach(n => tone(d, hz(n), t + 0.9, 1.4, 0.06, { type: 'sine', a: 0.05 })); },
  healMachine: (d, t) => { seq(d, t, [72, 76, 79, 76, 84], 0.24, 0.5, 0.09, { type: 'sine', a: 0.02 }); },
  glow:  (d, t) => { for (let i = 0; i < 16; i++) tone(d, hz(60 + [0, 4, 7, 12][i % 4] + Math.floor(i / 4) * 3), t + i * 0.19, 0.4, 0.06, { type: 'sine', a: 0.03 }); },
  evolved: (d, t) => { seq(d, t, [72, 76, 79, 84], 0.12, 0.5, 0.1); [60, 64, 67].forEach(n => tone(d, hz(n), t + 0.45, 1.2, 0.06, { type: 'sine', a: 0.05 })); },
};
// Ataki: każdy żywioł brzmi inaczej; p (0..1) – siła ruchu: mocniejszy trwa dłużej i jest niższy
const TYPE_SFX = {
  'Zwykły':      (d, t, p) => hiss(d, t + 0.1, 0.18 + p * 0.15, 0.13, 500, 1100 - p * 300, { a: 0.08 }),
  'Roślinny':    (d, t, p) => { for (let i = 0; i < 3 + p * 4; i++) hiss(d, t + i * 0.1, 0.12, 0.11, 1500 + (i % 3) * 400, 900, { a: 0.03, q: 1.5 }); },
  'Ognisty':     (d, t, p) => { hiss(d, t, 0.45 + p * 0.5, 0.17, 350, 900 - p * 300, { a: 0.15 }); for (let i = 0; i < 4 + p * 4; i++) hiss(d, t + 0.08 + i * 0.1, 0.04, 0.1, 1600 + (i % 3) * 300, 900, { a: 0.005 }); },
  'Wodny':       (d, t, p) => { if (p > 0.2) hiss(d, t, 0.4 + p * 0.6, 0.06 + p * 0.1, 500, 1100, { a: 0.2 }); for (let i = 0; i < 5; i++) tone(d, 300 + (i * 137) % 260, t + i * 0.11, 0.1, 0.075, { to: 520 + (i * 137) % 260, type: 'sine', a: 0.02 }); },
  'Latający':    (d, t, p) => { hiss(d, t, 0.5 + p * 0.5, 0.15, 450, 1300, { a: 0.25, q: 2 }); if (p > 0.5) hiss(d, t + 0.4, 0.6, 0.12, 1200, 400, { a: 0.2, q: 2 }); },
  'Kamienny':    (d, t, p) => { for (let i = 0; i < 3 + p * 3; i++) { tone(d, 130 - i * 8, t + 0.08 + i * 0.14, 0.14, 0.16, { to: 70, type: 'sine', a: 0.006 }); hiss(d, t + 0.08 + i * 0.14, 0.08, 0.1, 420, 250, { a: 0.006 }); } },
  'Elektryczny': (d, t, p) => { for (let i = 0; i < 4 + p * 4; i++) tone(d, 500 + (i % 3) * 170, t + i * 0.07, 0.06, 0.05, { to: 300, type: 'triangle', a: 0.005 }); if (p > 0.5) { tone(d, 110, t + 0.35, 0.55, 0.16, { to: 50, type: 'sine', a: 0.03 }); hiss(d, t + 0.33, 0.4, 0.12, 900, 200); } },
  'Kryształowy': (d, t, p) => seq(d, t, [84, 91, 88, 95, 86, 93].slice(0, 3 + Math.round(p * 3)), 0.1, 0.4, 0.05, { type: 'sine', a: 0.005 }),
  'Owadzi':      (d, t, p) => { for (let i = 0; i < 2 + p * 3; i++) { tone(d, 185, t + i * 0.16, 0.15, 0.07, { to: 225, a: 0.03 }); tone(d, 191, t + i * 0.16, 0.15, 0.07, { to: 232, a: 0.03 }); } },
  'Lodowy':      (d, t, p) => { hiss(d, t, 0.4 + p * 0.5, 0.08, 1900, 1200, { a: 0.15 }); seq(d, t + 0.1, [88, 83, 86, 81], 0.12, 0.3, 0.045, { type: 'sine', a: 0.005 }); },
  'Cienisty':    (d, t, p) => { tone(d, 220, t, 0.6 + p * 0.5, 0.11, { to: 98, type: 'sine', a: 0.12 }); tone(d, 233, t, 0.6 + p * 0.5, 0.08, { to: 92, type: 'sine', a: 0.12 }); },
  'Gwiezdny':    (d, t, p) => seq(d, t, [79, 83, 86, 90, 91, 95].slice(0, 4 + Math.round(p * 2)), 0.08 + p * 0.03, 0.35, 0.055, { type: 'sine' }),
};
function sfx(name, delay = 0) {
  if (!AU || !sound.sfx || AU.ctx.state !== 'running' || !SFX[name]) return;
  SFX[name](AU.sfx, AU.ctx.currentTime + 0.005 + delay);
  if (sound.music && ['win', 'badge', 'caught', 'evolved', 'healMachine', 'fragment', 'kolysanka'].includes(name)) {   // muzyka ustępuje fanfarom
    const g = AU.music.gain, t = AU.ctx.currentTime + delay;
    g.setTargetAtTime(VOL.music * 0.35, t, 0.08); g.setTargetAtTime(VOL.music, t + 1.6, 0.4);
  }
}
function attackSfx(moveId) {
  if (!AU || !sound.sfx || AU.ctx.state !== 'running') return;
  const mv = MOVES[moveId], f = TYPE_SFX[mv.type];
  if (f) f(AU.sfx, AU.ctx.currentTime + 0.01, mv.status ? 0 : Math.max(0, Math.min(1, (mv.power - 40) / 50)));
}
// Dźwięk do kolejnego kroku walki (wywoływane, gdy krok się zaczyna)
function battleSfx(it) {
  if (it.anim) { attackSfx(it.anim); if (it.miss) sfx('miss', 0.35); }
  else if (it.shake) sfx(it.eff > 1 ? 'hitBig' : it.eff < 1 ? 'hitWeak' : 'hit');
  else if (it.fx) sfx(it.heal ? 'heal' : it.up ? 'up' : 'down');
  else if (it.faint) sfx('faint');
  else if (it.send) sfx('jump', it.lead + SEND.throw);
  else if (it.ball) { sfx('jump'); for (let i = 0; i < it.ball; i++) sfx('wobble', 0.55 + i * 0.55); if (it.caught) sfx('caught', 0.5 + it.ball * 0.55); }
}

// Menu: porównujemy stan przed klawiszem i po nim, więc działa w każdym oknie gry
function uiSnap() {
  const sels = { title: title.sel + title.step + title.confirm, menu: menu.sel, bag: bag.sel, team: [team.sel, team.sub, team.view], album: album.sel, shop: [shop.sel, shop.tab],
    box: [boxUi.col, boxUi.sel], mapa: wmapUi.sel, battle: battle && [battle.sel, battle.menu] };
  const asks = dialogAtChoice();
  return { s: JSON.stringify([mode, sels[mode], asks && dialog.sel]), asks, money: state.money };
}
let uiBefore = null, lastTick = 0;
addEventListener('keydown', () => { wakeAudio(); uiBefore = saveIO.open ? null : uiSnap(); }, true);
addEventListener('keydown', e => {
  const a = uiBefore; uiBefore = null;
  if (!a || resetting) return;
  const b = uiSnap();
  if (b.money !== a.money && mode === 'shop') return sfx('coin');
  if (a.s === b.s || (!a.asks && b.asks)) return;
  if (KEY_DIR[e.code]) { const n = performance.now(); if (n - lastTick > 70) { lastTick = n; sfx('move'); } }
  else if (isOk(e)) sfx('ok');
  else sfx('back');
});
