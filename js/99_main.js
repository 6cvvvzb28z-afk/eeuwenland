'use strict';
/* Start-up, the main loop, new worlds, saving. */
if (typeof UI !== 'undefined') window.UI = UI; if (typeof Sound !== 'undefined') window.Sound = Sound;

/* ------------------------------------------------------------------ worlds */
const WN1 = 'Al Bra Cor Dun El Fa Gal Hes Il Jor Kel Lor Mar Nor Or Pel Ros Sil Tor Ul Val Wes Yl Zan Mer Ed Vin'.split(' '), WN2 = 'dara ven mar ion eth undar aar iel os enne oria eria avon wyn dor land esse moor'.split(' ');
App.worldName = seed => WN1[(hash2(seed, 1) * WN1.length) | 0] + WN2[(hash2(seed, 2) * WN2.length) | 0];
/* on Terra the peoples begin by turns on either side of the ocean */
function seedPeoples(list, n = 12) { const two = S.opt && S.opt.kind === 'terra'; let nr = -1; for (const r of list) { nr++; let b = -1, bs = -1e9; for (let k = 0; k < (two ? 2400 : 1100); k++) { const i = rint(G.N), x = i % G.W, y = (i / G.W) | 0; if (G.region[i] < 1 || G.regionSize[G.region[i]] < 900 || two && (x < G.W / 2) !== (nr % 2 === 0)) continue; let near1 = 1e9; for (const p of S.people) near1 = Math.min(near1, dist2(p.x, p.y, x, y)); if (near1 < 1300) continue; const s = siteScore(r, x, y); if (s > bs) { bs = s; b = i; } } if (b >= 0) godPeople(r, b % G.W + 0.5, ((b / G.W) | 0) + 0.5, n); } S.gods = 0; }
App.newWorld = function (o) {
  o = Object.assign({ seed: (Math.random() * 1e9) | 0, W: o && o.demo ? 224 : 320, H: o && o.demo ? 320 : 448, kind: 'continent', climate: 'gematigd', peoples: 'alle' }, o); newGame(o); S.title = o.title || App.worldName(o.seed); if (o.peoples === 'alle') { const L = []; for (let k = 0; k < clamp(Math.round(G.N / 26000), 5, o.kind === 'terra' ? 30 : 20); k++) L.push(k % 5); seedPeoples(L); } else if (Array.isArray(o.peoples)) seedPeoples(o.peoples);
  App.sel = null; App.held = null; App.follow(0); App.tool = null; App.mode = ''; _look.clear(); Fx.length = 0; FXQ.length = 0; Birds.length = 0; Rain.length = 0; if (GL.ok) upAll(); View.fit(); App.started = true; App.slot = o.slot || 'w' + Date.now().toString(36); App.demo = !!o.demo; if (window.UI && UI.refresh) UI.refresh(true); return S;
};
App.preview = function (o, cv) { const g0 = G, s0 = S, r0 = _rs; try { S = null; const q = Object.assign({ W: 320, H: 448, kind: 'continent' }, o), Z = Math.max(1, Math.ceil(Math.sqrt(q.W * q.H / 145000) - 0.02)); if (Z > 1) { q.W = Math.round(q.W / Z); q.H = Math.round(q.H / Z); q.grof = Z; } /* a very large world on a coarser grid: the same shape, in a second instead of half a minute */ App.thumb(cv, genWorld(q)); } finally { G = g0; S = s0; _rs = r0; } };

