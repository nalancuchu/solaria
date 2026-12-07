// =====================================================================
//  ŚWIAT: postacie, 12 miast, 11 tras, Areny, Klub Cienia, Wielki Turniej
// =====================================================================
const NPCS = {};
const NPC_PALS = [
  { h: '#2b1a10', s: '#e8b48a', e: '#222', r: '#3aa35b', b: '#2d6a4f', k: '#333' },
  { h: '#6b3a1f', s: '#f2c29b', e: '#222', r: '#e07a3a', b: '#5a4a8a', k: '#333' },
  { h: '#1b1b1b', s: '#c98d64', e: '#222', r: '#d94a6a', b: '#333', k: '#5a3216' },
  { h: '#e0a030', s: '#f2c29b', e: '#222', r: '#3a7bd0', b: '#2a4f8a', k: '#333' },
  { h: '#c4c4c4', s: '#f0c09a', e: '#222', r: '#8e5bd0', b: '#5b3a8e', k: '#333' },
  { h: '#8a3a1a', s: '#d9a27a', e: '#222', r: '#f2c230', b: '#7a5230', k: '#333' },
  { h: '#3a2a5a', s: '#f2c29b', e: '#222', r: '#2fae9a', b: '#1f5a50', k: '#333' },
  { h: '#5a3a22', s: '#b07a52', e: '#222', r: '#ffffff', b: '#3a3a4a', k: '#222' },
];
const SHADOW_PAL = { h: '#222', s: '#e8c0a0', e: '#e8453a', r: '#2a2238', b: '#3a3050', k: '#111' };
function addNpc(id, def) {
  const h = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  NPCS[id] = Object.assign({ id, dir: 'down', long: h % 2 === 0, pal: NPC_PALS[h % NPC_PALS.length] }, def);
  return id;
}
const leoName = () => 'Leo';
const rivalAt = stage => lineStage(state.rival || 'torus', stage);

// --- Postacie z Miasteczka Naranja i Trasy 1 ---
addNpc('mama', { x: 3, y: 2, name: 'Mama', long: true,
  pal: { h: '#2b1a10', s: '#e8b48a', e: '#222', r: '#3aa35b', b: '#2d6a4f', k: '#333' },
  talk: () => state.starter
    ? { lines: [`Och, jak się cieszę, że wpadłaś! ${CREATURES[state.team[0].id].name} wygląda świetnie.`,
                 'Odpocznijcie chwilkę...', 'Twoje Solki są wypoczęte i pełne sił!'], opts: { onEnd: healTeam } }
    : ['Dzień dobry, kochanie! Wyspałaś się?', 'Profesor Floresta czeka na Ciebie w laboratorium.',
       'To ten budynek z niebieskim dachem na dole miasteczka.'] });
addNpc('babcia', { x: 8, y: 5, dir: 'left', name: 'Babcia Leo', long: true,
  pal: { h: '#c4c4c4', s: '#f0c09a', e: '#222', r: '#d08a3a', b: '#7a5230', k: '#333' },
  talk: () => state.leoBattle
    ? ['Leo ciągle opowiada o Waszych walkach!', 'Mówi, że kiedyś zostanie Mistrzem Solarii.']
    : ['Leo wybiegł do laboratorium z samego rana.', 'Zawsze musi być pierwszy! Nawet śniadania nie zjadł...'] });
addNpc('rosa', { x: 8, y: 2, name: 'Pani Rosa', long: true,
  pal: { h: '#eeeeee', s: '#f2c29b', e: '#222', r: '#8e5bd0', b: '#5b3a8e', k: '#333' },
  talk: () => {
    if (!state.cake) { state.cake = true; state.bag.sok++; save();
      return ['Witaj, słoneczko! Upiekłam ciasto pomarańczowe.', 'Weź kawałek na drogę! I sok, na wszelki wypadek.',
              'Dostajesz kawałek ciasta i sok pomarańczowy!']; }
    return ['Smakowało ciasto? Zajrzyj jeszcze kiedyś!'];
  } });
addNpc('profesor', { x: 6, y: 2, name: 'Profesor Floresta', long: true,
  pal: { h: '#d8d8d8', s: '#f2c29b', e: '#222', r: '#ffffff', b: '#6a7f99', k: '#333' },
  talk: () => {
    if (state.starter) {
      const seen = Object.keys(state.seen || {}).length, caught = Object.keys(state.caught || {}).length;
      const lines = [`Twój Album: widziane Solki – ${seen}, złapane – ${caught}. W Solarii żyje ich aż 150!`];
      if (state.box.length) lines.push(`Opiekuję się też Solkami ze skrzynki: ${state.box.length}. Możesz je zabrać w każdym Domu Uzdrowiciela.`);
      if (state.flags.champion) lines.push('Mam niesamowite wieści! W Starym Sadzie, w Kanionie Echa i na Plaży Muszelek widziano dzikie Oliwki, Torusie i Pulpi.',
        'Są bardzo rzadkie i nieśmiałe. Pulpi podobno bierze tylko na wędkę.');
      else lines.push(state.badges.length >= 8 ? 'Masz wszystkie odznaki! Ruszaj na Szczyt Cumbre, na Wielki Turniej!'
        : `Masz już ${state.badges.length} z 8 odznak. Powodzenia w następnej Arenie!`);
      return lines;
    }
    if (!state.metProf) { state.metProf = true; save();
      return ['Witaj! Jestem profesor Floresta.', 'W Solarii żyją niezwykłe stworki. Nazywamy je Solkami.',
              'Na stole leżą trzy Solkule. W każdej śpi młody Solek.', 'Wybierz jednego. To będzie Twój pierwszy przyjaciel!']; }
    return ['Podejdź do stołu i obejrzyj Solkule. Nie spiesz się!'];
  } });
addNpc('leo', { x: 10, y: 4, dir: 'left', name: 'Leo', long: false,
  pal: { h: '#1b1b1b', s: '#d9a27a', e: '#222', r: '#2f7fd8', b: '#444444', k: '#c0392b' },
  hideIf: () => state.badges.length > 0,
  talk: () => {
    if (!state.starter) return ['Hej! Ja byłem tu pierwszy!', 'Ale wybieraj Ty. Ja wezmę tego, który wygra z Twoim, hehe.'];
    if (!state.leoBattle) return leoChallenge();
    const lines = state.leoBattle === 'win'
      ? ['Ech, przegrałem... Ale następnym razem na pewno wygram!']
      : ['Hehe, tym razem ja wygrałem! Ale Twój Solek był bardzo dzielny.'];
    lines.push('Walczymy jeszcze raz?');
    return { lines, opts: { choice: ['Tak, walczymy!', 'Nie teraz'], onChoice: i => { if (i === 0) startLeoBattle(); } } };
  } });
addNpc('paco', { x: 12, y: 6, dir: 'left', name: 'Ogrodnik Paco', long: false,
  pal: { h: '#5a3a22', s: '#d9a27a', e: '#222', r: '#6a8f3a', b: '#7a5230', k: '#333' },
  trainer: { team: [['pomaranczka', 3]], reward: { sok: 1 },
    challenge: ['Hej! Ten gaj to mój ogród!', 'Zobaczmy, czy Twój Solek jest silny jak stare drzewo oliwne!'],
    lose: ['Ojej, moje oliwki! Wygrałaś uczciwie.', 'Weź sok pomarańczowy. Leczy Solki w czasie walki!'],
    after: ['Dbaj o drzewa, dobrze?', 'W wysokiej trawie mieszkają dzikie Solki.'] } });
addNpc('lola', { x: 16, y: 27, dir: 'left', name: 'Dziewczynka Lola', long: true,
  pal: { h: '#e0a030', s: '#f2c29b', e: '#222', r: '#ff6b8b', b: '#8e5bd0', k: '#333' },
  trainer: { team: [['sjestus', 3], ['kamyczak', 4]], reward: { solkula: 2 },
    challenge: ['Mój Sjestuś właśnie się obudził!', 'Walczymy? Walczymy!'],
    lose: ['Ooo, jesteś naprawdę dobra!', 'Masz, weź 2 Solkule. Złap sobie nowego przyjaciela!'],
    after: ['Sjestuś znowu zasnął...', 'Wiesz, że Kamyczaki są twarde, ale boją się roślin i wody?'] } });
addNpc('oliwia', { x: 4, y: 31, dir: 'right', name: 'Babcia Oliwia', long: true,
  pal: { h: '#e8e8e8', s: '#f0c09a', e: '#222', r: '#3a7bd0', b: '#2a4f8a', k: '#333' },
  talk: () => ({ lines: ['Och, zmęczone Solki? Usiądźcie przy mnie pod drzewem.', 'Mam tu oliwki i chłodną wodę...',
    'Twoje Solki są wypoczęte i pełne sił!'], opts: { onEnd: healTeam } }) });

// --- Pierwsza walka z Leo ---
function leoChallenge() {
  return { lines: ['Hej, zaczekaj!', 'Skoro mamy już Solki... sprawdźmy, który jest silniejszy!'], opts: { onEnd: startLeoBattle } };
}
function startLeoBattle() {
  const foe = makeMon(state.rival, Math.max(4, state.team[0].level - 1));
  enterBattle({ trainer: 'Leo', foes: [foe], noWhiteout: true, onEnd: win => {
    state.leoBattle = win ? 'win' : 'lose';
    healTeam();
    NPCS.leo.dir = OPPOSITE[P.dir];
    openDialog(win ? ['Ech... przegrałem!', 'Ale wiesz co? Było super. Idę trenować!']
                   : ['Hura, wygrałem!', 'Nie martw się, Twój Solek dał z siebie wszystko. Spróbujemy jeszcze raz?'],
      { name: 'Leo', onEnd: () => {
        const lines = ['Profesor Floresta leczy Wasze Solki.', 'Wszystkie Solki są znowu pełne sił!'];
        if (!state.gotBag) {
          state.gotBag = true; state.bag.solkula += 5; state.bag.sok += 3; state.bag.paczka = 1; save();
          lines.push('Profesor Floresta daje Ci 5 Solkul i 3 soki pomarańczowe!',
                     'Profesor: I jeszcze jedna prośba. Zanieś tę paczkę Kartografce Almie w Alcantarze.', 'Dostajesz: Paczka dla Almy!',
                     'Teraz możesz łapać dzikie Solki na Trasie 1, na północ od miasteczka!',
                     'W każdym mieście znajdziesz Dom Uzdrowiciela i sklep. Powodzenia!');
        }
        openDialog(lines);
      } });
  } });
}

// =====================================================================
//  PLAN ŚWIATA
// =====================================================================
const CITIES = [
  null, null,   // 0 – nieużywane, 1 – Naranja (narysowana ręcznie)
  { name: 'Alcantara', theme: 'gaj', tagline: 'miasto starych murów',
    gym: { type: 'Kamienny', leader: 'Mistrz Roko', badge: 'Odznaka Kamienia',
      team: [['kamyczak', 9], ['glazik', 11]],
      trainers: [['Górnik Pablo', [['kamyczak', 7], ['kamykrab', 8]]], ['Górniczka Marta', [['glazik', 9]]]],
      hello: ['Witaj w Arenie Kamiennej!', 'Moje Solki są twarde jak mury Alcantary. Spróbujesz je skruszyć?'],
      lost: ['Niesamowite! Skruszyłaś moją obronę.', 'Zasłużyłaś na Odznakę Kamienia!'] },
    people: [['Mistrz Roko kocha kamienne Solki. Roślinne i wodne ruchy są na nie super skuteczne!'],
             ['Za miastem, na Trasie 2, kręcą się stare wiatraki.']],
    houses: [['Mój dziadek budował te mury!', 'Mówił, że w kamieniach mieszkają Kamyczaki.'],
             ['W sklepie kupisz Solkule i soki. Przydadzą się!'],
             ['Kiedy Solek zdobędzie odpowiedni poziom, ewoluuje w silniejszą formę!']] },
  { name: 'Molinos', theme: 'wiatraki', tagline: 'miasto wiatraków',
    gym: { type: 'Latający', leader: 'Mistrzyni Brisa', badge: 'Odznaka Wiatru',
      team: [['cwirek', 15], ['gackis', 15], ['wiatrakon', 17]],
      trainers: [['Pilotka Alba', [['cwirek', 13], ['gackis', 13]]], ['Młynarz Hugo', [['wiatrakon', 14]]]],
      hello: ['Czujesz ten wiatr? To moje Solki!', 'Złap mnie, jeśli potrafisz!'],
      lost: ['Wow! Złapałaś wiatr w żagle.', 'Oto Odznaka Wiatru!'] },
    people: [['Latające Solki boją się prądu i kamieni.'], ['Port Marisol jest za złotymi wydmami.']],
    houses: [['Wiatraki mielą mąkę na najlepszy chleb w Solarii.'], ['Mój Ćwirek budzi mnie co rano. Za wcześnie!'],
             ['Podobno legendarny ptak Mistral kręci wszystkimi wiatrakami naraz...']] },
  { name: 'Port Marisol', theme: 'plaza', tagline: 'port nad błękitnym morzem',
    gym: { type: 'Wodny', leader: 'Mistrzyni Marina', badge: 'Odznaka Fali',
      team: [['mewka', 19], ['muszelek', 20], ['kropelka', 21]],
      trainers: [['Rybak Diego', [['pluskacz', 17], ['pluskacz', 17]]], ['Pływaczka Noa', [['wydrzyk', 18], ['zolwik', 18]]]],
      hello: ['Ahoj! Moje Solki pływają jak delfiny.', 'Zobaczmy, czy utrzymasz się na fali!'],
      lost: ['Cała naprzód! Wygrałaś!', 'Weź Odznakę Fali. Należy Ci się!'] },
    people: [['Wodne Solki nie lubią roślin i prądu.'], ['Na wschód od portu jest Grota Flamenco. Pełno tam kryształów!']],
    houses: [['Mój tata jest rybakiem. Łowi tylko dla zabawy i wypuszcza ryby!'], ['Morskie powietrze jest takie zdrowe!'],
             ['Widziałam Mewkę, która ukradła kanapkę! Psotnica.']] },
  { name: 'Cristalia', theme: 'grota', tagline: 'miasto w kryształowej grocie',
    gym: { type: 'Kryształowy', leader: 'Mistrz Cristóbal', badge: 'Odznaka Kryształu',
      team: [['krysztalek', 22], ['kastanietka', 23], ['szkliwka', 24]],
      trainers: [['Górnik Iker', [['kamykrab', 20], ['krysztalek', 21]]], ['Badaczka Vera', [['szkliwka', 21], ['kastanietka', 21]]]],
      hello: ['Kryształy błyszczą, a moje Solki razem z nimi!', 'Pokaż, co potrafisz!'],
      lost: ['Twoje Solki świecą jaśniej niż moje kryształy.', 'Oto Odznaka Kryształu!'] },
    people: [['Kryształowe Solki boją się ognia.'], ['Za miastem zaczyna się Kaktusowy Szlak. Uważaj na kolce!']],
    houses: [['Mieszkamy w grocie, ale jest tu bardzo przytulnie!'], ['Kastanietki stukają całą noc. Trzeba się przyzwyczaić.'],
             ['Mój Kryształek zmienia kolor, kiedy jest szczęśliwy.']] },
  { name: 'Fiesta', theme: 'fiesta', tagline: 'miasto wiecznego festynu',
    gym: { type: 'Ognisty', leader: 'Mistrz Ignacio', badge: 'Odznaka Płomienia',
      team: [['zarptaszek', 27], ['zarek', 28], ['wulkanik', 28], ['lampionek', 30]],
      trainers: [['Tancerka Carmen', [['lampionek', 26], ['zarzyk', 26]]], ['Żongler Rafa', [['zarek', 27]]]],
      hello: ['Ole! Witaj na pokazie ognia!', 'Moje Solki tańczą w płomieniach!'],
      lost: ['Brawo, brawo! Co za występ!', 'Weź Odznakę Płomienia!'] },
    people: [['Ogniste Solki boją się wody i kamieni.'], ['Wieczorem na placu są tańce i lampiony!']],
    houses: [['Tańczę flamenco od trzeciego roku życia!'], ['Na festynie można wygrać pluszowego Solka!'],
             ['Klub Cienia chce zgasić Wielkie Słońce. Co za okropny pomysł!']] },
  { name: 'Azulejo', theme: 'azulejo', tagline: 'miasto niebieskich kafelków',
    gym: { type: 'Elektryczny', leader: 'Mistrzyni Chispa', badge: 'Odznaka Iskry',
      team: [['swietlik', 31], ['bzzulka', 32], ['iskropies', 32], ['iskrolik', 34]],
      trainers: [['Elektryk Javier', [['kabelek', 30], ['bzzulka', 30]]], ['Wynalazczyni Inés', [['swietlik', 31], ['iskrolik', 31]]]],
      hello: ['Bzzzt! Witaj w mojej Arenie!', 'Uwaga, będzie iskrzyć!'],
      lost: ['Ale masz energię! Zupełnie jak piorun.', 'Oto Odznaka Iskry!'] },
    people: [['Elektryczne Solki boją się roślin i kamieni.'], ['Każdy kafelek w tym mieście malowano ręcznie!']],
    houses: [['Mój dziadek wynalazł lampę na Świetliki.'], ['Za miastem rośnie wielki Zielony Las.'],
             ['Kiedy Bzzulka się cieszy, gasną wszystkie światła w domu!']] },
  { name: 'Bosque', theme: 'las', tagline: 'osada w Zielonym Lesie',
    people: [['Klub Cienia kręci się po lesie... Uważaj!'], ['Owadzie Solki uwielbiają ten las.']],
    houses: [['Mieszkam na drzewie! No, prawie.'], ['Leśne Solki boją się ognia.'],
             ['Strażniczka lasu pilnuje drogi na zachód.']] },
  { name: 'Luna', theme: 'noc', tagline: 'miasto wiecznej nocy i gwiazd',
    gym: { type: 'Gwiezdny', leader: 'Mistrzyni Estela', badge: 'Odznaka Gwiazdy',
      team: [['gwiazdusia', 39], ['ksiezyk', 40], ['gwiazdokotek', 40], ['blasik', 42]],
      trainers: [['Astronom Bruno', [['blasik', 38], ['kwarcyk', 38]]], ['Astronomka Lucía', [['gwiazdusia', 39]]]],
      hello: ['Gwiazdy powiedziały mi, że przyjdziesz.', 'Zobaczmy, czy masz szczęśliwą gwiazdę!'],
      lost: ['Świecisz jaśniej niż wszystkie gwiazdy!', 'Oto Odznaka Gwiazdy!', 'Wiesz... nasze noce są coraz krótsze. Gwiazdy widać tylko przez chwilę.',
             'Podobno to dlatego, że Lunaria zasnęła. Jej kołysanka trzymała noc w miejscu.'] },
    people: [['Gwiezdne Solki boją się owadów.'], ['W Luna zawsze jest noc. Za to jakie gwiazdy!']],
    houses: [['Patrzę w gwiazdy przez teleskop co noc.'], ['Podobno legendarna Lunaria strzeże snów dzieci.'],
             ['Na północy jest Castillo. Klub Cienia ma tam swój zamek!']] },
  { name: 'Castillo', theme: 'zamek', tagline: 'miasto pod Zamkiem Cienia',
    people: [['Klub Cienia zajął stary zamek! Ktoś musi ich powstrzymać.'], ['Cieniste Solki boją się kryształów i gwiazd.']],
    houses: [['Od kiedy Klub Cienia jest w zamku, słońce świeci słabiej...'], ['Jak ktoś pokona Szefową Sombrę, wszystko wróci do normy!'],
             ['Za miastem zaczyna się śnieżna przełęcz. Ubierz się ciepło!']] },
  { name: 'Nevada', theme: 'snieg', tagline: 'miasto wiecznego śniegu',
    gym: { type: 'Lodowy', leader: 'Mistrz Nevado', badge: 'Odznaka Lodu',
      team: [['lodorybka', 46], ['sniezek', 47], ['pingwinek', 48], ['szronek', 48], ['sniezynek', 50]],
      trainers: [['Narciarz Mateo', [['szronek', 45], ['pingwinek', 45]]], ['Łyżwiarka Sofía', [['lodorybka', 46], ['sniezek', 46]]]],
      hello: ['Brrr! Witaj w Arenie Lodowej.', 'Moje Solki zamrożą Twoje w sekundę!'],
      lost: ['Roztopiłaś mój lód... i moje serce!', 'Oto ostatnia, ósma odznaka: Odznaka Lodu!'] },
    people: [['Lodowe Solki boją się ognia i kamieni.'], ['Na Szczycie Cumbre odbywa się Wielki Turniej Solarii!']],
    houses: [['Gorąca czekolada najlepiej smakuje w Nevadzie!'], ['Mój Pingwinek ślizga się po całym domu.'],
             ['Żeby wejść na Wielki Turniej, potrzebujesz wszystkich 8 odznak.']] },
  { name: 'Cumbre', theme: 'snieg', tagline: 'szczyt, na którym świeci Wielkie Słońce',
    people: [['Tu, na szczycie, odbywa się Wielki Turniej Solarii.'], ['Czterech Mistrzów i Mistrzyni Solarii czeka na najlepszych!']],
    houses: [['Słyszałaś? Podobno ktoś z Naranji idzie na Turniej!'], ['Przed Turniejem warto odwiedzić Dom Uzdrowiciela i sklep.'],
             ['Kiedy ktoś zostaje Mistrzem, Wielkie Słońce świeci najjaśniej!']] },
];

