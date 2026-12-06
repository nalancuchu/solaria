// =====================================================================
//  WSZYSTKIE SOLKI (150, razem z ewolucjami)
//  Każda linia to jeden Solek i jego kolejne formy.
//  [id, Nazwa, poziom ewolucji]  – ostatnia forma nie ma poziomu.
//  home – na których trasach można go spotkać, w – jak często
// =====================================================================
const LINES = [
  // --- Startowe ---
  { type: 'Roślinny', hand: 'oliwek', n1: 'drapniecie', t2: 6, prof: 'szybki', starter: true, acc: 'Oliwka',
    base: { hp: 45, atk: 50, def: 48, spd: 55 }, cover: 'Owadzi',
    desc: 'Zielony kotek z listkiem oliwki na ogonie. Uwielbia wygrzewać się na słońcu.',
    stages: [['oliwek', 'Oliwek', 16], ['gajokot', 'Gajokot', 32], ['kotlasu', 'Wielki Kot Lasu']] },
  { type: 'Ognisty', hand: 'torus', n1: 'taranek', t2: 6, prof: 'silny', starter: true, acc: 'Torusia',
    base: { hp: 44, atk: 55, def: 45, spd: 50 }, cover: 'Kamienny',
    desc: 'Mały byczek z różkami, które świecą jak lampiony. Odważny i hałaśliwy.',
    stages: [['torus', 'Toruś', 16], ['torito', 'Torito', 32], ['plomiennybyk', 'Płomienny Byk']] },
  { type: 'Wodny', hand: 'pulpi', n1: 'klepniecie', t2: 6, prof: 'rowny', starter: true, acc: 'Pulpi',
    base: { hp: 48, atk: 47, def: 52, spd: 48 }, cover: 'Lodowy',
    desc: 'Turkusowa ośmiorniczka z falbanką jak sukienka do tańca. Wesoła i psotna.',
    stages: [['pulpi', 'Pulpi', 16], ['falanka', 'Falanka', 32], ['krolowaprzyplywu', 'Królowa Przypływu']] },

  // --- Trzy formy ---
  { type: 'Kamienny', hand: 'kamyczak', n1: 'drapniecie', prof: 'twardy', home: [1, 2], w: 25,
    base: { hp: 45, atk: 48, def: 60, spd: 35 },
    desc: 'Jaszczurka, która udaje kamień w starych murach. Ma mech na grzbiecie.',
    stages: [['kamyczak', 'Kamyczak', 18], ['murozaur', 'Murozaur', 34], ['twierdzozaur', 'Twierdzozaur']] },
  { type: 'Owadzi', tpl: 'owad', v: 0, home: [1, 2, 7], w: 30, cover: 'Latający',
    desc: 'Wesoły owad, który bzyczy piosenki. Zbiera nektar z kwiatów pomarańczy.',
    stages: [['bzyczek', 'Bzyczek', 10], ['bzykacz', 'Bzykacz', 22], ['krolowaroju', 'Królowa Roju']] },
  { type: 'Latający', tpl: 'ptak', v: 1, home: [2, 3], w: 30,
    desc: 'Mały ptaszek, który ćwierka o świcie. Lata szybciej niż wiatr na równinie.',
    stages: [['cwirek', 'Ćwirek', 16], ['cwirlot', 'Ćwirlot', 34], ['wichrolot', 'Wichrolot']] },
  { type: 'Elektryczny', tpl: 'krolik', v: 0, home: [6], w: 20,
    desc: 'Królik, któremu przy biegu iskrzą uszy.',
    stages: [['iskrolik', 'Iskrólik', 20], ['piorunak', 'Piorunak', 36], ['burzokrol', 'Burzokról']] },
  { type: 'Wodny', tpl: 'kulka', v: 0, home: [3, 4], w: 25,
    desc: 'Kropla wody, która lubi skakać po kałużach.',
    stages: [['kropelka', 'Kropelka', 18], ['kaluzak', 'Kałużak', 34], ['fontannis', 'Fontannis']] },
  { type: 'Ognisty', tpl: 'duszek', v: 0, home: [5], w: 20,
    desc: 'Latający lampion z festynu. Świeci ciepłym światłem.',
    stages: [['lampionek', 'Lampionek', 20], ['latarnik', 'Latarnik', 36], ['fajerwerk', 'Fajerwerk']] },
  { type: 'Kryształowy', tpl: 'nietoperz', v: 0, home: [4], w: 25, cover: 'Latający',
    desc: 'Nietoperz z Groty Flamenco. Stuka skrzydłami jak kastanietami.',
    stages: [['kastanietka', 'Kastanietka', 22], ['kastaniet', 'Kastaniet', 38], ['flamencoperz', 'Flamencoperz']] },
  { type: 'Wodny', tpl: 'krab', v: 0, home: [3], w: 20, cover: 'Kamienny',
    desc: 'Krab, który nosi muszlę jak kapelusz.',
    stages: [['muszelek', 'Muszelek', 18], ['szczypek', 'Szczypek', 34], ['krabotwierdza', 'Krabotwierdza']] },
  { type: 'Roślinny', tpl: 'grzyb', v: 0, home: [7], w: 25,
    desc: 'Grzybek z lasu. Kiedy pada deszcz, tańczy ze szczęścia.',
    stages: [['grzybus', 'Grzybuś', 22], ['kapelusznik', 'Kapelusznik', 38], ['borowik', 'Borowik Wielki']] },
  { type: 'Zwykły', tpl: 'pies', v: 0, home: [1, 2], w: 25, cover: 'Kamienny',
    desc: 'Wierny piesek, który zawsze macha ogonem.',
    stages: [['kundelek', 'Kundelek', 16], ['psotnik', 'Psotnik', 32], ['ogar', 'Wierny Ogar']] },
  { type: 'Lodowy', tpl: 'jaszczurka', v: 0, home: [10], w: 20,
    desc: 'Jaszczurka z płatkami śniegu na grzbiecie.',
    stages: [['sniezynek', 'Śnieżynek', 30], ['zamieciak', 'Zamieciak', 44], ['lodowysmok', 'Lodowy Smok']] },
  { type: 'Cienisty', tpl: 'duszek', v: 1, home: [8], w: 25,
    desc: 'Nieśmiały duszek. Chowa się w cieniu drzew.',
    stages: [['cienius', 'Cieniuś', 26], ['mroczek', 'Mroczek', 40], ['ciennocy', 'Cień Nocy']] },
  { type: 'Gwiezdny', tpl: 'gwiazda', v: 0, home: [9], w: 20,
    desc: 'Spadła z nieba podczas nocy spadających gwiazd.',
    stages: [['gwiazdusia', 'Gwiazdusia', 30], ['kometka', 'Kometka', 42], ['konstelacja', 'Konstelacja']] },
  { type: 'Roślinny', tpl: 'waz', v: 0, home: [7], w: 20,
    desc: 'Wąż z pnączy. Owija się wokół gałęzi i śpi.',
    stages: [['pedzik', 'Pędzik', 24], ['pnaczwaz', 'Pnączwąż', 38], ['liananda', 'Liananda']] },
  { type: 'Wodny', tpl: 'zolw', v: 0, home: [3, 4], w: 15,
    desc: 'Żółwik z kolorową skorupą. Zna wszystkie plaże Solarii.',
    stages: [['zolwik', 'Żółwik', 22], ['skorupiak', 'Skorupiak', 38], ['rafowymedrzec', 'Rafowy Mędrzec']] },
  { type: 'Lodowy', tpl: 'mis', v: 0, home: [10, 11], w: 20,
    desc: 'Biały miś, który kocha śnieżne zabawy.',
    stages: [['sniezek', 'Śnieżek', 32], ['mrozis', 'Mroziś', 44], ['polarnygigant', 'Polarny Gigant']] },
  { type: 'Ognisty', tpl: 'pies', v: 1, home: [5, 6], w: 20,
    desc: 'Piesek z ognistym ogonkiem. Grzeje jak kominek.',
    stages: [['zarek', 'Żarek', 22], ['ognik', 'Ognik', 38], ['plomieniogar', 'Płomieniogar']] },
  { type: 'Elektryczny', tpl: 'owad', v: 1, home: [6, 7], w: 25,
    desc: 'Świeci nocą jak mała latarka.',
    stages: [['swietlik', 'Świetlik', 18], ['iskrowik', 'Iskrowik', 34], ['blyskoroj', 'Błyskorój']] },
  { type: 'Kryształowy', tpl: 'kulka', v: 1, home: [4, 5], w: 20,
    desc: 'Błyszczy we wszystkich kolorach tęczy.',
    stages: [['krysztalek', 'Kryształek', 24], ['geodka', 'Geodka', 40], ['ametystor', 'Ametystor']] },
  { type: 'Cienisty', tpl: 'nietoperz', v: 1, home: [8, 9], w: 20,
    desc: 'Budzi się o zmierzchu i nuci kołysanki.',
    stages: [['mrokoperz', 'Mrokoperz', 28], ['zmierzchun', 'Zmierzchun', 42], ['nocnylowca', 'Nocny Łowca']] },
  { type: 'Gwiezdny', tpl: 'krolik', v: 1, home: [9], w: 20,
    desc: 'Królik, który skacze aż do księżyca.',
    stages: [['ksiezyk', 'Księżyk', 28], ['lunarek', 'Lunarek', 42], ['selenis', 'Selenis']] },
  { type: 'Kamienny', tpl: 'zolw', v: 1, home: [2, 11], w: 20,
    desc: 'Żółw z kamienną skorupą. Bardzo cierpliwy.',
    stages: [['glazik', 'Głazik', 20], ['skalnik', 'Skalnik', 36], ['gorazolw', 'Góra Żółw']] },
  { type: 'Wodny', tpl: 'ryba', v: 0, home: [], w: 30,   // tylko na wędkę
    desc: 'Rybka, która wyskakuje wysoko nad fale.',
    stages: [['pluskacz', 'Pluskacz', 20], ['bystrzyk', 'Bystrzyk', 34], ['morskigrot', 'Morski Grot']] },
  { type: 'Ognisty', tpl: 'ptak', v: 0, home: [5], w: 20, cover: 'Latający',
    desc: 'Ptaszek o piórach ciepłych jak żar.',
    stages: [['zarptaszek', 'Żarptaszek', 22], ['plomyk', 'Płomyk', 38], ['slonecznyptak', 'Słoneczny Ptak']] },
  { type: 'Lodowy', tpl: 'ryba', v: 1, home: [], w: 20,   // tylko na wędkę
    desc: 'Pływa pod lodem i mruga srebrnymi łuskami.',
    stages: [['lodorybka', 'Lodorybka', 32], ['mroznik', 'Mroźnik', 44], ['goralodowa', 'Góra Lodowa']] },

  // --- Dwie formy ---
  { type: 'Roślinny', hand: 'pomaranczka', n1: 'dziobniecie', home: [1], w: 35, cover: 'Latający',
    base: { hp: 40, atk: 42, def: 40, spd: 60 },
    desc: 'Okrągły ptaszek z listkiem na głowie. Mieszka w gajach i pachnie pomarańczą.',
    stages: [['pomaranczka', 'Pomarańczka', 18], ['cytrusowiec', 'Cytrusowiec']] },
  { type: 'Zwykły', hand: 'sjestus', n1: 'taranek', home: [1, 2], w: 30,
    base: { hp: 55, atk: 45, def: 45, spd: 30 },
    desc: 'Śpiący jeżyk. Budzi się tylko na walkę i na podwieczorek.',
    stages: [['sjestus', 'Sjestuś', 20], ['drzemkojez', 'Drzemkojeż']] },
  { type: 'Latający', tpl: 'owad', v: 2, home: [2, 3], w: 20, cover: 'Owadzi',
    desc: 'Ważka ze skrzydłami jak łopaty wiatraka.',
    stages: [['wiatrakon', 'Wiatrakon', 26], ['mlynarz', 'Młynarz']] },
  { type: 'Elektryczny', tpl: 'kulka', v: 2, home: [6], w: 25,
    desc: 'Kulka pełna prądu. Lepiej jej nie przytulać!',
    stages: [['bzzulka', 'Bzzulka', 28], ['pradulka', 'Prądulka']] },
  { type: 'Cienisty', tpl: 'kot', v: 0, home: [8], w: 25,
    desc: 'Czarny kotek, który widzi w ciemności.',
    stages: [['mruczek', 'Mruczek', 30], ['czarnymruk', 'Czarny Mruk']] },
  { type: 'Kamienny', tpl: 'krab', v: 1, home: [4], w: 20,
    desc: 'Krab z kamiennymi szczypcami. Kopie tunele w grotach.',
    stages: [['kamykrab', 'Kamykrab', 26], ['glazokrab', 'Głazokrab']] },
  { type: 'Zwykły', tpl: 'krolik', v: 2, home: [1, 2], w: 30, pattern: 'laty',
    desc: 'Króliczek w łaty. Potrafi skakać przez płoty.',
    stages: [['kicek', 'Kicek', 18], ['skoczek', 'Skoczek']] },
  { type: 'Elektryczny', tpl: 'waz', v: 1, home: [6], w: 20,
    desc: 'Wąż, który bzyczy jak kabel pod napięciem.',
    stages: [['kabelek', 'Kabelek', 30], ['wysokienapiecie', 'Wysokie Napięcie']] },
  { type: 'Wodny', tpl: 'pies', v: 2, home: [3, 4], w: 20,
    desc: 'Wydra, która pływa na plecach i trzyma muszelkę.',
    stages: [['wydrzyk', 'Wydrzyk', 24], ['wydrzak', 'Wydrzak']] },
  { type: 'Lodowy', tpl: 'ptak', v: 0, home: [10], w: 25,
    desc: 'Pingwinek, który ślizga się po lodzie na brzuszku.',
    stages: [['pingwinek', 'Pingwinek', 34], ['cesarzlodu', 'Cesarz Lodu']] },
  { type: 'Kryształowy', tpl: 'ryba', v: 0, home: [], w: 20,   // tylko na wędkę
    desc: 'Szklana rybka z podziemnych jezior.',
    stages: [['szkliwka', 'Szkliwka', 26], ['pryzmatka', 'Pryzmatka']] },
  { type: 'Owadzi', tpl: 'grzyb', v: 1, home: [7], w: 20,
    desc: 'Mieszka pod grzybem i uwielbia wilgotny mech.',
    stages: [['plesniak', 'Pleśniak', 28], ['grzybolaz', 'Grzybołaz']] },
  { type: 'Gwiezdny', tpl: 'grzyb', v: 2, home: [9], w: 20,
    desc: 'Grzybek, który świeci w nocy jak gwiazda.',
    stages: [['blasik', 'Blasik', 32], ['gwiazdogrzyb', 'Gwiazdogrzyb']] },
  { type: 'Ognisty', tpl: 'zolw', v: 2, home: [5], w: 15, cover: 'Kamienny',
    desc: 'Żółw z małym wulkanem na skorupie.',
    stages: [['wulkanik', 'Wulkanik', 28], ['wulkanzolw', 'Wulkanżółw']] },
  { type: 'Cienisty', tpl: 'waz', v: 2, home: [8], w: 20,
    desc: 'Wąż z dymu. Znika, kiedy zapalisz światło.',
    stages: [['smuzek', 'Smużek', 30], ['cieniowaz', 'Cieniowąż']] },
  { type: 'Latający', tpl: 'nietoperz', v: 2, home: [2, 3], w: 20,
    desc: 'Nietoperz, który lubi wisieć na wiatrakach.',
    stages: [['gackis', 'Gackiś', 22], ['wielkigacek', 'Wielki Gacek']] },
  { type: 'Kamienny', tpl: 'mis', v: 2, home: [11], w: 20,
    desc: 'Miś z górskich skał. Śpi w jaskini całą zimę.',
    stages: [['skalnis', 'Skalniś', 38], ['gorskimis', 'Górski Miś']] },
  { type: 'Elektryczny', tpl: 'pies', v: 0, home: [6], w: 20,
    desc: 'Piesek, któremu sierść staje dęba od prądu.',
    stages: [['iskropies', 'Iskropies', 30], ['gromopies', 'Gromopies']] },
  { type: 'Owadzi', tpl: 'krab', v: 2, home: [7], w: 25, cover: 'Kamienny',
    desc: 'Chrząszcz z twardym pancerzem.',
    stages: [['chrzaszczyk', 'Chrząszczyk', 26], ['pancernik', 'Pancernik']] },
  { type: 'Gwiezdny', tpl: 'kot', v: 1, home: [9], w: 15,
    desc: 'Kotek z gwiazdkami na futerku. Mruczy melodie z kosmosu.',
    stages: [['gwiazdokotek', 'Gwiazdokotek', 34], ['kosmokot', 'Kosmokot']] },
  { type: 'Roślinny', tpl: 'kulka', v: 1, home: [7, 2], w: 20, pattern: 'kropki',
    desc: 'Kulka mchu. Kiedy się turla, rosną na niej kwiatki.',
    stages: [['mchowik', 'Mchowik', 24], ['omszak', 'Omszak']] },
  { type: 'Lodowy', tpl: 'krolik', v: 2, home: [10], w: 20,
    desc: 'Królik ze szronem na uszach.',
    stages: [['szronek', 'Szronek', 34], ['szroniak', 'Szroniak']] },
  { type: 'Ognisty', tpl: 'nietoperz', v: 2, home: [5, 6], w: 15,
    desc: 'Nietoperz, który grzeje skrzydła przy ognisku.',
    stages: [['zarzyk', 'Żarzyk', 28], ['wulkanoperz', 'Wulkanoperz']] },
  { type: 'Wodny', tpl: 'ptak', v: 2, home: [3], w: 25, cover: 'Latający',
    desc: 'Mewa z portu. Zawsze wie, gdzie są ryby.',
    stages: [['mewka', 'Mewka', 22], ['morskiwedrowiec', 'Morski Wędrowiec']] },
  { type: 'Zwykły', tpl: 'mis', v: 1, home: [2, 5], w: 20,
    desc: 'Mięciutki miś. Przytula wszystkich na powitanie.',
    stages: [['pluszak', 'Pluszak', 24], ['wielkipluszak', 'Wielki Pluszak']] },
  { type: 'Kryształowy', tpl: 'gwiazda', v: 2, home: [4, 9], w: 15,
    desc: 'Gwiazdka z kwarcu. Odbija światło jak lusterko.',
    stages: [['kwarcyk', 'Kwarcyk', 30], ['kwarcolot', 'Kwarcolot']] },
  { type: 'Cienisty', tpl: 'krab', v: 0, home: [8], w: 15,
    desc: 'Krab, który chowa się pod kamieniami i robi psikusy.',
    stages: [['skrytek', 'Skrytek', 30], ['skrytokrab', 'Skrytokrab']] },
  { type: 'Owadzi', tpl: 'nietoperz', v: 0, home: [7, 8], w: 20,
    desc: 'Ćma, która tańczy wokół latarni.',
    stages: [['cmisia', 'Ćmisia', 22], ['wielkacma', 'Wielka Ćma']] },

  // --- Pojedyncze i legendarne ---
  { type: 'Roślinny', tpl: 'grzyb', v: 2, pattern: 'kropki', home: [5], w: 5, single: true,
    desc: 'Kłujący, ale bardzo przyjazny kaktusik.', stages: [['kaktusik', 'Kaktusik']] },
  { type: 'Kryształowy', tpl: 'duszek', v: 2, home: [4], w: 5, single: true, decor: ['gwiazdki'],
    desc: 'Dzwoni cichutko, kiedy ktoś się uśmiecha.', stages: [['dzwoneczek', 'Dzwoneczek']] },
  { type: 'Kamienny', tpl: 'mis', v: 0, home: [11], w: 5, single: true, decor: ['rogi'],
    desc: 'Pilnuje górskich ścieżek od tysiąca lat.', stages: [['kamiennystraznik', 'Kamienny Strażnik']] },
  { type: 'Lodowy', tpl: 'gwiazda', v: 1, home: [10], w: 5, single: true, decor: ['sniezynki'],
    desc: 'Tańczy na płatkach śniegu.', stages: [['lodowawrozka', 'Lodowa Wróżka']] },
  { type: 'Kryształowy', tpl: 'kulka', v: 0, home: [6], w: 5, single: true, pattern: 'laty',
    desc: 'Ułożona z kolorowych płytek jak mozaika.', stages: [['mozaiczka', 'Mozaiczka']] },
  { type: 'Cienisty', tpl: 'nietoperz', v: 0, home: [8], w: 5, single: true, aura: true,
    desc: 'Powtarza ostatnie słowo, które usłyszy... słyszy... szy...', stages: [['echo', 'Echo']] },
  { type: 'Ognisty', hand: 'torus', shade: 0.25, home: [5], w: 3, single: true, decor: ['korona'],
    desc: 'Byk o złotej sierści. Podobno przynosi szczęście.', stages: [['zlotybyk', 'Złoty Byk']] },
  { type: 'Latający', tpl: 'ptak', v: 0, legend: true, decor: ['korona', 'gwiazdki'], aura: true,
    desc: 'Legendarny ptak wiatru. Gdy rozłoży skrzydła, kręcą się wszystkie wiatraki Solarii.', stages: [['mistral', 'Mistral']] },
  { type: 'Cienisty', tpl: 'duszek', v: 2, legend: true, decor: ['korona', 'gwiazdki'], aura: true,
    desc: 'Legendarny duch księżyca. Strzeże snów wszystkich dzieci.', stages: [['lunaria', 'Lunaria']] },
  { type: 'Gwiezdny', tpl: 'gwiazda', gold: true, legend: true, decor: ['korona'], aura: true,
    desc: 'Duch Wielkiego Słońca Solarii. Mówią, że to on zapala każdy poranek.', stages: [['solarion', 'Solarion']] },
];

