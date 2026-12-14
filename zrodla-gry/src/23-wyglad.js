// =====================================================================
//  WYGLĄD LUDZI
//  lookOf(npc) → { pal, hair, hat, torso, legs, over, face, up }
//  Najpierw strój z roli (ROLE_LOOKS, po imieniu postaci), potem wygląd
//  ważnych osób (NPC_LOOKS, po id). Resztę – fryzurę, cerę, kolory – losuje
//  się z id postaci, więc każdy jest inny, ale zawsze wygląda tak samo.
//  hair: krotkie dlugie bob kucyk kok loki jeze kitki lyse warkocz irokez przedzialek
//  hat:  czapka slomkowy pompon kucharska opaska kask kaptur beret marynarska gogle
//        kwiat cylinder czarodziej korona czepek kapelusz helm
//  torso: bluza szeroka koszulka sukienka spodnica plaszcz ogrodniczki szata
//  legs: spodnie szorty gole   face: wasy broda okulary ciemne
//  over: fartuch szalik paski pasek plecak torba krawat peleryna kamizelka gwiazdki cien
// =====================================================================
const HAIR_COLORS = ['#2b1a10', '#1b1b22', '#5a3a22', '#6b3a1f', '#8a3a1a', '#b5521f', '#c98a3a', '#e0b040', '#3a2a5a'];
const HAIR_GREY = ['#d8d8d8', '#b8b8c0', '#f0f0f0'];
const SKINS = ['#f6d0b0', '#f2c29b', '#e8b48a', '#d9a27a', '#c08a5e', '#a06a44', '#7a4c30'];
const SHIRTS = ['#3aa35b', '#e07a3a', '#d94a6a', '#3a7bd0', '#8e5bd0', '#f2c230', '#2fae9a', '#f4f0e6', '#c0392b', '#7ac0e8', '#f4a0b8', '#8a9a4a', '#4a5a8a'];
const PANTS = ['#2d4a8a', '#5a4a3a', '#3a3a4a', '#6a7a4a', '#8a6a4a', '#5a3a6a', '#2a5a5a', '#b0a080'];
const SHOES = ['#333340', '#5a3216', '#8a2a2a', '#f0ece0', '#2a4a6a'];
const EXTRAS = ['#f2c230', '#e8453a', '#2f7fd8', '#ffffff', '#2fae9a', '#ff8fb1', '#8a5a34', '#3a3a4a'];
const HAIR_F = ['dlugie', 'bob', 'kucyk', 'kok', 'loki', 'kitki', 'warkocz', 'dlugie', 'krotkie'];
const HAIR_M = ['krotkie', 'przedzialek', 'jeze', 'loki', 'krotkie', 'lyse', 'irokez', 'przedzialek', 'kucyk'];

