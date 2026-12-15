// Uruchamianie po zbudowaniu index.html: node zrodla-gry/test-1.2.cjs
// Test wymaga Playwright z Chromium. Używa wyłącznie tymczasowych profili.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function test(browser){
  const errors=[];
  async function page(mobile=false){
    const tab=await browser.newPage(mobile?{viewport:{width:375,height:720},hasTouch:true,isMobile:true}:{});
    tab.on('pageerror',err=>errors.push(err.message));
    tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await tab.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await tab.evaluate('OT.ready.then(()=>true)');
    return tab;
  }
  const p=await page(), ev=s=>p.evaluate(s), key=k=>p.keyboard.press(k);

  // Starszy zapis z trzema odznakami i Solkiem w skrzynce.
  await ev("localStorage.setItem(slotKey(0),JSON.stringify({name:\"Ala\",map:\"town\",x:14,y:8,dir:\"right\",state:{team:[makeMon(\"oliwek\",5),makeMon(\"torus\",5)],box:[makeMon(\"pulpi\",8)],starter:\"oliwek\",rival:\"torus\",leoBattle:true,badges:[1,2,3],gotBag:true}}));startSlot(0);");
  assert.equal(await ev('state.bag.latarenka'),1);
  assert.equal(await ev('state.box[0].bond.place'),null);
  assert.equal(await ev('state.team[0].bond.level'),null);
  await ev("startMove('right');for(let i=0;i<6;i++)update(.05);P.dir='left';action()");
  assert.deepEqual(await ev('[mode,trail.x,P.x,care?.m.bond.steps]'),['care',14,15,1]);
  await key('Enter');
  assert.ok(await ev('state.team[0].bond.points>=4'));
  await ev("state.bag[care.m.bond.fruit]=1;careAction(1);careAction(1)");
  assert.equal(await ev('state.bag[care.m.bond.fruit]'),0);
  await ev("careAction(2);care.until=performance.now()/1000+2;careAction(2)");
  assert.equal(await ev("care.action"),'dance');
  p.once('dialog',d=>d.accept('Łapek'));
  await ev('careAction(4)');
  assert.equal(await ev("monName(care.m)"),'Łapek');
  await key('Escape');
  assert.equal(await ev("mode"),'world');
  await ev("earnBond(state.team[0],60); state.team[0].bond.steps=159;journey()");
  assert.ok(await ev('joy.message.includes("drobiazg")'));
  await ev("openTeam()");
  await key('Enter');await key('Enter');assert.equal(await ev("team.view"),'stats');
  await key('ArrowRight');assert.equal(await ev("team.view"),'memories');
  await key('Escape');await key('Escape');await key('Enter');await key('ArrowDown');await key('Enter');
  assert.equal(await ev("mode"),'care');await key('Escape');

  // Piąty ruch ma własne miejsce, wygasa po użyciu i nie zastępuje zwykłego ruchu.
  await ev("state.team[0].moves=['drapniecie','iskra','turlik','glaz'];state.team[0].movesLv=5;startBattle({wild:true,foes:[makeMon('cwirek',2)]});battle.intro=1;battle.queue=[];battle.menu='main';battle.foe.hp=1");
  await key('Enter');await key('ArrowDown');await key('ArrowDown');
  assert.equal(await ev('combatMoves(battle)[battle.sel]'),'blaskWiezi');
  await ev('renderBattle(2)');
  await ev("MODE_KEYS.battle({code:'Enter'})");
  assert.equal(await ev('combatMoves(battle).length'),4);
  assert.ok(await ev('battle.queue.some(e=>e.anim==="blaskWiezi") || battle.cur?.anim==="blaskWiezi"'));
  await ev(`for(let i=0;i<250&&mode==="battle";i++){
   if(battle.cur?.say)battle.cur=null;
   updateBattle(.1);if(mode==='battle')renderBattle(2)
  }`);
  assert.deepEqual(await ev('[mode,state.team[0].bond.wins,state.team[1].bond.wins]'),['world',1,0]);

  // Złapanie i nadanie imienia.
  await ev("startBattle({wild:true,foes:[makeMon('cwirek',3)]});battle.queue=[];state.bag.zlotakula=1;useItem('zlotakula');for(let i=0;i<100&&mode==='battle';i++){if(battle.cur?.say)battle.cur=null;updateBattle(.1)}");
  assert.deepEqual(await ev("[mode,dialog?.sel,state.team[2]?.bond.level,state.team[2]?.bond.place===cur.name]"),['world',1,3,true]);
  p.once('dialog',d=>d.accept('Ćwierkot'));
  await ev("dialog.shown=999;dialog.sel=0;advance()");
  assert.equal(await ev('state.team[2].nickname'),'Ćwierkot');
  await ev("startBattle({wild:true,foes:[makeMon('cwirek',3)]});battle.queue=[{end:false}];updateBattle(.1)");
  assert.ok(await ev('state.team[0].bond.points>=85'));
  await ev("earnBond(state.team[0],100); const leaderTest=Object.keys(NPCS).filter(k=>k.endsWith('_leader')).pop();NPCS[leaderTest].trainer.onWin();NPCS[leaderTest].trainer.onWin();startEnding()");
  assert.deepEqual(await ev('[state.team[0].bond.badges,state.team[0].bond.champion,state.team[0].bond.ribbons,state.box[0].bond.champion]'),[1,true,['Przyjaźń','Turniej'],false]);
  await ev('memoryCard(state.team[0])');
  await ev("openBox();MODE_KEYS.box({code:'Enter'});save()");
  await p.reload();await ev('OT.ready.then(()=>true)');await ev('startSlot(0)');
  assert.deepEqual(await ev('[state.box.at(-1).nickname,state.box.at(-1).bond.points,state.box.at(-1).bond.wins]'),['Łapek',100,1]);
  await ev("state.hideBuddy=true");assert.equal(await ev("buddyTile()"),null);

  // Sprawdź wspólne wyświetlanie Leo i Solka oraz wszystkie mapy po migracji.
  await ev("state.hideBuddy=false;state.flags.wspolnyLas=true;P.mdir='right';P.fx=P.x-1;P.fy=P.y;for(const m of Object.values(MAPS)){cur=m;resetBoulders(m);render(1)}");

  // Osobny kontekst mobilny, bez starego zapisu.
  const t=await page(true);
  await t.evaluate("startSlot(0,'Ola');dialog=null;cur=MAPS.lab;state.metProf=true;lookAtBall('oliwek')");
  assert.equal(await t.evaluate('dialog.sel'),1);
  await t.evaluate("dialog=null;chooseStarter('oliwek');dialog=null;openCare(state.team[0],'world')");
  assert.deepEqual(await t.evaluate("[care.m.bond.level,care.m.bond.place===cur.name]"),[5,true]);
  const rect=await t.locator('#game').boundingBox();
  const tap=(x,y)=>t.touchscreen.tap(rect.x+rect.width*x/480,rect.y+rect.height*y/352);
  await tap(130,113);await t.evaluate("renderCare(performance.now()/1000)");assert.ok(await t.evaluate("care.m.bond.points>=4"));
  await tap(333,106);assert.equal(await t.evaluate("care.feed"),true);
  await tap(333,65);assert.ok(await t.evaluate("care.m.bond.points>=6"));
  await tap(330,247);assert.equal(await t.evaluate('care.card'),true);
  await tap(332,320);await tap(332,320);assert.equal(await t.evaluate('mode'),'world');
  assert.deepEqual(errors,[]);
  console.log('OK: zapis, latarenka, mapa, opieka, pamiątki, walka, imiona, skrzynka, Turniej, dotyk');
}

chromium.launch().then(async browser=>{
  try{await test(browser)}finally{await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1});