// --- Trasy między miastami: łańcuchy odcinków (od miasta "from" do "to", w stronę "dir") ---
// homes: z których dawnych tras biorą się dzikie Solki (pole home w 12-creatures.js)
const ROUTE_SPECS = {
  trasa2: { no: 2, name: 'Trasa 2 – Równina Wiatraków', theme: 'wiatraki', lv: [6, 10], homes: [2], t: 5,
    sec: ['start', 'trawa', 'aleja', 'wiatr', 'zakret', 'postoj', 'murki', 'polana'],
    items: ['solkula', 'sok', 'odtrutka', 'pileczka', 'solkula', 'mieta'], berries: ['malinka', 'borowka', 'agrest'], npcs: ['cwirek_zgubiony'] },
  trasa3: { no: 3, name: 'Trasa 3 – Złote Wydmy', theme: 'plaza', lv: [10, 13], homes: [3], t: 4,
    sec: ['start', 'wydmy', 'trawa', 'staw', 'aleja', 'wydmy'],
    items: ['sok', 'mieta', 'solkula', 'spokoj', 'superkula'], berries: ['agrest', 'malinka'],
    fish: [['pluskacz', 55], ['kropelka', 30], ['muszelek', 15]] },
  trasa4: { no: 4, name: 'Trasa 4 – Słone Klify', theme: 'plaza', lv: [12, 15], t: 4,
    wild: [['mewka', 30], ['muszelek', 25], ['kropelka', 20], ['cwirek', 15], ['zolwik', 10]],
    sec: ['start', 'postoj', 'murki', 'staw', 'aleja', 'murki'],
    items: ['masc', 'sok', 'superkula', 'duzysok', 'perla'], berries: ['borowka', 'porzeczka'], npcs: ['leo2', 'listonosz'],
    fish: [['pluskacz', 45], ['muszelek', 30], ['kropelka', 20], ['mewka', 5]] },
  grota_a: { no: 41, name: 'Grota Flamenco', theme: 'grota', lv: [15, 17], homes: [4], t: 2, dark: true,
    sec: ['start', 'zakret', 'staw', 'glazy', 'trawa'],
    items: ['superkula', 'masc', 'duzysok', 'muszla'], fish: [['szkliwka', 50], ['pluskacz', 35], ['kropelka', 15]] },
  grota_b: { no: 42, name: 'Grota Flamenco – głębia', theme: 'grota', lv: [16, 19], homes: [4], t: 3, dark: true,
    sec: ['start', 'aleja', 'murki', 'trawa', 'zakret'],
    items: ['zw_zwinnosc', 'duzysok', 'superkula', 'dzwonek'] },
  trasa5: { no: 5, name: 'Trasa 5 – Kaktusowy Szlak', theme: 'fiesta', lv: [19, 23], homes: [5], t: 4,
    sec: ['start', 'trawa', 'aleja', 'postoj', 'zakret', 'wydmy', 'polana'],
    items: ['odzywka', 'superkula', 'dzwonek', 'amulet', 'duzysok', 'sok'], berries: ['jezynka', 'truskawka', 'figa'], npcs: ['cien_r5a', 'cien_r5b'] },
  trasa6: { no: 6, name: 'Trasa 6 – Czerwony Wąwóz', theme: 'fiesta', lv: [21, 25], homes: [5, 6], t: 4,
    sec: ['start', 'murki', 'dom', 'aleja', 'murki', 'zakret'],
    items: ['superkula', 'herbatka', 'duzysok', 'odzywka'], berries: ['jezynka', 'figa', 'truskawka'],
    rest: { name: 'Gospoda „Pod Kaktusem”', host: 'Gospodyni Paloma', pet: 'kaktusik',
      pal: { h: '#3a2a1a', s: '#d9a27a', e: '#222', r: '#e07a3a', b: '#7a5230', k: '#333' },
      lines: ['Witaj w gospodzie „Pod Kaktusem”! Długa droga przez wąwóz, co?', 'Usiądź, napij się lemoniady. Twoje Solki też odpoczną.', 'Twoje Solki są wypoczęte i pełne sił!'] } },
  trasa7: { no: 7, name: 'Trasa 7 – Błękitne Wzgórza', theme: 'azulejo', lv: [25, 29], homes: [6], t: 7,
    sec: ['start', 'aleja', 'trawa', 'most', 'postoj', 'murki', 'polana'],
    items: ['duzysok', 'zw_blyskawica', 'herbatka', 'superkula', 'odzywka'], berries: ['jezynka', 'figa'], npcs: ['most_nagroda', 'werbownik'],
    fish: [['pluskacz', 50], ['kropelka', 35], ['zolwik', 15]] },
  trasa8: { no: 8, name: 'Trasa 8 – Skraj Lasu', theme: 'las', lv: [28, 31], homes: [7], t: 3,
    sec: ['start', 'trawa', 'postoj', 'aleja', 'polana'],
    items: ['odzywka', 'duzysok', 'superkula', 'miod'], berries: ['borowka', 'truskawka', 'agrest'], npcs: ['strazniczka'] },
  las: { no: 81, name: 'Zielony Las', lv: [30, 34], homes: [7], forest: true, npcs: [['leo_las', 11, 21, 'up']] },
  trasa9: { no: 9, name: 'Trasa 9 – Mglisty Wąwóz', theme: 'noc', lv: [32, 36], homes: [8], t: 5, mist: true,
    sec: ['start', 'aleja', 'zakret', 'murki', 'trawa', 'polana'],
    items: ['superkula', 'zw_mrok', 'duzysok', 'wstazka', 'odzywka'], berries: ['jezynka', 'porzeczka'] },
  trasa10: { no: 10, name: 'Trasa 10 – Gwiezdna Polana', theme: 'noc', lv: [35, 38], homes: [9], t: 4,
    sec: ['start', 'polana', 'postoj', 'trawa', 'staw', 'aleja'],
    items: ['odlamek', 'odzywka', 'odlamek', 'superkula', 'odlamek'], berries: ['malinka', 'figa', 'jezynka'], npcs: ['nico', 'astronomka'],
    fish: [['pluskacz', 40], ['szkliwka', 35], ['zolwik', 25]] },
  trasa11: { no: 11, name: 'Trasa 11 – Zamkowy Gościniec', theme: 'zamek', lv: [36, 40], homes: [9, 8], t: 4,
    sec: ['start', 'aleja', 'murki', 'zakret', 'postoj'],
    items: ['hiperkula', 'odzywka', 'duzysok', 'wstazka'], berries: ['figa', 'jezynka'], npcs: ['posterunek'] },
  trasa12: { no: 12, name: 'Trasa 12 – Śnieżna Przełęcz', theme: 'snieg', lv: [39, 43], homes: [10], t: 5,
    sec: ['start', 'trawa', 'lod', 'postoj', 'aleja', 'murki', 'polana'],
    items: ['duzysok', 'herbatka', 'odzywka', 'hiperkula', 'sopel'], berries: ['jezynka', 'borowka'], npcs: ['ratownik', 'narciarz'] },
  trasa13: { no: 13, name: 'Trasa 13 – Droga na Szczyt', theme: 'snieg', lv: [43, 47], homes: [11], t: 5,
    sec: ['start', 'aleja', 'trawa', 'murki', 'polana', 'postoj'],
    items: ['hiperkula', 'odzywka', 'duzysok', 'zlotakula'], berries: ['truskawka', 'figa'], npcs: ['straznik_bramy'] },
  jaskinia: { no: 14, name: 'Jaskinia Szczytu', theme: 'grota', lv: [45, 49], homes: [11, 10], t: 6,
    sec: ['start', 'glazy', 'aleja', 'glazy2', 'zakret', 'murki', 'polana', 'trawa'],
    items: ['hiperkula', 'odzywka', 'duzysok', 'kamyk', 'odzywka', 'hiperkula'] },
};
const CHAINS = [
  { from: 2, to: 3, dir: 'E', parts: ['trasa2'] },
  { from: 3, to: 4, dir: 'S', parts: ['trasa3', 'trasa4'] },
  { from: 4, to: 5, dir: 'E', parts: ['grota_a', 'grota_b'] },
  { from: 5, to: 6, dir: 'N', parts: ['trasa5', 'trasa6'] },
  { from: 6, to: 7, dir: 'N', parts: ['trasa7'] },
  { from: 7, to: 8, dir: 'W', parts: ['trasa8', 'las'] },
  { from: 8, to: 9, dir: 'W', parts: ['trasa9'] },
  { from: 9, to: 10, dir: 'N', parts: ['trasa10', 'trasa11'],
    locks: { 2: { need: () => !!(state.flags.haslo || state.beaten.sombra),
      locked: ['Członek Klubu Cienia: Stój! Tu jest posterunek Klubu Cienia.', 'Bez hasła nikt nie wejdzie do Castillo!'],
      unlock: { flag: 'posterunek', lines: ['Członek Klubu Cienia: Stój! Hasło?', 'Mówisz: „Kołysanka Lunarii”.', 'Członek Klubu Cienia: ...Zgadza się. Przechodź!'] } } } },
  { from: 10, to: 11, dir: 'E', parts: ['trasa12'] },
  { from: 11, to: 12, dir: 'N', parts: ['trasa13', 'jaskinia'],
    locks: { 1: { need: () => state.badges.length >= 8,
      locked: () => ['Strażnik Bramy Odznak: Do Jaskini Szczytu wchodzą tylko trenerzy z 8 odznakami!', `Masz ich: ${state.badges.length}.`] } } },
];
const TRAINER_CLASSES = [
  ['Wędrowiec', ['Idę przez całą Solarię! A Ty?', 'Sprawdźmy nasze Solki!'], ['Ale masz silne Solki!']],
  ['Dziewczynka', ['Moje Solki są najsłodsze!', 'I najsilniejsze!'], ['Ojej... Ale i tak są najsłodsze.']],
  ['Chłopiec', ['Hej! Widziałem Cię!', 'Teraz musisz ze mną walczyć!'], ['Ech, następnym razem wygram!']],
  ['Malarka', ['Namaluję Twój portret... po walce!'], ['Twoje Solki są piękne jak obraz.']],
  ['Muzyk', ['Zagram Ci piosenkę zwycięstwa!'], ['Ta piosenka była chyba dla Ciebie...']],
  ['Biegaczka', ['Jestem najszybsza na tej trasie!'], ['Byłaś szybsza ode mnie!']],
  ['Kucharz', ['Moja paella jest najlepsza, a moje Solki jeszcze lepsze!'], ['Przypaliło mi się... Wygrałaś!']],
  ['Turystka', ['Robię zdjęcia Solkom! Pozujesz do walki?'], ['Mam świetne zdjęcie Twojej wygranej!']],
];
const FIRST_NAMES = ['Pablo', 'Lucía', 'Diego', 'Carmen', 'Mateo', 'Sofía', 'Javier', 'Elena', 'Hugo', 'Marta',
  'Álvaro', 'Paula', 'Nico', 'Inés', 'Rafa', 'Alba', 'Iker', 'Vera', 'Bruno', 'Noa', 'Pepe', 'Lola', 'Dani', 'Clara',
  'Marco', 'Julia', 'Toni', 'Irene', 'Sergio', 'Ana', 'Raúl', 'Nuria'];

