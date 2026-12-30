'use strict';
/* App: the bridge between simulation, drawing, touch and interface. The interface talks to the game only through this object. */

const App = {
  version: '0.3.0',
  SIZES: [{ k: 'klein', n: 'Klein', w: 224, h: 320 }, { k: 'gewoon', n: 'Gewoon', w: 320, h: 448 }, { k: 'groot', n: 'Groot', w: 448, h: 640 }, { k: 'reus', n: 'Reusachtig', w: 640, h: 896 }],
  SPEEDS: [0.5, 1, 3, 10, 30, 60], speed: 1, paused: false, eff: 1,          // eff = speed really reached
  tool: null, brush: 2,                                                       // tool: {cat,k,n,...} or null = look around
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
  get(sel) { if (!sel || !S) return null; switch (sel.k) { case 'person': return S.pById.get(sel.id) || null; case 'animal': return S.animals.find(a => a.id === sel.id) || null; case 'town': return S.tById.get(sel.id) || null; case 'realm': return S.rById.get(sel.id) || null; case 'faith': return S.fById.get(sel.id) || null; case 'building': return S.bById.get(sel.id) || null; case 'grave': return S.graves.get(sel.i) || null; case 'tile': return { i: sel.i }; } return null; },
  loadSettings() { try { Object.assign(this.set, JSON.parse(localStorage.getItem('eeuwenland-instellingen') || '{}')); } catch (e) { /* no storage: defaults */ } },
  saveSettings() { try { localStorage.setItem('eeuwenland-instellingen', JSON.stringify(this.set)); } catch (e) { /* fine */ } },
};
window.App = App;