const PROFILES = {
  szybki: [0.22, 0.26, 0.20, 0.32], silny: [0.25, 0.33, 0.22, 0.20], twardy: [0.27, 0.22, 0.33, 0.18],
  rowny: [0.25, 0.25, 0.25, 0.25], zdrowy: [0.34, 0.24, 0.24, 0.18],
};
const TPL_PROFILE = { kot: 'szybki', ptak: 'szybki', ryba: 'rowny', jaszczurka: 'twardy', kulka: 'zdrowy',
  owad: 'silny', pies: 'silny', krolik: 'szybki', waz: 'silny', grzyb: 'twardy', zolw: 'twardy',
  nietoperz: 'szybki', krab: 'twardy', mis: 'zdrowy', duszek: 'rowny', gwiazda: 'rowny' };
const TPL_N1 = { kot: 'drapniecie', krolik: 'drapniecie', ptak: 'dziobniecie', nietoperz: 'dziobniecie' };
const STAGE_DECOR = { 'Ognisty': 'plomien', 'Roślinny': 'lisc', 'Wodny': 'krople', 'Elektryczny': 'iskry',
  'Lodowy': 'sniezynki', 'Gwiezdny': 'gwiazdki', 'Kryształowy': 'gwiazdki', 'Kamienny': 'kolce',
  'Owadzi': 'ogon', 'Latający': 'kolce', 'Cienisty': 'rogi', 'Zwykły': 'ogon' };

