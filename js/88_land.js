'use strict';
/* Lands that were discovered over the sea (seaLands, 38_ontdek.js): their names on the map when you look from far away, and a card for each of them. App.select({k: 'land', id}) opens the card. */
(() => {
  if (typeof seaLands !== 'function') return; const { el, btn, plural } = Kit, { max, min, sqrt, round } = Math, C = Cards, { sec, row, act, acts, note, geleden } = C;
  const landBy = id => seaLands().find(l => l.id === id) || null, sizeOf = l => G.regionSize[G.region[l.i]] || 0, half = l => sqrt(sizeOf(l) / 3.14), word = l => landWord(sizeOf(l)), at = l => ({ x: l.i % G.W + 0.5, y: ((l.i / G.W) | 0) + 0.5 });
  const dit = l => (word(l) === 'werelddeel' || word(l) === 'land' || word(l) === 'eiland' ? 'dit ' : 'deze ') + word(l);

  /* ================================================================ the names on the map */
  /* They come last, so every town, ruler and army goes first and a land only gets its name when there is room: in the middle of it, or just under or above a small island */
  const FAR = 5.2; function namen(put, v, s) {
    if (s > FAR) return; const L = seaLands().filter(l => half(l) * s > 5).sort((a, b) => sizeOf(b) - sizeOf(a)).slice(0, s < 2 ? 9 : 14);
    for (const l of L) { const h = half(l), o = l._o && l._oi === l.i ? l._o : (l._oi = l.i, l._o = at(l)); put('l' + l.id, o, 0, h * s > 46 ? [7, z => 7 + h * z * 0.4, z => 7 - h * z * 0.4] : [z => h * z + 19, z => -h * z - 5], l.n, 'ln', 'transparent'); }
  }
  if (typeof fortLabels === 'function') { const f = fortLabels; fortLabels = function (put, v, s) { f(put, v, s); namen(put, v, s); }; } else if (typeof warLabels === 'function') { const f = warLabels; warLabels = function (put, v, s) { f(put, v, s); namen(put, v, s); }; }
  /* a tap on such a name is a tap on the land, unless the name of something else is nearer */
  if (typeof pickAt === 'function') { const f = pickAt; pickAt = function (px, py) { if (!labelAt(px, py)) for (const [k, e] of Lab.pool) if (k[0] === 'l' && e._tx !== undefined && Math.abs(px - e._tx) <= (e._w || 60) / 2 && e._ty - py >= -9 && e._ty - py <= 25 && landBy(+k.slice(1))) return { k: 'land', id: +k.slice(1) }; return f(px, py); }; }

  /* ================================================================ the card */
  const toon = l => { const o = at(l), x = l.fx || o.x, y = l.fy || o.y; App.follow(0); if (!Sheet.side && Sheet.state === 'full') Sheet.snap('half'); App.flyTo((o.x + x) / 2 - 0.5, (o.y + y) / 2 - 0.5, clamp(min(View.w, View.h) * 0.36 / max(8, half(l)), View.min, 9)); };
  /* who found it: by number, or in a world from before that was written down by name. null = nobody remembers */
  const vinder = l => { if (l.wid) return C.anyone(l.wid); if (!l.who) return null; const is = p => p && fullName(p) === l.who; return S.people.find(is) || (S.past && Object.values(S.past).find(is)) || null; };
  function land(sel) {
    if (!landBy(sel.id)) return null; const L = () => landBy(sel.id); let l = L();
    return { key: 'land' + sel.id, sel, size: 'half', make(V) {
      const R = S.rById.get(l.by), voor = R ? rN(R) : `de ${RACES[l.r].many.toLowerCase()}`, e = EXO[l.pl]; V.head({ pic: el('span', 'pc', icon(word(l) === 'eiland' ? 'eiland' : 'wereld', 40)), title: l.n, sub: `${word(l)}, ontdekt in jaar ${yearOf(l.t)}` });
      V.live.on(() => { const q = L(); if (q) { l = q; return; } if (!V.weg) { V.weg = 1; V.bd.prepend(el('p', 'weg', `${l.n} ligt onder water.`)); } });
      V.bd.append(el('p', 'tekst landz', `${l.who ? `${l.who} ontdekte` : 'Zeelui ontdekten'} ${dit(l)} ${geleden(l.t)}, voor ${voor}.`), acts(act('kaart', 'Toon', () => { if (L()) toon(l); })));
      const p = vinder(l); if (p) V.bd.append(sec('Wie het vond', C.personRow(p, { s: p.dead ? undefined : C.lineOf(p) }))); if (e) V.bd.append(sec('Wat er groeit', row({ pic: icon('struik', 30), t: cap1(e[2]), s: e[4] })));
      const wie = el('div'), T = () => S.towns.filter(t => townReg(t) === G.region[l.i]).sort((a, b) => b.people.length - a.people.length); V.live.list(wie, () => T().map(t => t.id + ':' + t.people.length).join(), () => { const a = T(); return a.length ? [a.slice(0, 6).map(t => C.townRow(t, `${t.kol ? `kolonie van ${(realmOf2(t) || {}).name || 'een ver land'}, ` : ''}${plural(t.people.length, 'inwoner', 'inwoners')}`)), a.length > 6 ? note(`En nog ${a.length - 6} andere.`) : null] : note('Er woont nog niemand.'); }); V.bd.append(sec('Wie er wonen', wie));
      const ken = S.realms.filter(r => r.alive && !r.mini && (r.lands || []).includes(l.id)); if (ken.length) V.bd.append(sec('Wie het kennen', ken.slice(0, 6).map(r => C.realmRow(r))));
    } };
  }
  App.cards.land = land; C.landRow = (id, s) => { const l = landBy(id); return l ? row({ pic: icon(word(l) === 'eiland' ? 'eiland' : 'wereld', 30), t: l.n, s: s === undefined ? `${word(l)}, ontdekt in jaar ${yearOf(l.t)}` : s }, () => { App.select({ k: 'land', id }); toon(l); }) : null; };
})();
