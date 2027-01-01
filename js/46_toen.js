'use strict';
/* Going back in time, the part without a screen: how a copy of the whole world is packed, and which copies may go when there are many of them.
   js/87_terug.js puts the copies away on the phone and brings the player back. */

/* a copy (saveParts in 46_step.js) as two pieces that pack well: the text, and all arrays of the map one behind the other */
function toenPack(q) {
  const dir = [], L = []; let n = 0, at = 0; for (const k in q.a) { const u = q.a[k], b = new Uint8Array(u.buffer, u.byteOffset, u.byteLength); dir.push([k, u.constructor.name, b.length]); L.push(b); n += b.length; }
  const all = new Uint8Array(n); for (const b of L) { all.set(b, at); at += b.length; } return { json: q.json, all, dir };
}
const TOENA = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array };
function toenOpen(json, all, dir) { const a = {}, u = all instanceof Uint8Array ? all : new Uint8Array(all); let at = 0; for (const [k, t, n] of dir) { a[k] = new TOENA[t](u.slice(at, at + n).buffer); at += n; } return { json, a }; }

/* rows = [{t: moment, y: year, why: '' or the power that was about to be used}]. Of the last sixty years one in ten years stays, then one in fifty, and after three centuries
   one in a hundred. The very first and the newest always stay, and of the copies from just before something big the last four. Returns the ones that may go */
function toenThin(rows, year) {
  const seen = new Set(), go = [], N = rows.filter(r => !r.why).sort((a, b) => a.t - b.t);
  N.forEach((r, i) => { const age = year - r.y, w = age <= 60 ? 10 : age <= 300 ? 50 : 100, k = w + ':' + Math.floor(r.y / w); if (i && i < N.length - 1 && seen.has(k)) go.push(r); seen.add(k); });
  return go.concat(rows.filter(r => r.why).sort((a, b) => b.t - a.t).slice(4));
}
/* is it time for a new copy? In a young world after a year, then as soon as a new decade has begun */
const toenDue = (rows, year) => { let y = -1; for (const r of rows) if (!r.why && r.y > y) y = r.y; return y < 0 ? year >= 2 : Math.floor(year / 10) > Math.floor(y / 10); };
