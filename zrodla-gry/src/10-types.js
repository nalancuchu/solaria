// =====================================================================
//  ŻYWIOŁY, RUCHY I PRZEDMIOTY
// =====================================================================
const TYPES = ['Zwykły', 'Roślinny', 'Ognisty', 'Wodny', 'Latający', 'Kamienny',
               'Elektryczny', 'Kryształowy', 'Owadzi', 'Lodowy', 'Cienisty', 'Gwiezdny'];

// atakujący żywioł -> { broniący się żywioł: mnożnik }  (brak wpisu = ×1)
const TYPE_CHART = {
  'Zwykły':      { 'Owadzi': 2, 'Kamienny': 0.5, 'Cienisty': 0.5 },
  'Roślinny':    { 'Wodny': 2, 'Kamienny': 2, 'Ognisty': 0.5, 'Latający': 0.5, 'Owadzi': 0.5 },
  'Ognisty':     { 'Roślinny': 2, 'Kryształowy': 2, 'Owadzi': 2, 'Lodowy': 2, 'Wodny': 0.5, 'Kamienny': 0.5 },
  'Wodny':       { 'Ognisty': 2, 'Kamienny': 2, 'Roślinny': 0.5, 'Lodowy': 0.5 },
  'Latający':    { 'Roślinny': 2, 'Owadzi': 2, 'Kamienny': 0.5, 'Elektryczny': 0.5 },
  'Kamienny':    { 'Ognisty': 2, 'Latający': 2, 'Lodowy': 2, 'Kryształowy': 0.5 },
  'Elektryczny': { 'Wodny': 2, 'Latający': 2, 'Roślinny': 0.5, 'Kamienny': 0.5 },
  'Kryształowy': { 'Kamienny': 2, 'Elektryczny': 2, 'Cienisty': 2, 'Ognisty': 0.5 },
  'Owadzi':      { 'Roślinny': 2, 'Gwiezdny': 2, 'Ognisty': 0.5, 'Latający': 0.5 },
  'Lodowy':      { 'Roślinny': 2, 'Latający': 2, 'Ognisty': 0.5, 'Wodny': 0.5, 'Gwiezdny': 0.5 },
  'Cienisty':    { 'Gwiezdny': 2, 'Zwykły': 2, 'Kryształowy': 0.5 },
  'Gwiezdny':    { 'Cienisty': 2, 'Lodowy': 2, 'Owadzi': 0.5 },
};
const TYPE_COLORS = { 'Zwykły': '#8a8170', 'Roślinny': '#3f9a3f', 'Ognisty': '#d9481f', 'Wodny': '#1f8ad0',
  'Latający': '#5b9bd5', 'Kamienny': '#9a7b4f', 'Elektryczny': '#c9a000', 'Kryształowy': '#a64fc4',
  'Owadzi': '#7aa01c', 'Lodowy': '#3fb6c9', 'Cienisty': '#5a4a7a', 'Gwiezdny': '#d9559a' };
// barwa (hue) i nasycenie, z których powstają kolory Solków danego żywiołu
const TYPE_HUE = { 'Zwykły': [32, 28], 'Roślinny': [112, 45], 'Ognisty': [12, 78], 'Wodny': [205, 65],
  'Latający': [196, 50], 'Kamienny': [36, 16], 'Elektryczny': [50, 90], 'Kryształowy': [285, 50],
  'Owadzi': [78, 55], 'Lodowy': [188, 60], 'Cienisty': [262, 28], 'Gwiezdny': [325, 62] };
const effectiveness = (moveType, defType) => (TYPE_CHART[moveType] || {})[defType] || 1;

