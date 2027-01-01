'use strict';
/* App: the bridge between simulation, drawing, touch and interface. The interface talks to the game only through this object. */

const App = {
  version: '0.11.1',
  SIZES: [{ k: 'klein', n: 'Klein', w: 224, h: 320 }, { k: 'gewoon', n: 'Gewoon', w: 320, h: 448 }, { k: 'groot', n: 'Groot', w: 448, h: 640 }, { k: 'reus', n: 'Reusachtig', w: 640, h: 896 }, { k: 'giga', n: 'Giga', w: 1024, h: 1408 }, { k: 'terra', n: 'Terra', w: 1792, h: 1216, kind: 'terra' }],
  SPEEDS: [0.5, 1, 3, 10, 30, 60, 100], speed: 1, paused: false, eff: 1,          // eff = speed really reached
  tool: null,                                                                 // tool: {cat,k,n,...} or null = look around
  /* how far a power or a land brush reaches, in tiles (r) and for painting land (b); the player chooses it, the zoom has no influence */
  REACH: [{ n: 'Eén', r: 0, b: 0.9 }, { n: 'Klein', r: 3, b: 2 }, { n: 'Middel', r: 7, b: 3.4 }, { n: 'Groot', r: 14, b: 5.6 }, { n: 'Reuzegroot', r: 28, b: 9 }], reach: 1,
  setReach(i) { this.reach = clamp(i | 0, 0, 4); this.set.reach = this.reach; this.saveSettings(); this.showReach(); if (window.UI) UI.refresh(true); },
  get brush() { return this.reach + 1; }, set brush(v) { this.reach = clamp((v | 0) - 1, 0, 4); },
  ring: null, showReach(x, y, ms = 1400) { const t = this.tool, R = this.REACH[this.reach]; this.ring = { x: x === undefined ? View.x : x, y: y === undefined ? View.y : y, r: t && t.cat === 'land' ? R.b : Math.max(0.9, R.r), t: performance.now() + ms }; },
  sel: null, followId: 0, followKind: 'person', mode: '',                    // mode: '' | 'rijk' | 'geloof' | 'volk'
  set: { sound: 1, music: 1, names: 1, hq: 1, vibr: 1 }, started: false, slot: 'wereld1',

  setSpeed(v) { this.speed = v; this.paused = false; if (window.UI) UI.refresh(true); },
  toggle() { this.paused = !this.paused; if (window.UI) UI.refresh(true); },
  setTool(t) { this.tool = t; if (window.UI) UI.refresh(true); },
  setMode(m) { this.mode = this.mode === m ? '' : m; G.dirtyC = true; if (window.UI) UI.refresh(true); },

  /* selection: {k:'person'|'animal'|'town'|'realm'|'faith'|'building', id} or {k:'grave'|'tile', i} */
  select(sel) { this.sel = sel; if (window.UI) { if (sel) UI.show(sel); else UI.hide(); } },
  follow(id, kind = 'person') { this.followId = id || 0; this.followKind = kind; },
  flyTo(x, y, scale) { View.fly(x, y, scale); },
  /* object behind a selection, or null when it no longer exists */
  get(sel) { if (!sel || !S) return null; switch (sel.k) { case 'person': return S.pById.get(sel.id) || null; case 'animal': return S.animals.find(a => a.id === sel.id) || null; case 'boat': return (S.boats || []).find(b => b.id === sel.id) || null; case 'army': return S.aById.get(sel.id) || null; case 'war': return S.wars.find(w => w.id === sel.id) || null; case 'town': return S.tById.get(sel.id) || null; case 'realm': return S.rById.get(sel.id) || null; case 'faith': return S.fById.get(sel.id) || null; case 'building': return S.bById.get(sel.id) || null; case 'grave': return S.graves.get(sel.i) || null; case 'tile': return { i: sel.i }; } return null; },
  loadSettings() { try { Object.assign(this.set, JSON.parse(localStorage.getItem('eeuwenland-instellingen') || '{}')); if (this.set.reach !== undefined) this.reach = this.set.reach; } catch (e) { /* no storage: defaults */ } },
  saveSettings() { try { localStorage.setItem('eeuwenland-instellingen', JSON.stringify(this.set)); } catch (e) { /* fine */ } },
};
/* the long times (31_ages.js): what the player may choose, what time it is, and starting one. years: 0 = until I say otherwise, undefined = the world decides */
App.AGES = AGE_KEYS.map(k => ({ k, n: AGES[k].n, uitleg: AGES[k].uitleg }));
Object.defineProperty(App, 'agesLive', { get: () => AGES_LIVE });
App.age = () => { const a = S && S.age; if (!a) return { k: 'gewoon', n: AGES.gewoon.n, kort: AGES.gewoon.kort, year: 1, god: 0, left: null }; return { k: a.k, n: AGES[a.k].n, kort: AGES[a.k].kort, year: ageYear(), god: a.god, left: a.god && a.until < 1e11 ? Math.max(0, Math.ceil((a.until - S.time) / YEAR)) : null, forever: a.until > 1e11 }; };
App.setAge = (k, years) => { const ok = ageSet(k, years, true); if (ok) { S.gods++; G.dirtyA = true; if (window.UI) UI.refresh(true); } return ok; };
/* prayers (49_pleas.js) */
App.pleas = () => (S && S.pleas) || [];
App.answer = (id, a) => { const r = pleaAnswer(id, a); if (window.UI) UI.refresh(true); return r; };
App.godName = () => godTitle();
App.onPlea = q => { if (App.started && !App.demo && !App.busy && window.UI && UI.pleaNew) UI.pleaNew(q); };
/* favourites (49_favs.js) */
App.fav = id => { const on = favToggle(id); if (window.UI) UI.refresh(true); return on; };
App.isFav = id => !!favOf(id);
App.onFav = (f, text) => { if (!App.started || App.demo || App.busy) return; if (window.Sound && Sound.fx) Sound.fx(f.died ? 'favdead' : 'fav', 0, 1); if (window.UI && UI.favNews) UI.favNews(f, text); };
window.App = App;
