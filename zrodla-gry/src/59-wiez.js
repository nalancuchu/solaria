// Mój najlepszy przyjaciel. Dane należą do konkretnego Solka, także po ewolucji.
const temperaments=['Wesoły','Nieśmiały','Łakomczuch','Ciekawski','Śpioch','Odważny','Psotnik','Przytulas'];
const relations=['Nowy znajomy','Kolega','Przyjaciel','Dobry przyjaciel','Najlepszy przyjaciel','Nierozłączni'];
const berries=Object.keys(ITEMS).filter(k=>ITEMS[k].berry&&!ITEMS[k].levelUp);
const sampleFriend=a=>a[Math.floor(Math.random()*a.length)];
const monName=m=>m.nickname||CREATURES[m.id].name;
const heartsOf=m=>Math.floor((m.bond?.points||0)/20);
const heartLine=m=>'♥'.repeat(heartsOf(m))+'♡'.repeat(5-heartsOf(m));
function meetFriend(m,legacy=false){
  if(!m.bond) m.bond={
    points:0, steps:0, wins:0, badges:0, champion:false, ribbons:[],
    nature:sampleFriend(temperaments), fruit:sampleFriend(berries),
    place:legacy?null:cur.name, level:legacy?null:m.level
  };
  return m.bond;
}
function nickname(m){
  const value=prompt('Imię dla Solka '+CREATURES[m.id].name+' (do 10 znaków). Puste pole przywraca nazwę gatunku.',m.nickname||'');
  if(value===null)return false;
  m.nickname=Array.from(value.normalize('NFC').replace(/[^\p{L}\p{N} -]/gu,'').trim()).slice(0,10).join('').trim();
  save();return true;
}
function offerName(m){
  openDialog(['Nadać imię nowemu przyjacielowi? W drużynie możesz je później zmienić.'],{
    choice:['Nadaj imię','Może później'],sel:1,onChoice:i=>{if(i===0)nickname(m)}
  });
}
function ribbon(m,title){
  if(!m.bond.ribbons.includes(title))m.bond.ribbons.push(title);
}
const perks=['','Rozpoznaje okolicę','Znajduje drobiazgi','Taniec radości','Nowy ruch • Blask więzi','Wstążka przyjaźni'];
function earnBond(m,amount){
  const b=meetFriend(m,true),before=heartsOf(m);
  b.points=Math.min(100,b.points+amount);
  const h=heartsOf(m);
  if(h===before)return '';
  if(h===5)ribbon(m,'Przyjaźń');
  const message=relations[h]+'! '+perks[h];
  if(m===state.team[0])cheer('♥ '+message);
  return message;
}
function finishFriendBattle(b,result){
  for(const m of b.friends){
    if(result===true)m.bond.wins++;
    if(result!=='run')earnBond(m,result===true?5:2);
  }
}
function celebrateBadge(){
  for(const m of state.team){m.bond.badges++;earnBond(m,6)}
  cheer('Nowa odznaka! Razem się udało!');
}
function championFriends(){
  for(const m of state.team){m.bond.champion=true;ribbon(m,'Turniej');earnBond(m,10)}
}
function combatMoves(b){
  const moves=movesOf(b.me);
  return heartsOf(b.me)>=4&&!b.bondUsed.has(b.me)?[...moves,'blaskWiezi']:moves;
}