const MOVES = {
  blaskWiezi: { name: 'Blask więzi', type: 'Gwiezdny', power: 85, acc: 100 },
  // Zwykłe
  drapniecie:  { name: 'Drapnięcie',        type: 'Zwykły', power: 40, acc: 100 },
  taranek:     { name: 'Taranek',           type: 'Zwykły', power: 40, acc: 100 },
  klepniecie:  { name: 'Klepnięcie',        type: 'Zwykły', power: 40, acc: 100 },
  dziobniecie: { name: 'Dziobnięcie',       type: 'Zwykły', power: 35, acc: 100 },
  turlik:      { name: 'Kolczasty Turlik',  type: 'Zwykły', power: 45, acc: 95 },
  szybkiskok:  { name: 'Szybki Skok',       type: 'Zwykły', power: 55, acc: 100 },
  mocnycios:   { name: 'Mocny Cios',        type: 'Zwykły', power: 70, acc: 95 },
  wielkiuderz: { name: 'Wielkie Uderzenie', type: 'Zwykły', power: 90, acc: 85 },
  // Roślinne
  listek:      { name: 'Listek',            type: 'Roślinny', power: 40, acc: 100 },
  pnacze:      { name: 'Pnącze',            type: 'Roślinny', power: 55, acc: 95 },
  platki:      { name: 'Burza Płatków',     type: 'Roślinny', power: 70, acc: 95 },
  gniewlasu:   { name: 'Gniew Lasu',        type: 'Roślinny', power: 90, acc: 85 },
  // Ogniste
  iskierka:    { name: 'Iskierka',          type: 'Ognisty', power: 40, acc: 100 },
  zar:         { name: 'Lampionowy Żar',    type: 'Ognisty', power: 55, acc: 95 },
  ogntaniec:   { name: 'Ognisty Taniec',    type: 'Ognisty', power: 70, acc: 95 },
  wybuchslonca:{ name: 'Wybuch Słońca',     type: 'Ognisty', power: 90, acc: 85 },
  // Wodne
  babelki:     { name: 'Bąbelki',           type: 'Wodny', power: 40, acc: 100 },
  fala:        { name: 'Mała Fala',         type: 'Wodny', power: 55, acc: 95 },
  wodospad:    { name: 'Wodospad',          type: 'Wodny', power: 70, acc: 95 },
  przyplyw:    { name: 'Wielki Przypływ',   type: 'Wodny', power: 90, acc: 85 },
  // Latające
  podmuch:     { name: 'Podmuch',           type: 'Latający', power: 40, acc: 100 },
  lotkoszacy:  { name: 'Lot Koszący',       type: 'Latający', power: 55, acc: 95 },
  wichura:     { name: 'Wichura',           type: 'Latający', power: 70, acc: 95 },
  huragan:     { name: 'Huragan',           type: 'Latający', power: 90, acc: 85 },
  // Kamienne
  kamyczki:    { name: 'Kamyczki',          type: 'Kamienny', power: 40, acc: 95 },
  glaz:        { name: 'Toczący Głaz',      type: 'Kamienny', power: 55, acc: 95 },
  kampiesc:    { name: 'Kamienna Pięść',    type: 'Kamienny', power: 70, acc: 95 },
  trzesienie:  { name: 'Trzęsienie Ziemi',  type: 'Kamienny', power: 90, acc: 85 },
  // Elektryczne
  iskra:       { name: 'Iskra',             type: 'Elektryczny', power: 40, acc: 100 },
  piorunek:    { name: 'Piorunek',          type: 'Elektryczny', power: 55, acc: 95 },
  blyskawica:  { name: 'Błyskawica',        type: 'Elektryczny', power: 70, acc: 95 },
  burza:       { name: 'Wielka Burza',      type: 'Elektryczny', power: 90, acc: 85 },
  // Kryształowe
  odlamek:     { name: 'Odłamek',           type: 'Kryształowy', power: 40, acc: 100 },
  migotanie:   { name: 'Migotanie',         type: 'Kryształowy', power: 55, acc: 95 },
  krpromien:   { name: 'Kryształowy Promień', type: 'Kryształowy', power: 70, acc: 95 },
  diamdeszcz:  { name: 'Diamentowy Deszcz', type: 'Kryształowy', power: 90, acc: 85 },
  // Owadzie
  ukaszenie:   { name: 'Ukąszenie',         type: 'Owadzi', power: 40, acc: 100 },
  brzeczenie:  { name: 'Brzęczenie',        type: 'Owadzi', power: 55, acc: 95 },
  roj:         { name: 'Rój',               type: 'Owadzi', power: 70, acc: 95 },
  zadlo:       { name: 'Wielkie Żądło',     type: 'Owadzi', power: 90, acc: 85 },
  // Lodowe
  sniezka:     { name: 'Śnieżka',           type: 'Lodowy', power: 40, acc: 100 },
  mroznyodd:   { name: 'Mroźny Oddech',     type: 'Lodowy', power: 55, acc: 95 },
  sople:       { name: 'Sople',             type: 'Lodowy', power: 70, acc: 95 },
  zamiec:      { name: 'Zamieć',            type: 'Lodowy', power: 90, acc: 85 },
  // Cieniste
  cien:        { name: 'Cień',              type: 'Cienisty', power: 40, acc: 100 },
  straszek:    { name: 'Straszek',          type: 'Cienisty', power: 55, acc: 95 },
  mrok:        { name: 'Mroczna Fala',      type: 'Cienisty', power: 70, acc: 95 },
  zacmienie:   { name: 'Zaćmienie',         type: 'Cienisty', power: 90, acc: 85 },
  // Gwiezdne
  gwpyl:       { name: 'Gwiezdny Pył',      type: 'Gwiezdny', power: 40, acc: 100 },
  kometa:      { name: 'Kometa',            type: 'Gwiezdny', power: 55, acc: 95 },
  zorza:       { name: 'Zorza',             type: 'Gwiezdny', power: 70, acc: 95 },
  supernowa:   { name: 'Supernowa',         type: 'Gwiezdny', power: 90, acc: 85 },
};
// Ruchy bez obrażeń: zmieniają statystyki albo leczą.
//  foe/self: { atk, def, spd, acc } – o ile stopni (każdy stopień to ok. +50% albo −33%)
//  heal: jaka część zdrowia wraca
const STATUS_MOVES = {
  warkniecie:   { name: 'Warknięcie',          type: 'Zwykły',      acc: 100, foe: { atk: -1 }, desc: 'Obniża atak rywala.' },
  skupienie:    { name: 'Skupienie',           type: 'Zwykły',      acc: 100, self: { atk: 1, acc: 1 }, desc: 'Podnosi własny atak i celność.' },
  pylek:        { name: 'Pyłek Kwiatowy',      type: 'Roślinny',    acc: 95,  foe: { acc: -1 }, desc: 'Obniża celność rywala.' },
  fotosynteza:  { name: 'Fotosynteza',         type: 'Roślinny',    acc: 100, heal: 0.5, desc: 'Leczy połowę zdrowia.' },
  zadymienie:   { name: 'Zadymienie',          type: 'Ognisty',     acc: 95,  foe: { acc: -1 }, desc: 'Obniża celność rywala.' },
  taniec:       { name: 'Taniec Flamenco',     type: 'Ognisty',     acc: 100, self: { atk: 2 }, desc: 'Mocno podnosi własny atak.' },
  banki:        { name: 'Mydlane Bańki',       type: 'Wodny',       acc: 95,  foe: { spd: -1 }, desc: 'Obniża szybkość rywala.' },
  kapiel:       { name: 'Chłodna Kąpiel',      type: 'Wodny',       acc: 100, heal: 0.5, desc: 'Leczy połowę zdrowia.' },
  piorka:       { name: 'Łaskoczące Piórka',   type: 'Latający',    acc: 100, foe: { def: -1 }, desc: 'Obniża obronę rywala.' },
  zwinnosc:     { name: 'Zwinność',            type: 'Latający',    acc: 100, self: { spd: 2 }, desc: 'Mocno podnosi własną szybkość.' },
  piasek:       { name: 'Piasek w Oczy',       type: 'Kamienny',    acc: 100, foe: { acc: -1 }, desc: 'Obniża celność rywala.' },
  skorupa:      { name: 'Twarda Skorupa',      type: 'Kamienny',    acc: 100, self: { def: 2 }, desc: 'Mocno podnosi własną obronę.' },
  szum:         { name: 'Elektryczny Szum',    type: 'Elektryczny', acc: 95,  foe: { spd: -1 }, desc: 'Obniża szybkość rywala.' },
  ladowanie:    { name: 'Ładowanie',           type: 'Elektryczny', acc: 100, self: { atk: 1, spd: 1 }, desc: 'Podnosi własny atak i szybkość.' },
  oslepienie:   { name: 'Oślepiający Blask',   type: 'Kryształowy', acc: 95,  foe: { acc: -1 }, desc: 'Obniża celność rywala.' },
  tarcza:       { name: 'Kryształowa Tarcza',  type: 'Kryształowy', acc: 100, self: { def: 2 }, desc: 'Mocno podnosi własną obronę.' },
  nitka:        { name: 'Lepka Nitka',         type: 'Owadzi',      acc: 95,  foe: { spd: -2 }, desc: 'Mocno obniża szybkość rywala.' },
  bojowe:       { name: 'Bojowe Brzęczenie',   type: 'Owadzi',      acc: 100, self: { atk: 1, spd: 1 }, desc: 'Podnosi własny atak i szybkość.' },
  szron:        { name: 'Szron',               type: 'Lodowy',      acc: 95,  foe: { spd: -1 }, desc: 'Obniża szybkość rywala.' },
  pancerz:      { name: 'Lodowy Pancerz',      type: 'Lodowy',      acc: 100, self: { def: 2 }, desc: 'Mocno podnosi własną obronę.' },
  straszna:     { name: 'Straszna Mina',       type: 'Cienisty',    acc: 100, foe: { def: -2 }, desc: 'Mocno obniża obronę rywala.' },
  plan:         { name: 'Mroczny Plan',        type: 'Cienisty',    acc: 100, self: { atk: 2 }, desc: 'Mocno podnosi własny atak.' },
  oczka:        { name: 'Słodkie Oczka',       type: 'Gwiezdny',    acc: 100, foe: { atk: -2 }, desc: 'Mocno obniża atak rywala.' },
  zyczenie:     { name: 'Gwiezdne Życzenie',   type: 'Gwiezdny',    acc: 100, heal: 0.5, desc: 'Leczy połowę zdrowia.' },
};
for (const id in STATUS_MOVES) MOVES[id] = Object.assign({ power: 0, status: true }, STATUS_MOVES[id]);
// [ruch na rywala, ruch na siebie] dla każdego żywiołu
const TYPE_STATUS = {
  'Zwykły': ['warkniecie', 'skupienie'], 'Roślinny': ['pylek', 'fotosynteza'], 'Ognisty': ['zadymienie', 'taniec'],
  'Wodny': ['banki', 'kapiel'], 'Latający': ['piorka', 'zwinnosc'], 'Kamienny': ['piasek', 'skorupa'],
  'Elektryczny': ['szum', 'ladowanie'], 'Kryształowy': ['oslepienie', 'tarcza'], 'Owadzi': ['nitka', 'bojowe'],
  'Lodowy': ['szron', 'pancerz'], 'Cienisty': ['straszna', 'plan'], 'Gwiezdny': ['oczka', 'zyczenie'],
};
const STAT_NAMES = { atk: 'atak', def: 'obrona', spd: 'szybkość', acc: 'celność' };
const STAT_SHORT = { atk: 'Atak', def: 'Obr.', spd: 'Szyb.', acc: 'Cel.' };