// --- generator liczb losowych z ziarnem (ta sama mapa za każdym razem) ---
function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Solek na danym poziomie (np. trener z Kropelką na poziomie 20 ma już Kałużaka)
function speciesAtLevel(id, level) {
  let s = id;
  while (CREATURES[s].evo && level >= CREATURES[s].evo.level + 2) s = CREATURES[s].evo.to;
  return s;
}
function trainerMon(id, level) { return makeMon(speciesAtLevel(id, level), level); }
// Dzikie Solki na trasie
function routePool(S) {
  return S.wild ? S.wild.map(([id, w]) => [id, S.lv[0], S.lv[1], w]) : S.homes.flatMap(h => wildTable(h, S.lv));
}
function wildTable(r, lv) {
  const out = [];
  LINES.forEach(L => {
    if (!L.home || !L.home.includes(r)) return;
    out.push([L.stages[0][0], lv[0], lv[1], L.w || 20]);
  });
  return out;
}

// =====================================================================
//  WNĘTRZA BUDYNKÓW
// =====================================================================
function interior(id, def) { MAPS[id] = Object.assign({ edge: 'X', floor: 'o', texts: {}, npcs: [], warps: {} }, def); return MAPS[id]; }
// Solek stojący na mapie obok właściciela (pet: rysowany mniejszy)
function petNpc(id, species, x, y, dir, sound, extra) {
  return addNpc(id, Object.assign({ x, y, dir: dir || 'down', name: CREATURES[species].name, creature: species, pet: true,
    talk: () => [`${CREATURES[species].name}: ${sound || 'Mi-mi!'}`, `${CREATURES[species].name} wygląda na bardzo zadowolonego.`] }, extra || {}));
}
// rozmówcy w Domach Uzdrowiciela: [imię, Solek, linie]
const HEAL_VISITORS = {
  2: ['Trenerka Marta', 'kicek', ['Mój Kicek ciągle skacze po stołach!', 'W Domu Uzdrowiciela zawsze jest miło. I pachnie herbatą.']],
  3: ['Pilot Ramiro', 'cwirek', ['Latam balonem nad wiatrakami. Ćwirek leci zawsze obok mnie!', 'Latające Solki nie lubią prądu i kamieni.']],
  4: ['Rybak Tomás', 'kropelka', ['Wędkarz Pablo daje wędki tylko miłym trenerom. Tobie na pewno da!', 'Moja Kropelka złowiła kiedyś większą rybę niż ja.']],
  5: ['Górniczka Inés', 'krysztalek', ['W Grocie Flamenco świecą kryształy. Mój Kryształek wypatrzył tam ukryty zwój!', 'Kryształowe Solki są twarde, ale nie lubią wody.']],
  6: ['Tancerka Carmen', 'zarek', ['Na festynie Żarek tańczy flamenco. No, prawie.', 'Ogniste Solki nie lubią wody i kamieni.']],
  7: ['Malarz Diego', 'iskrolik', ['Maluję kafelki. Iskrólik czasem kopnie mnie prądem, kiedy się nudzi.', 'Na północy jest wielka ściana lodu. Podobno pilnuje jej Mistrz z Nevady.']],
  8: ['Leśniczy Bruno', 'grzybus', ['Las jest spokojny, odkąd Klub Cienia odszedł... albo zaraz odejdzie.', 'Grzybuś uwielbia deszcz.']],
  9: ['Astronomka Vera', 'ksiezyk', ['Księżyk śpi w dzień i gapi się w gwiazdy w nocy. Ale noce są takie krótkie...', 'Podobno Lunaria śpi gdzieś na północy.']],
  10: ['Rycerz Álvaro', 'mruczek', ['Mój Mruczek był kiedyś w Klubie Cienia. Teraz woli spać na moich kolanach.', 'Cieniste Solki boją się kryształów i gwiazd.']],
  11: ['Narciarka Nieves', 'pingwinek', ['Pingwinek zjeżdża po śniegu na brzuszku! Szybciej niż ja na nartach.', 'Za miastem jest Lodowa Przełęcz i grota pełna lodu.']],
  12: ['Stary Mistrz Pedro', 'skalnis', ['Ja też kiedyś walczyłem na Wielkim Turnieju. Dawno temu...', 'Najważniejsze, żeby kochać swoje Solki. Reszta przyjdzie sama.']],
};
// 5 wymian w całej grze: chcą zwykłego Solka, dają rzadszego
const TRADES = {
  2:  { name: 'Chłopiec Tito',  want: 'kicek',     give: 'wydrzyk',    why: 'Wydrzyk lubi wodę, a ja boję się pływać. Kicek pasuje do mnie lepiej!' },
  4:  { name: 'Marynarka Ola',  want: 'mewka',     give: 'iskrolik',   why: 'Na statku Iskrólik ciągle psuje kompas! Mewka byłaby idealna.' },
  6:  { name: 'Kucharz Paco',   want: 'pluszak',   give: 'mruczek',    why: 'Mruczek śpi cały dzień. Potrzebuję kogoś do przytulania w nocy!' },
  9:  { name: 'Pani Selene',    want: 'mrokoperz', give: 'kaktusik',   why: 'Kaktusik tęskni za słońcem, a w Lunie go mało. Mrokoperz będzie tu szczęśliwy.' },
  11: { name: 'Pan Frost',      want: 'sniezek',   give: 'dzwoneczek', why: 'Dzwoneczek dzwoni całą noc, a ja chcę spać! Śnieżek jest cichutki.' },
};
function tradeTalk(npcId, T) {
  const W = CREATURES[T.want].name, G = CREATURES[T.give].name, flag = 'wymiana_' + npcId;
  if (state.flags[flag]) return [`Mój ${W} jest wspaniały! Dziękuję za wymianę.`, 'Dbaj o niego, dobrze?'];
  return { lines: [`Cześć! Szukam Solka ${W}.`, T.why, `Dam Ci za niego mojego ${G}. Wymienisz się?`],
    opts: { choice: ['Tak, wymieniam!', 'Nie, dziękuję'], onChoice: i => {
      if (i !== 0) return openDialog(['Szkoda. Gdybyś zmieniła zdanie, będę tutaj.'], { name: T.name });
      const idx = state.team.findIndex(m => m.id === T.want);
      if (idx < 0) return openDialog([`Nie masz w drużynie Solka ${W}. Złap go i wróć!`, 'Albo zabierz go ze Skrzynki Solków.'], { name: T.name });
      const old = state.team[idx];
      if (old.held) state.bag[old.held]++;
      const mon = makeMon(T.give, old.level);
      state.team[idx] = mon; state.seen[T.give] = true; state.caught[T.give] = true; state.flags[flag] = true; save();
      openDialog([`Wymieniasz ${W} na ${G}!`, `${G} wesoło wskakuje do Twojej drużyny.`, CREATURES[T.give].desc || ''].filter(Boolean),
        { creature: T.give });
    } } };
}
function makeHeal(id, cityName, exitTo, ci) {
  const nurse = addNpc(id + '_nurse', { x: 7, y: 2, name: 'Pielęgniarka Sola', long: true,
    pal: { h: '#ff8fb1', s: '#f2c29b', e: '#222', r: '#ffffff', b: '#ff8fb1', k: '#333' },
    talk: () => ({ lines: ['Witaj w Domu Uzdrowiciela!', 'Zajmę się Twoimi Solkami. Połóż ich Solkule na maszynie...'],
      opts: { onEnd: () => startHealAnim(() => {
        healTeam(); state.respawn = { map: id, x: 7, y: 5, dir: 'up' }; save();
        openDialog(['Gotowe! Twoje Solki są w pełni sił.', 'Zapraszamy ponownie!'], { name: 'Pielęgniarka Sola' });
      }) } }) });
  const npcs = [nurse];
  // gość z Solkiem przy stoliku po lewej
  const V = HEAL_VISITORS[ci];
  if (V) {
    npcs.push(addNpc(id + '_gosc', { x: 2, y: 7, dir: 'right', name: V[0], talk: () => V[2] }));
    npcs.push(petNpc(id + '_gosc_pet', V[1], 3, 7, 'left'));
  }
  // Pani Zapominajka (tylko w Alcantarze)
  if (ci === 2) npcs.push(addNpc('zapominajka', { x: 12, y: 4, dir: 'down', name: 'Pani Zapominajka', long: true,
    pal: { h: '#d8d8e8', s: '#f0c09a', e: '#222', r: '#8e5bd0', b: '#5b3a8e', k: '#333' },
    talk: () => ({ lines: ['Witaj, kochanie! Jestem Zapominajka. Pomagam Solkom porządkować ruchy.',
      'Mogę sprawić, że Solek zapomni ruch. Albo przypomnę mu taki, który kiedyś znał lub mógł poznać. Za darmo!', 'Co robimy?'],
      opts: { choice: ['Zapomnieć ruch', 'Przypomnieć ruch', 'Nic, dziękuję'],
        onChoice: i => { if (i === 0) openZapominajka('forget'); if (i === 1) openZapominajka('remind'); } } }) }));
  // wymiana po prawej (tylko w 5 miastach)
  const T = TRADES[ci];
  if (T) {
    const tid = id + '_wymiana';
    npcs.push(addNpc(tid, { x: 13, y: 7, dir: 'left', name: T.name, talk: () => tradeTalk(tid, T) }));
    npcs.push(petNpc(tid + '_pet1', T.give, 12, 7, 'right', 'Chętnie poznam nową trenerkę!', { hideIf: () => !!state.flags['wymiana_' + tid] }));
    npcs.push(petNpc(tid + '_pet2', T.want, 12, 7, 'right', 'Tu mi dobrze!', { showIf: () => !!state.flags['wymiana_' + tid] }));
  }
  // lada zamyka całą szerokość sali; do pielęgniarki podchodzi się po różowym dywaniku (7,4)
  interior(id, { name: `Dom Uzdrowiciela – ${cityName}`, floor: 'O', floorColor: ['#fbe9ec', '#f3d9de'],
    rows: ['XXXXXXXXXXXXXXXX',
           'XKKOOOOOOOOOOKKX',
           'XOOOOOOOOOOOOOOX',
           'XkkkkkkkqkkkkkkX',
           'XOOOOOOmOOOOOOQX',
           'XOOOOOOOOOOOOOOX',
           'XpOttOOOOOOttOpX',
           'XOOOOOOrrOOOOOOX',
           'XOOOOOOrrOOOOOOX',
           'XpOOOOOrrOOOOOpX',
           'XXXXXXXEXXXXXXXX'],
    warps: { '7,10': exitTo }, npcs, boxAt: '14,4', wallMap: '0,4',
    texts: { '14,4': ['Skrzynka Solków. Tu możesz zamieniać Solki z drużyny na te z przechowalni.'],
             '0,4': { lines: ['Na ścianie wisi wielka Mapa Solarii.'], opts: { onEnd: () => openWorldMap('world') } } } });
}
function makeShop(id, cityName, exitTo) {
  const clerk = addNpc(id + '_clerk', { x: 4, y: 2, name: 'Sprzedawca', long: false,
    pal: { h: '#3a2a1a', s: '#e8b48a', e: '#222', r: '#3aa3b0', b: '#2a4f5a', k: '#333' },
    talk: () => ({ lines: ['Dzień dobry! Czego potrzebujesz?'], opts: { onEnd: () => openShop() } }) });
  interior(id, { name: `Sklep – ${cityName}`, floor: 'O', floorColor: ['#e6f3f5', '#d6e9ec'],
    rows: ['XXXXXXXXXXXX', 'XKKKKOOOKKKX', 'XOOOOOOOOOOX', 'XOOkkkkOOOOX', 'XOOOOOOOOOOX', 'XKOOOOOOOOKX', 'XOOOOOOOOOOX', 'XXXXXEXXXXXX'],
    warps: { '5,7': exitTo }, npcs: [clerk] });
}
const HOUSE_PETS = ['kicek', 'kundelek', 'sjestus', 'pluszak', 'mchowik', 'cmisia', 'swietlik', 'gackis', 'kropelka', 'zolwik', 'bzyczek', 'mruczek', 'glazik', 'muszelek', 'zarek', 'cwirek'];
const HOUSE_SOUNDS = ['Mi-mi!', 'Hau!', 'Pip-pip!', 'Mruu...', 'Chrrr... (śpi)', 'Bzz!', 'Kiii!'];
let housePetN = 0;
function makeHouse(id, lines, exitTo, k) {
  const who = addNpc(id + '_npc', { x: k % 2 ? 6 : 3, y: 2, dir: 'down', name: 'Mieszkaniec', talk: () => lines });
  const hn = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const pet = hn % 3 !== 0 ? petNpc(id + '_pet', HOUSE_PETS[housePetN++ % HOUSE_PETS.length], k % 2 ? 7 : 4, 2, 'down', HOUSE_SOUNDS[hn % HOUSE_SOUNDS.length]) : null;
  interior(id, { name: 'Dom', floor: 'o',
    rows: k % 2 ? ['XXXXXXXXXXXX', 'XbbooVoookkX', 'XbbooooooooX', 'XooooooottoX', 'XorrrooottoX', 'XorrroooooKX', 'XpoooooooopX', 'XXXXXEXXXXXX']
                : ['XXXXXXXXXXXX', 'XkkkVooopbbX', 'XoooooooobbX', 'XoottooooooX', 'XoottrrooooX', 'XpooorrooooX', 'XoooooooooKX', 'XXXXXEXXXXXX'],
    warps: { '5,7': exitTo }, npcs: pet ? [who, pet] : [who] });
}
// układ Zamku Cienia (dawny wspólny układ Aren)
const GYM_ROWS = ['XXXXXXXXXXXXXX', 'XKpOOOOOOOOpKX', 'XOOOOOrrOOOOOX', 'XOOOOOrrOOOOOX', 'XOOOOOrrOOOOOX', 'XpOOOOrrOOOOpX',
  'XOOOOOrrOOOOOX', 'XOOOOOrrOOOOOX', 'XOOOOOrrOOOOOX', 'XOOOOOrrOOOOOX', 'XpOOOOrrOOOOpX', 'XOOOOOrrOOOOOX',
  'XOOOOOrrOOOOOX', 'XXXXXXEXXXXXXX'];