// Towarzysz idzie po poprzednim odcinku drogi. Nie zajmuje pola na mapie.
let trail=null, joy=null;
function cheer(message){
  joy={message,until:Infinity};
}
function buddyTile(){
  if(!state.team.length||state.hideBuddy)return null;
  if(trail?.map===cur)return trail;
  const hero= P.moving ? {x:P.fx,y:P.fy} : P;
  for(const d of [OPPOSITE[P.dir],'down','left','right','up']){
    const [dx,dy]=DV[d],x=hero.x+dx,y=hero.y+dy;
    if(inMap(cur,x,y)&&!blocked(x,y)&&!cur.warps[x+','+y])return trail={x,y,fromX:x,fromY:y,map:cur};
  }
  return null;
}
function followStep(){
  if(!state.team.length||state.hideBuddy){trail=null;return}
  const old=buddyTile();
  trail={map:cur,x:P.x,y:P.y,fromX:old?.x??P.x,fromY:old?.y??P.y};
}
function journey(){
  state.team.forEach((m,i)=>{
    const b=m.bond;
    b.steps++;
    if(b.steps%(i?80:30)===0)earnBond(m,1);
    if(!i && heartsOf(m)>=2 && b.steps%160===0){
      const gift=sampleFriend(['sok','malinka','borowka','agrest','solkula']);
      state.bag[gift]=(state.bag[gift]||0)+1;
      cheer(monName(m)+' znajduje drobiazg! '+ITEMS[gift].name);
    }
  });
}
function buddyHere(x,y){
  const t=buddyTile();
  return t&&t.x===x&&t.y===y&&!blocked(x,y);
}
function addBuddy(people){
  const t=buddyTile();
  if(!t||blocked(t.x,t.y))return;
  const m=state.team[0], k=P.moving?Math.min(P.t,1):1;
  let x=t.fromX+(t.x-t.fromX)*k,y=t.fromY+(t.y-t.fromY)*k;
  // Podczas wspólnej wędrówki w lesie Leo zostawia Solkowi miejsce.
  if(cur.id==='las'&&state.flags.wspolnyLas&&!state.visited.city8){
    const leo=people.find(p=>p.n===NPCS.leo_las);
    if(leo&&Math.hypot(x*32-leo.px,y*32-leo.py)<20){
      const d=DV[leo.dir],lx=Math.round(leo.px/32)-d[0],ly=Math.round(leo.py/32)-d[1];
      if(!blocked(lx,ly)){leo.px=lx*32;leo.py=ly*32}else people.splice(people.indexOf(leo),1);
    }
  }
  people.push({buddy:m,px:x*32,py:y*32});
}
function drawBuddy(m,x,y,time){
  const moving=P.moving,nature=m.bond.nature,excited=joy&&time<joy.until;
  const dance=heartsOf(m)>=3&&(excited||!moving&&time%12<1.6);
  const asleep=!moving&&!excited&&nature==='Śpioch'&&time%8>3;
  const a=moving?P.t*Math.PI:time*3;
  const hop=excited?Math.abs(Math.sin(time*10))*9:moving?Math.sin(a)*(P.kind==='jump'?11:4):nature==='Wesoły'?Math.max(0,Math.sin(a))*4:0;
  let flip=moving?P.mdir==='left':Math.floor(time/2.5)%2;
  if(asleep)flip=false;
  if(!moving&&nature==='Psotnik')x+=Math.round(3*Math.sin(time*5));
  if(!moving&&(nature==='Ciekawski'||nature==='Łakomczuch')){
    const target=(nature==='Ciekawski'?cur.items:cur.bushes)?.find(o=>
      (nature==='Łakomczuch'||!state.taken[o.key])&&Math.hypot(o.x-trail.x,o.y-trail.y)<4);
    if(target){flip=target.x<trail.x;x+=Math.sign(target.x-trail.x)*4;y+=Math.sign(target.y-trail.y)*4}
  }
  if(nature==='Nieśmiały'&&!moving){x+=Math.sign(P.px-trail.x*TILE)*4;y+=Math.sign(P.py-trail.y*TILE)*4}
  if(nature==='Odważny'&&moving){const [dx,dy]=DV[P.mdir];x+=dx*4;y+=dy*4}
  if(dance){x+=Math.round(4*Math.sin(time*11));flip=Math.floor(time*5)%2}
  ctx.save();
  ctx.fillStyle='#32224844';ctx.beginPath();ctx.ellipse(x+16,y+27,10,3,0,0,Math.PI*2);ctx.fill();
  ctx.translate(Math.round(x+16),Math.round(y+27-hop));if(flip)ctx.scale(-1,1);
  ctx.drawImage(CREATURES[m.id].img,-14,asleep?-22:-28,28,asleep?22:28);ctx.restore();
  if(asleep||excited||dance)text(asleep?'zZ':'♥',x+16,y-17-hop,'bold 14px',asleep?'#443858':'#e34056','center');
  if(tileOf(cur,trail.x,trail.y)==='"'&&!moving)grassFront(x,y+18);
}
function buddyNews(time){
  if(!joy||!state.team.length||dialog||mode!=='world'||warp||trans||cutscene)return;
  if(joy.until===Infinity)joy.until=time+3;
  if(time>=joy.until){joy=null;return}
  ctx.font='bold 13px '+FONT;
  const w=Math.min(458,ctx.measureText(joy.message).width+24);
  box(240-w/2,310,w,30,8,'#fff7dd','#8f5332');
  text(joy.message,240,325,'bold 13px','#723b28','center','middle');
}
function buddyWords(m){
  const b=m.bond;
  const near=o=>Math.abs(o.x-P.x)+Math.abs(o.y-P.y)<=4;
  if(b.nature==='Łakomczuch'&&cur.bushes?.some(near))return 'Węszy w stronę krzaczka. Czy są na nim jagody?';
  if(b.nature==='Ciekawski'&&cur.items.some(it=>near(it)&&!state.taken[it.key]))return 'Trąca Cię łapką. Coś się tam błyszczy!';
  if(b.nature==='Psotnik'&&npcsHere().some(near))return 'Udaje głos sąsiada. Ojej, chyba ktoś usłyszał!';
  if(heartsOf(m)&&Math.random()<.54){
    const landscape={
      gaj:'Węszy w powietrzu. Czy to zapach pomarańczy?',wiatraki:'Próbuje kręcić się tak szybko jak wiatrak!',
      las:'Przystaje, żeby posłuchać szumu drzew.',plaza:'Tropi na piasku ślady małych łapek.',
      fiesta:'Wystukuje rytm do muzyki z festynu.',azulejo:'Wypatruje własnego odbicia w kafelkach.',
      grota:'Nucicie razem. Echo odpowiada trzy razy!',noc:'Wypatruje na niebie srebrnego Solka.',
      zamek:'Maszeruje jak strażnik. Raz, dwa!',snieg:'Łapie płatki śniegu na język.'
    };
    return landscape[cur.theme]||(cur.theme?'Nadstawia uszu. Czy słyszysz ten sam szelest?':'Zagląda pod stół. Może ktoś tu zostawił okruszki?');
  }
  return ['Podskakuje i zaczepia Cię do zabawy!', 'Przysuwa się do Ciebie. Razem jest raźniej.',
    'Węszy przy plecaku. Ulubiony smak? '+ITEMS[b.fruit].name+'!', 'Przechyla główkę. Co masz w kieszeni?',
    'Ziewa i szuka miękkiego miejsca na drzemkę.', 'Pręży się dumnie. Chyba chce prowadzić!',
    'Przedrzeźnia ostatnią spotkaną osobę. Ale z niego zgrywus!', 'Wtula się w Twoje dłonie.'][temperaments.indexOf(b.nature)];
}

