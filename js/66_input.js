'use strict';
/* Fingers: pan with one, zoom with two, tap to look or to use a power, drag to paint land. */

/* Touch.pts = the fingers that take part, id -> {x, y, x0, y0, t0, moved}; Touch.rest = fingers that only lie on the glass (a thumb or palm on the edge of a phone that is
   held lying down): they do nothing until they start to move */
const Touch = { pts: new Map(), rest: new Map(), mode: '', lead: 0, tr: [], pd: 0, px: 0, py: 0, tap: 0, tx: 0, ty: 0, lp: null, sel0: 'null' };

function zoomAt(px, py, k) { const v = View, wx = v.wx(px), wy = v.wy(py); v.s = clamp(v.s * k, v.min, v.max); v.x = wx - (px - v.w / 2 - v.cx) / v.s; v.y = wy - (py - v.h / 2 - v.cy) / v.s; v.clampPos(); }
function paintAt(px, py) {
  const t = App.tool, x = View.wx(px), y = View.gy(px, py), r = App.REACH[App.reach].b; App.showReach(x, y, 500); if (Touch.lp) { const d = dist(x, y, Touch.lp[0], Touch.lp[1]); if (d < Math.max(0.6, r * 0.45)) return; const n = Math.min(24, Math.ceil(d / Math.max(0.7, r * 0.6))); for (let i = 1; i <= n; i++) godLand(t.k, lerp(Touch.lp[0], x, i / n), lerp(Touch.lp[1], y, i / n), r); } else godLand(t.k, x, y, r);
  Touch.lp = [x, y]; if (window.Sound && Sound.fx && Math.random() < 0.3) Sound.fx(t.k === 'gum' ? 'erase' : 'paint', 0, 0.5);
}
/* an army has a card of its own as soon as the interface can make one (App.cards, 84_cards.js); until then its first soldier stands for it */
const armySel = a => App.cards && App.cards.army ? { k: 'army', id: a.id } : { k: 'person', id: a.ppl[0] };
/* what is under the finger */
function pickAt(px, py) {
  const named = typeof labelAt === 'function' && labelAt(px, py); if (named) return named;
  const s = View.s, x = View.wx(px), y = View.gy(px, py), r = Math.max(0.55, 20 / s), i = (clamp(y, 0, G.H - 1) | 0) * G.W + (clamp(x, 0, G.W - 1) | 0); let b = null, bd = 1e9;
  for (const q of S.boats || []) if (!q.hid) { const wide = Math.max(1.15, 22 / s), high = Math.max(1.9, 26 / s); if (Math.abs(q.x - x) < wide && y > q.y - high && y < q.y + Math.max(0.4, 14 / s)) { const d = Math.abs(q.x - x) + Math.abs(q.y - 0.7 - y) * 0.6; if (d < bd) { bd = d; b = { k: 'boat', id: q.id }; } } } if (b) return b;       /* ships lie on the water, nothing else does */
  if (s < 7) { let t = null, td = 1e9; for (const q of S.towns) { const d = Math.hypot((q.x + 0.5 - x) * s, (q.y - y) * s); if (d < td) { td = d; t = q; } } for (const a of S.armies) { const d = Math.hypot((a.x - x) * s, (a.y - y) * s + 12); if (d < 20 && a.ppl.length) return armySel(a); } for (const a of S.animals) if (a.k === 'draak' && Math.hypot((a.x - x) * s, (a.y - 2 - y) * s) < 30) return { k: 'animal', id: a.id }; { let w = null, wd = 20; for (const p of S.people) if (!p.town && !p.inside) { const d = Math.hypot((p.x - x) * s, (p.y - 0.2 - y) * s); if (d < wd) { wd = d; w = p; } } if (w && wd < td) return { k: 'person', id: w.id }; } if (t && td < 30) return { k: 'town', id: t.id }; const o = S.tById.get(G.own[i]); if (o) return App.mode ? { k: 'realm', id: o.realm } : { k: 'town', id: o.id }; return { k: 'tile', i }; }
  if (typeof inTap === 'function' && _inShown.length) { const id = inTap(x, y, s); if (id) return { k: 'person', id }; }      /* somebody in an open house */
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
/* choosing countries (UI.sides): App.picks = {side: 'a' | 'b', a: [realm ids], b: [realm ids]}. A tap anywhere on the land of a country, on its name, a village or somebody who lives there
   means the whole country. App.sides(null) ends it; the map colours side a orange and side b blue, the rest stays pale (upC in 64_draw.js) */
function countryAt(px, py) {
  const of = t => t && S.rById.get(t.realm) || null, L = labelAt(px, py); if (L) { if (L.k === 'realm') return S.rById.get(L.id) || null; if (L.k === 'town') return of(S.tById.get(L.id)); if (L.k === 'person') { const p = S.pById.get(L.id); return p ? realmOf(p) || null : null; } }
  const x = View.wx(px), y = View.gy(px, py), X = clamp(x, 0, G.W - 1) | 0, Y = clamp(y, 0, G.H - 1) | 0, t = S.tById.get((typeof landOf === 'function' ? landOf() : G.own)[Y * G.W + X]); if (t) return of(t); let b = null, bd = 46; for (const q of S.towns) { const d = Math.hypot((q.x + 0.5 - x) * View.s, (q.y - y) * View.s) - (q.rad || 6) * View.s; if (d < bd) { bd = d; b = q; } } return of(b);
}
App.sides = function (p) { if (p && !App.picks) App.sidesMode = App.mode || ''; App.picks = p || null; if (p) App.mode = 'rijk'; else if (App.sidesMode !== undefined) { App.mode = App.sidesMode; App.sidesMode = undefined; } if (G) G.dirtyC = true; Lab.t = -9; };
function tapAt(px, py) {
  const now = performance.now(), v = View; if (window.Tap && now - Tap.last < 550 && Math.hypot(px - Tap.lx, py - Tap.ly) < 34) return;       /* the second half of a double tap on a cross */
  if (App.picks) { const r = countryAt(px, py); if (window.UI && UI.pickSide) UI.pickSide(r ? r.id : 0); return; }
  // a tap on the sign above someone who prays
  if (!App.tool && S.pleas) for (const q of S.pleas) { const p = S.pById.get(q.who); if (p && Math.abs(v.sx(p.x) - px) < 24 && Math.abs(v.ly(p.x, p.y) - 46 - py) < 30) { if (window.UI && UI.plea) UI.plea(q.id); else App.select({ k: 'person', id: p.id }); return; } }
  if (App.tool) { if (App.tool.cat === 'hand') { UI.toast('Leg je vinger op iemand en sleep.'); return; } App.use(px, py); return; }
  if (now - Touch.tap < 300 && Math.hypot(px - Touch.tx, py - Touch.ty) < 36) { Touch.tap = 0; if (App.sel && JSON.stringify(App.sel) !== Touch.sel0) { App.fromMap = 1; try { App.select(Touch.sel0 === 'null' ? null : JSON.parse(Touch.sel0)); } finally { App.fromMap = 0; } } /* a double tap is one thing: the card that the first half opened goes away again */ const wx = v.wx(px), wy = v.wy(py); v.fly(wx - 0.5, wy - 0.5, Math.min(v.max, v.s * 2.2)); return; } Touch.tap = now; Touch.tx = px; Touch.ty = py; Touch.sel0 = JSON.stringify(App.sel || null);
  const s = pickAt(px, py), was = window.UI && UI.beside ? UI.view : null; if (window.Sound && Sound.fx) Sound.fx('tap', 0, 1); App.follow(0); App.fromMap = 1; try { App.select(s); } finally { App.fromMap = 0; }
  if (was && UI.view === was) UI.beside();                      /* a tap beside an open card closes it */
}
/* The map follows the fingers that really lie on it. Every touch event carries the complete list (targetTouches), so a finger that the phone forgot to sign off can never stay
   behind and keep the map zooming. Mouse and pen come in through pointer events. */
const PAN = 9, TAPM = 16;                                      /* px before a finger moves the map; a quick tap may slide this far and is still a tap */
function touchReset() { if (App.held) { handDrop(App.held); App.held = null; } Touch.pts.clear(); Touch.rest.clear(); Touch.mode = ''; Touch.lead = 0; Touch.lp = null; Touch.tr.length = 0; }
function touchPinch() { const [a, b] = [...Touch.pts.values()]; Touch.pd = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)); Touch.px = (a.x + b.x) / 2; Touch.py = (a.y + b.y) / 2; }
/* does this finger only rest? It lay still for a while, near the edge of the glass */
function touchRests(f, now) { const v = View, e = Math.min(f.x, v.w - f.x), u = Math.min(f.y, v.h - f.y); return f.moved <= 10 && now - f.t0 > 160 && (e < 64 || u < 34 || now - f.t0 > 1500); }
function touchLead(id, f) { Touch.lead = id; Touch.tr = [[performance.now(), f.x, f.y]]; }
function touchDown(id, x, y) {
  const P = Touch.pts, now = performance.now(), v = View, f = { x, y, x0: x, y0: y, t0: now, moved: 0 }; for (const [k, q] of P) if (touchRests(q, now) && Touch.mode !== 'paint' && Touch.mode !== 'hand') { P.delete(k); Touch.rest.set(k, q); }
  P.set(id, f); v.f = null; v.vx = v.vy = 0;
  if (P.size === 1) { Touch.lp = null; touchLead(id, f); Touch.mode = App.tool && App.tool.brush ? 'wait' : 'pan'; if (App.tool && App.tool.cat === 'hand') { const h = handPick(v.wx(x), v.gy(x, y) + 0.35); if (h) { Touch.mode = 'hand'; App.held = h; } } }
  else if (P.size === 2) { if (App.held) { handDrop(App.held); App.held = null; } Touch.mode = 'pinch'; for (const q of P.values()) q.moved = 99; touchPinch(); }
}
function touchMove(id, x, y) {
  const P = Touch.pts, now = performance.now(), v = View; let f = P.get(id);
  if (!f) { const q = Touch.rest.get(id); if (!q) return; if (Math.hypot(x - q.x0, y - q.y0) < 16) return; Touch.rest.delete(id); P.set(id, f = { x, y, x0: x, y0: y, t0: now, moved: 99 }); if (P.size === 1) { touchLead(id, f); Touch.mode = 'pan'; } else if (P.size === 2) { if (Touch.mode === 'paint' || Touch.mode === 'hand') { P.delete(id); Touch.rest.set(id, q); return; } Touch.mode = 'pinch'; for (const o of P.values()) o.moved = 99; touchPinch(); } return; }       /* it was resting and now it moves: it takes part */
  const dx = x - f.x, dy = y - f.y; if (!dx && !dy) return; f.x = x; f.y = y; f.moved = Math.max(f.moved, Math.hypot(x - f.x0, y - f.y0));
  if (Touch.mode === 'pinch') { if (P.size < 2) return; const pd = Touch.pd, x0 = Touch.px, y0 = Touch.py; touchPinch(); v.x -= (Touch.px - x0) / v.s; v.y -= (Touch.py - y0) / v.s; zoomAt(Touch.px, Touch.py, clamp(Touch.pd / pd, 0.7, 1.4)); return; }        /* coming closer with two fingers does not lose whoever is followed; only dragging does */
  if (id !== Touch.lead) return;
  if (Touch.mode === 'wait' && (f.moved > 7 || now - f.t0 > 160) && now - f.t0 > 55) { Touch.mode = 'paint'; paintAt(f.x0, f.y0); }
  if (Touch.mode === 'hand') { if (App.held) handMove(App.held, v.wx(x), v.gy(x, y) + 0.6); return; }
  if (Touch.mode === 'paint') { paintAt(x, y); return; }
  if (Touch.mode === 'pan' && f.moved > PAN) { if (App.followId) App.follow(0); const T = Touch.tr; T.push([now, x, y]); while (T.length > 2 && now - T[0][0] > 90) T.shift(); v.x -= dx / v.s; v.y -= dy / v.s; v.clampPos(); }
}
function touchUp(id, off) {
  const P = Touch.pts, f = P.get(id), now = performance.now(), v = View; if (!f) { Touch.rest.delete(id); return; } P.delete(id); const m = Touch.mode;
  if (P.size) { if (P.size === 1) { const [k, q] = [...P][0]; q.moved = 99; touchLead(k, q); Touch.mode = 'pan'; } else touchPinch(); return; }       /* one of two fingers lifted: the other one simply goes on moving the map */
  Touch.mode = ''; Touch.lead = 0; Touch.lp = null; if (m === 'hand') { if (App.held) handDrop(App.held); App.held = null; return; }
  const ms = now - f.t0; if (!off && (m === 'pan' || m === 'wait') && (f.moved <= PAN && ms < 1500 || f.moved <= TAPM && ms < 260)) { tapAt(f.x0, f.y0); return; }
  if (m === 'pan' && !off) { const T = Touch.tr, a = T[0], b = T[T.length - 1], d = a && b ? b[0] - a[0] : 0; if (d > 12 && now - b[0] < 60) { v.vx = clamp(-(b[1] - a[1]) / d * 1000, -4200, 4200); v.vy = clamp(-(b[2] - a[2]) / d * 1000, -4200, 4200); return; } } v.vx = v.vy = 0;
}
/* bring our fingers in line with what the phone says lies on the map */
function touchSync(e) { const now = new Set(); for (const t of e.targetTouches) if (!(window.Tap && Tap.mine.has(t.identifier))) now.add(t.identifier); const off = e.type === 'touchcancel'; for (const k of [...Touch.pts.keys(), ...Touch.rest.keys()]) if (!now.has(k) && k !== 'm') touchUp(k, off || ![...e.changedTouches].some(t => t.identifier === k)); return now; }
function inputInit(cv) {
  const stop = e => { if (e.cancelable) e.preventDefault(); }, first = () => { if (window.Sound && Sound.unlock) Sound.unlock(); }, mine = t => !(window.Tap && Tap.mine.has(t.identifier));
  for (const n of ['pointerdown', 'pointerup', 'touchend']) document.addEventListener(n, first, { capture: true, passive: true }); for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, stop, { passive: false }); cv.addEventListener('contextmenu', stop);
  cv.addEventListener('touchstart', e => { stop(e); touchSync(e); if (App.filming) { App.film(false); touchReset(); return; } for (const t of e.changedTouches) if (mine(t)) touchDown(t.identifier, t.clientX, t.clientY); }, { passive: false });       /* a touch gives the camera back */
  cv.addEventListener('touchmove', e => { stop(e); touchSync(e); for (const t of e.changedTouches) if (mine(t)) touchMove(t.identifier, t.clientX, t.clientY); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) cv.addEventListener(n, e => { stop(e); for (const t of e.changedTouches) if (mine(t)) touchMove(t.identifier, t.clientX, t.clientY); touchSync(e); }, { passive: false });
  document.addEventListener('touchstart', e => { if (e.touches.length <= e.changedTouches.length && Touch.pts.size + Touch.rest.size) touchReset(); }, { capture: true, passive: true });       /* the first finger on empty glass: whatever we still remembered is old */
  for (const n of ['blur', 'pagehide', 'orientationchange']) addEventListener(n, touchReset); document.addEventListener('visibilitychange', touchReset);
  const M = e => e.pointerType !== 'touch'; cv.addEventListener('pointerdown', e => { if (!M(e) || e.button) return; if (App.filming) { App.film(false); return; } try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } touchDown('m', e.clientX, e.clientY); }); cv.addEventListener('pointermove', e => { if (M(e)) touchMove('m', e.clientX, e.clientY); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (M(e)) touchUp('m', n === 'pointercancel'); });
  cv.addEventListener('wheel', e => { stop(e); View.f = null; zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY, -80, 80) * (e.ctrlKey ? 0.012 : 0.0035))); }, { passive: false });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return; const v = View, st = 60 / v.s; if (e.key === ' ') { stop(e); App.toggle(); } else if (e.key === 'ArrowLeft') v.x -= st; else if (e.key === 'ArrowRight') v.x += st; else if (e.key === 'ArrowUp') v.y -= st; else if (e.key === 'ArrowDown') v.y += st; else if (e.key === '+' || e.key === '=') zoomAt(v.w / 2, v.h / 2, 1.25); else if (e.key === '-') zoomAt(v.w / 2, v.h / 2, 0.8); else if (e.key === 'Escape') { App.setTool(null); App.select(null); } else return; v.clampPos(); });
}
