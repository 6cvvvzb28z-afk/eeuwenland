'use strict';
/* Going back in time. Every ten years the game keeps a copy of the whole world on the phone, and one just before the player does something really big. The copies live in a
   database of their own, so the saved worlds themselves are never touched: 'lijst' has one small row for every copy of every world, 'data' the packed copy.
   Going back never throws anything away: what happened since then first becomes a world of its own, next to the others.

   Toen.rows()      the copies of this world, oldest first: {id, y, t, pop, towns, why, size}
   Toen.keep(why)   make a copy now            Toen.tick()       called by the main loop: is it time for one?
   Toen.back(row)   go back to that moment     Toen.drop(slot)   forget the copies of a world that is deleted */
const Toen = (() => {
  const BIG = { kernbom: 'de atoombom', tsaar: 'de tsarbomba', vulkaan: 'de vulkaan', zwartgat: 'het zwarte gat', vloed: 'de vloedgolf', beving: 'de aardbeving', meteoor: 'de vallende ster', zinkgat: 'het zinkgat', draak: 'de draak', plaag: 'de ziekte' };
  const SPIJT = { kernbom: 1, tsaar: 1, vulkaan: 1, zwartgat: 1, vloed: 1 };
  let rows = [], slot = '', busy = 0, off = 0, last = -1e9;
  const open = () => new Promise((res, rej) => { let r; try { r = indexedDB.open('eeuwenland-toen', 1); } catch (e) { return rej(e); } r.onupgradeneeded = () => { r.result.createObjectStore('lijst', { keyPath: 'k' }); r.result.createObjectStore('data', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); }; r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); });
  const run = async (mode, fn) => { const d = await open(); try { return await new Promise((res, rej) => { const t = d.transaction(['lijst', 'data'], mode), q = fn(t.objectStore('lijst'), t.objectStore('data')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error || new Error('geen ruimte')); }); } finally { d.close(); } };
  const open1 = async d => typeof d === 'string' || d instanceof Uint8Array ? d : await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), size = d => d.byteLength || d.length || 0;
  const all = () => run('readonly', l => l.getAll());
  /* the rows of the world that is open now; read once when another world is opened */
  async function sync() { const s = App.slot; if (slot === s) return rows; const a = (await all()).filter(r => r.slot === s).sort((x, y) => x.t - y.t); if (App.slot === s) { slot = s; rows = a; } return a; }
  /* rows away, and the copies that no row points at any more (after going back two worlds share the older ones) */
  async function away(list) { if (!list.length) return; const gone = new Set(list.map(r => r.k)), keep = new Set((await all()).filter(r => !gone.has(r.k)).map(r => r.id)); await run('readwrite', (l, d) => { for (const r of list) { l.delete(r.k); if (!keep.has(r.id)) d.delete(r.id); } }); rows = rows.filter(r => !gone.has(r.k)); }
  const live = () => !!(S && App.started && !App.demo && App.slot && S.people.length);
  async function keep(why = '') {
    if (busy || off || !live()) return false; busy = 1; last = performance.now(); const s = App.slot; try {
      const parts = saveParts(), p = toenPack(parts), id = s + '-' + Date.now().toString(36), row = { k: s + '|' + id, slot: s, id, y: yearNow(), t: S.time, pop: S.people.length, towns: S.towns.length, why, when: Date.now() };   /* everything up to here in one breath: the world may not move on */
      await sync(); const json = await zip(p.json), arr = await zip(p.all); row.size = size(json) + size(arr); const put = () => run('readwrite', (l, d) => { d.put({ id, json, all: arr, dir: p.dir }); l.put(row); });
      try { await put(); } catch (e) { const old = rows.filter((r, i) => i && i < rows.length - 1); if (!old.length) throw e; await away(old.filter((r, i) => i % 2 === 0)); await put(); }      /* no room left: every second older copy goes */
      if (slot === s) rows.push(row); await away(toenThin(rows, row.y)); return true;
    } catch (e) { console.warn('geen kopie van dit moment', e); off = 1; return false; } finally { busy = 0; }
  }
  /* twenty quiet seconds between two copies: at a hundred times the speed ten years take half a minute */
  function tick() { const now = performance.now(); if (busy || off || !live() || now - last < 20000) return; if (slot !== App.slot) { last = now - 14000; sync().catch(() => { off = 1; }); return; } if (toenDue(rows, yearNow())) keep(); }
  /* the player is about to do something that cannot be undone */
  function before(k) { if (!BIG[k] || !live() || busy || off || slot !== App.slot) return; const r = rows[rows.length - 1]; if (r && Math.abs(S.time - r.t) < DAY) return; const s = App.slot; keep(k).then(ok => { if (!ok || !SPIJT[k] || !(window.UI && UI.offer)) return; const q = rows[rows.length - 1]; setTimeout(() => { if (App.slot === s && rows.includes(q) && !UI.view) UI.offer('zandloper', 'Spijt?', `Terug naar net voor ${BIG[k]}`, () => UI.terug(q.id), 11000); }, 15000); }); }
  /* the world of that moment, ready for loadParts */
  async function haal(row) { const d = await run('readonly', (l, q) => q.get(row.id)); if (!d) return null; const j = await open1(d.json); return toenOpen(typeof j === 'string' ? j : new TextDecoder().decode(j), await open1(d.all), d.dir); }
  const klaar = async () => { for (let k = 0; k < 80 && busy; k++) await new Promise(r => setTimeout(r, 50)); };
  /* back to that moment. The present is saved as a world of its own first; the name says how far it came. Returns that name, '' when nothing was worth keeping, or null when it failed */
  async function back(row) {
    const s = App.slot, title = S.title, neu = 'w' + Date.now().toString(36), cam = [View.x, View.y, View.s], save = async () => { for (let k = 0; k < 40; k++) { if (await App.save(true)) return true; await new Promise(r => setTimeout(r, 250)); } return false; };
    const q = await haal(row); if (!q) return null; await sync(); let kept = '';
    if (S.time - row.t > YEAR / 2) { kept = `${title} tot jaar ${yearNow()}`; App.slot = neu; S.title = kept; const ok = await save(); App.slot = s; S.title = title; if (!ok) return null; const mine = rows.slice(); await run('readwrite', l => { for (const r of mine) l.put(Object.assign({}, r, { k: neu + '|' + r.id, slot: neu })); }); }
    try { loadParts(q); } catch (e) { console.warn(e); await App.loadSlot(kept ? neu : s); return null; }
    enterWorld(s); S.title = title; View.x = cam[0]; View.y = cam[1]; View.s = cam[2]; await away(rows.filter(r => r.t > row.t + 1)); last = performance.now(); await save(); return kept;
  }
  async function drop(s) { try { await away((await all()).filter(r => r.slot === s)); } catch (e) { /* then they stay */ } }
  { const use = App.use; App.use = function (px, py) { if (App.tool) before(App.tool.k); return use.call(this, px, py); }; } { const f = App.deleteSlot; App.deleteSlot = async function (s) { drop(s); return f.call(this, s); }; }
  return { rows: () => slot === App.slot ? rows : [], sync, keep, tick, back, drop, before, haal, klaar, BIG, naam: r => r.why ? `net voor ${BIG[r.why] || 'iets groots'}` : `jaar ${fmt(r.y)}` };
})();
