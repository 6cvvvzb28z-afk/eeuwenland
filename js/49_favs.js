'use strict';
/* Favourites: people the player keeps an eye on. S.favs = [{id, n, race, male, since, died, why, news: [{t, text}]}], newest first; the dead stay in the list. */
function favOf(id) { return S.favs ? S.favs.find(f => f.id === id) : null; }
function favToggle(id) { // returns true when the person is now a favourite
  if (!S.favs) S.favs = []; const p = S.pById.get(id), i = S.favs.findIndex(f => f.id === id); if (i >= 0) { S.favs.splice(i, 1); if (p) p.fav = 0; return false; } if (!p) return false;
  p.fav = 1; S.favs.unshift({ id, n: fullName(p), race: p.race, male: p.male ? 1 : 0, since: S.time, died: 0, why: '', news: [] }); return true;
}
function favNews(p, text) { const f = favOf(p.id); if (!f || !text) return; f.news.push({ t: S.time, text }); if (f.news.length > 60) f.news.shift(); f.n = fullName(p); if (typeof App !== 'undefined' && App.onFav) App.onFav(f, text); }
{ const f = life; life = function (p, text, ...r) { f(p, text, ...r); if (p.fav) favNews(p, text); }; }
{ const f = die; die = function (p, why, ...r) { const fav = p.fav; const out = f(p, why, ...r); if (fav && p.dead) { const q = favOf(p.id); if (q && !q.died) { q.died = S.time; q.why = p.why || why; favNews(p, CAUSE[p.why || why] || 'stierf'); } } return out; }; }
