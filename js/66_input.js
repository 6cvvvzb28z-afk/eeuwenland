'use strict';
/* Fingers: pan with one, zoom with two, tap to look or to use a power, drag to paint land. */

const Touch = { pts: new Map(), mode: '', sx: 0, sy: 0, t0: 0, moved: 0, hold: 0, pd: 0, px: 0, py: 0, tap: 0, tx: 0, ty: 0, lp: null };

function zoomAt(px, py, k) { const v = View, wx = v.wx(px), wy = v.wy(py); v.s = clamp(v.s * k, v.min, v.max); v.x = wx - (px - v.w / 2 - v.cx) / v.s; v.y = wy - (py - v.h / 2 - v.cy) / v.s; v.clampPos(); }
function paintAt(px, py) {
  const t = App.tool, x = View.wx(px), y = View.gy(px, py), r = App.REACH[App.reach].b; App.showReach(x, y, 500); if (Touch.lp) { const d = dist(x, y, Touch.lp[0], Touch.lp[1]); if (d < Math.max(0.6, r * 0.45)) return; const n = Math.min(24, Math.ceil(d / Math.max(0.7, r * 0.6))); for (let i = 1; i <= n; i++) godLand(t.k, lerp(Touch.lp[0], x, i / n), lerp(Touch.lp[1], y, i / n), r); } else godLand(t.k, x, y, r);
  Touch.lp = [x, y]; if (window.Sound && Sound.fx && Math.random() < 0.3) Sound.fx(t.k === 'gum' ? 'erase' : 'paint', 0, 0.5);
}
/* what is under the finger */
function pickAt(px, py) {
  const s = View.s, x = View.wx(px), y = View.gy(px, py), r = Math.max(0.55, 20 / s), i = (clamp(y, 0, G.H - 1) | 0) * G.W + (clamp(x, 0, G.W - 1) | 0); let b = null, bd = 1e9;
  for (const q of S.boats || []) if (!q.hid) { const wide = Math.max(1.15, 22 / s), high = Math.max(1.9, 26 / s); if (Math.abs(q.x - x) < wide && y > q.y - high && y < q.y + Math.max(0.4, 14 / s)) { const d = Math.abs(q.x - x) + Math.abs(q.y - 0.7 - y) * 0.6; if (d < bd) { bd = d; b = { k: 'boat', id: q.id }; } } } if (b) return b;       /* ships lie on the water, nothing else does */
  if (s < 7) { let t = null, td = 1e9; for (const q of S.towns) { const d = Math.hypot((q.x + 0.5 - x) * s, (q.y - y) * s); if (d < td) { td = d; t = q; } } for (const a of S.armies) { const d = Math.hypot((a.x - x) * s, (a.y - y) * s + 12); if (d < 20 && a.ppl.length) return { k: 'person', id: a.ppl[0] }; } for (const a of S.animals) if (a.k === 'draak' && Math.hypot((a.x - x) * s, (a.y - 2 - y) * s) < 30) return { k: 'animal', id: a.id }; { let w = null, wd = 20; for (const p of S.people) if (!p.town && !p.inside) { const d = Math.hypot((p.x - x) * s, (p.y - 0.2 - y) * s); if (d < wd) { wd = d; w = p; } } if (w && wd < td) return { k: 'person', id: w.id }; } if (t && td < 30) return { k: 'town', id: t.id }; const o = S.tById.get(G.own[i]); if (o) return App.mode ? { k: 'realm', id: o.realm } : { k: 'town', id: o.id }; return { k: 'tile', i }; }
  for (const p of S.people) { if (p.inside) continue; const d = Math.hypot(p.x - x, (p.y - 0.4 - y) * 0.85); if (d < r && d < bd) { bd = d; b = { k: 'person', id: p.id }; } }
  for (const a of S.animals) { const d = a.k === 'draak' ? Math.hypot(a.x - x, a.y - 2.6 - y) * 0.4 : Math.hypot(a.x - x, a.y - 0.3 - (a._s && a._s.fly ? birdZ(a) : 0) - y) + 0.12; if (d < r && d < bd && a.st !== 3) { bd = d; b = { k: 'animal', id: a.id }; } }
  if (b && bd < Math.max(0.5, 15 / s)) return b;
  let bb = null, by = -1; for (const q of S.buildings) { const up = q.type === 'field' ? 0 : q.type === 'tower' ? 1.6 : q.type === 'hall' || q.type === 'temple' ? 1.4 : 0.7; if (x > q.x - 0.1 && x < q.x + q.w + 0.1 && y > q.y - up && y < q.y + q.h + 0.1 && q.y + q.h > by) { by = q.y + q.h; bb = q; } } if (bb) return bb.type === 'fire' ? { k: 'town', id: bb.town } : { k: 'building', id: bb.id };
  if (b) return b; for (const j of [i, i + G.W]) if (S.graves.has(j)) return { k: 'grave', i: j }; return { k: 'tile', i };
}
App.use = function (px, py) {
  const t = App.tool, x = View.wx(px), y = View.gy(px, py); if (!inb(x | 0, y | 0)) return; let n = 1; const say = m => { if (window.UI && UI.toast) UI.toast(m); };
  if (t.cat === 'volken') { useRealms(t, px, py, say); return; }
  if (t.cat === 'leven') { n = godPeople(t.race, x, y, t.count || 5); if (!n) { const j = nearestTile(x | 0, y | 0, 7, q => G.cost[q] > 0 && G.terr[q] < T.MOUNTAIN && !isWater(G.terr[q])); if (j >= 0) n = godPeople(t.race, j % G.W + 0.5, ((j / G.W) | 0) + 0.5, t.count || 5); /* a finger is wide: just beside a mountain or a shore is good enough */ } if (!n) say('Daar kan niemand staan. Kies een plek op het land.'); } else if (t.cat === 'dier') { n = godAnimal(t.k, x, y, t.k === 'draak' ? 1 : t.count || 5); if (!n) { const h = window.UI && UI.homeOf ? UI.homeOf(t.k) : ''; say('Daar kan dit dier niet leven.' + (h ? ` Het hoort thuis ${h}.` : '')); } } else if (t.cat === 'land') { godLand(t.k, x, y, App.REACH[App.reach].b); } else { App.showReach(x, y, 900); n = godAct(t.k, x, y, App.REACH[App.reach].r); const m = powerSay(t.k, n); if (m) say(m); }
  if (n && window.Sound && Sound.fx && (t.cat === 'leven' || t.cat === 'dier')) Sound.fx('spawn', 0, 1); App.touched = 1;
  // the very first people of a world: come and see them
  if (n > 0 && t.cat === 'leven' && S.people.length === n && View.s < 11) { View.fly(x, y, 16); say('Daar zijn ze. Zoom uit als je ergens anders nog een volk wilt neerzetten.'); }
};
/* powers over whole peoples: choose one realm, or first one and then the other */
App.pick = 0;
function useRealms(t, px, py, say) {
  const x = View.wx(px), y = View.gy(px, py), i = (clamp(y, 0, G.H - 1) | 0) * G.W + (clamp(x, 0, G.W - 1) | 0); if (t.k === 'profeet') { const p = nearestPerson(x, y, Math.max(1.6, 22 / View.s)); if (!p) return say('Tik op iemand om hem of haar profeet te maken.'); if (p.prophet) return say(`${p.name} is al profeet.`); if (UI.prophet) UI.prophet(p); return; }
  let tn = S.tById.get(G.own[i]); if (!tn) { let bd = 40; for (const q of S.towns) { const d = Math.hypot((q.x - x) * View.s, (q.y - y) * View.s); if (d < bd) { bd = d; tn = q; } } } const r = tn && S.rById.get(tn.realm); if (!r) return say('Tik op het land van een volk.');
  if (t.k === 'praat') { if (UI.audience) UI.audience(r.id); return; } if (t.k === 'opstand') { godStir(r, 1); return; } if (t.k === 'kalm') { godStir(r, 0); return; }
  if (!App.pick || !S.rById.has(App.pick)) { App.pick = r.id; UI.refresh(true); return; } if (App.pick === r.id) { App.pick = 0; UI.refresh(true); return say('Kies twee verschillende volken.'); }
  const a = S.rById.get(App.pick); App.pick = 0; const L = relIf(a.id, r.id); if (t.k === 'oorlog') { if (L && L.war) say('Deze twee zijn al in oorlog.'); else godWar(a, r); } else if (t.k === 'vrede') { if (L && L.war) godPeace(a, r); else { godRelation(a, r, 30); say(`${a.name} en ${r.name} denken milder over elkaar.`); } } else if (t.k === 'verbond') godAlly(a, r); else if (t.k === 'twist') { godRelation(a, r, -35); say(`${a.name} en ${r.name} vertrouwen elkaar niet meer.`); } UI.refresh(true);
}
function tapAt(px, py) {
  const now = performance.now(), v = View;
  // a tap on the sign above someone who prays
  if (!App.tool && S.pleas) for (const q of S.pleas) { const p = S.pById.get(q.who); if (p && Math.abs(v.sx(p.x) - px) < 24 && Math.abs(v.ly(p.x, p.y) - 46 - py) < 30) { if (window.UI && UI.plea) UI.plea(q.id); else App.select({ k: 'person', id: p.id }); return; } }
  if (App.tool) { if (App.tool.cat === 'hand') { UI.toast('Leg je vinger op iemand en sleep.'); return; } App.use(px, py); return; }
  if (now - Touch.tap < 300 && Math.hypot(px - Touch.tx, py - Touch.ty) < 36) { Touch.tap = 0; const wx = v.wx(px), wy = v.wy(py); v.fly(wx - 0.5, wy - 0.5, Math.min(v.max, v.s * 2.2)); return; } Touch.tap = now; Touch.tx = px; Touch.ty = py;
  const s = pickAt(px, py); if (window.Sound && Sound.fx) Sound.fx('tap', 0, 1); App.follow(0); App.select(s);
}
function inputInit(cv) {
  const P = Touch.pts, pos = e => [e.clientX, e.clientY], stop = e => { if (e.cancelable) e.preventDefault(); }; const first = () => { if (window.Sound && Sound.unlock) Sound.unlock(); };
  document.addEventListener('pointerdown', first, true); for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, stop, { passive: false }); cv.addEventListener('touchstart', stop, { passive: false }); cv.addEventListener('touchmove', stop, { passive: false }); cv.addEventListener('contextmenu', stop);
  const pinch = () => { const [a, b] = [...P.values()]; Touch.pd = Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])); Touch.px = (a[0] + b[0]) / 2; Touch.py = (a[1] + b[1]) / 2; };
  cv.addEventListener('pointerdown', e => {
    if (App.filming) { App.film(false); if (e.cancelable) e.preventDefault(); return; }       /* a touch gives the camera back */
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } P.set(e.pointerId, pos(e)); View.f = null; View.vx = View.vy = 0; if (P.size === 1) { [Touch.sx, Touch.sy] = pos(e); Touch.t0 = performance.now(); Touch.moved = 0; Touch.lp = null; Touch.mode = App.tool && App.tool.brush ? 'wait' : 'pan'; Touch.lt = Touch.t0; if (App.tool && App.tool.cat === 'hand') { const h = handPick(View.wx(Touch.sx), View.gy(Touch.sx, Touch.sy) + 0.35); if (h) { Touch.mode = 'hand'; App.held = h; } } } else if (P.size === 2) { if (App.held) { handDrop(App.held); App.held = null; } Touch.mode = 'pinch'; Touch.moved = 99; pinch(); }
  });
  cv.addEventListener('pointermove', e => {
    const o = P.get(e.pointerId); if (!o) return; const n = pos(e), dx = n[0] - o[0], dy = n[1] - o[1]; P.set(e.pointerId, n); const v = View;
    if (Touch.mode === 'pinch' && P.size >= 2) { const pd = Touch.pd, x0 = Touch.px, y0 = Touch.py; pinch(); v.x -= (Touch.px - x0) / v.s; v.y -= (Touch.py - y0) / v.s; zoomAt(Touch.px, Touch.py, Touch.pd / pd); if (App.followId) App.follow(0); return; }
    if (P.size !== 1) return; Touch.moved = Math.max(Touch.moved, Math.hypot(n[0] - Touch.sx, n[1] - Touch.sy));
    if (Touch.mode === 'wait' && (Touch.moved > 7 || performance.now() - Touch.t0 > 160) && performance.now() - Touch.t0 > 55) { Touch.mode = 'paint'; paintAt(Touch.sx, Touch.sy); }
    if (Touch.mode === 'hand' && App.held) { handMove(App.held, View.wx(n[0]), View.gy(n[0], n[1]) + 0.6); return; }
    if (Touch.mode === 'paint') { paintAt(n[0], n[1]); return; }
    if (Touch.mode === 'pan' && Touch.moved > 7) { if (App.followId) App.follow(0); const t = performance.now(), q = Math.max(4, t - Touch.lt); Touch.lt = t; v.x -= dx / v.s; v.y -= dy / v.s; v.vx = lerp(v.vx, -dx / q * 1000, 0.4); v.vy = lerp(v.vy, -dy / q * 1000, 0.4); v.clampPos(); }
  });
  const up = e => {
    if (!P.has(e.pointerId)) return; const n = pos(e); P.delete(e.pointerId); if (P.size === 1 && Touch.mode === 'pinch') { Touch.mode = 'after'; return; } if (P.size) return; const quick = performance.now() - Touch.t0 < 450; if (Touch.mode === 'hand') { if (App.held) handDrop(App.held); App.held = null; Touch.mode = ''; return; }
    if (e.type === 'pointerup' && Touch.mode !== 'pinch' && Touch.mode !== 'after' && Touch.moved <= 7 && (quick || Touch.mode === 'wait')) tapAt(n[0], n[1]); else if (Touch.mode === 'pan') { if (performance.now() - Touch.lt > 90) View.vx = View.vy = 0; } else View.vx = View.vy = 0; Touch.mode = ''; Touch.lp = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('wheel', e => { stop(e); View.f = null; zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY, -80, 80) * (e.ctrlKey ? 0.012 : 0.0035))); }, { passive: false });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return; const v = View, st = 60 / v.s; if (e.key === ' ') { stop(e); App.toggle(); } else if (e.key === 'ArrowLeft') v.x -= st; else if (e.key === 'ArrowRight') v.x += st; else if (e.key === 'ArrowUp') v.y -= st; else if (e.key === 'ArrowDown') v.y += st; else if (e.key === '+' || e.key === '=') zoomAt(v.w / 2, v.h / 2, 1.25); else if (e.key === '-') zoomAt(v.w / 2, v.h / 2, 0.8); else if (e.key === 'Escape') { App.setTool(null); App.select(null); } else return; v.clampPos(); });
}