/* ---- saved worlds live in this browser (IndexedDB) ---- */
function idb() { return new Promise((res, rej) => { let r; try { r = indexedDB.open('eeuwenland', 2); } catch (e) { return rej(e); } r.onupgradeneeded = () => { const d = r.result; for (const n of ['worlds', 'names']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'slot' }); }; r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); }); }
async function idbDo(mode, fn, store = 'worlds') { const d = await idb(); try { return await new Promise((res, rej) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); } finally { d.close(); } }
async function zip(s) { if (!window.CompressionStream) return s; const b = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')); return await new Response(b).arrayBuffer(); }
async function unzip(d) { if (typeof d === 'string') return d; return await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
/* another world has just been opened: forget everything on the screen that belonged to the old one */
function enterWorld(slot) { App.slot = slot; App.demo = false; App.sel = null; App.held = null; App.follow(0); App.tool = null; App.mode = ''; _look.clear(); Fx.length = 0; FXQ.length = 0; Birds.length = 0; Rain.length = 0; upAll(); View.fit(); App.started = true; }
let _saving = false;
App.save = async function (force) {
  if (!S || App.demo || !App.started || _saving) return false; _saving = true; let ok = false; try { const slot = App.slot, meta = { slot, name: S.title, year: yearNow(), pop: S.people.length, when: Date.now() }, parts = saveParts(); try { await idbDo('readwrite', st => st.put(Object.assign({ parts }, meta))); ok = true; idbDo('readwrite', st => st.put(meta), 'names').catch(() => {}); localStorage.setItem('eeuwenland-laatste', slot); } catch (e) { console.warn('bewaren in de browser lukt niet', e); } if (window.Cloud && Cloud.ready && (force || Date.now() - Cloud.last > 240000)) ok = (await Cloud.save(meta, await zip(saveString()))) || ok; if (ok) App.lastSave = Date.now(); } catch (e) { console.warn('bewaren lukt niet', e); } finally { _saving = false; } return ok; };
App.listSaves = async function () {
  // the names come from their own small store: a large world is ten megabytes, too much to read just for a list
  let a = []; try { const keys = await idbDo('readonly', st => st.getAllKeys()), N = new Map((await idbDo('readonly', st => st.getAll(), 'names')).map(m => [m.slot, m])); for (const k of keys) { let m = N.get(k); if (!m) { const r = await idbDo('readonly', st => st.get(k)); if (!r) continue; m = { slot: r.slot, name: r.name, year: r.year, pop: r.pop, when: r.when }; idbDo('readwrite', st => st.put(m), 'names').catch(() => {}); } a.push(m); } } catch (e) { /* no local storage */ }
  if (window.Cloud) for (const c of await Cloud.list()) { const o = a.find(q => q.slot === c.slot); if (!o) a.push({ slot: c.slot, name: c.name, year: c.year, pop: c.pop, when: c.when, cloud: 1 }); else { o.cloud = 1; if (c.when > o.when + 1000) Object.assign(o, { name: c.name, year: c.year, pop: c.pop, when: c.when, newer: 1 }); } } return a.sort((x, y) => y.when - x.when); };
App.loadSlot = async function (slot) {
  let data = null, when = 0; try { const r = await idbDo('readonly', st => st.get(slot)); if (r) { data = r.parts || r.data; when = r.when; } } catch (e) { /* try online */ } if (window.Cloud && Cloud.ready) { try { const c = (await Cloud.list()).find(q => q.slot === slot); if (c && c.when > when + 1000) { const d = await Cloud.load(slot); if (d) data = d; } } catch (e) { /* use the local copy */ } } if (!data) return false;
  try { if (data.json) loadParts(data); else loadString(await unzip(data)); } catch (e) { console.warn('laden lukt niet', e); return false; } enterWorld(slot); if (window.UI && UI.refresh) UI.refresh(true); return true; };
/* ---- a world as a file: to keep outside the app, to move to another phone, or to survive removing the app from the home screen ---- */
App.exportWorld = async function (slot) {
  let str = null, name = ''; if (!slot || slot === App.slot) { if (!S || App.demo || !App.started) return null; str = saveString(); name = S.title; }
  else { const r = await idbDo('readonly', st => st.get(slot)); if (!r) return null; name = r.name; const d = r.parts || r.data; if (d && d.json) { const o = JSON.parse(d.json), g = {}; for (const k in d.a) { const u = d.a[k]; g[k] = b64(u.BYTES_PER_ELEMENT > 1 ? new Uint8Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)) : u); } o.g = g; str = JSON.stringify(o); } else if (d) str = await unzip(d); else return null; }
  const body = await zip(str), clean = (name || 'wereld').replace(/[^\p{L}\p{N} _-]+/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'wereld';
  return new File([body], clean + '.eeuwenland', { type: 'application/octet-stream' });
};
/* hand a file to the player: through the share sheet of the phone where that works, otherwise as a download. Returns 'gedeeld', 'gestopt' or 'bewaard' */
App.shareFile = async function (file) {
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: file.name }); return 'gedeeld'; } } catch (e) { if (e && e.name === 'AbortError') return 'gestopt'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 20000); return 'bewaard';
};
/* open a world from a file. It is stored as a new world next to the others (nothing is overwritten) and opened at once. Throws when the file is not a world. */
App.importWorld = async function (file) {
  const u = new Uint8Array(await file.arrayBuffer()); const str = u[0] === 0x1f && u[1] === 0x8b ? await unzip(u.buffer) : new TextDecoder().decode(u); let d = null; try { d = JSON.parse(str); } catch (e) { /* not ours */ } if (!d || d.v !== 1 || !d.s || !d.g || !d.W) throw new Error('Dit bestand is geen wereld van Eeuwenland.');
  if (S && App.started && !App.demo) await App.save(true); loadString(str); enterWorld('w' + Date.now().toString(36)); await App.save(true); if (window.UI && UI.refresh) UI.refresh(true); return { slot: App.slot, name: S.title, year: yearNow(), pop: S.people.length };
};
App.deleteSlot = async function (slot) { if (window.Cloud) Cloud.del(slot); try { await idbDo('readwrite', st => st.delete(slot)); await idbDo('readwrite', st => st.delete(slot), 'names'); return true; } catch (e) { return false; } };

