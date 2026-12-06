// =====================================================================
//  MAPY NARYSOWANE RĘCZNIE: Miasteczko Naranja, domy, laboratorium, Trasa 1
// =====================================================================
const MAPS = {
  town: {
    name: 'Miasteczko Naranja', edge: 'T', floor: '.', theme: 'gaj',
    rows: [
      'TTTTTTTTTTTTBBBBBBTTTTTTTTTTTT',
      'T.....,.....""""""......,....T',
      'T...........""==""...........T',
      'T..RRRR......S==........RRRR.T',
      'T..RRRR.......==........RRRR.T',
      'T..HDHH.......==........HHDH.T',
      'T...=.........==..........=..T',
      'T...=======================..T',
      'T.,...........==...........,.T',
      'T....TT.......==.......TT....T',
      'T.........==========.........T',
      'T.........======WW==.........T',
      'T.........======WW==.........T',
      'T.........==========.........T',
      'T.,...........==............,T',
      'T.....MMMMMM..==..RRRR.......T',
      'T.....MMMMMM..==..RRRR.......T',
      'T.....LLLDLL..==..HDHH.......T',
      'T........=....==...=.........T',
      'T........===========.........T',
      'T..,,.....FFFFFF........,,...T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    warps: {
      '4,5':   { map: 'home', x: 5, y: 6, dir: 'up' },
      '26,5':  { map: 'leo',  x: 5, y: 6, dir: 'up' },
      '9,17':  { map: 'lab',  x: 6, y: 8, dir: 'up' },
      '19,17': { map: 'rosa', x: 5, y: 6, dir: 'up' },
    },
    texts: { '13,3': ['MIASTECZKO NARANJA', 'Tutaj wszystko pachnie pomarańczami!'] },
    npcs: [],
  },
  home: {
    name: 'Twój dom', edge: 'X', floor: 'o',
    rows: ['XXXXXXXXXXXX', 'XkkkVooopbbX', 'XoooooooobbX', 'XoottooooooX', 'XoottrrooooX', 'XpooorrooooX', 'XoooooooooKX', 'XXXXXEXXXXXX'],
    warps: { '5,7': { map: 'town', x: 4, y: 6, dir: 'down' } },
    texts: { '9,1': ['Twoje łóżko. Pościel w pomarańcze!'], '10,1': ['Twoje łóżko. Pościel w pomarańcze!'] },
    npcs: ['mama'],
  },
  leo: {
    name: 'Dom Leo', edge: 'X', floor: 'o',
    rows: ['XXXXXXXXXXXX', 'XbbooVoookkX', 'XbbooooooooX', 'XooooooottoX', 'XorrrooottoX', 'XorrroooooKX', 'XpoooooooopX', 'XXXXXEXXXXXX'],
    warps: { '5,7': { map: 'town', x: 26, y: 6, dir: 'down' } },
    texts: { '1,1': ['Łóżko Leo. Kompletny bałagan!'], '2,1': ['Łóżko Leo. Kompletny bałagan!'] },
    npcs: ['babcia'],
  },
  rosa: {
    name: 'Dom pani Rosy', edge: 'X', floor: 'o',
    rows: ['XXXXXXXXXXXX', 'XkkkkooopKKX', 'XooooooooooX', 'XoottoorrrrX', 'XoottoorrrrX', 'XpoooooooopX', 'XooooooooooX', 'XXXXXEXXXXXX'],
    warps: { '5,7': { map: 'town', x: 19, y: 18, dir: 'down' } },
    texts: {},
    npcs: ['rosa'],
  },
  lab: {
    name: 'Laboratorium', edge: 'X', floor: 'O',
    rows: ['XXXXXXXXXXXXXX', 'XKKKKQQQQKKKKX', 'XOOOOOOOOOOOOX', 'XOOOOtttOOOOOX', 'XOOOOOOOOOOOOX', 'XpOOOOOOOOOOpX',
           'XOOOOOrrOOOOOX', 'XKOOOOrrOOOOKX', 'XOOOOOOOOOOOOX', 'XXXXXXEXXXXXXX'],
    warps: { '6,9': { map: 'town', x: 9, y: 18, dir: 'down' } },
    texts: {},
    npcs: ['profesor', 'leo'],
  },
  route1: {
    name: 'Trasa 1 – Gaj Oliwny', edge: 'Y', floor: '.', theme: 'gaj',
    rows: [
      'YYYYYYYNNNNNNYYYYYYY',
      'Y......S==.....,...Y',
      'Y""""....==....""""Y',
      'Y""""....==....""""Y',
      'Y""""YY..==..YY""""Y',
      'Y.......====.......Y',
      'Y..YY...==.........Y',
      'Y.......==.........Y',
      'Y"""""""=="""""""""Y',
      'Y"""""""=="""""""""Y',
      'Y.......==.........Y',
      'Y..,....==....YYY..Y',
      'Y.......======.....Y',
      'Y............==....Y',
      'Y....""""""..==....Y',
      'Y....""""""..==..,.Y',
      'Y....""""""..==....Y',
      'Y......========....Y',
      'Y....."""".........Y',
      'Yvvvvvv""vvvvvvvvvvY',
      'Y.....""""."""""...Y',
      'Y..Y...==.."""""...Y',
      'Y......==.."""""...Y',
      'Y......=========...Y',
      'Y............==....Y',
      'Y.YY.........==....Y',
      'Y............==..j.Y',
      'YYYY.........==....Y',
      'Y..."""""....==....Y',
      'Y..."""""....==....Y',
      'Y..."""""....==..,.Y',
      'Y............==....Y',
      'Y.....=========....Y',
      'Y.....==...........Y',
      'Y..YY.==.."""""""""Y',
      'Y.....==.."""""""""Y',
      'Y.....==.."""""""""Y',
      'Y.....=====........Y',
      'Y.........==.......Y',
      'Y,........==......,Y',
      'YYYYYY............YY',
      'YYYYYYYNNNNNNYYYYYYY',
    ],
    warps: {},
    texts: { '7,1': ['TRASA 1 – GAJ OLIWNY', 'Na północ: miasto Alcantara.'] },
    npcs: ['paco', 'lola', 'oliwia'],
    routeIndex: 1,
  },
};
// Gdzie leżą Solkule na stole w laboratorium
const BALLS = { '5,3': 'oliwek', '6,3': 'torus', '7,3': 'pulpi' };
// Krzaki z jagodami na Trasie 1 i w Naranji
MAPS.route1.bushes = [{ x: 17, y: 11, berry: 'malinka', key: 'route1_b0' }, { x: 2, y: 31, berry: 'borowka', key: 'route1_b1' }, { x: 17, y: 26, berry: 'malinka', key: 'route1_b2' }];
MAPS.town.bushes = [{ x: 27, y: 19, berry: 'malinka', key: 'town_b0' }];
for (const id of ['route1', 'town']) for (const bu of MAPS[id].bushes) MAPS[id].rows[bu.y] = MAPS[id].rows[bu.y].slice(0, bu.x) + 'j' + MAPS[id].rows[bu.y].slice(bu.x + 1);
// Przejścia między miasteczkiem a Trasą 1 (otwarte po walce z Leo)
for (let x = 12; x <= 17; x++) {
  MAPS.town.warps[x + ',0'] = { map: 'route1', x: x - 5, y: 40, dir: 'up', need: () => !!state.leoBattle };
  MAPS.route1.warps[(x - 5) + ',41'] = { map: 'town', x, y: 1, dir: 'down' };
}
MAPS.route1.items = [{ x: 18, y: 1, item: 'listek', key: 'route1_i0' }, { x: 3, y: 15, item: 'sok', key: 'route1_i1' }];