// Każda Arena ma własny układ. Znaki: O podłoga żywiołu, G/g ozdoby (dwa rodzaje),
// P basen / lawa / przepaść (nie do przejścia), + mostek nad nią, c kabel na podłodze,
// I lód (ślizg), r dywan. Wejście zawsze w (6,13), gracz staje na (6,12).
// helpers: [x, y, kierunek] dwóch pomocników, leader: [x, y], winds: podmuchy {"x,y": kierunek}
// prostokąty podmuchów [x0, x1, y0, y1, kierunek] → { "x,y": kierunek }
function windBox(list) {
  const w = {};
  for (const [x0, x1, y0, y1, d] of list) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w[x + ',' + y] = d;
  return w;
}
const GYM_LAYOUTS = {
  // kręta ścieżka między kopcami kamieni
  'Kamienny': { leader: [6, 2], helpers: [[12, 8, 'left'], [1, 5, 'right']], rows: [
    'XXXXXXXXXXXXXX',
    'XgGOOOOOOOGgGX',
    'XGOOOOOOOOOOgX',
    'XOOOOOOOOOOOOX',
    'XgGGgGGgOOOOOX',
    'XOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOX',
    'XOOOOOgGgGGgGX',
    'XOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOX',
    'XgGgOOOOOgGgGX',
    'XGOOOOOOOOOOgX',
    'XgOOOOOOOOOOGX',
    'XXXXXXEXXXXXXX'] },
  // chmurne wysepki nad przepaścią, wiszące mostki i podmuchy wiatru
  'Latający': { leader: [6, 2], helpers: [[12, 6, 'left'], [1, 7, 'right']],
    // podmuchy: wiatr przy wejściu niesie do pierwszego mostka, na wysepkach spycha w bok,
    // a nad mostkiem dmucha w poprzek (mostek trzyma, więc tylko straszy)
    winds: windBox([[4, 10, 10, 10, 'left'], [8, 11, 12, 12, 'right'], [4, 5, 7, 7, 'left'], [9, 11, 7, 7, 'right'],
                    [4, 8, 3, 3, 'right'], [6, 8, 6, 6, 'down']]), rows: [
    'XXXXXXXXXXXXXX',
    'XPPPgOOOOGPPPX',
    'XPPPOOOOOOPPPX',
    'XPPPOOOOOOPPPX',
    'XPPPPPPPP+PPPX',
    'XPPPPPPPOOOOgX',
    'XGOOOO+++OOOOX',
    'XOOOOOPPPOOOGX',
    'XOgOOOPPPPPPPX',
    'XPP+PPPPPPPPPX',
    'XOOOOOOOOOOOgX',
    'XGOOOOOOOOOOOX',
    'XgOOOOOOOOOOGX',
    'XXXXXXEXXXXXXX'] },
  // basen z pomostami
  'Wodny': { leader: [6, 2], helpers: [[11, 9, 'left'], [4, 5, 'right']], rows: [
    'XXXXXXXXXXXXXX',
    'XgGOOOOOOOOGgX',
    'XOOOOOOOOOOOOX',
    'XPPPPPPPP+PPPX',
    'XPPPPPPPP+PPPX',
    'XPPgOOOOOOOPPX',
    'XPPOOOOOOOGPPX',
    'XPP+PPPPPPPPPX',
    'XPP+PPPPPPPPPX',
    'XPPOOOOOOOOOPX',
    'XPPPPPPPPP+PPX',
    'XGOOOOOOOOOOgX',
    'XgOOOOOOOOOOGX',
    'XXXXXXEXXXXXXX'] },
  // kryształowy romb – jeden pomocnik czeka w środku
  'Kryształowy': { leader: [6, 2], helpers: [[6, 5, 'down'], [1, 4, 'down']], rows: [
    'XXXXXXXXXXXXXX',
    'XgGOOOOOOOOGgX',
    'XGOOOOOOOOOOGX',
    'XOOOOOGgOOOOOX',
    'XOOOOgOOGOOOOX',
    'XOOOGOOOOgOOOX',
    'XOOgOOOOOOGOOX',
    'XOOGOOOOOOgOOX',
    'XOOOgOOOOGOOOX',
    'XOOOOGOOgOOOOX',
    'XgOOOOOOOOOOGX',
    'XGOOOOOOOOOOgX',
    'XOgOOOOOOOOGOX',
    'XXXXXXEXXXXXXX'] },
  // rzeki lawy i kamienne kładki
  'Ognisty': { leader: [6, 2], helpers: [[12, 7, 'left'], [1, 4, 'right']], rows: [
    'XXXXXXXXXXXXXX',
    'XgOOGOOOOGOOgX',
    'XOOOOOOOOOOOOX',
    'XPPPPPPPPPP+PX',
    'XOOOOOOOOOOOPX',
    'XOOGOOOOOOgPPX',
    'XP+PPPPPPPPPPX',
    'XOOOOOOOOOOOOX',
    'XOOgOOOPPOOOGX',
    'XPPPPPPPPP+PPX',
    'XPOOOOOOOOOOOX',
    'XPgOOOOOOOOGOX',
    'XPPOOOOOOOOOgX',
    'XXXXXXEXXXXXXX'] },
  // obwód: cewki połączone kablami, akumulatory pod ścianami
  'Elektryczny': { leader: [6, 2], helpers: [[2, 6, 'right'], [11, 9, 'left']], rows: [
    'XXXXXXXXXXXXXX',
    'XGgOOOOOOOOgGX',
    'XOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOX',
    'XOOgccccccgOOX',
    'XOOcOOcOOOcOOX',
    'XGOcOOgOOOcOGX',
    'XOOcOOcOOOcOOX',
    'XOOgccccccgOOX',
    'XOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOX',
    'XGOOOOOOOOOOGX',
    'XOOOOOOOOOOOOX',
    'XXXXXXEXXXXXXX'] },
  // gwiezdna ścieżka nad nocnym niebem
  'Gwiezdny': { leader: [6, 2], helpers: [[4, 6, 'down'], [4, 10, 'up']], rows: [
    'XXXXXXXXXXXXXX',
    'XPPPPgOOGPPPPX',
    'XPPPPOOOOPPPPX',
    'XGPPPOOOOPPPgX',
    'XPPPPPPPOPPPPX',
    'XPPPPPPPOOOOPX',
    'XPPPOPPPPPPOPX',
    'XGOOOOOOOOOOPX',
    'XPOPPPPPPPgPPX',
    'XPOOOOOPPPPPPX',
    'XPPPOPOPPPPPPX',
    'XGPPPPOPPPPPgX',
    'XPPPPPOPPPPPPX',
    'XXXXXXEXXXXXXX'] },
  // lodowa tafla – trzeba się ślizgać od bałwanka do bałwanka
  // (najkrótsza droga do Mistrza: 9 ruchów; sprawdzone, że z każdego miejsca da się wrócić)
  'Lodowy': { leader: [6, 2], helpers: [[12, 7, 'left'], [1, 8, 'up']], rows: [
    'XXXXXXXXXXXXXX',
    'XgOOOOOOOOOOGX',
    'XOOOOOOOOOOOOX',
    'XGIgGGgGGgGGgX',
    'XIIGIIIIIGIIIX',
    'XIIIIIIIIIIIIX',
    'XIIGIIIIIIIIIX',
    'XIIIIIIIgGIIOX',
    'XOGIIIIIIIIIIX',
    'XIIIIIIIIIIIIX',
    'XIIIIIIIIIIIIX',
    'XOOOOOOOOOOOOX',
    'XGOOOOOOOOOOgX',
    'XXXXXXEXXXXXXX'] },
};
// ozdoby aren: nazwa grafiki i opis po podejściu
const GYM_HAZARD_TEXT = {
  woda: ['Basen jest głęboki. Lepiej iść po pomostach.'],
  ogien: ['Lawa bulgocze i syczy. Ani kroku dalej!'],
  wiatr: ['Pod chmurkami widać daleko w dole dachy Molinos. Ojej!'],
  gwiazda: ['Nocne niebo bez końca. Ścieżka z gwiazd prowadzi dalej.'],
};
const GYM_DECO = {
  'Kamienny':    ['kamien',   ['Kopiec ciężkich głazów. Ktoś tu bardzo lubi kamienie.']],
  'Latający':    ['wiatr',    ['Wiatraczek kręci się, choć nie czuć wiatru. Tu rządzą skrzydła i powietrze.']],
  'Wodny':       ['woda',     ['Chlup! Woda szumi i pachnie morzem.', 'Mistrzyni chyba uwielbia pływać.']],
  'Kryształowy': ['krysztal', ['Fioletowe kryształy lśnią i dzwonią cichutko.']],
  'Ognisty':     ['ogien',    ['Płomienie buchają gorącem. Uff, ale tu ciepło!']],
  'Elektryczny': ['prad',     ['Bzzzt! Powietrze aż trzeszczy od iskier.', 'Lepiej nie dotykać.']],
  'Gwiezdny':    ['gwiazda',  ['Gwiazdy migoczą nawet w środku dnia. Mistrzyni patrzy w niebo.']],
  'Lodowy':      ['lod',      ['Brrr! Lód jest zimny jak w zamrażarce.', 'Tu nawet bałwanki czują się jak w domu.']],
};
function lightOf(type) { const [h, s] = TYPE_HUE[type]; return [hsl(h, s * 0.5, 90), hsl(h, s * 0.5, 84)]; }

// Mistrzowie Aren i ich pomocnicy
function makeGym(ci, city, id, exitTo) {
  const G = city.gym;
  const badgeNo = state_badgeIndex(ci);
  const sum = team => team.reduce((a, t) => a + t[1], 0);
  const L = GYM_LAYOUTS[G.type];
  const helpers = G.trainers.map(([name, team], k) => addNpc(`${id}_t${k}`, {
    x: L.helpers[k][0], y: L.helpers[k][1], dir: L.helpers[k][2], name,
    trainer: { team, money: sum(team) * 30, challenge: ['Zanim zmierzysz się z Mistrzem, musisz pokonać mnie!'],
      lose: ['Jesteś gotowa na Mistrza!'], after: [`Powodzenia w walce z: ${G.leader}!`] } }));
  const leader = addNpc(`${id}_leader`, { x: L.leader[0], y: L.leader[1], dir: 'down', name: G.leader, long: ci % 2 === 1, wait: true,
    trainer: { team: G.team, money: sum(G.team) * 60, needs: helpers, challenge: G.hello, lose: G.lost, reward: { [TYPE_ITEM[G.type]]: 1 },
      after: ['Ruszaj dalej! Kolejna Arena już czeka.'],
      onWin: () => { if (!state.badges.includes(badgeNo)) state.badges.push(badgeNo); },
      winExtra: [`Dostajesz ${G.badge}!`] } });
  interior(id, { name: `Arena – ${city.name}`, floor: 'O', floorColor: lightOf(G.type), rows: L.rows, gymDeco: G.type, winds: L.winds || null,
    warps: { '6,13': exitTo }, npcs: [...helpers, leader] });
}
// przedmiot wzmacniający dany żywioł
const TYPE_ITEM = {}; for (const k in ITEMS) if (ITEMS[k].boostType) TYPE_ITEM[ITEMS[k].boostType] = k;
function state_badgeIndex(ci) { return BADGE_CITIES.indexOf(ci) + 1; }
const BADGE_CITIES = [2, 3, 4, 5, 6, 7, 9, 11];
const BADGE_INFO = BADGE_CITIES.map(ci => ({ name: CITIES[ci].gym.badge, type: CITIES[ci].gym.type, leader: CITIES[ci].gym.leader, city: CITIES[ci].name }));

// =====================================================================
//  MIASTA – wspólny układ
// =====================================================================
const TOWN_TEMPLATE = [
  '#############NNNN#############',
  '#............====............#',
  '#..UUUUU.....====.....CCCC...#',
  '#..UUUUU.....====.....CCCC...#',
  '#..HHDHH.....====.....HDHH...#',
  '#....=......S====......=.....#',
  '#....===================.....#',
  '#..&.........====.........&..#',
  '#............====............#',
  '#..RRRR......====.....RRRR...#',
  '#..RRRR......====.....RRRR...#',
  '#..HDHH......====.....HHDH...#',
  '#...=........====.......=....#',
  '#...=====================....#',
  '#............====............#',
  '#..ZZZZZZZZ..====....RRRR....#',
  '#..ZZZZZZZZ..====....RRRR....#',
  '#..ZZZZZZZZ..====....HDHH....#',
  '#..HHHHDHHH..====.....=......#',
  '#......================......#',
  '#..&.........====.........&..#',
  '#############nnnn#############',
];
const PEOPLE_SPOTS = [[8, 8], [20, 14], [10, 20]];

function buildCity(ci) {
  const city = CITIES[ci], id = 'city' + ci;
  let rows = TOWN_TEMPLATE.map(r => r);
  const special = ci === 8 ? 'none' : ci === 10 ? 'zamek' : ci === 12 ? 'turniej' : 'gym';
  if (special === 'none') rows = rows.map((r, y) => (y >= 15 && y <= 18) ? r.slice(0, 3) + (y === 18 ? '...&....' : '########') + r.slice(11) : r);
  // wyjścia z miasta: tylko w stronach z CITY_SIDES
  const sides = CITY_SIDES[ci] || new Set();
  if (!sides.has('N')) rows[0] = rows[0].replace(/N/g, '#');
  if (!sides.has('S')) rows[21] = rows[21].replace(/n/g, '#');
  const put = (x, y, c) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
  if (sides.has('W')) for (let y = 5; y <= 8; y++) { put(0, y, 'n'); if (y === 6 || y === 7) for (let x = 1; x <= 4; x++) put(x, y, '='); }
  if (sides.has('E')) for (let y = 5; y <= 8; y++) { put(29, y, 'n'); if (y === 6 || y === 7) for (let x = 25; x <= 28; x++) put(x, y, '='); }
  const m = { id, name: city.name, theme: city.theme, edge: '#', floor: '.', rows, warps: {}, npcs: [],
    texts: { '12,5': [`${city.name.toUpperCase()} – ${city.tagline}`] }, cityIndex: ci,
    gymColor: special === 'zamek' ? '#3a3050' : special === 'turniej' ? '#d4a020' : city.gym ? TYPE_COLORS[city.gym.type] : null };
  MAPS[id] = m;
  const back = (x, y) => ({ map: id, x, y, dir: 'down' });
  makeHeal(id + '_heal', city.name, back(5, 5), ci); m.warps['5,4'] = { map: id + '_heal', x: 7, y: 9, dir: 'up' };
  makeShop(id + '_shop', city.name, back(23, 5)); m.warps['23,4'] = { map: id + '_shop', x: 5, y: 6, dir: 'up' };
  [[4, 11, 4, 12], [24, 11, 24, 12], [22, 17, 22, 18]].forEach(([dx, dy, ox, oy], k) => {
    makeHouse(`${id}_h${k}`, city.houses[k], back(ox, oy), k);
    m.warps[`${dx},${dy}`] = { map: `${id}_h${k}`, x: 5, y: 6, dir: 'up' };
  });
  if (special === 'gym') { makeGym(ci, city, id + '_gym', back(7, 19)); m.warps['7,18'] = { map: id + '_gym', x: 6, y: 12, dir: 'up' }; }
  if (special === 'zamek') { makeHQ(id + '_hq', back(7, 19)); m.warps['7,18'] = { map: id + '_hq', x: 6, y: 12, dir: 'up',
    need: () => !!state.beaten.leo4, locked: ['Drzwi zamku są zamknięte. Ktoś się zbliża...'] }; }
  if (special === 'turniej') { makeTournament(id + '_turniej', back(7, 19)); m.warps['7,18'] = { map: id + '_turniej', x: 3, y: 22, dir: 'up',
    need: () => state.badges.length >= 8 && !!state.beaten.leo5,
    locked: () => state.badges.length < 8 ? ['Strażnik: Na Wielki Turniej wchodzą tylko trenerzy z 8 odznakami!', `Masz ich: ${state.badges.length}.`]
                                            : ['Strażnik: Ktoś na Ciebie czeka przed wejściem...'] }; }
  // krzak z jagodami przy domu
  m.rows[8] = m.rows[8].slice(0, 27) + 'j' + m.rows[8].slice(28);
  m.bushes = [{ x: 27, y: 8, berry: ci % 2 ? 'malinka' : 'borowka', key: id + '_b0' }];
  // mieszkańcy
  city.people.forEach((lines, k) => {
    const [x, y] = PEOPLE_SPOTS[k];
    m.npcs.push(addNpc(`${id}_p${k}`, { x, y, dir: ['down', 'left', 'up'][k], name: 'Mieszkaniec', talk: () => lines }));
  });
  const CITY_PETS = { 2: 'kundelek', 3: 'wiatrakon', 4: 'mewka', 5: 'kastanietka', 6: 'lampionek', 7: 'swietlik', 8: 'grzybus', 9: 'gwiazdusia', 10: 'cienius', 11: 'sniezynek', 12: 'glazik' };
  if (CITY_PETS[ci]) m.npcs.push(petNpc(`${id}_pet`, CITY_PETS[ci], 9, 8, 'left', ['Hau!', 'Fiu-fiu!', 'Kiii!', 'Dzyń!', 'Pff!'][ci % 5]));
  if (special === 'gym') m.texts['6,18'] = [`ARENA – ${city.gym.leader}`, `Żywioł: ${city.gym.type}`];
  return m;
}
// --- Układ krainy (dwuwymiarowy) ---
const OPP_SIDE = { N: 'S', S: 'N', W: 'E', E: 'W' };
const SIDE_IN = { N: 'down', S: 'up', W: 'right', E: 'left' };
const SIDE_NAME = { N: 'Na północ', S: 'Na południe', W: 'Na zachód', E: 'Na wschód' };
// boczne odnogi: ślepe ścieżki z rzadkimi Solkami i skarbami
const STARTER_IDS = ['oliwek', 'torus', 'pulpi'];
const STARTER_OPEN = () => !!(state.flags && state.flags.champion);
const BRANCHES = [
  { id: 'side2', tms: ['zw_fotosynteza'], city: 2, dir: 'W', name: 'Stary Sad', theme: 'gaj', lv: [5, 8], tr: 21,
    items: ['solkula', 'listek', 'sok'], berries: ['malinka', 'truskawka', 'borowka'],
    wild: [['oliwek', 3], ['pomaranczka', 25], ['kicek', 25], ['mchowik', 20], ['cmisia', 15], ['swietlik', 15]] },
  { id: 'side4', tms: ['zw_tarcza'], city: 4, dir: 'S', name: 'Plaża Muszelek', theme: 'plaza', lv: [13, 17], tr: 22,
    items: ['superkula', 'perla', 'duzysok'], berries: ['borowka', 'porzeczka'],
    wild: [['muszelek', 25], ['mewka', 25], ['zolwik', 20], ['wydrzyk', 20], ['dzwoneczek', 10]] },
  { id: 'side6', tms: ['zw_ogntaniec'], city: 6, dir: 'E', name: 'Kanion Echa', theme: 'fiesta', lv: [24, 28], tr: 23,
    items: ['hiperkula', 'wegielek', 'odzywka'], berries: ['figa', 'jezynka'],
    wild: [['torus', 3], ['kaktusik', 15], ['zarek', 20], ['wulkanik', 20], ['kamykrab', 20], ['glazik', 20], ['mozaiczka', 10]] },
  { id: 'side9', tms: ['zw_zorza'], city: 9, dir: 'W', name: 'Jezioro Gwiazd', theme: 'noc', lv: [35, 39], tr: 24,
    items: ['hiperkula', 'pyl', 'odzywka'], berries: ['malinka', 'figa', 'porzeczka'],
    wild: [['gwiazdokotek', 20], ['ksiezyk', 20], ['kwarcyk', 20], ['blasik', 20], ['gwiazdusia', 20], ['mrokoperz', 15]] },
  { id: 'side11', tms: ['zw_zamiec'], attach: 'route14', city: 11, dir: 'E', name: 'Lodowa Grota', theme: 'snieg', lv: [46, 50], tr: 25,
    items: ['sopel', 'hiperkula', 'zlotakula'], berries: ['truskawka', 'jezynka'],
    wild: [['lodowawrozka', 15], ['kamiennystraznik', 12], ['sniezynek', 20], ['pingwinek', 20], ['szronek', 20], ['skalnis', 20]] },
];
const CITY_SIDES = {};
const openSide = (ci, side) => (CITY_SIDES[ci] = CITY_SIDES[ci] || new Set()).add(side);
openSide(2, 'S');
CHAINS.forEach(C => { openSide(C.from, C.dir); openSide(C.to, OPP_SIDE[C.dir]); });
BRANCHES.forEach(B => { if (!B.attach) openSide(B.city, B.dir); });
// skrót Alcantara (południe) <-> Luna (północ), otwarty po 5 odznakach
const SHORTCUT = { id: 'route12', name: 'Stary Trakt', theme: 'gaj', lv: [30, 34], tr: 26, from: 2, to: 9, dir: 'N',
  items: ['odzywka', 'duzysok'], berries: ['malinka', 'figa'],
  wild: [['kundelek', 20], ['pluszak', 20], ['glazik', 20], ['gackis', 20], ['mchowik', 20], ['sjestus', 15]] };