// Strój z roli. Pierwsze pasujące wygrywa; tablica [a, b] oznacza: wylosuj jedno z nich.
const ROLE_LOOKS = [
  [/^Dziewczynka/, { up: -4, torso: ['sukienka', 'spodnica', 'ogrodniczki'], hair: ['kitki', 'kucyk', 'warkocz', 'bob'], hat: ['', 'kwiat', ''] }],
  [/^Chłopiec/, { up: -4, torso: ['koszulka', 'ogrodniczki', 'bluza'], legs: 'szorty', hair: ['jeze', 'krotkie', 'loki'], hat: ['czapka', '', ''], over: [['paski'], []] }],
  [/^Sprzedawca/, { over: ['fartuch'], hat: ['czapka', '', 'beret'], face: [['wasy'], [], ['okulary'], ['broda']], torso: ['bluza', 'szeroka'], pal: { d: '#f4f0e6', c: '#2a7a8a', r: '#3aa3b0' } }],
  [/^Wędrowiec/, { over: ['plecak'], hat: ['kapelusz', 'opaska', 'czapka'], face: [['broda'], ['wasy'], []], torso: 'bluza', pal: { d: '#8a5a34', c: '#a8804a' } }],
  [/^Malar/, { hat: 'beret', over: ['fartuch'], face: [['wasy'], []], pal: { c: ['#c0392b', '#2f4a9a', '#3a3a4a'], d: '#f4f0e6' } }],
  [/^Muzyk/, { hat: ['cylinder', 'kapelusz', ''], over: ['kamizelka'], hair: ['loki', 'dlugie', 'przedzialek'], face: [['ciemne'], ['wasy'], []], pal: { c: ['#c0392b', '#2fae9a', '#3a7bd0', '#e07a3a', '#d94a6a'], d: ['#f2c230', '#7a2e5a', '#2a5a5a'], r: '#f4f0e6' } }],
  [/^Biegaczka/, { hat: 'opaska', torso: 'koszulka', legs: 'szorty', hair: ['kucyk', 'krotkie', 'warkocz'], over: [] }],
  [/^Kucharz/, { hat: 'kucharska', over: ['fartuch'], torso: ['szeroka', 'bluza'], face: [['wasy'], ['broda'], []], pal: { c: '#ffffff', d: '#ffffff', r: ['#c0392b', '#3a7bd0', '#f4f0e6'] } }],
  [/^Turystka/, { hat: ['slomkowy', 'czapka'], torso: 'koszulka', legs: 'szorty', over: ['plecak'], face: ['ciemne'], pal: { c: '#f0d890' } }],
  [/^Górni/, { hat: 'kask', torso: 'ogrodniczki', face: [['broda'], ['wasy'], []], pal: { c: '#f2b630', b: '#4a5a7a', k: '#5a3216' } }],
  [/^Pilot/, { hat: 'gogle', torso: 'bluza', over: ['szalik'], pal: { c: '#7a4a24', d: '#ffffff', r: '#9a6a3a' } }],
  [/^Młynarz/, { hat: 'beret', over: ['fartuch'], torso: 'szeroka', face: ['wasy'], pal: { c: '#f4f0e6', d: '#f4f0e6', r: '#b0a080' } }],
  [/^(Rybak|Wędkarz)/, { hat: ['slomkowy', 'kapelusz', 'pompon'], torso: 'ogrodniczki', face: [['broda'], ['wasy'], []], pal: { c: '#d8c070', b: '#4a7a5a', k: '#2a4a2a' } }],
  [/^(Marynarka|Kapitanka|Latarnik)/, { hat: 'marynarska', over: ['paski'], torso: 'bluza', pal: { c: '#2a4f8a', r: '#f4f6fa', d: '#2a4f8a', b: '#2a3a6a' } }],
  [/^Pływaczka/, { hat: ['gogle', 'opaska'], torso: 'koszulka', legs: 'szorty', hair: ['krotkie', 'kok', 'bob'], pal: { c: '#2a6ad0', r: ['#2fae9a', '#e8453a', '#3a7bd0'] } }],
  [/^(Badaczka|Wynalazczyni)/, { torso: 'plaszcz', face: ['okulary'], hair: ['kok', 'bob', 'loki', 'kucyk'], hat: ['', 'gogle'], pal: { r: '#f6f6fa', d: ['#8e5bd0', '#2fae9a', '#d94a6a'] } }],
  [/^Elektryk/, { hat: 'kask', torso: 'ogrodniczki', hair: 'jeze', pal: { c: '#ffd23f', b: '#3a5bd0', r: '#f2c230' } }],
  [/^(Tancerka|Organizatorka)/, { hat: 'kwiat', torso: 'sukienka', hair: ['kok', 'dlugie', 'warkocz'], over: ['pasek'], pal: { r: ['#d02a4a', '#e8502a', '#b02a7a'], c: '#ff5a7a', d: '#2a1a2a', k: '#b02a3a' } }],
  [/^Żongler/, { hat: 'cylinder', over: ['paski'], torso: 'bluza', pal: { c: '#8e2a5a', d: '#f2c230', r: '#e8453a' } }],
  [/^Astronom/, { hat: ['czarodziej', '', ''], torso: ['szata', 'plaszcz'], over: ['gwiazdki'], face: [['okulary'], ['okulary', 'broda']], pal: { r: '#2a2f6a', c: '#2a2f6a', d: '#ffe066' } }],
  [/^Lunatyczka/, { hat: 'pompon', torso: 'szata', hair: ['dlugie', 'loki', 'warkocz'], pal: { r: '#a8b8e8', c: '#a8b8e8', d: '#ffffff' } }],
  [/^(Narcia|Łyżwiarka|Ratownik)/, { hat: ['pompon', 'gogle', 'pompon'], over: ['szalik'] }],
  [/^Listonosz/, { hat: 'czapka', over: ['torba'], face: ['wasy'], pal: { c: '#2a4f8a', d: '#8a5a34' } }],
  [/^(Strażniczka Leśna|Leśniczy|Grzybiarka|Łowca)/, { hat: ['kapelusz', 'slomkowy'], over: ['torba'], pal: { r: '#6a8f3a', c: '#7a5a34', d: '#8a5a34', b: '#5a4a3a' } }],
  [/^(Strażnik|Rycerz)/, { hat: 'helm', over: ['peleryna'], torso: 'szeroka', pal: { c: '#a8b0c0', r: '#8a94a8', d: ['#c0392b', '#2f4a9a', '#5b3a8e'] } }],
  [/^Kartografka/, { hat: 'kapelusz', over: ['torba'], face: ['okulary'], hair: 'warkocz', torso: 'plaszcz', pal: { r: '#b08a5a', d: '#3a7bd0', c: '#8a5a34' } }],
  [/^Ogrodnik/, { hat: 'slomkowy', torso: 'ogrodniczki', face: ['wasy'], pal: { c: '#e8cc78' } }],
  [/^Gospodyni/, { over: ['fartuch'], torso: 'sukienka', hair: 'kok', pal: { d: '#fff6e0' } }],
  [/^Babcia/, { up: -2, hair: 'kok', grey: true, face: ['okulary'], torso: 'sukienka' }],
  [/^Pani /, { torso: ['sukienka', 'spodnica'], hair: ['kok', 'loki', 'bob', 'dlugie'] }],
  [/^Stary|^Pan /, { grey: true, hair: ['lyse', 'przedzialek'], face: [['broda'], ['wasy', 'okulary']], over: ['kamizelka'] }],
  [/^(Członek|Werbownik|Nico|Kapitan) ?.*Klubu Cienia/, { hat: 'kaptur', over: ['cien'], pal: { r: '#2a2238', b: '#3a3050', k: '#15121c', c: '#3a2a56', d: '#1e1a28' } }],
  [/^Trenerka/, { hat: 'czapka', over: ['pasek'] }],
];
const LEO_LOOK = { hair: 'jeze', torso: 'bluza', legs: 'spodnie', hat: '', over: ['kamizelka'], face: [], up: -1, pal: { h: '#1b1b22', s: '#d9a27a', r: '#f4f6fa', d: '#2f7fd8', b: '#444450', k: '#c0392b' } };
const NURSE_LOOK = { hair: 'dlugie', torso: 'sukienka', legs: 'gole', hat: 'czepek', over: ['fartuch'], face: [], pal: { h: '#ff6fa8', s: '#f2c29b', r: '#ffd9e6', b: '#ff8fb1', k: '#f0ece0', d: '#ffffff', c: '#ffffff' } };
// Ważne postacie mają swój własny wygląd
const NPC_LOOKS = {
  mama: { hair: 'kucyk', torso: 'sukienka', over: ['fartuch'], hat: '', face: [], pal: { h: '#6b3a1f', s: '#f2c29b', r: '#3aa35b', d: '#fff6e0' } },
  babcia: { pal: { h: '#d8d8d8', s: '#e8b48a', r: '#d08a3a' }, over: ['szalik'] },
  rosa: { hair: 'loki', face: ['okulary'], torso: 'sukienka', over: ['fartuch'], pal: { h: '#f0f0f0', r: '#8e5bd0', d: '#ffd0e0' } },
  profesor: { hair: 'kok', torso: 'plaszcz', legs: 'spodnie', face: ['okulary'], hat: 'kwiat', over: [], pal: { h: '#b8b8c0', s: '#f2c29b', r: '#ffffff', d: '#3aa35b', b: '#6a7f99', c: '#ff8a3a' } },
  oliwia: { torso: 'spodnica', over: ['torba'], hat: 'slomkowy', pal: { c: '#f0d890', r: '#3a7bd0', b: '#2a4f8a' } },
  zapominajka: { hair: 'kok', hat: 'kwiat', face: ['okulary'], torso: 'szata', over: ['szalik'], pal: { h: '#d8d8e8', r: '#8e5bd0', c: '#6ab0ff', d: '#6ab0ff' } },
  latarnik: { hair: 'krotkie', face: ['broda'], torso: 'bluza', pal: { h: '#f0f0f0', s: '#d9a27a' } },
  ratownik: { hair: 'krotkie', hat: 'kask', over: ['plecak'], pal: { c: '#e8453a', r: '#e8453a', d: '#f2c230', b: '#2a2a3a' } },
  noemi: { hair: 'dlugie', torso: 'szata', hat: 'kwiat', over: ['gwiazdki'], pal: { h: '#3a2a5a', r: '#8e5bd0', c: '#ffe066', d: '#ffe066' } },
  nico: { hat: '', hair: 'przedzialek', pal: { h: '#3a5a8a' } },
  cien_bosque: { hat: 'kapelusz', face: ['ciemne'], torso: 'plaszcz', pal: { c: '#241a3a' } },
  nico_wolny: { hat: '', hair: 'przedzialek', over: ['szalik'], torso: 'bluza', face: [], pal: { h: '#3a5a8a', r: '#f4f0e6', d: '#e07a3a', b: '#2d4a8a', k: '#5a3216' } },   // po odejściu z Klubu
  straznik_bramy: { grey: true, torso: 'szeroka', face: ['broda'], pal: { r: '#d4a020', d: '#5b3a8e', b: '#5b3a8e' } },
  sombra: { hair: 'dlugie', torso: 'szata', over: ['cien'], hat: 'korona', face: [], up: 1, pal: { h: '#5a2a7a', s: '#e8c0a0', r: '#3a2a56', d: '#1e1a28', c: '#8a5ad0' } },
  sombra_luna: { hair: 'dlugie', torso: 'sukienka', over: ['szalik'], hat: '', face: [], pal: { h: '#5a2a7a', s: '#e8c0a0', r: '#4a3a6a', d: '#c8a0ff' } },
  // Mistrzowie Aren
  city2_gym_leader: { hair: 'lyse', face: ['broda'], torso: 'szeroka', legs: 'spodnie', over: ['pasek'], hat: '', up: 1, pal: { h: '#5a3a22', s: '#c08a5e', r: '#8a7a64', d: '#4a3424', b: '#5a4a3a', k: '#3a2a1a' } },
  city3_gym_leader: { hair: 'kucyk', hat: 'gogle', over: ['szalik'], torso: 'bluza', legs: 'spodnie', face: [], pal: { h: '#e0b040', s: '#f2c29b', r: '#7ac0e8', d: '#ffffff', c: '#6a4a2a', b: '#f4f0e6' } },
  city4_gym_leader: { hair: 'dlugie', hat: 'marynarska', torso: 'spodnica', legs: 'gole', over: ['paski'], face: [], pal: { h: '#2a6ac0', s: '#d9a27a', r: '#f4f6fa', d: '#2a6ad0', c: '#1f4f9a', b: '#2a4f9a' } },
  city5_gym_leader: { hair: 'przedzialek', hat: 'cylinder', torso: 'plaszcz', legs: 'spodnie', over: ['krawat'], face: ['okulary'], pal: { h: '#f0f0ff', s: '#f6d0b0', r: '#7a4ac0', d: '#8ae4f4', c: '#5a2a9a', b: '#3a2a5a' } },
  city6_gym_leader: { hair: 'jeze', hat: '', torso: 'bluza', legs: 'spodnie', over: ['kamizelka'], face: ['wasy'], pal: { h: '#e8401a', s: '#c08a5e', r: '#ffd23f', d: '#b0202a', b: '#2a1a1a', k: '#b0202a' } },
  city7_gym_leader: { hair: 'kitki', hat: '', torso: 'koszulka', legs: 'szorty', over: ['pasek'], face: [], up: -2, pal: { h: '#ffe14a', s: '#f2c29b', r: '#2a2a3a', d: '#ffd23f', b: '#ffd23f', k: '#f0ece0' } },
  city9_gym_leader: { hair: 'dlugie', hat: 'czarodziej', torso: 'szata', legs: 'spodnie', over: ['gwiazdki'], face: [], pal: { h: '#b8a0f0', s: '#a06a44', r: '#2a2a6a', d: '#ffe066', c: '#2a2a6a' } },
  city11_gym_leader: { hair: 'krotkie', hat: 'pompon', torso: 'szeroka', legs: 'spodnie', over: ['szalik'], face: ['broda'], up: 1, pal: { h: '#f4f8ff', s: '#f6d0b0', r: '#5ab0e0', d: '#ffffff', c: '#2a6ab0', b: '#3a5a8a' } },
  // Wielki Turniej
  master0: { hair: 'warkocz', hat: 'kwiat', torso: 'sukienka', legs: 'gole', over: ['pasek'], face: [], pal: { h: '#3a7a3a', s: '#d9a27a', r: '#8ad05a', d: '#ff8ab8', c: '#ff8ab8' } },
  master1: { hair: 'lyse', hat: '', torso: 'szeroka', legs: 'spodnie', over: ['peleryna'], face: ['broda'], up: 1, pal: { h: '#e8e8f0', s: '#a06a44', r: '#8a94a8', d: '#3a7ab0', b: '#4a4a5a' } },
  master2: { hair: 'bob', hat: '', torso: 'szata', legs: 'spodnie', over: ['peleryna'], face: [], pal: { h: '#15121c', s: '#f6d0b0', r: '#3a2046', d: '#7a2ac0' } },
  master3: { hair: 'irokez', hat: '', torso: 'bluza', legs: 'spodnie', over: ['kamizelka'], face: ['ciemne'], pal: { h: '#ff5a1a', s: '#c08a5e', r: '#f2c230', d: '#2a1a1a', b: '#8a1a1a', k: '#15121c' } },
  aurora: { hair: 'dlugie', hat: 'korona', torso: 'szata', legs: 'spodnie', over: ['peleryna'], face: [], up: 1, pal: { h: '#f6e6a0', s: '#f6d0b0', r: '#ffffff', d: '#f2b630', c: '#ffd447' } },
};
const hashOf = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
// Czy postać jest kobietą: po polskiej nazwie roli (Malarka, Mistrzyni, Pani...)
function isWoman(n) {
  const role = n.name.split(' ')[0];
  if (/^(Mieszkan|Solki)/.test(role)) return role === 'Mieszkanka';
  return !/^(Sprzedawca|Łowca)$/.test(role) && /(a|ni|Noemi)$/.test(role);
}
function lookOf(n) {
  if (n.id === 'opieka' || n.id === 'nieznajoma') return lookOf(NPCS.sombra_luna);
  if (/^leo/.test(n.id)) return LEO_LOOK;
  if (/^Pielęgniarka/.test(n.name)) return NURSE_LOOK;   // ta sama Sola w każdym mieście
  const pick = (list, salt) => list[hashOf(n.id + '/' + salt) % list.length];
  const one = (v, salt) => Array.isArray(v) ? pick(v, salt) : v;
  const woman = isWoman(n), role = (ROLE_LOOKS.find(([re]) => re.test(n.name)) || [0, {}])[1], own = NPC_LOOKS[n.free ? 'nico_wolny' : n.id] || {};
  const get = key => own[key] !== undefined ? own[key] : role[key];
  const snow = /^(city1[12]|trasa1[2-9]|side11|route14|master)/.test(n.id);
  // listy w over/face: [['a'], []] to losowanie zestawu, ['a'] to po prostu zestaw
  const set = (v, salt) => !v ? undefined : Array.isArray(v[0]) ? pick(v, salt) : v;
  const L = {
    up: get('up') !== undefined ? get('up') : pick([0, 0, 0, 1, -1], 'up'),
    hair: one(get('hair'), 'hair') || pick(woman ? HAIR_F : HAIR_M, 'hair'),
    torso: one(get('torso'), 'torso') || pick(woman ? ['bluza', 'sukienka', 'spodnica', 'plaszcz', 'koszulka', 'spodnica'] : ['bluza', 'szeroka', 'koszulka', 'plaszcz', 'ogrodniczki', 'bluza'], 'torso'),
    over: set(get('over'), 'over') || pick([[], [], ['paski'], ['szalik'], ['pasek'], ['kamizelka'], ['torba']], 'over'),
    face: set(get('face'), 'face') || pick(woman ? [[], [], [], ['okulary']] : [[], [], ['okulary'], ['wasy'], ['broda']], 'face'),
    hat: get('hat') !== undefined ? one(get('hat'), 'hat') : pick(woman ? ['', '', '', '', 'kwiat', 'beret', 'slomkowy'] : ['', '', '', '', 'czapka', 'kapelusz', 'beret'], 'hat'),
  };
  if (snow && !NPC_LOOKS[n.id] && !role.hat) { L.hat = 'pompon'; L.over = ['szalik']; if (L.torso === 'koszulka') L.torso = 'bluza'; }
  if (L.up <= -3) { if (L.hair === 'lyse') L.hair = 'krotkie'; }   // dzieci: bez łysin, wąsów i bród
  if (woman || L.up <= -3) L.face = L.face.filter(f => f !== 'wasy' && f !== 'broda');
  L.legs = one(get('legs'), 'legs') || (['sukienka', 'spodnica'].includes(L.torso) ? (snow ? 'spodnie' : 'gole') : L.torso === 'koszulka' ? pick(['szorty', 'spodnie'], 'legs') : 'spodnie');
  if (L.hat && !['kwiat', 'opaska', 'gogle', 'czepek'].includes(L.hat)) L.hair = { jeze: 'krotkie', irokez: 'krotkie', kok: 'bob', loki: woman ? 'dlugie' : 'krotkie' }[L.hair] || L.hair;   // żeby włosy nie przebijały czapki
  if (L.hat === 'kaptur') L.hair = 'krotkie';   // reszta włosów schowana pod kapturem
  if (L.hat === 'gogle' && L.hair === 'jeze') L.hair = 'krotkie';
  // kolory: losowe, potem z opisu postaci, potem z roli i własne
  const pal = { h: pick(get('grey') ? HAIR_GREY : HAIR_COLORS, 'h'), s: pick(SKINS, 's'), r: pick(SHIRTS, 'r'), b: pick(PANTS, 'b'), k: pick(SHOES, 'k'), d: pick(EXTRAS, 'd'), c: pick(EXTRAS, 'c') };
  if (pal.d === pal.r) pal.d = pal.r === '#f2c230' ? '#2f7fd8' : '#f2c230';
  for (const src of [n.pal, role.pal, own.pal]) for (const k in src || {}) if (k in pal) pal[k] = one(src[k], 'pal' + k);
  if (pal.c === '#3a3a4a' && (L.hat === 'kapelusz' || L.hat === 'cylinder')) pal.c = '#b08a5a';   // ciemny kapelusz ma tylko Kapitan Klubu Cienia
  return Object.assign(L, { pal });
}