/* the home screen app has fetched a new version: at the title screen it is used at once, during a game as soon as the player comes back to the app */
App.reload = async function () { if (App._re) return; App._re = 1; try { if (S && App.started && !App.demo) { await App.save(true); sessionStorage.setItem('eeuwenland-verder', JSON.stringify({ slot: App.slot, x: View.x, y: View.y, s: View.s, speed: App.speed, paused: App.paused, when: Date.now() })); } } catch (e) { /* then without going on where we were */ } location.reload(); };
App.newVersion = function () { if (App._nv) return; App._nv = 1; if (!App.started || (App.demo && performance.now() < 45000)) { App.reload(); return; } if (window.UI && UI.toast) UI.toast('Er is een nieuwe versie. Je krijgt hem als je de app straks weer opent.', 5200); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') App.reload(); }); };
function resumeAfter() { try { const d = JSON.parse(sessionStorage.getItem('eeuwenland-verder') || 'null'); sessionStorage.removeItem('eeuwenland-verder'); return d && Date.now() - d.when < 600000 ? d : null; } catch (e) { return null; } }
/* let the world live on for a number of years in one go; tell() gets 0..1. Resolves with what happened. */
App.catchUp = async function (years, tell) {
  const n0 = S.people.length, t0 = S.time, goal = S.time + years * YEAR, l0 = S.log.length ? S.log[S.log.length - 1] : null, was = App.paused; App.paused = true; App.busy = 1; const fxo = FXON; FXON = false; try { while (S.time < goal) { const a = performance.now(); while (performance.now() - a < 28 && S.time < goal) simStep(0.5); if (tell) tell((S.time - t0) / (goal - t0)); await new Promise(r => setTimeout(r, 0)); } } finally { FXON = fxo; App.paused = was; App.busy = 0; FXQ.length = 0; G.chunkDirty.fill(1); G.dirtyA = G.dirtyB = G.dirtyC = true; }
  const i = l0 ? S.log.indexOf(l0) : -1; return { from: yearOf(t0), to: yearNow(), before: n0, after: S.people.length, news: S.log.slice(i + 1).filter(l => l.imp >= 3) };
};

/* ------------------------------------------------------------------ loop */
const Loop = { last: 0, acc: 0, ui: 0, snd: 0, sav: 0, ft: 16, bad: 0, cpu: 0, frames: 0 };
/* The part of the screen the page can really draw on. As an app on the home screen, iOS 26 and 27 sometimes hand the page less than the whole screen:
   upright, an app that was added with a see-through status bar loses a strip at the bottom that nothing can be drawn in (WebKit bug 313800), and
   an app started while the phone lies on its side is 59 points short until the phone has been turned upright and back once (bug 336512). No page can
   repair that, so we measure honestly, keep everything inside what is really there, and tell the player the one thing that helps.
   App.band: {k: '' | 'onder' (lost strip below, upright) | 'draai' (short while lying down), px}. */
App.band = { k: '', px: 0 };
/* one line about how the game runs on this phone, for the menu: the player can read it out or send a picture of it */
App.tech = () => { const n = (x, d) => x.toFixed(d === undefined ? 0 : d).replace('.', ','); return `Versie ${App.version} · ${n(Math.min(120, 1000 / Math.max(1, Loop.ft)))} beelden per seconde · scherpte ${n(View.dpr, 1)} · rekentijd ${n(Loop.cpu, 1)} ms · scherm ${Math.round(View.w)} × ${Math.round(View.h)}, strook ${Math.round(App.band.px || 0)}`; };
App.screen = function () {
  const w = innerWidth, h = innerHeight, b = App.band; b.k = ''; b.px = 0;
  if (navigator.standalone === true && window.screen && w && h) {
    const long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height);
    if (h >= w) { const d = long - h; if (d > 30 && d < 90 && App.safeTop() > 20) { b.k = 'onder'; b.px = d; } } else { const d = short - h; if (d > 30 && d < 90) { b.k = 'draai'; b.px = d; } }
  }
  document.documentElement.classList.toggle('strook', b.k === 'onder');
  /* an app that iOS keeps below its own status bar (added without the see-through bar) gets an invisible strip along the top: iOS then gives the status bar that
     colour and leaves out the haze it would otherwise lay over the top of the game */
  const need = navigator.standalone === true && h >= w && !b.k && App.safeTop() < 1; let r = document.getElementById('rand'); if (need && !r) { r = document.createElement('i'); r.id = 'rand'; r.setAttribute('aria-hidden', 'true'); document.body.appendChild(r); } else if (!need && r) r.remove();
  return [w, h];
};
App.safeTop = function () { let p = App._sp; if (!p) { p = App._sp = document.createElement('i'); p.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px)'; document.body.appendChild(p); } return parseFloat(getComputedStyle(p).paddingTop) || 0; };
/* iOS does not always say so when the size of the page changes (after turning, after coming back from another app): look for ourselves a few times a second */
App.sizeWatch = function () { const k = innerWidth + 'x' + innerHeight + (window.visualViewport ? 'x' + Math.round(visualViewport.height) : ''); if (k === App._size) return; const first = !App._size; App._size = k; if (first) return; resize(); try { dispatchEvent(new Event('resize')); } catch (e) { /* fine */ } if (App.band.k === 'draai' && !App._turnTold && window.UI && UI.toast && App.started) { App._turnTold = 1; UI.toast('Draai je telefoon even rechtop en weer terug: dan vult het spel het hele scherm.'); } };
function resize() { const v = View, c = document.getElementById('map'), [w, h] = App.screen(); if (!w || !h) return; const s0 = v.w; v.w = w; v.h = h; c.width = Math.round(w * v.dpr); c.height = Math.round(h * v.dpr); if (G) { v.min = Math.min(w / G.W, h / G.H) * 0.96; if (s0 !== w) v.s = Math.max(v.s, v.min); v.clampPos(); } }
function simAdvance(dt) {
  const v = App.speed, st = v <= 1 ? 0.05 : v <= 3 ? 0.1 : v <= 10 ? 0.2 : v <= 30 ? 0.35 : 0.5; let left = Math.min(dt * v, st * 9 + 0.2), done = 0; const t0 = performance.now(), budget = v <= 3 ? 14 : 10;
  while (left > 1e-4) { const q = Math.min(st, left); simStep(q); left -= q; done += q; if (performance.now() - t0 > budget) break; } App.eff = lerp(App.eff, done / Math.max(1e-3, dt), 0.05);
}
function camera(dt) {
  const v = View; if (v.f) { const f = v.f; f.t += dt / f.d; const t = clamp(f.t, 0, 1), k = t * t * (3 - 2 * t); const a = Math.log(f.s0), b = Math.log(f.s1); v.s = Math.max(v.min, Math.exp(lerp(a, b, k) - (f.dip || 0) * Math.sin(Math.PI * k))); v.x = lerp(f.x0, f.x1, k); v.y = lerp(f.y0, f.y1, k); if (t >= 1) v.f = null; }
  else if (App.followId) { const o = App.followKind === 'animal' ? S.animals.find(a => a.id === App.followId) : App.followKind === 'boat' ? (S.boats || []).find(a => a.id === App.followId) : S.pById.get(App.followId); if (!o) App.follow(0); else { const k = 1 - Math.pow(0.002, dt); v.x = lerp(v.x, o.x, k); v.y = lerp(v.y, o.y - 0.3 - liftAt(o.x, o.y), k); } }
  else if (Math.abs(v.vx) + Math.abs(v.vy) > 4 && !Touch.pts.size) { v.x += v.vx * dt / v.s; v.y += v.vy * dt / v.s; const k = Math.pow(0.02, dt); v.vx *= k; v.vy *= k; }
  // centre things in the part of the screen that is not covered
  const c = window.UI && UI.covered ? UI.covered() : { top: 0, bottom: 0 }, on = App.sel || App.followId, q = 1 - Math.pow(0.001, dt), gy = on ? (c.top - c.bottom) / 2 : 0, gx = on ? ((c.left || 0) - (c.right || 0)) / 2 : 0; v.cy += (gy - v.cy) * q; v.cx += (gx - v.cx) * q; if (Math.abs(gy - v.cy) < 0.3) v.cy = gy; if (Math.abs(gx - v.cx) < 0.3) v.cx = gx; if (!App.followId) v.clampPos();
}
function soundInfo() {
  const v = View, a = SHOW.acts || {}, x = clamp(v.x | 0, 0, G.W - 1), y = clamp(v.y | 0, 0, G.H - 1), r = clamp(v.w / 2 / v.s, 3, 60); let wa = 0, fo = 0, hi = 0, de = 0, sn = 0, n = 0; for (let k = 0; k < 40; k++) { const X = (x + (Math.random() - 0.5) * 2 * r) | 0, Y = (y + (Math.random() - 0.5) * 2 * r * v.h / v.w) | 0; if (!inb(X, Y)) { wa++; n++; continue; } const t = G.terr[Y * G.W + X]; n++; if (isWater(t)) wa++; else if (t === T.FOREST || t === T.JUNGLE || t === T.SWAMP) fo++; else if (t >= T.HILL && t <= T.PEAK) hi++; else if (t === T.DESERT || t === T.SAVANNA) de++; else if (t === T.SNOW || t === T.TUNDRA) sn++; }
  const t = S.tById.get(G.own[y * G.W + x]); return { zoom: v.s, x, y, hour: hourNow(), season: CN, dark: DARK, age: ageNow(), frost: S.frost || 0, rain: S.weather.rain, snow: S.weather.snow || 0, storm: S.weather.k === 'storm', wind: S.weather.wind, paused: App.paused, speed: App.speed, water: wa / n, forest: fo / n, hills: hi / n, desert: de / n, snowland: sn / n, village: clamp((SHOW.built || 0) / Math.max(4, r), 0, 1), people: SHOW.people || 0, acts: { chop: a[A.CHOP] | 0, mine: a[A.MINE] | 0, build: a[A.BUILD] | 0, farm: (a[A.FARM] | 0) + (a[A.HARVEST] | 0), smith: a[A.SMITH] | 0, fight: SHOW.fight || 0, pray: (a[A.PRAY] | 0) + (a[A.PREACH] | 0), dance: a[A.DANCE] | 0, music: a[A.MUSIC] | 0, play: a[A.PLAY] | 0, sail: a[A.SAIL] | 0 }, animals: SHOW.anim || {}, war: (SHOW.fight || 0) > 1, fire: SHOW.fire || 0, feast: !!(t && t.feast === dayNow()) };
}
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, raw = (ms - Loop.last) / 1000; Loop.last = ms; if (!S || !GL.ok || document.hidden) return; const dt = clamp(raw, 0.001, 0.05); Loop.frames++; const c0 = performance.now();
  try {
    if (Loop.frames % 20 === 0) App.sizeWatch(); if (App.started && !App.paused) simAdvance(dt); if (Film.on) filmTick(now, dt); camera(dt); if (!App.busy) { drawFrame(now, dt); labelsUpdate(now); } /* while a world catches up the map is hidden: all power goes to the years */
    if (now - Loop.ui > 0.25) { Loop.ui = now; if (window.UI && UI.refresh) UI.refresh(); } if (now - Loop.snd > 0.2) { Loop.snd = now; if (window.Sound && Sound.update) Sound.update(soundInfo()); }
    if (now - Loop.sav > (S && (S.people.length > 1200 || G.N > 1e6) ? 150 : 75)) { if (Loop.sav && App.started && !App.demo) App.save(); Loop.sav = now; }
    if (Loop.frames % 60 === 0 && typeof Toen !== 'undefined') Toen.tick();          // now and then a copy of the world to go back to
  } catch (e) { Loop.err = (Loop.err || 0) + 1; if (Loop.err < 4) console.error(e); }
  // picture quality follows what the phone can handle
  Loop.cpu = lerp(Loop.cpu, performance.now() - c0, 0.05); Loop.ft = lerp(Loop.ft, raw * 1000, 0.04); if (Loop.frames % 90 === 0) { const v = View, mx = Math.min(devicePixelRatio || 1, App.set.hq ? 2.5 : 1.5); if (Loop.ft > 27 && Loop.cpu < 14 && v.dpr > 1.25) { v.dpr = Math.max(1.25, v.dpr - 0.25); Loop.bad++; resize(); } else if (Loop.ft < 17.6 && v.dpr < mx - 0.01 && Loop.bad < 2) { v.dpr = Math.min(mx, v.dpr + 0.25); resize(); } }
}
function onLog(e) { if (window.UI && UI.log && App.started && !App.demo && !App.busy) UI.log(e); }
/* The pictures are drawn by code at the very first start and then kept on the phone, so every later start skips the drawing. The copy carries a fingerprint of the art
   files (ART_VERSION): after an update of the art it no longer fits and everything is drawn again once. */