const CREATURES = {};
const DEX = [];   // kolejność w Albumie
LINES.forEach((L, li) => {
  const n = L.stages.length;
  const totals = L.legend ? [430] : L.single ? [320] : n === 3 ? [200, 290, 390] : [215, 330];
  const expBase = L.legend ? [250] : L.single ? [140] : n === 3 ? [55, 120, 190] : [60, 150];
  const rate = L.legend ? [0.25] : L.single ? [0.7] : n === 3 ? [1, 0.6, 0.4] : [1, 0.55];
  const prof = PROFILES[L.prof || TPL_PROFILE[L.tpl] || 'rowny'];
  const T = TYPE_MOVES[L.type];
  const n1 = L.n1 || TPL_N1[L.tpl] || 'taranek';
  let learn;
  if (L.type === 'Zwykły') learn = { 1: [n1], 5: ['turlik'], 12: ['szybkiskok'], 26: ['mocnycios'], 40: ['wielkiuderz'] };
  else learn = { 1: [n1, T[0]], [L.t2 || 10]: [T[1]], 20: ['szybkiskok'], 28: [T[2]], 36: ['mocnycios'], 44: [T[3]] };
  const ST = TYPE_STATUS[L.type];
  (learn[3] = learn[3] || []).push(ST[0]);
  (learn[L.type === 'Zwykły' ? 16 : 13] = learn[L.type === 'Zwykły' ? 16 : 13] || []).push(ST[1]);
  if (L.type !== 'Zwykły') (learn[32] = learn[32] || []).push(ST[1]);   // przypomina sobie go później
  if (L.cover) (learn[24] = learn[24] || []).push(TYPE_MOVES[L.cover][1]);
  L.stages.forEach(([id, name, evoLevel], si) => {
    const stage = si + 1;
    const total = totals[si];
    const base = (si === 0 && L.base) ? L.base : {
      hp: Math.round(total * prof[0]), atk: Math.round(total * prof[1]),
      def: Math.round(total * prof[2]), spd: Math.round(total * prof[3]) };
    const decor = [...(L.decor || [])];
    if (stage >= 2) decor.push(STAGE_DECOR[L.type]);
    if (stage >= 3) decor.push(li % 2 ? 'korona' : 'rogi');
    // Wygląd z pierwszej wersji gry: rysunki 16×16
    const art = L.hand
      ? { hand: L.hand, shade: L.shade || (stage === 2 ? -0.12 : stage === 3 ? -0.25 : 0), decor }
      : { tpl: L.tpl, v: L.v || 0, pattern: stage >= 2 ? (L.pattern || 'kropki') : L.pattern, decor, gold: L.gold };
    art.aura = L.aura || stage === 3;
    const sp = {
      id, name, acc: si === 0 && L.acc ? L.acc : name, type: L.type, typeColor: TYPE_COLORS[L.type],
      stage, lineIndex: li, legend: !!L.legend, starter: !!L.starter,
      desc: si === 0 ? L.desc : `${L.desc} To silniejsza forma Solka ${L.stages[si - 1][1]}.`,
      base, learn, art, baseExp: expBase[si], rate: rate[si],
      evo: evoLevel ? { to: L.stages[si + 1][0], level: evoLevel } : null,
      size: L.legend ? 120 : L.single ? 104 : [84, 100, 116][si],
    };
    sp.grid = buildGrid(sp);
    sp.img = gridCanvas(sp.grid);
    sp.shadow = gridCanvas(sp.grid, true);
    CREATURES[id] = sp;
    DEX.push(id);
  });
});

