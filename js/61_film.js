'use strict';
/* Meekijken: the game as a film. The camera looks for something worth seeing (news, a feast, a hunt, a ship, a quarrel, somebody at work),
   goes there, stays a while and moves on. A touch on the map gives the camera back to the player. Only looks, never changes the world.
   App.film(true|false), App.filming, App.onFilm(on). The line below the picture comes through UI.film(text, small) when it exists. */
const Film = { on: false, until: 0, now: 0, shot: null, kinds: [], ids: [], logT: 0, said: '', saidT: 0, lock: null, hq: 0 };
const FILMACT = { [A.DANCE]: 5, [A.MUSIC]: 4, [A.LOVE]: 6, [A.FIGHT]: 7, [A.PREACH]: 4, [A.PRAY]: 1.6, [A.BUILD]: 2.6, [A.SMITH]: 2.6, [A.FARM]: 1.8, [A.HARVEST]: 2.4, [A.FISH]: 2.2, [A.CHOP]: 1.8, [A.MINE]: 1.8, [A.PLAY]: 2.2, [A.TALK]: 1.6, [A.MOURN]: 2.6, [A.HEAL]: 2.6, [A.TRAIN]: 2, [A.LEARN]: 1.6, [A.HUNT]: 3, [A.RULE]: 2 };
const FILMBEAST = { mammoet: 4, olifant: 4, leeuw: 3.6, tijger: 3.6, walvis: 5, ijsbeer: 3.6, beer: 2.6, wolf: 2.6, hert: 1.8, rendier: 2.4, paard: 2.2, zebra: 2.4, arend: 2.6, zwaan: 2, ooievaar: 2.2, vos: 2, aap: 2.4, papegaai: 2, vorstgeest: 6, zeehond: 2, haai: 2.6 };
Object.defineProperty(App, 'filming', { get: () => Film.on });
App.film = on => {
  on = !!on; if (on === Film.on || (on && (!S || !App.started))) return Film.on; Film.on = on; Film.kinds.length = Film.ids.length = 0; Film.shot = null; Film.until = 0; Film.said = '';
  if (on) { Film.logT = S.time - DAY * 0.5; App.setTool(null); App.select(null); if (App.paused) App.toggle(); if (App.speed > 3) App.setSpeed(3); if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (Film.on) Film.lock = l; else l.release(); }).catch(() => { /* the phone may say no */ }); }
  else { App.follow(0); View.f = null; if (Film.lock) { Film.lock.release().catch(() => { /* fine */ }); Film.lock = null; } if (window.UI && UI.film) UI.film(''); }
  if (App.onFilm) App.onFilm(on); if (window.UI) UI.refresh(true); return on;
};
/* somebody and what he does, for the line below the picture */
function filmPerson(p) { const t = p.town && S.tById.get(p.town), j = isAdult(p) && p.job ? jobName(p) : isAdult(p) ? '' : 'kind'; return [`${fullName(p)}${j ? ', ' + j : ''}${t ? (j ? ' in ' : ' uit ') + t.name : ''}`, cap1(doingText(p))]; }
function filmBeast(a) { const s = SPEC[a.k], n = s ? s.n : a.k, hunt = a.foeA || a.foe || a.prey || a.act === 7; return [cap1(n), a.act === 2 ? 'Slaapt' : a.act === 3 ? 'Eet' : hunt ? 'Op jacht' : a.act === 4 ? 'Vliegt voorbij' : a.act === 6 ? 'Zwemt' : a.act === 1 ? 'Trekt rond' : 'Kijkt om zich heen']; }
/* everything the camera could go to now: {k kind, w how much worth, x, y, s zoom, d seconds, id, fk who to follow, text()} */
function filmShots() {
  const L = [], fast = App.speed >= 10, v = View, add = o => { if (!(o.x >= 0) || !(o.y >= 0)) return; let w = o.w / (1 + dist(v.x, v.y, o.x, o.y) / 90); const back = q => { const n = Film.kinds.lastIndexOf(q); return n < 0 ? 9 : Film.kinds.length - 1 - n; }; w *= [0.1, 0.25, 0.4, 0.6, 0.8][back(o.k)] || 1; if (o.fk && Film.kinds.length && /^(mens|kind|dier)/.test(o.k) && /^(mens|kind|dier)/.test(Film.kinds[Film.kinds.length - 1])) w *= 0.6;       /* not twice the same, and now and then the wide world */ if (o.id && Film.ids.includes(o.id)) w *= 0.04; o.w = w; L.push(o); };
  for (let i = S.log.length - 1, n = 0; i >= 0 && n < 14; i--, n++) { const l = S.log[i]; if (l.t < Film.logT) break; if (l.imp < 2 || !(l.x || l.y)) continue; const p = l.who && S.pById.get(l.who); add({ k: 'nieuws', w: 6 + l.imp * 3, x: p && !p.inside ? p.x : l.x + 0.5, y: p && !p.inside ? p.y : l.y + 0.5, s: 17, d: 10, id: 'n' + l.t + l.k, text: () => [l.text, ''] }); }
  if (S.towns.length) { const T = S.towns.slice().sort((a, b) => b.people.length - a.people.length); for (const t of T.slice(0, 9)) { const feast = t.feast === dayNow(); add({ k: feast ? 'feest' : 'dorp', w: feast ? 9 : 1.6 + t.people.length / 70, x: t.x + 0.5, y: t.y + 1, s: feast ? 19 : t.people.length > 90 ? 9 : 12, d: 12, pan: 1, id: t.id, text: () => { const r = S.rById.get(t.realm); return [t.name, feast ? 'Er is feest op het plein' : `${fmt(t.people.length)} bewoners${r && !r.mini ? ', ' + rN(r) : ''}`]; } }); } }
  if (!fast) {
    const who = (p, k, w, s, d) => { if (p && !p.inside && !p.dead && !p.held) add({ k, w, x: p.x, y: p.y, s: s || 30, d: d || 11, id: p.id, fk: 'person', text: () => filmPerson(p) }); };
    const N = S.people.length; for (let z = 0; z < Math.min(90, N); z++) { const p = S.people[(Math.random() * N) | 0]; if (p.inside) continue; if (p.foe) who(p, 'strijd', 10, 22); else if (p.army) who(p, 'leger', 4, 16); else if (p.trip && p.trip.k === 'trade') who(p, 'reis', 2.6, 24); else if (p.trek) who(p, 'reis', 5, 18); else if (!p.path && FILMACT[p.act]) who(p, 'mens' + p.act, FILMACT[p.act], 32); else if (!isAdult(p)) who(p, 'kind', 1.6, 34); }
    for (const f of S.favs || []) if (!f.died) who(S.pById.get(f.id), 'lieveling', 7, 32, 14); for (const q of (S.pleas || []).slice(0, 3)) who(S.pById.get(q.who), 'gebed', 4, 30); for (const l of S.lines || []) for (const id of l.who || []) who(S.pById.get(id), 'verhaal', 7, 30, 14);
    const M = S.animals.length; for (let z = 0; z < Math.min(70, M); z++) { const a = S.animals[(Math.random() * M) | 0]; if (a.st === 3 || a.held) continue; const hunt = a.act === 7 || a.foeA || a.foe; add({ k: hunt ? 'jacht' : a.act === 4 ? 'vogel' : 'dier', w: (FILMBEAST[a.k] || 0.8) * (hunt ? 3 : a.act === 2 || !a.act ? 0.4 : 1), x: a.x, y: a.y, s: a.act === 4 ? 20 : a.k === 'walvis' ? 18 : 28, d: 10, id: a.id, fk: 'animal', text: () => filmBeast(a) }); }
    for (const q of S.threats || []) { if (q.dicht) continue; const r = S.rById.get(q.r), c = r && S.tById.get(r.cap), h = r && S.pById.get(r.ruler); if (c) add({ k: 'dreigement', w: 7, x: c.x + 0.5, y: c.y - 1, s: 13, d: 12, pan: 1, id: 'd' + q.id, text: () => [`Een dreigement hangt boven ${c.name}`, h ? `${cap1(jobName(h))} ${h.name} ${q.st === 'tijd' ? 'heeft een jaar bedenktijd' : 'geeft niet toe'}` : ''] }); }
    for (const b of S.boats || []) if (!b.hid) add({ k: 'schip', w: 5, x: b.x, y: b.y, s: 20, d: 13, id: b.id, fk: 'boat', text: () => { const c = typeof boatCard === 'function' ? boatCard(b) : null; return c ? [c.title + (c.sub ? ', ' + c.sub : ''), c.line || ''] : ['Een schip', '']; } });
  }
  { const a = App.age(); add({ k: 'wereld', w: 1.1, x: G.W / 2, y: G.H / 2, s: View.min * 1.25, d: 8, id: 'w', text: () => [S.title || 'De wereld', `${a.k === 'gewoon' ? '' : a.n + ', '}jaar ${yearNow()}`.replace(/^j/, 'J')] }); }
  return L;
}
function filmNext(now) {
  const L = filmShots(); if (!L.length) { Film.until = now + 2; return; } let sum = 0; for (const o of L) sum += o.w; let r = Math.random() * sum, o = L[0]; for (const q of L) { r -= q.w; if (r <= 0) { o = q; break; } }
  Film.kinds.push(o.k); if (Film.kinds.length > 8) Film.kinds.shift(); Film.ids.push(o.id); if (Film.ids.length > 24) Film.ids.shift(); if (o.k === 'nieuws') Film.logT = Math.max(Film.logT, S.time - DAY * 0.25);
  const v = View, far = dist(v.x, v.y, o.x, o.y) * v.s / Math.max(200, v.w), s = clamp(o.s * (v.w > v.h ? 1 : 0.86) * (0.92 + Math.random() * 0.2), v.min, v.max);
  v.fly(o.x - 0.5, o.y - 0.5, s); v.f.d = clamp(1.5 + far * 0.45 + Math.abs(Math.log(s / v.s)) * 0.6, 1.5, 4.8); v.f.dip = clamp(Math.log(1 + far) * 0.55, 0, 1.9);      /* a long way: first back out, then in again */
  App.follow(o.fk ? o.id : 0, o.fk); o.t0 = now; o.drift = o.pan ? (Math.random() < 0.5 ? -1 : 1) * 0.45 : 0; o.push = o.fk ? 0.016 : 0.010; Film.shot = o; Film.until = now + v.f.d + o.d * (0.85 + Math.random() * 0.4);
}
function filmTick(now, dt) {
  if (!Film.on) return; const v = View; if (App.tool || App.sel || document.hidden) { App.film(false); return; }
  let o = Film.shot; if (o && o.fk && !v.f && !App.followId) Film.until = Math.min(Film.until, now + 0.8); if (!o || now > Film.until) { filmNext(now); o = Film.shot; Film.saidT = 0; }
  if (!v.f && o) { v.s = clamp(v.s * Math.exp(o.push * dt), v.min, v.max); if (o.drift && !App.followId) { v.x += o.drift * dt * 14 / v.s; v.clampPos(); } }
  if (o && now - Film.saidT > 0.7) { Film.saidT = now; let q = ['', '']; try { q = o.text(); } catch (e) { /* gone in the meantime */ } const key = q.join('|'); if (key !== Film.said) { Film.said = key; if (window.UI && UI.film) UI.film(q[0], q[1]); } }
}