openSide(SHORTCUT.from, SHORTCUT.dir); openSide(SHORTCUT.to, OPP_SIDE[SHORTCUT.dir]);
// Cierniowa Ścieżka: Molinos (wschód) <-> Fiesta (zachód); otwiera się po odznace z Fiesty
const THORNS = { id: 'route13', tms: ['zw_kampiesc'], name: 'Cierniowa Ścieżka', theme: 'fiesta', lv: [26, 30], tr: 27,
  items: ['superkula', 'herbatka'], berries: ['jezynka', 'agrest'],
  wild: [['zarek', 20], ['wiatrakon', 20], ['gackis', 20], ['lampionek', 20], ['zarptaszek', 20], ['kaktusik', 6]] };
openSide(3, 'E'); openSide(6, 'W');
const THORNS_NEED = () => state.badges.includes(state_badgeIndex(6));
const THORNS_LOCKED = ['Drogę zarosły gęste, kolczaste krzaki. Nie da się przejść.',
  'Krzaki są suche jak siano. Wystarczyłaby jedna iskra...',
  'Na tabliczce ktoś napisał: „Ogień Fiesty otwiera każdą drogę”.'];
const THORNS_UNLOCK = { flag: 'otwarte_ciernie', lines: ['Odznaka Płomienia zaczyna się żarzyć!',
  'Iskry spadają na suche krzaki, które w mgnieniu oka zamieniają się w popiół.', 'Cierniowa Ścieżka jest otwarta!'] };
// Lodowa Przełęcz: Nevada (wschód) <-> Azulejo (północ); ściana lodu znika po odznace z Nevady
const ICEPASS = { id: 'route14', tms: ['zw_trzesienie'], name: 'Lodowa Przełęcz', theme: 'snieg', lv: [45, 49], tr: 28,
  items: ['hiperkula', 'odzywka'], berries: ['truskawka', 'figa'],
  wild: [['sniezek', 20], ['pingwinek', 20], ['szronek', 20], ['skalnis', 20], ['sniezynek', 20]] };
openSide(7, 'N'); openSide(11, 'E');
const ICE_NEED = () => state.badges.includes(state_badgeIndex(11));
const ICE_LOCKED = ['Drogę zamyka ogromna ściana niebieskiego lodu.', 'Jest tak zimna, że szczypie w palce. Nawet ogień jej nie stopi.',
  'W lodzie wyryto napis: „Ustąpię tylko przed tym, kogo uzna Pan Mrozu ze śnieżnego miasta”.'];
const ICE_UNLOCK = { flag: 'otwarty_lod', lines: ['Odznaka Lodu świeci chłodnym, niebieskim blaskiem...',
  'Ściana lodu cicho dzwoni, pęka i rozsuwa się na boki!', 'Lodowa Przełęcz jest otwarta!'] };
const SHORTCUT_NEED = () => state.badges.length >= 5;
const SHORTCUT_LOCKED = () => ['Stary Trakt jest zasypany kamieniami po wielkiej lawinie.',
  'Robotnik: Uprzątamy drogę! Przepuścimy tylko doświadczonych trenerów z 5 odznakami.', `Masz ich: ${state.badges.length}.`];
const BRANCH_HINTS = { 2: 'Za zachodnią bramą rośnie Stary Sad. Mieszkają tam bardzo rzadkie Solki!',
  4: 'Na południe od portu jest Plaża Muszelek. Czasem dzwonią tam małe kryształowe dzwoneczki...',
  6: 'Na wschód od miasta jest Kanion Echa. Podobno żyją tam kaktusiki!',
  9: 'Na zachód od Luny leży Jezioro Gwiazd. W nocy świeci jak niebo.',
  11: 'Na wschód od Nevady jest Lodowa Grota. Mówią, że tańczy tam Lodowa Wróżka.' };
BRANCH_HINTS[9] += ' A na południe stąd prowadzi Stary Trakt, prosto do Alcantary.';
CITIES[2].people[1] = [...CITIES[2].people[1], 'Na północ stąd jest Stary Trakt do Luny, ale zasypała go lawina. Robotnicy przepuszczają tylko trenerów z 5 odznakami.'];
CITIES[3].people[0] = [...CITIES[3].people[0], 'Na wschód stąd jest Cierniowa Ścieżka do Fiesty. Zarosła kolcami... Podobno w Fieście wszyscy lubią ogień.'];
CITIES[7].people[0] = [...CITIES[7].people[0], 'Na północy jest przełęcz do Nevady, ale zamyka ją wielka ściana lodu. Mieszkańcy Nevady mówią, że ich Mistrz rozkazuje lodowi...'];
for (const ci in BRANCH_HINTS) CITIES[ci].people[0] = [...CITIES[ci].people[0], BRANCH_HINTS[ci]];
// pola przejścia na brzegu mapy: [x, y, x po wejściu, y po wejściu]
function gateTiles(m, side) {
  const W = m.rows[0].length, H = m.rows.length, out = [], isG = c => c === 'N' || c === 'n';
  if (side === 'N' || side === 'S') { const y = side === 'N' ? 0 : H - 1; for (let x = 0; x < W; x++) if (isG(m.rows[y][x])) out.push([x, y, x, side === 'N' ? 1 : H - 2]); }
  else { const x = side === 'W' ? 0 : W - 1; for (let y = 0; y < H; y++) if (isG(m.rows[y][x])) out.push([x, y, side === 'W' ? 1 : W - 2, y]); }
  return out;
}
function linkMaps(a, sa, b, sb, extra) {
  const ga = gateTiles(a, sa), gb = gateTiles(b, sb);
  if (!ga.length || !gb.length) throw new Error(`Brak przejścia ${a.id}:${sa} -> ${b.id}:${sb}`);
  ga.forEach(([x, y], i) => { const t = gb[Math.min(i, gb.length - 1)];
    a.warps[`${x},${y}`] = Object.assign({ map: b.id, x: t[2], y: t[3], dir: SIDE_IN[sb] }, extra || {}); });
}
function buildWorld() {
  CHAINS.forEach(C => {
    const d = C.dir, back = OPP_SIDE[d], A = MAPS['city' + C.from], B = MAPS['city' + C.to];
    const parts = C.parts.map(id => {
      const S = Object.assign({ id, dir: d }, ROUTE_SPECS[id]);
      S.pool = routePool(S);
      return S.forest ? buildForest(S) : buildRoute(S);
    });
    const chain = [A, ...parts, B], locks = C.locks || {};
    for (let i = 0; i + 1 < chain.length; i++) {
      const a = chain[i], b = chain[i + 1];
      const lock = i === 0 ? { need: gateNeed(C.from), locked: gateText(C.from) } : locks[i] || null;
      linkMaps(a, d, b, back, lock);
      linkMaps(b, back, a, d);
    }
    parts.forEach((m, i) => {
      checkRoute(m, back, d);
      const next = chain[i + 2].name, prev = chain[i].name;
      if (m.signList && m.signList[0]) m.texts[m.signList[0].x + ',' + m.signList[0].y] = [m.name.toUpperCase(),
        `${SIDE_NAME[d]}: ${next}. ${SIDE_NAME[back]}: ${prev}.`];
    });
  });
  { const S = SHORTCUT, d = S.dir, pool = S.wild.map(([id, w]) => [id, S.lv[0], S.lv[1], w]);
    const m = buildArea(S.id, S, S.tr * 7919 + 3, S.tr, pool, { h: 30 });
    const A = MAPS['city' + S.from], B = MAPS['city' + S.to], lock = { need: SHORTCUT_NEED, locked: SHORTCUT_LOCKED };
    linkMaps(A, d, m, OPP_SIDE[d], lock); linkMaps(m, OPP_SIDE[d], A, d);
    linkMaps(m, d, B, OPP_SIDE[d]); linkMaps(B, OPP_SIDE[d], m, d, lock);
    if (m.sign) m.texts[m.sign.join(',')] = ['STARY TRAKT', `Na północ: ${CITIES[S.to].name}. Na południe: ${CITIES[S.from].name}.`, 'Najkrótsza droga z Luny do domu!']; }
  { const S = THORNS, pool = S.wild.map(([id, w]) => [id, S.lv[0], S.lv[1], w]);
    const m = buildArea(S.id, S, S.tr * 7919 + 3, S.tr, pool, { horizontal: true, h: 30 });
    const A = MAPS.city3, B = MAPS.city6, lock = { need: THORNS_NEED, locked: THORNS_LOCKED, unlock: THORNS_UNLOCK };
    linkMaps(A, 'E', m, 'W', lock); linkMaps(m, 'W', A, 'E');
    linkMaps(B, 'W', m, 'E', lock); linkMaps(m, 'E', B, 'W');
    if (m.sign) m.texts[m.sign.join(',')] = ['CIERNIOWA ŚCIEŻKA', 'Na zachód: Molinos. Na wschód: Fiesta.']; }
  { const S = ICEPASS, pool = S.wild.map(([id, w]) => [id, S.lv[0], S.lv[1], w]);
    const m = buildArea(S.id, S, S.tr * 7919 + 3, S.tr, pool, { close: 'top' });
    // skrzyżowanie: ścieżka na zachód (Nevada) i na wschód (Lodowa Grota)
    const rows = m.rows.map(r => r.split('')), W = m.w, carved = new Set();
    for (let y = 8; y <= 11; y++) { rows[y][0] = 'n'; rows[y][W - 1] = 'n'; }
    for (let y = 8; y <= 11; y++) for (let x = 1; x < W - 1; x++) if (y === 9 || y === 10 || x === 1 || x === W - 2) { rows[y][x] = '='; carved.add(x + ',' + y); }
    m.rows = rows.map(r => r.join(''));
    m.items = m.items.filter(i => !carved.has(i.x + ',' + i.y));
    m.bushes = m.bushes.filter(b => !carved.has(b.x + ',' + b.y));
    m.npcs = m.npcs.filter(id => !carved.has(NPCS[id].x + ',' + NPCS[id].y));
    if (m.sign && carved.has(m.sign.join(','))) m.sign = null;
    const A = MAPS.city11, B = MAPS.city7, lock = { need: ICE_NEED, locked: ICE_LOCKED, unlock: ICE_UNLOCK };
    linkMaps(A, 'E', m, 'W'); linkMaps(m, 'W', A, 'E');
    linkMaps(B, 'N', m, 'S', lock); linkMaps(m, 'S', B, 'N', lock);
    if (m.sign) m.texts[m.sign.join(',')] = ['LODOWA PRZEŁĘCZ', 'Na zachód: Nevada. Na wschód: Lodowa Grota. Na południe: Azulejo.']; }
  BRANCHES.forEach(Bspec => {
    const d = Bspec.dir, entry = OPP_SIDE[d], horizontal = d === 'E' || d === 'W';
    // pionowo: góra = N, dół = S; poziomo: góra -> W, dół -> E
    const keepTop = entry === 'N' || entry === 'W';
    const pool = Bspec.wild.filter(([id]) => !STARTER_IDS.includes(id)).map(([id, w]) => [id, Bspec.lv[0], Bspec.lv[1], w]);
    const m = buildArea(Bspec.id, Bspec, Bspec.tr * 7919 + 3, Bspec.tr, pool, { horizontal, h: 28, close: keepTop ? 'bottom' : 'top' });
    // startery: bardzo rzadkie i dopiero po zostaniu Mistrzynią
    m.wild = [...pool, ...Bspec.wild.filter(([id]) => STARTER_IDS.includes(id)).map(([id, w]) => [id, 30, 35, w, STARTER_OPEN])];
    const C = Bspec.attach ? MAPS[Bspec.attach] : MAPS['city' + Bspec.city];
    linkMaps(C, d, m, entry);
    linkMaps(m, entry, C, d);
    if (m.sign) m.texts[m.sign.join(',')] = [Bspec.name.toUpperCase(), `Boczna ścieżka. Powrót: ${C.name}.`, 'Podobno żyją tu rzadkie Solki...'];
    C.texts = C.texts || {};
  });
}
function gateNeed(ci) {
  if (BADGE_CITIES.includes(ci)) { const b = state_badgeIndex(ci); return () => state.badges.includes(b); }
  if (ci === 8) return () => !!state.beaten.cien_bosque;
  if (ci === 10) return () => !!state.beaten.sombra;
  return null;
}
function gateText(ci) {
  if (BADGE_CITIES.includes(ci)) return [`Strażnik drogi: Najpierw zdobądź odznakę w tutejszej Arenie!`, `${CITIES[ci].gym.leader} czeka w budynku ze złotym dachem.`];
  if (ci === 8) return ['Strażnik drogi: Klub Cienia zagradza drogę przez las!', 'Ktoś w ciemnym kapeluszu kręci się po osadzie...'];
  if (ci === 10) return ['Strażnik drogi: Dopóki Klub Cienia siedzi w zamku, nikt nie przejdzie dalej!'];
  return null;
}

