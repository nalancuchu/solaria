// Krótkie sceny na szlaku. Odwiedzone miejsca w starych zapisach nie powtarzają wstępu.
ITEMS.aromat={name:'Cytrusowa Mgiełka',price:180,minBadges:1,desc:'Odstrasza słabsze Solki w trawie na 100 kroków.'};
for(let x=18;x<=21;x++) MAPS.city2.texts[x+',21']=['Dwie łapki stykają się pod łukiem. Trzecia nuta ledwo trzyma się kamienia…'];
MAPS.city9.texts['5,11']=['Ktoś narysował dziewczynkę w fioletowym szaliku. Kołysze małego Mrokoperza. Pod spodem dzieci podpisały się odciskami dłoni.'];
const arrivals = {
  city2:['W skalnej wnęce przy wejściu do Alcantary widać malowidło. Złoty i srebrny Solek trzymają się za łapki.', 'Spod srebrnej łapki biegną nuty. Deszcz zmył ostatnią z nich.'],
  city3:['Pod wiatrakiem coś chrapie. To nocne Solki! Zasnęły w samo południe, przy całym tym hałasie.'],
  city4:['Latarnik macha z daleka grubą księgą. Na okładce widać złotą i srebrną łapkę.'],
  city5:['Jeden po drugim gasną kryształy nad ulicą.', '„Już świt?” – dziwi się sprzedawczyni. „Przecież dopiero zapaliłam latarnie!”'],
  city6:['Zegar wybija północ. Muzycy grają na placu, gdy nagle… robi się jasno jak w dzień!', 'Kogut pieje w rytm muzyki. Nawet on stracił rachubę czasu.'],
  las:['Spomiędzy drzew dobiega melodia. Ktoś nuci trzy nuty i milknie. Obok drogowskazu widać fioletowy szalik.'],
  city8:['Za drzewami dwie czarne peleryny. Ktoś z Klubu Cienia układa w koszu śpiące Solki.', '„Ciii… Jeszcze chwila do świtu. Dajmy im pospać.”'],
  city9:['Na murze dzieci narysowały dziewczynkę w fioletowym szaliku. Kołysze w ramionach małego Mrokoperza.', 'Podpis pod rysunkiem brzmi „Sombra, najlepsza opiekunka w Lunie”.']
};
function storyArrival() {
  const lines=arrivals[cur.id];
  if (!lines || state.visited[cur.id] || state.beaten.sombra) return false;
  if(cur.id==='las') sfx('fragment');
  held.length=0; openDialog(lines); return true;
}
function letterNews() {
  return state.flags.cwirek_dar ? 'Pisze, że jej Ćwirek się znalazł. Ale się cieszę!' :
    'Pyta, czy wiatr nie przywiał do portu Ćwirka z niebieską wstążką. Tęskni za nim.';
}
MAPS.las.npcs.push(addNpc('nieznajoma',{name:'Nieznajoma',x:25,y:19,dir:'down',
  pal:NPCS.sombra_luna.pal, hideIf:()=>!!state.beaten.sombra ,
  talk:()=>{
    if(state.flags.uratowany) return ['Popatrz, już rusza skrzydełkiem. Słyszysz? Próbuje śpiewać ze mną.'];
    const lines=['Cii… Ten Mrokoperz zasnął w locie i uderzył w drzewo. Owinęłam go szalikiem.',
      'Wszyscy tak kochają słońce, że czasem zapominają o tych, którzy potrzebują nocy.'];
    if(!state.bag.borowka) return [...lines,'Przyniesiesz Borówkę? Rośnie na Trasie 8. Będę tutaj.'];
    return {lines:[...lines,'Dasz mu jedną Borówkę?'],opts:{choice:['Tak','Zostawię ją na później'],onChoice:i=>{
      if(i) return;
      state.bag.borowka--; state.flags.uratowany=true; save();
      openDialog(['Nieznajoma dzieli owoc na cztery kawałki. Mrokoperz wyjada jej z dłoni wszystkie po kolei.',
        '„Dziękuję. Może jeszcze kiedyś zaśpiewamy razem?”'],{voices:{1:NPCS.nieznajoma}});
    }}};
  }
}));
MAPS.las.npcs.push(addNpc('ranny',{creature:'mrokoperz',pet:true,x:26,y:19,
  hideIf:()=>!!state.beaten.sombra,
  talk:()=>state.flags.uratowany ? ['Mrokoperz macha do Ciebie zdrowym skrzydełkiem.'] :
    ['Mrokoperz leży zawinięty w szalik. Nieznajoma próbuje go uspokoić.']
}));
const leoBosqueTalk=NPCS.leo_bosque.talk;
NPCS.leo_bosque.talk=()=>{
  if(state.beaten.cien_bosque || state.flags.wsparcie) return leoBosqueTalk();
  return {lines:['Kapitan mnie pokonał. Chciałem pokazać, że dam sobie radę sam…', 'Co teraz?'],
    opts:{choice:['Poćwiczymy razem!','Ty zbierz wieści, ja zawalczę.'],onChoice:i=>{
      state.flags.wsparcie=i?'zwiad':'trening'; save();
      if(!i) healTeam();
      openDialog(i?['Wrócę do lasu. Sprawdzę, dokąd niosą te kołyski. Kapitan stoi przy zachodnim wyjściu!']:
        ['Po kilku próbach Leo znów się uśmiecha. Dzielicie się kanapkami. Drużyna odzyskuje siły!',
         '„Dzięki! Teraz Twoja kolej. Kapitan czeka na zachodzie.”'],{voices:{[i?0:1]:NPCS.leo_bosque}});
    }}};
};
const duoGuard=NPCS.city10_hq_g0;
duoGuard.name='Strażnicy Klubu';
Object.assign(duoGuard.trainer,{duo:true,team:[['cienius',41],['mrokoperz',41]],
  challenge:['Do wieży? Najpierw pokonajcie naszą dwójkę!',
    'Leo: Ty prowadź swojego Solka. Mój atakuje drugiego rywala. Kto skończy pierwszy, pomaga drugiemu!'],
  lose:['Gdzie się tak zgraliście?', 'Leo: Świetny z nas duet! Poszukajmy dwóch znaków na podłodze!']});