// Statystyki rosną razem z poziomem
const xpFor = level => Math.floor(level * level * level * 0.8);
function statsOf(m) {
  const b = CREATURES[m.id].base, L = m.level;
  return { maxHp: Math.floor(b.hp * 2 * L / 100) + L + 10,
           atk: Math.floor(b.atk * 2 * L / 100) + 5,
           def: Math.floor(b.def * 2 * L / 100) + 5,
           spd: Math.floor(b.spd * 2 * L / 100) + 5 };
}
function movesOf(m) {
  const learn = CREATURES[m.id].learn;
  const levels = Object.keys(learn).map(Number).sort((a, b) => a - b);
  if (!m.moves) {   // ruchy liczone z poziomu (dzikie Solki, trenerzy i Solki, których nikt nie uczył)
    const out = [];
    levels.forEach(l => {
      if (l <= m.level) learn[l].forEach(mv => { const i = out.indexOf(mv); if (i >= 0) out.splice(i, 1); out.push(mv); });
    });
    if (m.tm && MOVES[m.tm]) return [...out.filter(x => x !== m.tm).slice(-3), m.tm];   // stary zapis: ruch ze zwoju
    return out.slice(-4);
  }
  // własny zestaw ruchów: po awansie nowy ruch dopisuje się tylko na wolne miejsce (wybranych ruchów nic nie wypycha)
  if ((m.movesLv || 0) < m.level) {
    levels.forEach(l => { if (l > (m.movesLv || 0) && l <= m.level) learn[l].forEach(mv => {
      if (!m.moves.includes(mv) && m.moves.length < 4) m.moves.push(mv); }); });
    m.movesLv = m.level;
  }
  return m.moves.filter(x => MOVES[x]);
}
// zamienia ruchy liczone z poziomu na własny zestaw, który można zmieniać
function ownMoves(m) {
  if (!m.moves) { m.moves = movesOf(m); m.movesLv = m.level; if (m.tm) { m.tmKnown = [m.tm]; delete m.tm; } }
  m.moves = m.moves.filter(x => MOVES[x]);
  return m.moves;
}
// wszystkie ruchy, które Solek już kiedyś znał lub mógł poznać (do przypomnienia)
function repertoire(m) {
  const learn = CREATURES[m.id].learn, out = [];
  Object.keys(learn).map(Number).sort((a, b) => a - b).forEach(l => { if (l <= m.level) learn[l].forEach(mv => { if (!out.includes(mv)) out.push(mv); }); });
  (m.tmKnown || []).forEach(mv => { if (!out.includes(mv)) out.push(mv); });
  const now = movesOf(m);
  return out.filter(mv => MOVES[mv] && !now.includes(mv));
}
// uczy ruchu; gdy Solek zna już 4, pyta, który zapomnieć. done(tekst) dostaje wynik.
function learnMove(m, mv, done) {
  const c = CREATURES[m.id], moves = ownMoves(m), name = MOVES[mv].name;
  if (moves.includes(mv)) return done(`${c.name} już zna ruch ${name}.`);
  if (moves.length < 4) { moves.push(mv); save(); return done(`${c.name} uczy się: ${name}!`); }
  openDialog([`${c.name} chce nauczyć się ruchu ${name}, ale zna już 4 ruchy.`, 'Który ruch ma zapomnieć?'], {
    choice: [...moves.map(x => MOVES[x].name), `Żaden (nie ucz się)`],
    onChoice: i => {
      if (i >= moves.length) return done(`${c.name} nie uczy się ruchu ${name}.`);
      const old = MOVES[moves[i]].name; moves[i] = mv; save();
      done(`${c.name} zapomina: ${old}... i uczy się: ${name}!`);
    } });
}
// czy Solek może nauczyć się ruchu ze zwoju
// ruchy z tego poziomu, których Solek z własnym zestawem nie zmieścił
function missedMoves(m) {
  if (!m.moves) return [];
  const now = movesOf(m);
  return (CREATURES[m.id].learn[m.level] || []).filter(x => !now.includes(x));
}
function canLearnTM(m, k) {
  const it = ITEMS[k], c = CREATURES[m.id], L = LINES[c.lineIndex];
  return it.tmTypes === 'all' || it.tmTypes.includes(c.type) || (!!L.cover && it.tmTypes.includes(L.cover));
}
function teachTM(m, k, done) {
  const it = ITEMS[k], c = CREATURES[m.id], mv = MOVES[it.tm];
  if (!canLearnTM(m, k)) return done(`${c.name} nie potrafi nauczyć się ruchu ${mv.name}.`);
  if (movesOf(m).includes(it.tm)) return done(`${c.name} już zna ruch ${mv.name}.`);
  ownMoves(m);
  learnMove(m, it.tm, txt => { if (m.moves.includes(it.tm)) { m.tmKnown = m.tmKnown || []; if (!m.tmKnown.includes(it.tm)) m.tmKnown.push(it.tm); save(); } done(txt); });
}
function makeMon(id, level) { const m = { id, level, xp: xpFor(level), hp: 0 }; m.hp = statsOf(m).maxHp; return m; }
// Ewolucja: zwraca gatunek, w który Solek powinien się zmienić (albo null)
function evolutionOf(m) {
  const e = CREATURES[m.id].evo;
  if (m.held === 'spokoj') return null;   // Kamień Spokoju wstrzymuje ewolucję
  return e && m.level >= e.level ? e.to : null;
}
// Kolejne formy linii startowej (dla Leo)
function lineStage(firstId, stage) {
  let id = firstId;
  for (let i = 1; i < stage && CREATURES[id].evo; i++) id = CREATURES[id].evo.to;
  return id;
}