function artDb() { return new Promise((res, rej) => { let r; try { r = indexedDB.open('eeuwenland-kunst', 1); } catch (e) { return rej(e); } r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => rej(r.error); }); }
async function artGet() { const d = await artDb(); try { return await new Promise((res, rej) => { const q = d.transaction('k').objectStore('k').get('alles'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } finally { d.close(); } }
async function artPut(o) { const d = await artDb(); try { await new Promise((res, rej) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').put(o, 'alles'); t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); }); } finally { d.close(); } }
/* In the app all pictures come along ready-made (pwa/art.js writes window.ART_FILE): nothing has to be drawn on the phone. Null when there is no such file, or when it does not belong to this version */
async function artFile() {
  if (!window.ART_FILE || !window.DecompressionStream || !ART_FILE.includes(ART_VERSION)) return null; const r = await fetch(ART_FILE); if (!r.ok || !r.body) return null; const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), dv = new DataView(b); if (dv.getUint32(0) !== 0x45574131) return null;
  const n = dv.getUint32(4, true), TY = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Uint8ClampedArray }, base = 8 + n, live = v => { if (!v || typeof v !== 'object') return v; if (v.$) { const T = TY[v.$]; return new T(b, base + v.at, v.n / T.BYTES_PER_ELEMENT); } if (Array.isArray(v)) return v.map(live); const o = {}; for (const k in v) o[k] = live(v[k]); return o; }; return artThaw(live(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n)))));
}
/* all pictures are drawn by code at the start: in small steps, so that the title screen can show how far it is */
async function drawAll() {
  if (GL.atlas) return; const t0 = performance.now(); try { const o = await artFile(); if (o) { GL.atlas = o.atlas; GL.detail = o.ground; Loop.art = 'meegeleverd, ' + Math.round(performance.now() - t0) + ' ms'; setTimeout(() => { try { indexedDB.deleteDatabase('eeuwenland-kunst'); } catch (e) { /* it may stay */ } }, 9000); return; } } catch (e) { console.warn('de plaatjes zelf tekenen', e); } try { const kept = await Promise.race([artGet(), new Promise(r => setTimeout(r, 2500))]), o = kept && artThaw(kept); if (o) { GL.atlas = o.atlas; GL.detail = o.ground; Loop.art = 'bewaard, ' + Math.round(performance.now() - t0) + ' ms'; return; } } catch (e) { /* no storage: draw */ } const bar = document.querySelector('#splash em'), tell = v => { if (bar) bar.style.transform = `scaleX(${v.toFixed(3)})`; }, paint = () => new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 90); });
  await paint(); let t = performance.now(); const it = buildAtlasSteps(); let a = null; for (;;) { const r = it.next(); if (r.done) { a = r.value; break; } if (performance.now() - t > 28) { tell(r.value * 0.86); await paint(); t = performance.now(); } } GL.detail = buildGround(); GL.atlas = a; tell(0.94); await paint(); Loop.art = 'getekend, ' + Math.round(performance.now() - t0) + ' ms';
  setTimeout(() => { try { artPut(artFreeze(GL.atlas, GL.detail)).catch(() => {}); } catch (e) { /* then we draw again next time */ } }, 6000);
}
async function boot() {
  const c = document.getElementById('map'); c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;touch-action:none;display:block'; App.loadSettings(); View.dpr = Math.min(devicePixelRatio || 1, App.set.hq ? 2 : 1.5); resize(); let ok = false; try { await drawAll(); ok = glInit(c); } catch (e) { console.error(e); } if (!ok) { document.body.classList.add('nogl'); const d = document.createElement('p'); d.className = 'nogl'; d.textContent = 'Dit spel heeft WebGL nodig. Zet op je iPhone de isolatiemodus uit voor deze app, of open het in Safari.'; document.body.appendChild(d); return; }
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); GL.ok = false; }); c.addEventListener('webglcontextrestored', () => { try { glInit(c); if (S) upAll(); } catch (e) { console.error(e); } });
  FXON = true; inputInit(c); addEventListener('resize', resize); addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true }); addEventListener('orientationchange', () => { setTimeout(resize, 60); setTimeout(resize, 400); setTimeout(resize, 1100); }); addEventListener('pageshow', () => setTimeout(resize, 60)); if (window.visualViewport) visualViewport.addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) { App._hid = Date.now(); App.save(); } else { Loop.last = performance.now(); const gone = App._hid ? Date.now() - App._hid : 0; App._hid = 0; if (gone > 30 * 60000 && App.started && !App.demo && !App.paused && S.people.length && window.UI && UI.away) UI.away(gone); } }); addEventListener('pagehide', () => App.save()); if (window.Cloud) Cloud.init();
  const q = location.hash.slice(1); if (window.UI && UI.init) UI.init(); App.newWorld({ seed: 2, demo: true }); requestAnimationFrame(frame); const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => { App.save(); return App.demo ? {} : { slot: App.slot, x: View.x, y: View.y, s: View.s, speed: App.speed, paused: App.paused }; });
  const start = async d => { document.body.classList.add('klaar'); if (d && d.slot && await App.loadSlot(d.slot)) { View.x = d.x; View.y = d.y; View.s = d.s; App.speed = d.speed || 1; App.paused = !!d.paused; return; } if (window.UI && UI.startScreen && q !== 'test') UI.startScreen(); }; if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || resumeAfter());
}
boot();