// =====================================================================
//  TRASY – generowane z ziarnem, zawsze takie same
// =====================================================================
function buildArea(id, spec, seed, r, pool, opt = {}) {
  const R = rng(seed);
  const W = 20, H = opt.h || 34;
  const g = []; for (let y = 0; y < H; y++) g.push(Array(W).fill('.'));
  for (let y = 0; y < H; y++) { g[y][0] = '#'; g[y][W - 1] = '#'; }
  for (let x = 0; x < W; x++) { g[0][x] = '#'; g[H - 1][x] = '#'; }
  const isPath = new Set(), pathX = [];
  const mark = (x, y) => { if (x > 0 && x < W - 1 && y > 0 && y < H - 1) { g[y][x] = '='; isPath.add(x + ',' + y); } };
  let px = 8;
  for (let y = H - 2; y >= 1; y--) {
    mark(px, y); mark(px + 1, y); pathX[y] = px;
    if (y < H - 5 && y > 6 && y % 7 === 3) {
      const nx = 2 + Math.floor(R() * 14);
      for (let x = Math.min(px, nx); x <= Math.max(px, nx); x++) { mark(x, y); mark(x + 1, y); mark(x, y - 1); mark(x + 1, y - 1); }
      px = nx;
    }
    if (y <= 5 && px !== 8) {
      for (let x = Math.min(px, 8); x <= Math.max(px, 8); x++) { mark(x, y); mark(x + 1, y); }
      px = 8;
    }
  }
  for (let k = 0; k < 4; k++) { g[0][8 + k] = 'N'; g[H - 1][8 + k] = 'n'; mark(8 + k, 1); mark(8 + k, H - 2); }
  // wysoka trawa
  for (let i = 0; i < 8; i++) {
    const w = 3 + Math.floor(R() * 5), h = 2 + Math.floor(R() * 3);
    const x0 = 1 + Math.floor(R() * (W - 2 - w)), y0 = 3 + Math.floor(R() * (H - 7 - h));
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (g[y][x] === '.') g[y][x] = '"';
  }
  // drzewa, kwiatki, ozdoby (nigdy tuż przy ścieżce)
  const nearPath = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isPath.has((x + dx) + ',' + (y + dy))) return true; return false; };
  for (let y = 2; y < H - 2; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== '.' || nearPath(x, y)) continue;
    const v = R();
    if (v < 0.09) g[y][x] = '#'; else if (v < 0.13) g[y][x] = ','; else if (v < 0.135) g[y][x] = '&';
  }
  const m = { id, name: spec.name, theme: spec.theme, edge: '#', floor: '.', w: W, h: H, warps: {}, npcs: [], texts: {}, routeIndex: r < 20 ? r : undefined,
    items: [] };
  // tabliczka
  const sy = H - 4, sx = pathX[sy] - 2;
  if (sx > 0 && g[sy][sx] !== '=') { g[sy][sx] = 'S'; m.sign = [sx, sy]; }
  // trenerzy przy ścieżce
  const lv = spec.lv;
  const rows = [Math.floor(H * 0.75), Math.floor(H * 0.5), Math.floor(H * 0.25)];
  rows.forEach((y0, k) => {
    for (let dy = 0; dy < 5; dy++) {
      const y = y0 + (dy % 2 ? dy : -dy);
      const p = pathX[y];
      if (p === undefined || !isPath.has(p + ',' + y) || isPath.has(p + ',' + (y - 1)) === false) continue;
      const left = k % 2 === 0;
      const tx = left ? p - 3 : p + 4;
      if (tx < 1 || tx > W - 2) continue;
      for (let x = Math.min(tx, left ? p : p + 1); x <= Math.max(tx, left ? p : p + 1); x++) if (!isPath.has(x + ',' + y)) g[y][x] = '.';
      const cls = TRAINER_CLASSES[(r * 3 + k) % TRAINER_CLASSES.length];
      const name = `${cls[0]} ${FIRST_NAMES[(r * 3 + k) % FIRST_NAMES.length]}`;
      const n = 1 + ((r + k) % 3 === 0 ? 2 : (r + k) % 2);
      const team = [];
      for (let i = 0; i < n; i++) {
        const pick = pool[Math.floor(R() * pool.length)] || ['kicek'];
        team.push([pick[0], lv[0] + Math.floor(R() * (lv[1] - lv[0] + 1))]);
      }
      m.npcs.push(addNpc(`${id}_t${k}`, { x: tx, y, dir: left ? 'right' : 'left', name,
        trainer: { team, money: team.reduce((a, t) => a + t[1], 0) * 25, challenge: cls[1], lose: cls[2], after: cls[2] } }));
      break;
    }
  });
  // przedmioty do znalezienia
  spec.items.forEach((item, k) => {
    for (let tries = 0; tries < 50; tries++) {
      const x = 1 + Math.floor(R() * (W - 2)), y = 3 + Math.floor(R() * (H - 6));
      if (g[y][x] === '.' && !nearPath(x, y) === false && !m.npcs.some(n => NPCS[n].x === x && NPCS[n].y === y)) { m.items.push({ x, y, item, key: `${id}_i${k}` }); break; }
    }
  });
  // krzaki z jagodami (przy ścieżce, nigdy na niej)
  m.bushes = [];
  (spec.berries || BUSH_BERRIES[r] || []).forEach((berry, k) => {
    for (let tries = 0; tries < 80; tries++) {
      const x = 2 + Math.floor(R() * (W - 4)), y = 4 + Math.floor(R() * (H - 8));
      const free = (xx, yy) => !m.npcs.some(n => NPCS[n].x === xx && NPCS[n].y === yy) && !m.items.some(i => i.x === xx && i.y === yy);
      if (g[y][x] === '.' && nearPath(x, y) && free(x, y) && !isPath.has(x + ',' + y)) {
        g[y][x] = 'j'; m.bushes.push({ x, y, berry, key: `${id}_b${k}` }); break;
      }
    }
  });
  // zwoje z atakami: osobne losowanie (nie zmienia reszty trasy), raczej z dala od ścieżki
  (spec.tms || []).forEach((item, k) => {
    const R2 = rng(seed + 101 + k * 13);
    const free = (x, y) => g[y][x] === '.' && !isPath.has(x + ',' + y) && !m.npcs.some(n => NPCS[n].x === x && NPCS[n].y === y) && !m.items.some(i => i.x === x && i.y === y);
    for (let tries = 0; tries < 200; tries++) {
      const x = 1 + Math.floor(R2() * (W - 2)), y = 3 + Math.floor(R2() * (H - 6));
      if (free(x, y) && (tries > 120 || !nearPath(x, y))) { m.items.push({ x, y, item, key: `${id}_z${k}` }); break; }
    }
  });
  // ślepa odnoga: jedno wejście zamknięte
  if (opt.close === 'top') for (let k = 0; k < 4; k++) g[0][8 + k] = '#';
  if (opt.close === 'bottom') for (let k = 0; k < 4; k++) g[H - 1][8 + k] = '#';
  m.rows = g.map(row => row.join(''));
  m.wild = pool;
  if (opt.horizontal) transposeMap(m);
  MAPS[id] = m;
  return m;
}
// obrót mapy: góra -> zachód, dół -> wschód
function transposeMap(m) {
  const T = { up: 'left', down: 'right', left: 'up', right: 'down' };
  m.rows = m.rows[0].split('').map((_, x) => m.rows.map(r => r[x]).join(''));
  [m.w, m.h] = [m.h, m.w];
  m.npcs.forEach(id => { const n = NPCS[id]; [n.x, n.y] = [n.y, n.x]; n.dir = T[n.dir]; });
  m.items.forEach(i => { [i.x, i.y] = [i.y, i.x]; });
  m.bushes.forEach(b => { [b.x, b.y] = [b.y, b.x]; });
  if (m.sign) m.sign = [m.sign[1], m.sign[0]];
  m.horizontal = true;
}

// =====================================================================
//  KLUB CIENIA, LEO, TURNIEJ, LEGENDY
// =====================================================================
function leoHQ() {
  return addNpc('leo_hq', { x: 3, y: 4, dir: 'right', name: 'Leo', long: false, pal: LEO_PAL,
    talk: () => {
      if (state.beaten.sombra) return ['Słyszałaś ten śpiew? To Lunaria! Wiedziałem, że damy radę!',
        'Kiedyś myślałem, że najważniejsze to być lepszym od Ciebie.', 'A teraz wiem, że razem jesteśmy najlepsi. Ale na Turnieju i tak Cię pokonam! Hehe.'];
      return { lines: ['Psst! Tego członka Klubu wziąłem na siebie. Uciekł, aż się kurzyło!',
        'Daj, podleczę Twoje Solki. Mam w plecaku mnóstwo kanapek.', 'Gotowe! Sombra jest na samej górze. Idź, ja pilnuję tyłów!'],
        opts: { onEnd: () => { healTeam(); save(); } } };
    } });
}
function makeHQ(id, exitTo) {
  const grunt = (k, x, y, dir, team) => addNpc(`${id}_g${k}`, { x, y, dir, name: 'Członek Klubu Cienia', pal: SHADOW_PAL, long: k % 2 === 0,
    trainer: { team, money: 900, challenge: ['Stój! Tu nie wolno wchodzić!', 'Klub Cienia nie lubi gości!'],
      lose: ['Ojej... Szefowa nie będzie zadowolona.'], after: ['Szefowa Sombra jest na samej górze...'] } });
  const boss = addNpc('sombra', { x: 6, y: 2, dir: 'down', name: 'Szefowa Sombra', long: true, wait: true, hideIf: () => !!state.beaten.sombra,
    pal: { h: '#5a2a7a', s: '#e8c0a0', e: '#e8453a', r: '#1a1424', b: '#3a3050', k: '#111' },
    trainer: { needs: [`${id}_g0`, `${id}_g1`], team: [['mroczek', 43], ['zmierzchun', 44], ['czarnymruk', 44], ['cieniowaz', 45], ['mroczek', 46]], money: 4000,
      challenge: ['Więc to Ty pokonałaś moich ludzi?', 'Wiesz, skąd jestem? Z Luny. Z miasta wiecznej nocy.',
                  'Kiedyś Lunaria śpiewała tam kołysanki i noc trwała tak długo, jak trzeba. Ale sto lat temu Lunaria zasnęła...',
                  'Od tamtej pory Wielkie Słońce świeci coraz mocniej. Noce są coraz krótsze. Nocne Solki nie mogą się wyspać i chorują.',
                  'Dlatego zgasimy Wielkie Słońce! Wtedy wszyscy będą mogli spać bez końca!', 'Nikt nas nie powstrzyma!'],
      lose: ['Nie... To niemożliwe!', 'Twoje Solki są takie... wyspane. I szczęśliwe.',
             'Może zgaszenie słońca to był zły pomysł. Bez słońca nic by nie rosło, a dzienne Solki by posmutniały.',
             'Chciałam tylko, żeby nocne Solki mogły odpocząć...'],
      after: ['Idź już. Droga na wschód jest wolna.'],
      reward: { zw_zacmienie: 1 },
      onWin: () => { state.flags.sombra = true; },
      winExtra: ['Nagle z głębi zamku dobiega cichy śpiew...', 'Sombra: To... kołysanka Lunarii! Ona się obudziła!',
                 'Sombra: Słońce i noc znów będą w równowadze. Klub Cienia już nie jest potrzebny.',
                 'Sombra: Dziękuję Ci. Wracam do Luny, do moich Solków.', 'Klub Cienia opuszcza zamek!'] } });
  const lunaria = addNpc('legend_lunaria', { x: 6, y: 1, dir: 'down', name: 'Lunaria', creature: 'lunaria',
    showIf: () => state.flags.sombra && !state.caught.lunaria && state.beaten.sombra, hideIf: () => !!state.caught.lunaria,
    talk: () => ({ lines: ['Lunaria patrzy na Ciebie spokojnie...', 'Wygląda, jakby chciała się z Tobą zmierzyć!'],
      opts: { onEnd: () => startLegend('lunaria', 45) } }) });
  interior(id, { name: 'Zamek Cienia', floor: 'O', floorColor: ['#4a4258', '#433b50'], rows: GYM_ROWS.map(r => r.replace(/r/g, 'O')).map((r, y) => y === 1 ? 'XKOOOOOOOOOOKX' : r),
    warps: { '6,13': exitTo }, npcs: [grunt(0, 3, 9, 'right', [['cienius', 41], ['mrokoperz', 41]]), grunt(1, 10, 5, 'left', [['smuzek', 41], ['skrytek', 42]]),
                                       leoHQ(), boss, lunaria] });
}
function makeTournament(id, exitTo) {
  const masters = [
    ['Mistrzyni Flora', [['borowik', 52], ['liananda', 52], ['krolowaroju', 53], ['omszak', 52], ['cytrusowiec', 53]], 'Roślinne i owadzie Solki to moja specjalność!'],
    ['Mistrz Pedro', [['twierdzozaur', 53], ['gorazolw', 53], ['polarnygigant', 54], ['goralodowa', 53], ['gorskimis', 54]], 'Skała i lód. Nic ich nie skruszy!'],
    ['Mistrzyni Noche', [['ciennocy', 54], ['nocnylowca', 54], ['czarnymruk', 54], ['skrytokrab', 54], ['cieniowaz', 55]], 'W ciemności moje Solki są najsilniejsze...'],
    ['Mistrz Ramón', [['plomieniogar', 55], ['fajerwerk', 55], ['burzokrol', 55], ['gromopies', 55], ['slonecznyptak', 56]], 'Ogień i błyskawice! Gotowa?'],
  ];
  const spots = [[1, 18, 'right'], [5, 14, 'left'], [1, 10, 'right'], [5, 6, 'left']];
  const npcs = masters.map(([name, team, hello], k) => addNpc(`master${k}`, { x: spots[k][0], y: spots[k][1], dir: spots[k][2], name, long: k % 2 === 0,
    pal: NPC_PALS[(k * 3 + 1) % NPC_PALS.length],
    trainer: { team, money: 5000, healAfter: true, challenge: ['Witaj na Wielkim Turnieju Solarii!', hello], lose: ['Jesteś wspaniała! Idź dalej.'],
      after: ['Następny Mistrz czeka wyżej.'] } }));
  npcs.push(addNpc('aurora', { x: 3, y: 2, dir: 'down', name: 'Mistrzyni Aurora', long: true, wait: true,
    pal: { h: '#f2e6b0', s: '#f2c29b', e: '#222', r: '#ffffff', b: '#d4a020', k: '#333' },
    trainer: { needs: ['master0', 'master1', 'master2', 'master3'], team: [['konstelacja', 56], ['selenis', 56], ['flamencoperz', 57], ['wichrolot', 57], ['krabotwierdza', 57], ['ametystor', 58]], money: 10000,
      challenge: ['Więc to Ty! Słyszałam o Tobie wiele dobrego.', 'Jestem Aurora, Mistrzyni Solarii.', 'Pokaż mi, jak bardzo kochasz swoje Solki!'],
      lose: ['To było piękne...', 'Twoje Solki walczyły z całego serca.', 'Od dziś to Ty jesteś Mistrzynią Solarii!'],
      after: ['Gratulacje, Mistrzyni!'],
      onWin: () => { state.flags.champion = true; },
      after_battle: () => startEnding() } }));
  interior(id, { name: 'Wielki Turniej Solarii', floor: 'O', floorColor: ['#fff3d0', '#f5e2b0'],
    rows: ['XXXXXXX', 'XKOOOKX', ...Array(21).fill('XOOOOOX'), 'XXXEXXX'],
    warps: { '3,23': exitTo }, npcs });
}
// Spotkania z Leo w drodze
const LEO_PAL = { h: '#1b1b1b', s: '#d9a27a', e: '#222', r: '#2f7fd8', b: '#444444', k: '#c0392b' };
function leoMeet(id, map, x, y, dir, teamFn, hello, bye, reward) {
  addNpc(id, { x, y, dir, name: 'Leo', long: false, pal: LEO_PAL, hideIf: () => !!state.beaten[id],
    trainer: { team: teamFn, money: 0, challenge: hello, lose: bye, after: bye, noWhiteoutHeal: true, leo: true, reward } });
  if (map) MAPS[map].npcs.push(id);
}
function startLegend(id, level) {
  enterBattle({ wild: true, legend: true, foes: [makeMon(id, level)], onEnd: res => { if (res === false) whiteout(); } });
}


// =====================================================================
//  POSTACIE NA TRASACH (trasa ustawia im miejsce) I ZADANIA
// =====================================================================
const sayItem = k => `Dostajesz: ${ITEMS[k].name}!`;
// Trasa 2: zgubiony Ćwirek dziewczynki z Molinos
addNpc('cwirek_zgubiony', { name: 'Ćwirek', creature: 'cwirek', pet: true, hideIf: () => !!state.flags.cwirek_found,
  talk: () => ({ lines: ['Ćwirek: Ćwir? Ćwir-ćwir!', 'Ćwirek ma na nóżce niebieską wstążkę. Ktoś go chyba szuka!', 'Ćwirek siada Ci na ramieniu. Zabierzesz go do Molinos?'],
    opts: { onEnd: () => { state.flags.cwirek_found = true; save(); } } }) });
// Trasa 4: listonosz z listem do latarnika
addNpc('listonosz', { name: 'Listonosz Correo', long: false,
  pal: { h: '#5a3a22', s: '#d9a27a', e: '#222', r: '#f2c230', b: '#2a4f8a', k: '#333' },
  talk: () => {
    if (state.flags.list) return state.flags.latarenka ? ['Faro dostał list? To dobrze. Wiatr tutaj zwiewa mi czapkę co pięć minut!']
      : ['Latarnik Faro mieszka w latarni w Port Marisol. Na samym wschodzie miasta!'];
    return { lines: ['Uff, ale wieje na tych klifach! Torba mi ciąży...', 'Słuchaj, idziesz do Port Marisol? Mam list do latarnika Faro.',
      'Zaniesiesz mu? Ja muszę jeszcze obejść całą Trasę 3.', sayItem('list')],
      opts: { onEnd: () => { state.flags.list = true; state.bag.list = 1; save(); } } };
  } });