// ruchy każdego żywiołu, od najsłabszego do najsilniejszego
const TYPE_MOVES = {
  'Zwykły': ['taranek', 'szybkiskok', 'mocnycios', 'wielkiuderz'],
  'Roślinny': ['listek', 'pnacze', 'platki', 'gniewlasu'],
  'Ognisty': ['iskierka', 'zar', 'ogntaniec', 'wybuchslonca'],
  'Wodny': ['babelki', 'fala', 'wodospad', 'przyplyw'],
  'Latający': ['podmuch', 'lotkoszacy', 'wichura', 'huragan'],
  'Kamienny': ['kamyczki', 'glaz', 'kampiesc', 'trzesienie'],
  'Elektryczny': ['iskra', 'piorunek', 'blyskawica', 'burza'],
  'Kryształowy': ['odlamek', 'migotanie', 'krpromien', 'diamdeszcz'],
  'Owadzi': ['ukaszenie', 'brzeczenie', 'roj', 'zadlo'],
  'Lodowy': ['sniezka', 'mroznyodd', 'sople', 'zamiec'],
  'Cienisty': ['cien', 'straszek', 'mrok', 'zacmienie'],
  'Gwiezdny': ['gwpyl', 'kometa', 'zorza', 'supernowa'],
};

// Przedmioty. price – cena w sklepie (w monetach)
const ITEMS = {
  solkula:   { name: 'Solkula',          price: 200,  desc: 'Łapie dzikiego Solka. Najłatwiej, gdy jest zmęczony.', ball: 1 },
  superkula: { name: 'Super Solkula',    price: 600,  desc: 'Lepsza Solkula. Łapie dużo łatwiej!', ball: 1.6, minBadges: 2 },
  hiperkula: { name: 'Hiper Solkula',    price: 1200, desc: 'Bardzo dobra Solkula. Łapie najłatwiej ze sklepowych.', ball: 2.2, minBadges: 5 },
  szybkakula:{ name: 'Szybka Solkula',   price: 1000, desc: 'Świetna, jeśli rzucisz ją od razu, w pierwszej turze walki.', ball: 'szybka', minBadges: 2 },
  nocnakula: { name: 'Nocna Solkula',    price: 1000, desc: 'Świetna w grotach i w krainie nocy (Luna i okolice).', ball: 'nocna', minBadges: 3 },
  sieckula:  { name: 'Morska Solkula',   price: 1000, desc: 'Świetna na Solki wodne i owadzie.', ball: 'morska', minBadges: 3 },
  leczkula:  { name: 'Kwiatowa Solkula', price: 300,  desc: 'Zwykła Solkula, ale złapany Solek od razu jest w pełni sił.', ball: 1, healCaught: true, minBadges: 1 },
  zlotakula: { name: 'Złota Solkula',    price: 0,    desc: 'Legendarna Solkula. Łapie każdego Solka za pierwszym razem!', ball: 'zlota' },
  sok:       { name: 'Sok pomarańczowy', price: 300,  desc: 'Leczy 20 punktów zdrowia.', heal: 20 },
  duzysok:   { name: 'Duży sok',         price: 700,  desc: 'Leczy 60 punktów zdrowia.', heal: 60, minBadges: 2 },
  odzywka:   { name: 'Odżywka',          price: 1000, desc: 'Budzi zmęczonego Solka i daje mu połowę zdrowia.', revive: true, minBadges: 3 },
  // lekarstwa na stany (działają w walce, bo po walce stany i tak mijają)
  odtrutka:  { name: 'Odtrutka',         price: 150,  desc: 'Leczy zatrucie. Używa się jej w walce.', cure: 'poison' },
  masc:      { name: 'Maść Aloesowa',    price: 150,  desc: 'Leczy poparzenie. Używa się jej w walce.', cure: 'burn', minBadges: 1 },
  mieta:     { name: 'Miętowy Cukierek', price: 150,  desc: 'Leczy paraliż. Używa się go w walce.', cure: 'para', minBadges: 1 },
  dzwonek:   { name: 'Dzwoneczek',       price: 150,  desc: 'Budzi śpiącego Solka. Używa się go w walce.', cure: 'sleep', minBadges: 2 },
  herbatka:  { name: 'Ciepła Herbatka',  price: 150,  desc: 'Rozmraża zamrożonego Solka. Używa się jej w walce.', cure: 'freeze', minBadges: 4 },
  miod:      { name: 'Złoty Miód',       price: 450,  desc: 'Leczy każdy stan: zatrucie, oparzenie, paraliż, sen i zamrożenie.', cure: 'all', minBadges: 4 },
  // jagody: zrywa się je z krzaków na mapie (nie ma ich w sklepie)
  malinka:   { name: 'Malinka',          price: 0, berry: '#e0405a', desc: 'Jagoda. Leczy 20 punktów zdrowia.', heal: 20 },
  jezynka:   { name: 'Jeżynka',          price: 0, berry: '#3a2a5a', desc: 'Jagoda. Leczy 50 punktów zdrowia.', heal: 50 },
  borowka:   { name: 'Borówka',          price: 0, berry: '#3a5ad0', desc: 'Jagoda. W walce leczy każdy stan (sen, paraliż...).', cure: 'all' },
  truskawka: { name: 'Truskawka',        price: 0, berry: '#ff3a3a', desc: 'Jagoda na walkę. Podnosi atak Solka.', boost: { atk: 1 } },
  porzeczka: { name: 'Porzeczka',        price: 0, berry: '#c01a3a', desc: 'Jagoda na walkę. Podnosi obronę Solka.', boost: { def: 1 } },
  agrest:    { name: 'Agrest',           price: 0, berry: '#8fd04a', desc: 'Jagoda na walkę. Podnosi szybkość Solka.', boost: { spd: 1 } },
  // przedmioty do noszenia przez Solka (nie zużywają się). boost – żywioł, którego ataki są silniejsze o 20%
  pileczka:  { name: 'Gumowa Piłeczka',  price: 0, hold: true, boostType: 'Zwykły',      desc: 'Do noszenia. Ataki zwykłe są silniejsze o 20%.' },
  listek:    { name: 'Listek Oliwny',    price: 0, hold: true, boostType: 'Roślinny',    desc: 'Do noszenia. Ataki roślinne są silniejsze o 20%.' },
  wegielek:  { name: 'Wieczny Węgielek', price: 0, hold: true, boostType: 'Ognisty',     desc: 'Do noszenia. Ataki ogniste są silniejsze o 20%.' },
  perla:     { name: 'Morska Perła',     price: 0, hold: true, boostType: 'Wodny',       desc: 'Do noszenia. Ataki wodne są silniejsze o 20%.' },
  piorko:    { name: 'Piórko Wiatru',    price: 0, hold: true, boostType: 'Latający',    desc: 'Do noszenia. Ataki latające są silniejsze o 20%.' },
  kamyk:     { name: 'Twardy Kamyk',     price: 0, hold: true, boostType: 'Kamienny',    desc: 'Do noszenia. Ataki kamienne są silniejsze o 20%.' },
  magnes:    { name: 'Magnes',           price: 0, hold: true, boostType: 'Elektryczny', desc: 'Do noszenia. Ataki elektryczne są silniejsze o 20%.' },
  pryzmat:   { name: 'Szklany Pryzmat',  price: 0, hold: true, boostType: 'Kryształowy', desc: 'Do noszenia. Ataki kryształowe są silniejsze o 20%.' },
  kokon:     { name: 'Jedwabny Kokon',   price: 0, hold: true, boostType: 'Owadzi',      desc: 'Do noszenia. Ataki owadzie są silniejsze o 20%.' },
  sopel:     { name: 'Wieczny Sopel',    price: 0, hold: true, boostType: 'Lodowy',      desc: 'Do noszenia. Ataki lodowe są silniejsze o 20%.' },
  wstazka:   { name: 'Czarna Wstążka',   price: 0, hold: true, boostType: 'Cienisty',    desc: 'Do noszenia. Ataki cieniste są silniejsze o 20%.' },
  pyl:       { name: 'Gwiezdny Pył',     price: 0, hold: true, boostType: 'Gwiezdny',    desc: 'Do noszenia. Ataki gwiezdne są silniejsze o 20%.' },
  pas:       { name: 'Pas Wytrwałości',  price: 0, hold: true, desc: 'Do noszenia. Raz na walkę, przy pełnym zdrowiu, Solek przetrwa cios z 1 HP.' },
  koszyk:    { name: 'Koszyk Piknikowy', price: 0, hold: true, desc: 'Do noszenia. Na koniec każdej tury Solek podjada i odzyskuje trochę zdrowia.' },
  muszla:    { name: 'Dzwoniąca Muszla', price: 0, hold: true, desc: 'Do noszenia. Gdy Solek zada cios, odzyskuje odrobinę zdrowia.' },
  okulary:   { name: 'Okulary Mędrca',   price: 0, hold: true, desc: 'Do noszenia. Solek dostaje o połowę więcej doświadczenia.' },
  amulet:    { name: 'Amulet Monet',     price: 0, hold: true, desc: 'Do noszenia. Za wygrane walki z trenerami dostajesz dwa razy więcej monet.' },
  spokoj:    { name: 'Kamień Spokoju',   price: 0, hold: true, desc: 'Do noszenia. Solek nie ewoluuje, dopóki go nosi.' },
  figa:      { name: 'Złota Figa',       price: 0, berry: '#f2b630', desc: 'Rzadki owoc. Solek, który go zje, wskakuje o jeden poziom wyżej!', levelUp: true },
};