function castleHint() {
  if(!state.beaten.city10_hq_g0) return 'W zamku pokonaj z Leo strażników przy wejściu.';
  if(!state.flags.pieczec) return 'Stań na złotym słońcu po prawej stronie sali. Leo stoi na księżycu.';
  return !state.beaten.city10_hq_g1?'Pokonaj ostatniego strażnika po prawej stronie zamku.':'Porozmawiaj z Sombrą na górze sali.';
}
function castleStep() {
  if(cur.id!=='city10_hq'||state.beaten.sombra||state.flags.pieczec||P.y!==4||P.x!==9) return false;
  held.length=0;
  if(!state.beaten.city10_hq_g0) openDialog([castleHint()]);
  else {
    state.flags.pieczec=true; sfx('fragment'); save();
    openDialog(['Raz, dwa… teraz!','Naciskacie oba znaki naraz. Zamek rozbrzmiewa trzema nutami. Pieczęć pęka!'],{name:'Leo'});
  }
  return true;
}
function drawSeal(camX,camY) {
  if(cur.id!=='city10_hq'||state.beaten.sombra) return;
  for(const x of [3,9]) {
    const sx=x*TILE-camX, sy=4*TILE-camY;
    box(sx,sy,32,32,8,state.flags.pieczec?'#a1e7bb':x===9?'#ffdc62':'#b5cbff','#754429');
    text(x===9?'☀':'☾',sx+16,sy+16,'bold 24px','#633d22','center','middle');
  }
}
// Po powrocie Sombry jeden z domów mieści schronisko.
const shelter=MAPS.city9_h0;
NPCS.sombra_luna.talk=()=>{
  if (!state.flags.schronisko) { state.flags.schroniskoStart=true; save(); }
  else return ['Zajrzyj do naszego schroniska w domu pod Domem Uzdrowiciela. Wszyscy czekają!'];
  return ['Wróciłam do Luny i otworzyłam schronisko. Wejdź do domu po lewej, pod Domem Uzdrowiciela.',
  'W nocy śpiewamy, a rano otwieramy okna na oścież. Przydałyby się dwie Malinki do śniadania!'];
};
shelter.npcs.push(addNpc('opieka',{name:'Sombra',x:7,y:3,dir:'down',pal:NPCS.sombra_luna.pal,showIf:()=>!!state.beaten.sombra,
  talk:()=>{
    const f=state.flags;
    if(!f.schronisko) {
      f.schroniskoStart=true; save();
      if(state.bag.malinka<2) return ['Witaj w schronisku! Przyniesiesz dwie Malinki? Mieszam je z owsianką dla maluchów.'];
      return {lines:['Oddać dwie Malinki na śniadanie?'],opts:{choice:['Tak','Później'],onChoice:i=>{
        if(i) return;
        state.bag.malinka-=2; state.bag.hiperkula+=2; f.schronisko=f.nuty=true; save();
        openDialog(['Cieniusie wylizują miseczki. Dostajesz dwie Hiperkule!',
          'Chcę zapisać kołysankę dla dzieci. Poprosisz latarnika Faro w Port Marisol o nuty?'],{name:'Sombra'});
      }}};
    }
    if(!f.maNuty) return ['Faro ma w latarni księgę z nutami. Poprosisz go o kopię?'];
    if(f.melodia) return ['Teraz każda mała opiekunka zna ostatnią nutkę. Nawet mój Mrokoperz śpiewa!'];
    sfx('kolysanka');
    return {lines:['Wpisujesz ostatnią nutę w puste miejsce. Całe schronisko śpiewa z Wami!', 'Sombra daje Ci Gwiezdny Pył.'],
      opts:{onEnd:()=>{f.melodia=true; state.bag.pyl++; save();}}};
  }
}));
shelter.npcs.push(addNpc('podopieczny',{creature:'mrokoperz',pet:true,x:6,y:3,showIf:()=>!!state.beaten.sombra,
  talk:()=>['Mruuu… Chrrr…']}));
const faroTalk=NPCS.latarnik.talk;
NPCS.latarnik.talk=()=>{
  if(!state.flags.nuty||state.flags.maNuty||state.bag.list) return faroTalk();
  return {lines:['Dla Sombry? Oczywiście. Przepiszę melodię z księgi. Ostatniej nuty wciąż brakuje…',
    'Zabierasz zapis melodii do schroniska w Lunie.'],opts:{onEnd:()=>{state.flags.maNuty=true;save();}}};
};