// Trasa 4: druga walka z Leo
leoMeet('leo2', null, 0, 0, 'up', () => [[rivalAt(1), 18], ['cwirek', 16]],
  ['Hej! Wreszcie Cię dogoniłem!', 'Mój Solek urósł. Zobaczmy, kto jest lepszy!'], ['Znowu przegrałem?! Dobra, trenuję dalej. Do zobaczenia!', 'Masz, weź to. Mi i tak spadał ze spodni!'], { pas: 1 });
// Trasa 5: Klub Cienia kradnie lampiony z festynu w Fieście
addNpc('cien_r5a', { name: 'Członek Klubu Cienia', pal: SHADOW_PAL,
  trainer: { team: [['cienius', 21], ['mrokoperz', 21]], money: 600, challenge: ['Klub Cienia zgasi Wielkie Słońce!', 'Nie przeszkadzaj nam!'],
    lose: ['Grr... Zapamiętamy Cię!'], after: ['Mój kolega niesie lampiony z festynu. Nie dostaniesz ich!'] } });
addNpc('cien_r5b', { name: 'Członek Klubu Cienia', pal: SHADOW_PAL,
  trainer: { team: [['smuzek', 22], ['cienius', 21]], money: 700, reward: { lampiony: 1 },
    challenge: ['Te lampiony? Zabraliśmy je z Fiesty.', 'Im mniej świateł, tym dłuższa noc! Nie oddam!'],
    lose: ['Grr... Dobra, bierz te lampiony!', sayItem('lampiony'), 'Nasza szefowa jest w Castillo. Ona Ci pokaże!'],
    after: ['Nasza szefowa jest w Castillo. Ona Ci pokaże!'] } });
// Trasa 7: nagroda za pokonanie wszystkich na moście
addNpc('most_nagroda', { name: 'Kapitanka Mostu', long: true,
  pal: { h: '#e0a030', s: '#f2c29b', e: '#222', r: '#3a7bd0', b: '#2a4f8a', k: '#333' },
  talk: () => {
    const all = MAPS.trasa7.bridge || [], left = all.filter(id => !state.beaten[id]).length;
    if (state.flags.most_nagroda) return ['Pięć walk z rzędu! O Tobie będą śpiewać na tym moście.'];
    if (left) return [`To Błękitny Most! Kto pokona wszystkich ${all.length} trenerów na moście, dostaje nagrodę.`, `Zostało Ci jeszcze: ${left}.`];
    return { lines: ['Pokonałaś wszystkich na moście! Brawo!', 'Masz, oto nagroda: 3 Superkule i Odżywka!'],
      opts: { onEnd: () => { state.flags.most_nagroda = true; state.bag.superkula += 3; state.bag.odzywka += 1; save(); } } };
  } });
addNpc('werbownik', { name: 'Werbownik Klubu Cienia', pal: SHADOW_PAL,
  trainer: { team: [['mrokoperz', 28], ['cienius', 29]], money: 900,
    challenge: ['Gratulacje, przeszłaś przez most! Jesteś silna.', 'Może dołączysz do Klubu Cienia? Mamy fajne peleryny!', 'Nie? No to sprawdzimy, jak bardzo jesteś silna!'],
    lose: ['Ech... Szefowa mówiła, żebym szukał silnych trenerów. Ale nie AŻ tak silnych.'],
    after: ['Klub Cienia czeka w lesie za Azulejo. Uważaj na drogowskazy!'] } });
// Trasa 8 i Zielony Las
addNpc('strazniczka', { name: 'Strażniczka Leśna Gaia', long: true,
  pal: { h: '#3a2a1a', s: '#d9a27a', e: '#222', r: '#3aa35b', b: '#2d6a4f', k: '#333' },
  talk: () => ['Za mną zaczyna się Zielony Las. Łatwo w nim zabłądzić!', 'Ktoś z Klubu Cienia poprzekręcał drogowskazy. Jeśli jakiś wskazuje głupoty, obróć go!',
    'I patrz na świetliki. Zawsze latają wzdłuż dobrej drogi.', 'Aha, chłopak w niebieskiej bluzie pobiegł do lasu godzinę temu. Wyglądał na zgubionego...'] });
addNpc('leo_las', { name: 'Leo', long: false, pal: LEO_PAL, hideIf: () => !!state.flags.leo_las,
  talk: () => ({ lines: ['Ach, to Ty! Uff... Kręcę się w kółko od godziny.', 'Klub Cienia poprzekręcał drogowskazy. Ich Kapitan siedzi w Bosque i nikogo nie wypuszcza na zachód.',
    'Wiesz co? Pójdę za świetlikami. Spotkamy się w Bosque!', 'Masz, weź te soki. Mnie się już nie przydadzą, mam w plecaku same okruszki.', 'Dostajesz 2 Duże Soki!'],
    opts: { onEnd: () => { state.flags.leo_las = true; state.bag.duzysok += 2; save(); } } }) });
// Trasa 10: Nico zdradza hasło, astronomka i odłamki gwiazd
addNpc('nico', { name: 'Nico z Klubu Cienia', pal: SHADOW_PAL, long: false,
  talk: () => {
    if (state.beaten.sombra) return ['Zdjąłem czarną pelerynę. Teraz pomagam w obserwatorium w Lunie!', 'Gwiazdy są piękniejsze, kiedy noc jest długa.'];
    const lines = ['Spokojnie, nie będę walczyć. Mam dość.', 'Szefowa Sombra nie jest zła. Ona naprawdę kocha nocne Solki.',
      'Ale zgaszenie słońca? Moja babcia hoduje pomarańcze. Co by z nimi było?', 'Gdyby tylko ktoś obudził Lunarię... Podobno śpi gdzieś w zamku w Castillo.'];
    if (!state.flags.haslo) lines.push('Słuchaj. Na Zamkowym Gościńcu stoi nasz posterunek. Hasło to „Kołysanka Lunarii”.', 'Tylko nie mów, że to ode mnie!');
    else lines.push('Pamiętasz hasło? „Kołysanka Lunarii”. Ciii!');
    return { lines, opts: { onEnd: () => { state.flags.haslo = true; save(); } } };
  } });
addNpc('astronomka', { name: 'Astronomka Estrella', long: true,
  pal: { h: '#3a2a5a', s: '#f2c29b', e: '#222', r: '#2fae9a', b: '#1f3a6a', k: '#333' },
  talk: () => {
    if (state.flags.teleskop) return ['W wieży zamku w Castillo coś śpi i świeci srebrnie... Ciekawe, co to jest?'];
    const n = state.bag.odlamek || 0;
    if (n < 3) return ['Mój teleskop się rozbił! Odłamki soczewki rozsypały się po całej polanie.', `Znajdziesz je? Potrzebuję trzech. Masz już: ${n}.`];
    return { lines: ['Moje odłamki! Wszystkie trzy! Zaraz złożę soczewkę...', 'Gotowe. Popatrz przez teleskop!',
      'Przez teleskop widać zamek w Castillo. W najwyższej wieży, na poduszce z chmur, śpi srebrny Solek.', 'Wokół niego krążą nuty. Jakby ktoś nucił kołysankę przez sen...',
      'Astronomka: To musi być Lunaria! Opowiedz o tym Sombrze, jeśli ją spotkasz.', 'Weź to w podziękowaniu.', 'Dostajesz: Gwiezdny Pył i 2 Hiperkule!'],
      opts: { onEnd: () => { state.flags.teleskop = true; state.bag.odlamek = 0; state.bag.pyl++; state.bag.hiperkula += 2; save(); } } };
  } });
// Trasa 11: posterunek Klubu Cienia
addNpc('posterunek', { name: 'Członek Klubu Cienia', pal: SHADOW_PAL, long: true,
  talk: () => state.beaten.sombra ? ['Posterunek zamknięty. Wracam do domu, do Luny.']
    : state.flags.haslo ? ['Hasło się zgadza. Idź, szefowa i tak Cię nie wpuści.'] : ['Stój! Dalej jest Castillo. Bez hasła nie przejdziesz!', 'Hasło zna każdy członek Klubu. Ty nie znasz, prawda?'] });
// Trasa 12: schronisko w śniegu
addNpc('ratownik', { name: 'Ratownik Górski Íñigo', long: false,
  pal: { h: '#5a3a22', s: '#f2c29b', e: '#222', r: '#e8453a', b: '#c0392b', k: '#333' },
  talk: () => ({ lines: ['Zimno? Masz, gorąca czekolada z cynamonem! Twoje Solki też dostaną.', 'Twoje Solki są wypoczęte i pełne sił!',
    'Uważaj na lód dalej. Raz ruszysz, to jedziesz, aż na coś wpadniesz!'], opts: { onEnd: healTeam } }) });
addNpc('narciarz', { name: 'Narciarz Pepe', long: false,
  talk: () => state.flags.narciarz ? ['Dzięki jeszcze raz! Następnym razem jadę w kasku i z mapą.']
    : { lines: ['Pomocy! Wjechałem w zaspę i utknąłem!', 'Odkopujesz Narciarza Pepe ze śniegu...', 'Uff! Dziękuję! Masz, to moja szczęśliwa Hiperkula.', sayItem('hiperkula')],
        opts: { onEnd: () => { state.flags.narciarz = true; state.bag.hiperkula++; save(); } } } });
// Trasa 13: strażnik Bramy Odznak
addNpc('straznik_bramy', { name: 'Strażnik Bramy Odznak', long: true,
  pal: { h: '#c4c4c4', s: '#f0c09a', e: '#222', r: '#d4a020', b: '#5b3a8e', k: '#333' },
  talk: () => state.badges.length >= 8 ? ['Osiem odznak! Brama jest otwarta. Za Jaskinią Szczytu czeka Cumbre!', 'W jaskini są ciężkie głazy. Pchaj je z głową!']
    : ['Za mną jest Jaskinia Szczytu, a za nią Cumbre i Wielki Turniej.', `Wchodzą tylko trenerzy z 8 odznakami. Masz ich: ${state.badges.length}.`] });

// =====================================================================
//  BUDOWA ŚWIATA
// =====================================================================
for (let ci = 2; ci <= 12; ci++) buildCity(ci);
buildWorld();
// =====================================================================
//  WODA I WĘDKOWANIE
// =====================================================================
// stawy/jeziora: [mapa, ziarno, szer. min–max, wys. min–max]; łowisko: [gatunek, waga] (mniejsza waga = rzadszy)
const WATERS = {
  side4:   { pond: [7, 9, 4, 5], fish: [['pluskacz', 40], ['muszelek', 30], ['kropelka', 20], ['zolwik', 12], ['pulpi', 3]] },
  side9:   { pond: [7, 9, 4, 5], fish: [['pluskacz', 35], ['szkliwka', 30], ['zolwik', 20], ['lodorybka', 8]] },
  route14: { pond: [4, 6, 3, 4], fish: [['lodorybka', 60], ['pluskacz', 25], ['kropelka', 15]] },
};
function addPond(m, seed, [w0, w1, h0, h1]) {
  const R = rng(seed), rows = m.rows.map(r => r.split('')), W = m.w, H = m.h;
  const taken = new Set([...m.npcs.map(id => NPCS[id].x + ',' + NPCS[id].y), ...m.items.map(i => i.x + ',' + i.y),
    ...(m.bushes || []).map(b => b.x + ',' + b.y), ...Object.keys(m.texts || {}), ...Object.keys(m.warps)]);
  const okTile = c => c === '.' || c === '"' || c === ',' || c === '#' || c === '&';
  const walk = c => c === '.' || c === '"' || c === ',' || c === '=';
  for (let tries = 0; tries < 600; tries++) {
    const w = w0 + Math.floor(R() * (w1 - w0 + 1)), h = h0 + Math.floor(R() * (h1 - h0 + 1));
    const x0 = 2 + Math.floor(R() * (W - 3 - w)), y0 = 3 + Math.floor(R() * (H - 5 - h));
    let ok = true, shore = 0, byPath = false;
    for (let y = y0 - 1; y <= y0 + h && ok; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
      const inside = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
      if (inside) { if (!okTile(rows[y][x]) || taken.has(x + ',' + y)) { ok = false; break; } }
      else { if (rows[y][x] === '=') byPath = true; if (walk(rows[y][x]) && !taken.has(x + ',' + y)) shore++;
             if (taken.has(x + ',' + y) || rows[y][x] === 'N' || rows[y][x] === 'n') { ok = false; break; } }
    }
    if (!ok || shore < 4 || (!byPath && tries < 400)) continue;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) rows[y][x] = '~';
    m.rows = rows.map(r => r.join(''));
    return true;
  }
  return false;
}
for (const id in WATERS) {
  const m = MAPS[id], W_ = WATERS[id], lv = (BRANCHES.find(b => b.id === id) || ICEPASS).lv;
  if (!addPond(m, id.length * 7717 + id.charCodeAt(id.length - 1) * 31, W_.pond)) console.warn('brak stawu', id);
  m.fish = W_.fish.map(([sp, w]) => STARTER_IDS.includes(sp) ? [sp, 30, 35, w, STARTER_OPEN] : [sp, lv[0], lv[1], w]);
}

// --- Zadania w miastach ---
addNpc('alma', { x: 18, y: 8, dir: 'down', name: 'Kartografka Alma', long: true,
  pal: { h: '#8a3a1a', s: '#f2c29b', e: '#222', r: '#3a7bd0', b: '#7a5230', k: '#333' },
  talk: () => {
    if (state.bag.paczka) return { lines: ['Paczka od profesora Floresty? Wreszcie! To moje nowe atramenty.', 'Zrobiłam właśnie świeżą mapę Solarii. Weź ją, przyda Ci się w drodze!',
      sayItem('mapa'), 'Mapę znajdziesz w plecaku. Taka sama wisi w każdym Domu Uzdrowiciela.'],
      opts: { onEnd: () => { state.bag.paczka = 0; state.bag.mapa = 1; state.flags.paczka = true; save(); } } };
    if (state.bag.mapa) return ['Rysuję mapy całej Solarii. Trasy są teraz dłuższe niż kiedyś... albo to ja się starzeję.', 'Za Molinos droga skręca na południe, nad morze.'];
    return ['Jestem kartografką. Czekam na paczkę od profesora Floresty z Naranji.'];
  } });
MAPS.city2.npcs.push('alma');
addNpc('ines_molinos', { x: 18, y: 8, dir: 'down', name: 'Dziewczynka Inés', long: true,
  pal: { h: '#e0a030', s: '#f2c29b', e: '#222', r: '#3a7bd0', b: '#8e5bd0', k: '#333' },
  talk: () => {
    if (state.flags.cwirek_dar) return ['Ćwirek nie odstępuje mnie na krok! Dziękuję jeszcze raz!'];
    if (state.flags.cwirek_found) return { lines: ['Ćwirek!!! Znalazłaś go! Z niebieską wstążką, to on!', 'Uciekł mi, kiedy wiatraki zaczęły się kręcić. Boi się ich.',
      'Masz, weź to. To moje oszczędności... i Superkule od taty.', 'Dostajesz 3 Superkule i 500 monet!'],
      opts: { onEnd: () => { state.flags.cwirek_dar = true; state.bag.superkula += 3; state.money += 500; save(); } } };
    return ['Mój Ćwirek zginął! Ma niebieską wstążkę na nóżce.', 'Ostatnio widziałam go na Trasie 2, przy wiatrakach...'];
  } });
MAPS.city3.npcs.push('ines_molinos');
addNpc('festyn', { x: 18, y: 8, dir: 'down', name: 'Organizatorka Festynu', long: true,
  pal: { h: '#1b1b1b', s: '#c98d64', e: '#222', r: '#d94a6a', b: '#f2c230', k: '#333' },
  talk: () => {
    if (state.flags.lampiony) return ['Lampiony świecą jak nigdy! Festyn trwa do rana!'];
    if (state.bag.lampiony) return { lines: ['Nasze lampiony! Gdzie je znalazłaś?', 'Klub Cienia? Ukradli je, żeby noc była ciemniejsza? Co za pomysł!',
      'Dziękuję! Bez lampionów nie byłoby festynu. Weź nagrodę!', 'Dostajesz 3 Superkule i 2 Odżywki!'],
      opts: { onEnd: () => { state.flags.lampiony = true; state.bag.lampiony = 0; state.bag.superkula += 3; state.bag.odzywka += 2; save(); } } };
    return ['Ktoś ukradł lampiony na festyn! Bez nich nie zaczniemy.', 'Widziano ludzi w czarnych pelerynach na Kaktusowym Szlaku, na południe stąd.'];
  } });