// Łąka opieki. Wszystkie czynności są dobrowolne, bez zegara i utraty punktów.
let care=null;
const careActions=['Pogłaszcz','Nakarm','Pobaw się','Porozmawiaj','Zmień imię','Pamiątki'];
function openCare(m,from='team',chat=false){
  held.length=0;tapDir=null;
  care={m,from,sel:0,feed:false,card:false,action:'',until:0,
    message:chat?buddyWords(m):'Dotknij Solka albo wybierz, co chcecie razem zrobić.'};
  mode='care';
}
function careFood(){
  return ['orange',...berries.filter(id=>state.bag[id]>0)];
}
function careAction(i){
  const c=care,m=c.m,b=m.bond,now=performance.now()/1000;
  let points=0;
  if(c.card){c.card=false;return}
  if(c.feed){
    const food=careFood()[i];if(!food)return;
    const favorite=food===b.fruit;
    if(food!=='orange'){
      state.bag[food]--;
      if(ITEMS[food].heal&&m.hp)m.hp=Math.min(statsOf(m).maxHp,m.hp+ITEMS[food].heal);
    }
    c.message=favorite?'To mój ulubiony owoc! Aż uszy mi się trzęsą!':'Mniam! '+monName(m)+' oblizuje pyszczek.';
    c.action='food';c.food=food;c.feed=false;c.sel=1;
    points=(favorite?10:food==='orange'?2:6)+(b.nature==='Łakomczuch'?2:0);
  }else if(i===0){
    c.message=sampleFriend(['Przymyka oczy i mruczy z radości.','Nadstawia główkę. Jeszcze za drugim uszkiem!','Cichutko wzdycha i wtula się w Twoją dłoń.']);
    points=b.nature==='Przytulas'?6:4;c.action='pet';
  }else if(i===1){
    c.feed=true;c.sel=0;c.message='Pomarańczę dzielicie za darmo. Pozostałe owoce znikną z plecaka.';return;
  }else if(i===2){
    if(c.action==='ball'&&now<c.until){
      if(c.until-now>4.8)return;
      const hit=Math.abs(Math.sin((c.until-now)*Math.PI))<.55;
      if(!hit){c.message='Jeszcze chwilka! Dotknij piłki, kiedy jest nisko.';return}
      c.action='dance';c.message='Brawo! '+monName(m)+' odbija piłkę prosto do Ciebie!';points=8;
    }else{
      c.action='ball';c.until=now+5;c.message='Odbij piłkę, gdy jest nisko! Naciśnij Enter albo stuknij w piłkę.';return;
    }
  }else if(i===3){c.message=buddyWords(m);c.action='chat'}
  else if(i===4){if(nickname(m))c.message=monName(m)+' nadstawia uszu na dźwięk swojego imienia.';return}
  else {c.card=true;return}
  c.until=now+1.6;
  if(points){
    const news=earnBond(m,points);
    if(news)c.message=news;
    sfx(news?'badge':'item');save();
  }
}
function careBack(){
  if(care.card){care.card=false;return}
  if(care.feed){care.feed=false;care.sel=1;care.message=buddyWords(care.m);return}
  mode=care.from;care=null;joy=null;
}
MODE_KEYS.care=e=>{
  if(isBack(e)||e.code==='KeyM')return careBack();
  if(care.card){if(isOk(e))careBack();return}
  const old=care.sel;
  care.sel=listNav(e,care.sel,care.feed?careFood().length:careActions.length);
  if(old!==care.sel&&care.action==='ball'){care.action='';care.message='Piłka poczeka. Co teraz?'}
  if(isOk(e)&&!e.repeat)careAction(care.sel);
};
function carePointer(e){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*SCREEN_W/r.width,(e.clientY-r.top)*SCREEN_H/r.height];
}
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='care'||!e.isPrimary||e.button!==0)return;
  const [x,y]=carePointer(e);
  e.preventDefault();
  if(care.card||y>=310){careBack();return}
  if(x>=246&&x<452&&y>=54&&y<264){
    const i=Math.floor((y-54)/(care.feed?30:35));
    if(i<(care.feed?careFood():careActions).length){care.sel=i;careAction(i)}
  }else if(x>=30&&x<233&&y>=54&&y<=265&&!care.feed){
    if(care.action==='ball'&&care.until>performance.now()/1000){careAction(2);return}
    care.sel=0;careAction(0);care.touch={x,y,id:e.pointerId,at:e.timeStamp};
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener('pointermove',e=>{
  const a=care?.touch;
  if(mode!=='care'||!a||a.id!==e.pointerId||care.feed||care.card)return;
  const [x,y]=carePointer(e);
  if(x>30&&x<230&&y>65&&y<230&&Math.hypot(x-a.x,y-a.y)>27&&e.timeStamp-a.at>650){
    careAction(0);care.touch={x,y,id:a.id,at:e.timeStamp};
  }
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{if(care)care.touch=null});
function memoryCard(m){
  const b=m.bond;
  pagePanel('Pamiątki • '+monName(m));
  ctx.drawImage(CREATURES[m.id].img,38,77,122,122);
  text(heartLine(m),99,200,'bold 18px','#b53650','center');
  text(relations[heartsOf(m)],99,225,'bold 14px','#92384b','center');
  const data=[
    ['Gatunek',CREATURES[m.id].name],['Charakter',b.nature],['Ulubiony owoc',ITEMS[b.fruit].name],
    ['Spotkanie',b.place||'Starszy zapis'],['Poziom na starcie',b.level??'Nieznany'],
    ['Wygrane walki',b.wins],['Wspólne odznaki',b.badges],['Zwycięski Turniej',b.champion?'Tak':'—']
  ];
  for(const [i,[key,value]] of data.entries()){
    text(key,171,56+i*23,'13px','#785533');
    ctx.fillStyle='#283941';ctx.font='bold 13px '+FONT;ctx.textAlign='right';ctx.fillText(String(value),442,56+i*23,154);ctx.textAlign='left';
  }
  box(35,251,410,52,7,'#f9e5c4');
  b.ribbons.forEach((v,i)=>{
    const x=427-i*31,y=269,col=v==='Turniej'?'#417fbb':'#c84368';
    for(let j=0;j<13;j++){
      ctx.fillStyle=col;const d=1+Math.floor(j/3);
      ctx.fillRect(x-d-5,y+5+j,6,1);ctx.fillRect(x+d,y+5+j,6,1);
    }
    box(x-11,y-11,22,22,10,'#ffde75',col);
    text(v==='Turniej'?'★':'♥',x,y,'bold 15px',col,'center','middle');
  });
  text('Wstążki • '+(b.ribbons.join('   ·   ')||'pierwsza wciąż przed Wami'),50,258,'bold 14px','#8c3946');
  text(heartsOf(m)>=4?'Blask więzi • raz na walkę w menu Atak':'Następne serce • '+perks[heartsOf(m)+1],50,279,'13px','#694b36');
  footer((b.place?'':'Dane liczone od wersji 1.2    ·    ')+'Esc – wróć');
}
function renderCare(time){
  const c=care,m=c.m,b=m.bond;
  if(c.card)return memoryCard(m);
  pagePanel('');
  ctx.font='bold 18px '+FONT;ctx.fillStyle='#7a2e10';
  ctx.fillText(monName(m)+'  ·  '+b.nature,38,25,286);
  text(heartLine(m),439,24,'bold 19px','#c43c50','right');
  const active=time<c.until,play=active&&c.action==='ball';
  if(!active&&c.action==='ball'){c.action='';c.message='Piłka wróciła! Spróbuj jeszcze raz, gdy masz ochotę.'}
  orchard.meadow(33,54);
  const bounce=active?Math.abs(Math.sin((c.until-time)*7))*(heartsOf(m)>=3?15:7):Math.sin(time*3)*2;
  const dx=active&&heartsOf(m)>=3?Math.round(Math.sin(time*10)*7):0;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(CREATURES[m.id].img,65+dx,Math.round(63-bounce),136,136);
  if(play){
    const t=c.until-time,x=125+79*Math.cos(t*Math.PI),y=180-104*Math.abs(Math.sin(t*Math.PI));
    box(x-11,y-11,22,22,11,y>122?'#ffe174':'#ef7252','#702b35');box(x-8,y-6,9,6,3,'#fff4cd');
  }else if(active){
    if(c.action==='food'&&c.food!=='orange')drawItemIcon(c.food,190,143);
    else if(c.action==='food')box(179,132,22,22,11,'#ff912a','#be5824');
    text(c.action==='chat'?'♪':'♥',177,59+Math.round((c.until-time)*8),'bold 26px','#e84458');
  }
  text(relations[heartsOf(m)],133,210,'bold 15px','#25452f','center');
  box(55,235,156,8,4,'#59865c');
  if(b.points)box(56,236,Math.max(3,154*b.points/100),6,3,'#ffdf67');
  const choices=c.feed?careFood():careActions,h=c.feed?30:35;
  choices.forEach((v,i)=>{
    const y=55+i*h,sel=c.sel===i;
    box(247,y,199,h-5,6,sel?'#ffdda0':'#f3eddd',sel?'#b24a26':null);
    const label=!c.feed?v:v==='orange'?'Cząstka pomarańczy':ITEMS[v].name+' ×'+state.bag[v]+(v===b.fruit?' ♥':'');
    text((sel?'▶ ':'   ')+label,256,y+(h-5)/2,'bold 14px',sel?'#8a391c':'#483425','left','middle');
  });
  ctx.font='bold 14px '+FONT;
  wrap(c.message,407).slice(0,2).forEach((ln,i)=>text(ln,35,273+i*17,'bold 14px','#60381d'));
  footer('↑ ↓ wybierz  ·  Enter potwierdź  ·  Esc wróć');
}
