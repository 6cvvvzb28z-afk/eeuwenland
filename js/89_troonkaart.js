'use strict';
/* The struggle for the throne on the screen (throneInfo, js/49_troon.js): two who want the same crown and the villages that choose, the choice of a people, a child with somebody who rules for it.
   App.select({ k: 'troon', id: realm }) opens the whole story. For the cards of others: Cards.throneBox(V, () => realm id) = the short version, Cards.throneRow(V, () => [realm id, title, small text, banner]) = one row. */
(() => {
  if (typeof throneInfo !== 'function' || typeof tegenInk !== 'function') return; const { el, btn, lab, short, plural } = Kit, { max, min, round, ceil } = Math, C = Cards, { sec, act, acts, note, jump } = C;
  const hex = n => '#' + [n & 255, n >> 8 & 255, n >> 16 & 255].map(q => q.toString(16).padStart(2, '0')).join(''), hu = p => (p && kinOf(p.id) || {}).hu || 0;
  /* the colours of both sides: the same as the banners above the villages on the map (69_troon.js) */
  const vanen = I => { const h = hu(I.a) || 1, h2 = hu(I.b) || h; return [houseInk(h), tegenInk(h, h2)].map(q => q.map(hex)); }, verf = (e, v) => { e.style.setProperty('--v', v[0]); e.style.setProperty('--l', v[1]); return e; }, opV = v => (hexLum(v) > 0.18 ? '#04060c' : '#fff');
  const KEUS = { raad: 'De oudsten kiezen', proef: 'Een proef om de kroon', kring: 'Vechten om de kroon', muts: 'Namen in de muts' }, kop = I => I.state === 'keus' ? KEUS[I.kind] || 'De troon is leeg' : I.state === 'regent' ? 'Een kind op de troon' : I.state === 'oorlog' ? 'Oorlog om de troon' : 'Strijd om de troon';
  const jaar = p => p.age < 1 ? 'nog geen jaar' : p.age + ' jaar', dagen = n => n < 1 ? 'vandaag' : `nog ${n} ${n === 1 ? 'dag' : 'dagen'}`, bezig = r => !!(r.reg || keusOf(r) || strijdOf(r)), ken = p => p && C.anyone(p.id);
  const pop = t => { const o = S.tById.get(t.id); return o ? o.people.length : 0; }, kant = (I, k) => I.towns.filter(t => t.side === k), tel = L => { const o = L.map(t => S.tById.get(t.id)).filter(Boolean), c = o.filter(C.isStad).length; return !c ? plural(L.length, 'dorp', 'dorpen') : c === L.length ? plural(L.length, 'stad', 'steden') : L.length + ' plaatsen'; };
  const grote = I => I.towns.some(t => { const o = S.tById.get(t.id); return o && C.isStad(o); }), kiezers = I => grote(I) ? 'de steden' : 'de dorpen';
  const sig = I => [I.state, I.kind, I.a && I.a.id, I.b && I.b.id, I.days, I.share !== undefined && round(I.share * 20), (I.towns || []).map(t => t.id + t.side).join('.'), (I.people || []).map(p => p.id).join('.'), I.state === 'regent' ? I.a.age : ''].join();

  /* portraits everywhere: a child on the throne wears its crown (App.portrait gives children no hat), and whoever only rules for it does not */
  { const f = App.portrait; App.portrait = function (p, cv) {
    const vorst = p.job === 'vorst', r = S.realms && S.realms.find(z => z.reg && (z.reg.k === p.id || z.reg.g === p.id)), kind = r && r.reg.k === p.id; f.call(this, vorst && r && !kind ? Object.assign({}, p, { job: '' }) : p, cv); if (isAdult(p) || !vorst && !kind) return;
    const n = `c_${p.race}_a0`, T1 = GL.atlas, s = T1 && T1.R[n], M = s && T1.M[n]; if (!M || !M.head) return; const k = max(1, Math.floor(min((cv.width - 4) / (s[2] + 4), (cv.height - 2) / (s[3] + 7)))); App.drawSprite('hat_crown', cv, { clear: false, scale: k, x: round(cv.width / 2) + (M.head[0] - s[4]) * k, y: cv.height - round(k * 2) + (M.head[1] - s[5]) * k });
  }; }

  /* ================================================================ the pieces */
  /* somebody in front of a banner in the colours of his side */
  function band(p, v, s, o = {}) { const q = ken(p), w = o.w || 60, k = [el('span', 'tstok', el('span', 'tdoek', q ? C.portret(q, o.kroon, w, round(w * 1.2)) : icon('ziel', 40, 'grijs'))), el('span', 'tnaam', el('b', '', p.name), s ? el('small', '', s) : null)], c = 'tband' + (o.r ? ' r' : '') + (o.laag ? ' lager' : ''); return verf(o.fn ? lab(btn(c, o.fn, ...k), p.full) : el('span', c, ...k), v); }
  const midden = (ic, a, b) => el('span', 'tmid', icon(ic, 30), a ? el('b', '', a) : null, b ? el('small', '', b) : null);
  /* every village is a piece of the bar, as wide as it has people: on the left who stands behind the crown, on the right the others, and in between who has not chosen */
  function balk(I, v) { const L = ['a', '', 'b'].flatMap(k => kant(I, k)); return el('span', 'tbalk', L.map(t => { const i = el('i', t.side ? '' : 'twijfel'); i.style.flexGrow = max(1, pop(t)); if (t.side) verf(i, v[t.side === 'a' ? 0 : 1]); return i; })); }
  const stand = I => { const q = I.share, a = I.a ? I.a.name : '', b = I.b ? I.b.name : ''; return q < 0.16 ? `Bijna niemand volgt ${b}.` : q < 0.42 ? `De meesten volgen ${a}.` : q <= 0.58 ? 'Het gaat gelijk op.' : q <= 0.72 ? `De meesten volgen ${b}.` : `Bijna iedereen volgt ${b}.`; };
  const telling = I => { const t = kant(I, '').length; return el('span', 'ttel', el('b', '', tel(kant(I, 'a'))), t ? el('span', '', t === 1 ? 'een twijfelt' : `${t} twijfelen`) : null, el('b', '', tel(kant(I, 'b')))); };
  const broer = (p, q) => { const w = p && q ? kinWord(p.id, q.id) : ''; return w && w !== 'verwant' ? w : ''; };
  const midS = I => I.state === 'oorlog' ? midden('zwaard', 'oorlog') : midden('kroon', I.days < 1 ? 'vandaag' : `nog ${I.days}`, I.days < 1 ? '' : I.days === 1 ? 'dag' : 'dagen');
  const sub = I => [jaar(I.b), broer(I.b, I.a)].filter(Boolean).join(', '), nogJaar = I => max(1, ceil(RACES[I.a.race].adult - I.a.age));
  const duo = (I, v, o = {}) => el('span', 'tduo' + (o.smal ? ' smal' : ''), I.a ? band(I.a, v[0], jaar(I.a), { kroon: 1, w: o.w, fn: o.fa }) : null, o.smal ? null : midS(I), I.b ? band(I.b, v[1], sub(I), { r: 1, w: o.w, fn: o.fb }) : null);
  const troontje = (I, v, o = {}) => el('span', 'tduo' + (o.smal ? ' smal' : ''), band(I.a, v[0], jaar(I.a), { kroon: 1, w: o.w, fn: o.fa }), o.smal ? null : midden('zandloper', `nog ${nogJaar(I)}`, 'jaar'), band(I.b, v[0], `regeert zolang${!o.smal && broer(I.b, I.a) ? ', ' + broer(I.b, I.a) : ''}`, { laag: !o.smal, w: o.smal ? o.w : 54, r: 1, fn: o.fb }));
  /* who can get the crown; in the ring also who fights now and who already lies on the ground */
  function rij(I, r, fn) { const z = keusOf(r) || {}, f = z.f || [], uit = z.out || [], d = z.old && kinOf(z.old); return I.people.map(p => { const q = ken(p), n = uit.includes(p.id), w = broer(p, d), k = [q ? C.portret(q, 0, 44, 52) : icon('ziel', 30, 'grijs'), el('b', '', p.name), el('small', '', n ? 'verloor' : f.includes(p.id) ? 'vecht nu' : w || jaar(p))], c = 'vt' + (n ? ' uitg1' : f.includes(p.id) ? ' heerst' : ''); return fn ? lab(btn(c, () => fn(p), ...k), p.full) : el('span', c, ...k); }); }

  /* ================================================================ the short version: one button that opens the whole story */
  const open = id => { const I = throneInfo(id); if (!I) { UI.toast('De strijd om de troon is voorbij.'); return; } App.select({ k: 'troon', id }); if (I.state === 'keus') erheen(id, I); };
  const plek = (id, I) => { if (I.x) return [I.x, I.y]; const p = I.b && S.pById.get(I.b.id), c = S.tById.get((S.rById.get(id) || {}).cap); return I.state === 'strijd' && p ? [p.x - 0.5, p.y - 0.5] : c ? [c.x, c.y] : p ? [p.x, p.y] : null; };
  const erheen = (id, I) => { const q = plek(id, I); if (!q) return; App.follow(0); if (!Sheet.side && Sheet.state === 'full') Sheet.snap('kijk'); App.flyTo(q[0], q[1], clamp(View.s, 16, 24)); };
  function kort(id, I) {
    const r = S.rById.get(id), v = vanen(I), k = I.state === 'keus', m = I.towns && I.towns.length > 1, t = k ? I.line : I.state === 'regent' ? `nog ${nogJaar(I)} jaar` : I.state === 'strijd' ? dagen(I.days) : ''; return lab(btn('troonr', () => open(id), el('span', 'trk', icon('kroon', 24), el('span', 'rt', el('b', '', kop(I)), t ? el('small', '', t) : null), el('span', 'gaheen', k ? 'Ga kijken' : 'Bekijk')),
      ...(k ? [el('span', 'trij', rij(I, r).slice(0, 4))] : I.state === 'regent' ? [troontje(I, v, { w: 38, smal: 1 })] : [duo(I, v, { w: 38, smal: 1 }), m ? balk(I, v) : null, m ? telling(I) : null])), `${kop(I)}. ${I.line}`);
  }
  const SOORT = { top: I => I.state !== 'regent', regent: I => I.state === 'regent' };
  C.throneBox = (V, f, welk) => { const d = el('div', 'slagr troonv'), nu = () => { const id = f(), I = id && S.rById.has(id) && bezig(S.rById.get(id)) ? throneInfo(id) : null; return I && (!welk || SOORT[welk](I)) ? [id, I] : null; }; V.live.list(d, () => { const z = nu(); return z ? sig(z[1]) + (z[1].state === 'keus' ? ((keusOf(S.rById.get(z[0])) || {}).out || []).join() : '') : ''; }, () => { const z = nu(); return z ? kort(z[0], z[1]) : ''; }); return d; };
  /* the realm where somebody of this house is in it, for the card of the house */
  C.throneHouse = h => { for (const r of S.realms) { if (!bezig(r)) continue; const I = throneInfo(r.id); if (I && [I.a, I.b, ...(I.people || [])].some(p => p && hu(p) === h)) return r.id; } return 0; };
  const vaan = v => verf(el('i', 'vaan'), v);
  C.throneRow = (V, f) => { const d = el('div', 'slagr'); V.live.list(d, () => { const q = f(); return q ? q.slice(0, 3).join() : ''; }, () => { const q = f(); return q ? btn('rij frontr', () => open(q[0]), q[3] ? vaan(q[3]) : icon('kroon', 30), el('span', 'rt', el('b', '', q[1]), el('small', '', q[2])), el('span', 'gaheen', 'Bekijk')) : ''; }); return d; };
  /* what it means for this person, and for this town */
  C.thronePerson = p => {
    if (!p || p.dead) return null; for (const r of S.realms) { if (!bezig(r)) continue; const I = throneInfo(r.id); if (!I) continue; const n = short(r.name), a = I.a && I.a.id === p.id, b = I.b && I.b.id === p.id; if (I.state === 'keus') { if (I.people.some(q => q.id === p.id)) return [r.id, `Wil de kroon van ${n}`, I.line]; continue; } if (!a && !b) continue;
      if (I.state === 'regent') return a ? [r.id, 'Draagt de kroon als kind', `${I.b.name} regeert zolang`] : [r.id, `Regeert voor ${I.a.name}`, `nog ${nogJaar(I)} jaar`]; if (!I.a || !I.b) return null; const v = vanen(I); return I.state === 'oorlog' ? [r.id, `Vecht om de troon van ${n}`, `tegen ${a ? I.b.name : I.a.name}`, v[a ? 0 : 1]] : a ? [r.id, `${I.b.name} wil de troon`, `${dagen(I.days)}, ${kiezers(I)} kiezen`, v[0]] : [r.id, `Wil de troon van ${n}`, `${dagen(I.days)}, ${kiezers(I)} kiezen`, v[1]]; } return null;
  };
  C.throneTown = t => {
    const r = realmOf2(t), I = r && bezig(r) ? throneInfo(r.id) : null; if (!I || I.state === 'regent') return null; if (I.state === 'keus') return r.cap === t.id ? [r.id, kop(I), I.line] : null; const q = I.towns.find(z => z.id === t.id); if (!q || !I.a || !I.b || I.towns.length < 2) return null; const wie = q.side === 'a' ? I.a : q.side === 'b' ? I.b : null;
    return wie ? [r.id, `${I.state === 'oorlog' ? 'Vecht' : 'Kiest'} voor ${wie.name}`, I.state === 'oorlog' ? 'in de oorlog om de troon' : `in de strijd om de troon, ${dagen(I.days)}`, vanen(I)[q.side === 'a' ? 0 : 1]] : [r.id, 'Heeft nog niet gekozen', `tussen ${I.a.name} en ${I.b.name}, ${dagen(I.days)}`];
  };

  /* ================================================================ the whole story */
  /* who sat there before a, and what a is to him */
  function vandaan(r, a) { let z = null; for (const h of S.houses || []) for (const q of h.thr) if (q.r === r.id && q.p !== a.id && q.t && (!z || q.t > z.t)) z = q; const w = z ? broer(a, { id: z.p }) : '', k = kinOf(z ? z.p : 0); const n = k ? k.name : z ? z.m.split(' ')[0] : ''; return w ? `${cap1(w)} van ${n === a.name ? `de vorige ${z.j || 'vorst'}` : n}` : ''; }
  /* how it ended: the last line of the chronicle about one of them */
  function afloop(I, t) { const N = [I.a, I.b, ...(I.people || [])].filter(Boolean).map(p => p.name); for (let k = S.log.length - 1; k >= 0 && S.log[k].t >= t; k--) { const e = S.log[k]; if (/^(kroon|hand|zwaard|schedel)$/.test(e.k) && (e.text || '').split(/[^\p{L}'’-]+/u).some(w => N.includes(w))) return e.text; } return ''; }
  function troon(sel) {
    const id = sel.id, r = S.rById.get(id); let I = r && throneInfo(id); if (!I) return null; let uit = 0, t = 0; const begin = S.time;
    return { key: 'troon' + id, sel, size: 'half', cls: 'troonk', make(V) {
      const nu = () => { const n = performance.now(); if (n - t > 380) { t = n; const q = S.rById.has(id) ? throneInfo(id) : null; if (q) { I = q; uit = 0; } else uit = 1; } return I; }, leeft = k => I[k] && S.pById.get(I[k].id), persoon = k => () => { if (I[k]) jump({ k: 'person', id: I[k].id }); }; t = 0;
      V.head({ pic: el('span', 'pc', realmShield(r, 40)), title: () => (nu(), uit ? `De troon van ${short(r.name)}` : kop(I)), sub: () => (nu(), uit ? 'het is beslist' : I.state === 'strijd' ? `${short(r.name)}, ${I.days < 1 ? 'vandaag wordt het beslist' : dagen(I.days)}` : I.state === 'keus' ? `de troon van ${short(r.name)} is leeg` : short(r.name)) });
      const top = el('div', 'tver'); V.live.list(top, () => (nu(), uit ? 'uit' : sig(I) + (I.state === 'keus' ? JSON.stringify([(keusOf(r) || {}).f, (keusOf(r) || {}).out]) : '')), () => {
        const st = uit ? 'uit' : I.state; if (V.st && V.st !== st) setTimeout(() => Sheet.hermeet('troon' + id), 30); V.st = st;
        if (uit) { const k = crownOf(r), z = afloop(I, begin - DAY * 0.1); return [k ? el('div', 'tduo alleen', band(personShort(k.id, houseBy(k.hu)), hu(k) ? houseInk(hu(k)).map(hex) : ['#5b7fcb', '#fff'], `${jobName(k)}, ${jaar(personShort(k.id))}`, { kroon: 1, w: 66, fn: () => jump({ k: 'person', id: k.id }) })) : null, el('p', 'tekst tzin', z ? z + '.' : k ? `${k.name} draagt de kroon.` : 'De troon is leeg.')]; }
        const v = vanen(I); if (I.state === 'keus') return [el('p', 'tekst tzin', I.line + '.'), el('div', 'trij', rij(I, r, p => jump({ k: 'person', id: p.id })))];
        if (I.state === 'regent') { const A1 = RACES[I.a.race].adult, w = el('i'); w.style.width = round(min(1, I.a.age / A1) * 100) + '%'; return [troontje(I, v, { w: 66, fa: persoon('a'), fb: persoon('b') }), el('div', 'tgroei', el('span', 'mbar', w), el('p', 'noot', `${I.a.name} is ${I.a.age < 1 ? 'nog geen jaar' : I.a.age}. Vanaf ${A1} jaar mag ${hijzij(kinOf(I.a.id) || {})} zelf regeren.`))]; }
        const een = I.towns.length < 2, lijstje = k => { const L = kant(I, k).sort((x, y) => pop(y) - pop(x)); return el('div', 'tkol' + (k === 'b' ? ' r' : ''), L.slice(0, 9).map(q => { const b = btn('vaantje', () => jump({ k: 'town', id: q.id }), q.name); verf(b, v[k === 'a' ? 0 : 1]); b.style.color = opV(v[k === 'a' ? 0 : 1][0]); return b; }), L.length > 9 ? el('span', 'noot', `en nog ${L.length - 9}`) : null); }, T = kant(I, '');
        return [duo(I, v, { w: 66, fa: persoon('a'), fb: persoon('b') }), een ? el('p', 'kansw', `${short(r.name)} heeft maar een plaats. Ze moeten er samen uitkomen, of erom vechten.`) : [balk(I, v), telling(I), el('p', 'kansw', stand(I)), el('div', 'tkols', lijstje('a'), lijstje('b')), T.length ? el('div', 'tnog', el('p', 'kt', 'Kiezen nog'), el('div', 'kr', T.map(q => btn('vaantje leegv', () => jump({ k: 'town', id: q.id }), q.name)))) : null]];
      }, false); V.bd.append(top);
      /* a god can choose too: the villages look up when a light falls on one of the two (strijdStep in 49_troon.js) */
      const steun = k => () => { const p = (nu(), leeft(k)); if (uit || !p || I.state !== 'strijd') { UI.toast('Het is al beslist.'); return; } App.follow(0); if (!Sheet.side && Sheet.state === 'full') Sheet.snap('half'); App.flyTo(p.x - 0.5, p.y - 0.5, clamp(View.s, 16, 26)); godAct('zegen', p.x, p.y, 3); UI.toast(`Er valt licht uit de hemel op ${p.name}. Dat zien ze in ${grote(nu()) ? 'alle steden' : 'alle dorpen'}.`, 3200, 'zegen'); setTimeout(() => V.live.run(true), 700); };
      const sa = el('span'), sb = el('span'), god = el('div', 'godr', btn('knop', steun('a'), icon('zegen', 20), sa), btn('knop', steun('b'), icon('zegen', 20), sb)); V.live.text(sa, () => `Steun ${I.a ? I.a.name : ''}`); V.live.text(sb, () => `Steun ${I.b ? I.b.name : ''}`); V.live.show(god, () => (nu(), !uit && I.state === 'strijd' && !!leeft('a') && !!leeft('b'))); V.bd.append(god);
      const oor = act('zwaard', 'De oorlog', () => { const s = strijdOf(r), w = s && S.wars.find(q => q.id === s.w); if (w) C.openWar(w); else UI.toast('De oorlog is voorbij.'); }); V.live.show(oor, () => !uit && I.state === 'oorlog', true);
      const huis = act('stamboom', 'De familie', () => { const h = hu(I.b) || hu(I.a) || hu((I.people || [])[0]); if (h) UI.tree(h, (I.b || I.a || (I.people || [])[0]).id); }); V.live.show(huis, () => !!(hu(I.b) || hu(I.a) || hu((I.people || [])[0])), true);
      V.bd.append(acts(act('kaart', 'Ga erheen', () => erheen(id, nu())), oor, act('vlag', 'Het rijk', () => { if (S.rById.has(id)) App.select({ k: 'realm', id }); }), huis));
      /* why this one, and why the other */
      const wa = el('div'); V.live.list(wa, () => uit ? 'uit' : [I.state, I.a && I.a.id, I.b && I.b.id, I.why].join(), () => {
        if (uit || I.state === 'keus' || !I.a || !I.b) return ''; if (I.state === 'regent') { const g = S.pById.get(I.b.id), w = broer(I.b, I.a), vies = g && ['ambitie', 'wreed'].find(k => has(g, k)); return sec('En daarna?', el('p', 'tekst', `${w ? `${I.b.name} is de ${w} van ${I.a.name}. ` : `${I.b.name} is geen familie. `}${vies ? `En ${vies === 'wreed' ? 'niet de aardigste' : 'eerzuchtig'}: of de kroon straks teruggaat, is nog maar de vraag.` : `Als ${I.a.name} groot is, gaat de kroon terug.`}`)); }
        const v = vanen(I), vak = (p, w, z) => el('div', '', el('b', '', vaan(w), p.name), el('p', '', z)), j = I.a.reign && I.a.reign[0], w = broer(I.b, I.a), h = hu(I.b) !== hu(I.a) && houseBy(hu(I.b)); return sec('Waarom', el('div', 'twaar', vak(I.a, v[0], [vandaan(r, I.a), j ? `draagt de kroon sinds jaar ${j}` : 'draagt de kroon'].filter(Boolean).map((z, i) => i ? z : cap1(z)).join(', ') + '.'), vak(I.b, v[1], `${w ? `${cap1(w)} van ${I.a.name}. ` : h ? `Van ${hN(h)}. ` : ''}${I.why}.`)), I.state === 'strijd' && I.towns.length > 1 ? note(`${grote(I) ? 'Elke stad' : 'Elk dorp'} kiest voor een van de twee. Een teken uit de hemel kan ze laten omslaan.`) : null);
      }); V.bd.append(wa);
    } };
  }
  App.cards.troon = troon; UI.throne = open;
})();