MAPS.city6.npcs.push('festyn');
// Ciemne groty: podpowiedź o Latarence
['grota_a', 'grota_b'].forEach(id => { MAPS[id].onEnter = () => {
  if (state.bag.latarenka || state.flags.grota_ciemno) return null;
  state.flags.grota_ciemno = true; save();
  return ['Ale tu ciemno! Ledwo widać ścieżkę.', 'Latarnik Faro w Port Marisol ma podobno starą latarenkę...'];
}; });
// Wędkarz w Port Marisol daje wędkę
addNpc('wedkarz', { x: 18, y: 20, dir: 'left', name: 'Wędkarz Pablo', long: true,
  talk: () => {
    if (!state.bag.wedka && !state.flags.wedka) return { lines: ['Ahoj! Wiesz, że ryby to też Solki?', 'W trawie ich nie znajdziesz. Mieszkają w wodzie!',
      'Masz, weź moją zapasową wędkę.', 'Dostajesz: Wędka!', 'Stań przy wodzie, odwróć się do niej i naciśnij Enter.', 'Nie zawsze coś bierze, trzeba mieć cierpliwość. Rzadkie Solki biorą najrzadziej!'],
      opts: { onEnd: () => { state.bag.wedka = 1; state.flags.wedka = true; save(); } } };
    return { lines: ['Jak tam ryby? Woda jest na Złotych Wydmach, w Grocie Flamenco, na Plaży Muszelek, w Jeziorze Gwiazd i wysoko w górach.',
      'Podobno od kiedy mamy nową Mistrzynię Solarii, na Plaży Muszelek bardzo rzadko bierze dzika Pulpi!'] };
  } });
MAPS.city4.npcs.push('wedkarz');
// Trasa 1 <-> Alcantara
for (let x = 7; x <= 12; x++) MAPS.route1.warps[`${x},0`] = { map: 'city2', x: 13 + Math.max(0, Math.min(3, x - 8)), y: 20, dir: 'up' };
for (let k = 0; k < 4; k++) MAPS.city2.warps[`${13 + k},21`] = { map: 'route1', x: 8 + Math.min(k, 3), y: 1, dir: 'down' };
MAPS.route1.wild = wildTable(1, [2, 5]);
// Leo
leoMeet('leo3', 'city6', 15, 9, 'down', () => [[rivalAt(2), 30], ['cwirlot', 28], ['psotnik', 28]],
  ['Fiesta to moje ulubione miasto!', 'Ale walka jest jeszcze lepsza niż festyn!'], ['Ole... Wygrałaś. Idę na churrosy z rozpaczy.', 'Weź moje okulary. Podobno w nich Solki szybciej się uczą!'], { okulary: 1 });
addNpc('leo4', { x: 7, y: 19, dir: 'down', name: 'Leo', long: false, pal: LEO_PAL, hideIf: () => !!state.beaten.leo4,
  talk: () => ({ lines: ['Jesteś! Czekałem na Ciebie.', 'Dowiedziałem się, że w zamku jest trzech członków Klubu Cienia i Szefowa Sombra.',
    'Jednego biorę na siebie. Ty zajmij się resztą!', 'Masz, weź mój koszyk z jedzeniem. I odpocznijcie chwilę.', 'Twoje Solki są w pełni sił!'],
    opts: { onEnd: () => { state.beaten.leo4 = true; if (!state.flags.dar_leo4) { state.bag.koszyk++; state.flags.dar_leo4 = true; } healTeam(); save(); } } }) });
MAPS.city10.npcs.push('leo4');
leoMeet('leo5', 'city12', 7, 19, 'down', () => [[rivalAt(3), 55], ['wichrolot', 53], ['ogar', 53], ['burzokrol', 54], ['glazokrab', 52]],
  ['Tak myślałem, że Cię tu spotkam.', 'Razem pokonaliśmy Klub Cienia. Jesteś moją najlepszą przyjaciółką!', 'Ale przyjaciele też mogą być rywalami. Ostatnia walka przed Turniejem. Tylko Ty i ja!'],
  ['Jesteś najlepsza, wiesz? Idź i wygraj ten Turniej!', 'Będę trzymał kciuki!', 'Weź mój najcenniejszy zwój. Mnie i tak nie wychodzi ta burza...'], { zw_burza: 1 });
addNpc('cien_bosque', { x: 3, y: 8, dir: 'up', name: 'Kapitan Klubu Cienia', pal: SHADOW_PAL, sight: 3,
  trainer: { team: [['mroczek', 36], ['mrokoperz', 37], ['skrytek', 37]], money: 1500,
    challenge: ['Ha! Las należy teraz do Klubu Cienia!', 'Nikt nie przejdzie na zachód!'],
    lose: ['Ojej... Jesteś silna.', 'Myślisz, że jesteśmy źli? My tylko chcemy, żeby nocne Solki mogły się wyspać.',
           'Noce są coraz krótsze, odkąd Lunaria zasnęła. Szefowa Sombra mówi, że to wina słońca.', 'Zmykam do zamku w Castillo!'], after: ['...'] }, hideIf: () => !!state.beaten.cien_bosque });
MAPS.city8.npcs.push('cien_bosque');
addNpc('leo_bosque', { x: 17, y: 7, dir: 'left', name: 'Leo', long: false, pal: LEO_PAL, hideIf: () => !!state.flags.leo_druzyna,
  talk: () => {
    if (!state.beaten.cien_bosque) return ['Ech... Kapitan Klubu Cienia mnie pokonał. Wszystkie moje Solki są zmęczone.',
      'Stoi przy zachodnim wyjściu z osady i nikogo nie przepuszcza.', 'Ty jesteś silniejsza ode mnie. Pokonasz go? Proszę!'];
    return { lines: ['Udało Ci się! Pokonałaś Kapitana!', 'Wiesz co? Zawsze chciałem z Tobą wygrywać. Ale Klub Cienia to coś ważniejszego niż nasze zawody.',
      'Od teraz jesteśmy drużyną! Ty walczysz, a ja zbieram wiadomości o Klubie.', 'Masz, weź te Odżywki. Spotkamy się w Castillo!', 'Dostajesz 2 Odżywki!'],
      opts: { onEnd: () => { state.bag.odzywka += 2; state.flags.leo_druzyna = true; save(); } } };
  } });
MAPS.city8.npcs.push('leo_bosque');
// --- Postacie poboczne ---
// Stary latarnik w Port Marisol: legenda o Solarionie i Lunarii
addNpc('latarnik', { x: 26, y: 13, dir: 'left', name: 'Latarnik Faro', long: true,
  pal: { h: '#e8e8e8', s: '#d9a27a', e: '#222', r: '#2a4f8a', b: '#1f3a6a', k: '#333' },
  talk: () => (state.bag.list && !state.flags.latarenka)
    ? { lines: ['List? Do mnie? Od mojej siostry z Molinos!', 'Ojej, pisze, że jej Ćwirek się znalazł. Ale się cieszę!',
        'Dziękuję, dziecko. Weź moją starą Latarenkę. W Grocie Flamenco jest ciemno jak w nocy.', sayItem('latarenka'), 'Z Latarenką zobaczysz w ciemnych grotach dużo więcej!'],
        opts: { onEnd: () => { state.bag.list = 0; state.bag.latarenka = 1; state.flags.latarenka = true; save(); } } }
    : state.beaten.sombra
    ? ['Słyszałem, że Lunaria znów śpiewa! Teraz noc jest długa, a dzień jasny. Tak jak dawniej.', 'Mój latarniany Pluskacz wreszcie się wysypia. Dziękuję, dziecko.']
    : ['Opowiem Ci starą legendę. Dawno temu były dwa duchy: Solarion, duch Słońca, i Lunaria, duch Nocy.',
       'Byli jak brat i siostra. Solarion dawał światło i ciepło, a Lunaria kołysanką sprowadzała spokojny sen.',
       'Ale sto lat temu Lunaria zasnęła i nikt nie wie, gdzie. Od tamtej pory słońce świeci coraz dłużej.',
       'Moja latarnia jest coraz mniej potrzebna. Noce są takie krótkie...', 'Ciekawe, kto obudzi Lunarię.'] });
MAPS.city4.npcs.push('latarnik');
// Noemi w Lunie: jej Mrokoperz nie może spać
addNpc('noemi', { x: 20, y: 8, dir: 'down', name: 'Noemi', long: true,
  pal: { h: '#3a2a5a', s: '#f2c29b', e: '#222', r: '#8e5bd0', b: '#5b3a8e', k: '#333' },
  talk: () => {
    if (state.beaten.sombra) {
      if (!state.flags.noemi_dar) return { lines: ['Mój Mrokoperz śpi jak suseł! Noc jest znowu długa!', 'To dzięki Tobie, prawda? Weź to, to mój skarb.', 'Dostajesz: Gwiezdny Pył!'],
        opts: { onEnd: () => { state.flags.noemi_dar = true; state.bag.pyl++; save(); } } };
      return ['Mrokoperz chrapie. Ciii!'];
    }
    if (state.flags.noemi_borowka) return ['Mrokoperz trochę się zdrzemnął. Ale noc jest za krótka, żeby się wyspał...',
      'Mama mówi, że Klub Cienia chce zgasić słońce. Ja nie chcę, żeby było zawsze ciemno. Chcę tylko, żeby noc była długa.'];
    if (state.bag.borowka > 0) return { lines: ['Mój Mrokoperz nie może zasnąć. Noce są takie krótkie...', 'Och, masz Borówkę! Podobno uspokaja Solki. Mogę ją dostać?',
      'Dajesz Noemi Borówkę.', 'Dziękuję! Masz, weź moje Nocne Solkule. Są najlepsze w ciemności!', 'Dostajesz 3 Nocne Solkule!'],
      opts: { onEnd: () => { state.bag.borowka--; state.bag.nocnakula += 3; state.flags.noemi_borowka = true; save(); } } };
    return ['Mój Mrokoperz nie może zasnąć. Noce są takie krótkie...', 'Gdybym miała Borówkę... Podobno uspokaja Solki. Rośnie na krzakach przy drogach.'];
  } });
MAPS.city9.npcs.push('noemi');
// Sombra po walce wraca do Luny
addNpc('sombra_luna', { x: 11, y: 8, dir: 'down', name: 'Sombra', long: true,
  pal: { h: '#5a2a7a', s: '#e8c0a0', e: '#e8453a', r: '#1a1424', b: '#3a3050', k: '#111' }, showIf: () => !!state.beaten.sombra,
  talk: () => ['Och, to Ty. Wróciłam do Luny.', 'Lunaria śpiewa co noc. Moje Cieniusie śpią spokojnie, a rano wszystkie Solki witają słońce.',
    'Myślałam, że trzeba wybrać: albo dzień, albo noc. A trzeba było tylko obudzić Lunarię.', 'Przepraszam za cały ten kłopot.'] });
MAPS.city9.npcs.push('sombra_luna');
// Legendy
addNpc('legend_mistral', { x: 26, y: 8, dir: 'down', name: 'Mistral', creature: 'mistral',
  showIf: () => state.badges.length >= 8, hideIf: () => !!state.caught.mistral,
  talk: () => ({ lines: ['Wszystkie wiatraki kręcą się naraz...', 'To legendarny Mistral!'], opts: { onEnd: () => startLegend('mistral', 50) } }) });
MAPS.city3.npcs.push('legend_mistral');
addNpc('legend_solarion', { x: 20, y: 8, dir: 'down', name: 'Solarion', creature: 'solarion',
  showIf: () => !!state.flags.champion, hideIf: () => !!state.caught.solarion,
  talk: () => ({ lines: ['Wielkie Słońce świeci ciepło i łagodnie...', 'To Solarion, duch słońca! Obok niego słychać cichutką kołysankę Lunarii.',
    'Solarion kłania się. Chyba dziękuje, że jego siostra znów śpiewa.', 'Teraz chce sprawdzić, czy jesteś prawdziwą Mistrzynią!'],
    opts: { onEnd: () => startLegend('solarion', 58) } }) });
MAPS.city12.npcs.push('legend_solarion');

// rozmiary map
for (const id in MAPS) { const m = MAPS[id]; m.id = id; m.w = m.rows[0].length; m.h = m.rows.length; m.items = m.items || []; }

// =====================================================================
//  DUŻE WIATRAKI (kraina wiatraków): każdy & zamienia się w wiatrak 2×2,
//  ale tylko tam, gdzie nie zasłoni ścieżki, postaci ani przedmiotu i nie odetnie żadnego pola
// =====================================================================
function placeMills(m, want = 0) {
  const W = m.w, H = m.h, rows = m.rows.map(r => r.split(''));
  const spots = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === '&') { spots.push([x, y]); rows[y][x] = '.'; }
  const busy = new Set([...m.npcs.map(id => NPCS[id].x + ',' + NPCS[id].y), ...(m.items || []).map(i => i.x + ',' + i.y),
    ...(m.bushes || []).map(b => b.x + ',' + b.y), ...Object.keys(m.texts || {}), ...Object.keys(m.warps), ...Object.keys(m.winds || {}),
    ...(m.boulders || []).map(b => b.x + ',' + b.y)]);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : rows[y][x];
  const walk = (x, y) => { const c = at(x, y); return !SOLID.has(c) || !!LEDGE_DIR[c] || !!m.warps[x + ',' + y]; };
  const reach = () => {   // pola osiągalne z przejść na brzegu mapy
    const seen = new Set(), q = [];
    for (const k in m.warps) { const [x, y] = k.split(',').map(Number); if (walk(x, y)) { seen.add(k); q.push([x, y]); } }
    while (q.length) { const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (!seen.has(k) && walk(nx, ny)) { seen.add(k); q.push([nx, ny]); } } }
    return seen;
  };
  const ground = c => c === '.' || c === ',';
  const sky = c => c === '.' || c === ',' || c === '#' || c === 'T' || c === 'Y';   // nad wiatrakiem: ziemia albo drzewa
  const tryAt = (bx, by) => {   // lewy dolny róg wiatraka 2×2
    const foot = [[bx, by], [bx + 1, by], [bx, by - 1], [bx + 1, by - 1]];
    if (bx < 1 || by - 3 < 0 || bx + 2 > W - 1 || by > H - 3) return false;
    if (!foot.every(([x, y]) => ground(at(x, y)) && !busy.has(x + ',' + y))) return false;
    // wokół zostaje wolne miejsce: żadnej ścieżki, przejścia, postaci ani drugiego wiatraka tuż obok
    for (let y = by - 2; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 2; x++)
      if (isPathCh(at(x, y)) || at(x, y) === '%' || ROOF_CH.includes(at(x, y)) || WALL_CH.includes(at(x, y)) || busy.has(x + ',' + y)) return false;
    // pod spodem nie rośnie drzewo (korona zasłoniłaby podstawę)
    for (let x = bx; x <= bx + 1; x++) if (!ground(at(x, by + 1)) && at(x, by + 1) !== '"') return false;
    // dach i skrzydła wystają 2 pola w górę: nie mogą zasłaniać trawy, ścieżki ani postaci
    for (let y = by - 3; y <= by - 2; y++) for (let x = bx; x <= bx + 1; x++) if (!sky(at(x, y)) || busy.has(x + ',' + y)) return false;
    const before = reach();
    foot.forEach(([x, y]) => { rows[y][x] = '%'; });
    if (reach().size === before.size - foot.filter(([x, y]) => before.has(x + ',' + y)).length) return true;
    foot.forEach(([x, y]) => { rows[y][x] = '.'; });
    return false;
  };
  let placed = 0;
  for (const [sx, sy] of spots)
    if ([[sx, sy], [sx - 1, sy], [sx, sy + 1], [sx - 1, sy + 1]].some(([bx, by]) => tryAt(bx, by))) placed++;
  // za mało wiatraków (np. w Molinos): poszukaj innych bezpiecznych miejsc
  for (let y = 3; y < H && placed < want; y++) for (let x = 1; x < W && placed < want; x++) if (tryAt(x, y)) placed++;
  m.rows = rows.map(r => r.join(''));
  return placed;
}
for (const id in MAPS) if (MAPS[id].theme === 'wiatraki') placeMills(MAPS[id], /^city\d+$/.test(id) ? 3 : 0);
