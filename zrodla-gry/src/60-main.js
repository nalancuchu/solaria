// =====================================================================
//  GŁÓWNA PĘTLA
// =====================================================================
const OVERLAYS = { types: renderTypes, menu: renderMenu, bag: renderBag, album: renderAlbum, badges: renderBadges, shop: renderShop, box: renderBox, mapa: renderWorldMap };
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  try {
    if (mode === 'battle') updateBattle(dt);
    else if (mode === 'world') { update(dt); noteVisit(); }
    else if (mode === 'evolve') updateEvolve(dt);
    else if (mode === 'ending') ending.t += dt;
    else if (dialog) dialog.shown = Math.min(dialog.lines[dialog.i].length, dialog.shown + dt * 55);

    updateMusic();

    if (mode === 'battle') renderBattle(t);
    else if (mode === 'team') { if (team.from === 'battle' && battle) renderBattle(t); else render(t); renderTeam(t); }
    else if (mode === 'evolve') renderEvolve(t);
    else if (mode === 'ending') renderEnding(t);
    else if (mode === 'title') renderTitle(t);
    else if (OVERLAYS[mode]) { render(t); OVERLAYS[mode](t); }
    else render(t);
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(loop);
}
OT.ready.then(() => requestAnimationFrame(loop));   // najpierw grafika, potem gra