// =====================================================================
//  ZWOJE Z ATAKAMI – Solek uczy się z nich ruchu. Zwój się nie zużywa.
//  [klucz, ruch, żywioły, które mogą się nauczyć ('all' = każdy), cena w sklepie (0 = tylko do znalezienia), od ilu odznak w sklepie]
//  Poziom 1: ruchy moc 55 i proste efekty – w sklepach.  Poziom 2: moc 70 – ukryte na trasach i ścieżkach.
//  Poziom 3: moc 90 – bardzo daleko w grze albo jako nagroda od najsilniejszych trenerów.
// =====================================================================
const TM_LIST = [
  ['zw_skupienie',   'skupienie',   'all',                                                     1000, 1],
  ['zw_glaz',        'glaz',        ['Kamienny', 'Zwykły', 'Lodowy', 'Ognisty', 'Owadzi'],     1500, 2],
  ['zw_lot',         'lotkoszacy',  ['Latający', 'Owadzi', 'Zwykły', 'Cienisty', 'Gwiezdny'],  1500, 2],
  ['zw_piorunek',    'piorunek',    ['Elektryczny', 'Zwykły', 'Wodny', 'Latający', 'Kryształowy'], 1500, 3],
  ['zw_mroznyodd',   'mroznyodd',   ['Lodowy', 'Wodny', 'Latający', 'Gwiezdny'],               2000, 4],
  ['zw_fotosynteza', 'fotosynteza', ['Roślinny', 'Owadzi', 'Gwiezdny'],                        0],
  ['zw_tarcza',      'tarcza',      ['Kryształowy', 'Wodny', 'Kamienny', 'Lodowy'],           0],
  ['zw_kampiesc',    'kampiesc',    ['Kamienny', 'Zwykły', 'Lodowy', 'Ognisty', 'Kryształowy'], 0],
  ['zw_wodospad',    'wodospad',    ['Wodny', 'Lodowy', 'Zwykły'],                             0],
  ['zw_ogntaniec',   'ogntaniec',   ['Ognisty', 'Zwykły', 'Gwiezdny'],                         0],
  ['zw_zwinnosc',    'zwinnosc',    ['Latający', 'Elektryczny', 'Owadzi', 'Zwykły'],           0],
  ['zw_blyskawica',  'blyskawica',  ['Elektryczny', 'Zwykły', 'Latający', 'Wodny'],            0],
  ['zw_mrok',        'mrok',        ['Cienisty', 'Zwykły', 'Owadzi', 'Gwiezdny'],              0],
  ['zw_zorza',       'zorza',       ['Gwiezdny', 'Kryształowy', 'Lodowy', 'Cienisty'],         0],
  ['zw_zacmienie',   'zacmienie',   ['Cienisty', 'Gwiezdny'],                                  0],
  ['zw_burza',       'burza',       ['Elektryczny', 'Latający'],                               0],
  ['zw_trzesienie',  'trzesienie',  ['Kamienny', 'Zwykły', 'Ognisty'],                         0],
  ['zw_zamiec',      'zamiec',      ['Lodowy', 'Wodny'],                                       0],
];
TM_LIST.forEach(([k, mv, types, price, minBadges]) => {
  const M = MOVES[mv];
  ITEMS[k] = { name: `Zwój: ${M.name}`, price: price || 0, minBadges: minBadges || 0, tm: mv, tmTypes: types,
    desc: `Uczy ruchu ${M.name} (${M.type}, ${M.status ? M.desc.toLowerCase().replace(/\.$/, '') : 'moc ' + M.power}). Zwój się nie zużywa.` };
});
ITEMS.wedka = { name: 'Wędka', price: 0, keyItem: true, desc: 'Stań przy wodzie, odwróć się do niej i naciśnij Enter, żeby łowić.' };
// przedmioty z zadań na trasach
Object.assign(ITEMS, {
  paczka:    { name: 'Paczka Profesora', price: 0, keyItem: true, desc: 'Paczka od profesor Floresty dla Kartografki Almy z Alcantary.' },
  mapa:      { name: 'Mapa Solarii',     price: 0, keyItem: true, desc: 'Mapa całej krainy od Kartografki Almy. Pokazuje, gdzie jesteś.' },
  list:      { name: 'List do Latarnika', price: 0, keyItem: true, desc: 'List z obserwatorium w Lunie. Trzeba go zanieść Latarnikowi Faro w Port Marisol.' },
  latarenka: { name: 'Latarenka',        price: 0, keyItem: true, desc: 'Prezent od Latarnika Faro. Rozjaśnia ciemne groty.' },
  lampiony:  { name: 'Lampiony Festynu', price: 0, keyItem: true, desc: 'Lampiony ukradzione przez Klub Cienia. Trzeba je oddać do Fiesty.' },
  odlamek:   { name: 'Gwiezdny Odłamek', price: 0, keyItem: true, desc: 'Świecący odłamek gwiazdy. Astronomka z Gwiezdnej Polany zbiera je do teleskopu.' },
});
// za ile sklep odkupi przedmiot (0 = nie da się sprzedać)
function sellPrice(k) {
  const it = ITEMS[k];
  if (!it || it.tm || it.hold || k === 'zlotakula') return 0;
  if (it.price > 0) return Math.floor(it.price / 2);
  if (it.levelUp) return 500;
  if (it.berry) return k === 'jezynka' ? 80 : 40;
  return 0;
}
