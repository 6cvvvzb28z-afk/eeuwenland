'use strict';
/* The royal houses on the screen. js/39_huizen.js knows everything about them, js/81_wapen.js paints the arms; here are the card of a house and its family tree.
   UI.house(id) opens the card, UI.tree(id, person) the tree, with a person: the family around him. Cards.houseRow(house, person) = a row that leads to the card, for the cards of others. */
(() => {
  if (typeof houseInfo !== 'function') return; const { el, btn, lab, plural } = Kit, { max, min, floor, round, hypot } = Math, C = Cards, { sec, row, act, acts, note, face, personRow, realmRow } = C;
  const open = id => { if (!houseBy(id)) { UI.toast('Van dit huis is niets meer bekend.'); return; } App.select({ k: 'huis', id }); };
  /* with a person: what he is to the head of the house; without: what the house does now */
  C.houseRow = (h, p) => { const I = houseInfo(h.id), k = p && I.head && !I.head.dead && p.id !== I.head.id ? kinWord(p, I.head.id) : '', wie = I.head ? I.head.title && I.head.rules ? I.head.title : 'het hoofd van de familie' : ''; return row({ pic: houseShield(h.id, 36), t: I.name, s: k ? `${k} van ${I.head.rules ? 'de ' : ''}${wie}` : cap1(I.line) }, () => open(h.id)); };

  /* a royal wedding that is coming (wedInfo, 49_bruiloft.js), or one that is being asked for: who with whom, how far it is, and a tap flies there */
  const WEDN = { vraag: 'Aanzoek', belofte: 'Beloofd' }, weds = f => typeof wedInfo === 'function' ? wedInfo().filter(f) : [], wedSig = L => L.map(w => w.id + w.state).join();
  C.wedRows = L => L.map(w => btn('rij frontr', () => { const q = typeof wedInfo === 'function' && wedInfo().find(z => z.id === w.id); if (!q) { UI.toast('Deze bruiloft is al voorbij.'); return; } if (!Sheet.side && Sheet.state === 'full') Sheet.snap('kijk'); App.follow(0); App.flyTo(q.x - 0.5, q.y - 0.5, clamp(View.s, 18, 26)); }, icon('hart', 30), el('span', 'rt', el('b', '', `${WEDN[w.state] || 'Bruiloft'}: ${w.a.name} en ${w.b.name}`), el('small', '', cap1(w.line))), el('span', 'gaheen', 'Ga kijken')));
  C.wedBox = (V, f) => { const d = el('div', 'slagr'); V.live.list(d, () => wedSig(weds(f)), () => C.wedRows(weds(f).slice(0, 3)), true); return d; };

  /* ================================================================ the card of a house */
  /* marriages with other houses (S.unions, 49_bruiloft.js): the other house, and who married whom. The latest first, every house once */
  function married(id) {
    const o = new Map(); for (const u of (S.unions || []).slice().reverse()) { const k = u[3] === id ? 0 : u[4] === id ? 1 : -1, z = k < 0 ? 0 : u[4 - k]; if (!z || z === id || o.has(z) || !houseBy(z)) continue; const a = kinOf(u[1 + k]), b = kinOf(u[2 - k]); o.set(z, { id: z, s: a && b ? `${a.name} trouwde in jaar ${yearOf(u[0])} met ${b.name}` : `door een huwelijk in jaar ${yearOf(u[0])}` }); } return [...o.values()];
  }
  function huis(sel) {
    if (!houseBy(sel.id)) return null; const id = sel.id; let q = houseInfo(id), t0 = performance.now(); /* looked up once a second, not for every line of the card */ const I = () => { const n = performance.now(); if (n - t0 > 950) { t0 = n; q = houseInfo(id) || q; } return q; };
    return { key: 'huis' + id, sel, size: 'half', cls: 'huisk', make(V) {
      const kop = () => I().head, regeert = () => I().state === 'troon'; t0 = -1e9;
      V.head({ pic: el('span', 'pc', houseShield(id, 56)), title: () => I().name, sub: () => `${RACES[I().race].many.toLowerCase()}, ${I().living ? plural(I().living, 'familielid', 'familieleden') : 'niemand leeft meer'}` });
      const zin = el('p', 'tekst huisz'); V.live.text(zin, () => cap1(I().line) + '.'); V.bd.append(zin, C.wedBox(V, w => [w.a, w.b].some(p => (kinOf(p.id) || 0).hu === id))); if (C.throneBox) V.bd.append(C.throneBox(V, () => C.throneHouse(id)));
      const naar = act('kroon', 'Naar de vorst', () => { const k = kop(), p = k && S.pById.get(k.id); if (!p) return; App.select({ k: 'person', id: p.id }); if (!Sheet.side) Sheet.snap('kijk'); App.follow(p.id); App.flyTo(p.x - 0.5, p.y - 0.5, max(View.s, 26)); UI.refresh(true); }); V.live.show(naar, () => regeert() && !!kop(), true);
      const rijk = act('vlag', 'Het rijk', () => { const r = I().realms[0]; if (r && S.rById.has(r.id)) App.select({ k: 'realm', id: r.id }); }); V.live.show(rijk, () => I().realms.length > 0, true); V.bd.append(acts(act('stamboom', 'Stamboom', () => UI.tree(id)), naar, rijk));
      /* who rules and who comes after him */
      const nu = el('div'); V.live.list(nu, () => { const z = I(); return [z.state, z.head && z.head.id + z.head.sub, z.heir && z.heir.id + z.heir.how + z.heir.age, z.realms.length].join(); }, () => {
        const z = I(), h = z.head && kinOf(z.head.id), e = z.heir && kinOf(z.heir.id); if (!h) return z.state === 'uitgestorven' ? '' : sec('De familie nu', note('Er is niemand meer.'));
        return sec(z.state === 'troon' ? 'Op de troon' : 'Hoofd van de familie', personRow(h, { s: z.head.sub }), e ? personRow(e, { s: `erfgenaam: ${z.heir.how}, ${z.heir.age < 1 ? 'nog geen jaar' : z.heir.age + ' jaar'}` }) : z.state === 'troon' ? note('Er is nog geen erfgenaam.') : null, z.realms.slice(1).map(r => S.rById.get(r.id)).filter(Boolean).map(r => realmRow(r, 'ook dit rijk')));
      }); V.bd.append(nu);
      /* all rulers in a row, the last one in sight */
      const rij = el('div', 'vorsten scx'); V.live.list(rij, () => I().rulers.map(z => z.id + ':' + z.to).join(), () => {
        setTimeout(() => { rij.scrollLeft = 99999; }, 0); return I().rulers.map(z => { const p = C.anyone(z.id), b = btn('vt' + (z.to ? '' : ' heerst'), () => C.jump({ k: 'person', id: z.id }), p ? portret(p, 1, 44, 52) : el('span', 'face', icon('ziel', 30, 'grijs')), el('b', '', z.name), el('small', '', z.to ? z.from === z.to ? 'jaar ' + z.from : `${z.from} tot ${z.to}` : `sinds ${z.from}`)); lab(b, `${z.title} ${z.name}, jaar ${z.from}${z.to ? ' tot ' + z.to : ', nu'}`); if (!p) b.disabled = true; return b; });
      }); V.bd.append(sec('Vorsten', rij));
      const vw = el('div'); V.live.list(vw, () => married(id).map(z => z.id).join(), () => { const L = married(id); return L.length ? sec('Verwant met', L.slice(0, 8).map(z => row({ pic: houseShield(z.id, 34), t: houseInfo(z.id).name, s: z.s }, () => open(z.id)))) : ''; }); V.bd.append(vw);
      let all = false; const fam = el('div'); V.live.list(fam, () => I().members.map(m => m.id).join() + all, () => { const z = I(), L = z.members.filter(m => !(z.head && m.id === z.head.id) && !(z.heir && m.id === z.heir.id)), n = all ? 200 : 8; if (!L.length) return ''; return sec('Familie', el('div', 'kr', L.slice(0, n).map(m => { const p = S.pById.get(m.id), k = z.head && p ? kinWord(p, z.head.id) : ''; return p ? btn('kc', () => C.jump({ k: 'person', id: m.id }), face(p, 34, 42, 'face kl'), el('span', '', el('b', '', m.name), el('small', '', `${k ? k + ', ' : ''}${m.age < 1 ? 'nog geen jaar' : m.age + ' jaar'}`))) : null; })), L.length > n ? btn('knop breed', () => { all = true; V.live.run(true); setTimeout(() => V.live.run(true), 400); }, `Toon alle ${L.length}`) : null); }); V.bd.append(fam);
      const ft = el('dl', 'feiten'); V.live.list(ft, () => [I().since, I().count, yearNow()].join(), () => C.facts([['Begon met', I().founder.name || 'een onbekende'], ['Bestaat sinds', `jaar ${I().since}`], ['Vorsten', fmt(I().count)]])); V.bd.append(sec('', ft));
    } };
  }

  /* ================================================================ the family tree */
  /* a portrait for the tree: whoever sat on a throne wears the crown, the dead have lost their colour */
  function portret(p, kroon, w, h) {
    const k = max(2, min(3, round(window.devicePixelRatio || 2))), c = el('canvas', 'face'); c.width = w * k; c.height = h * k; c.style.width = w + 'px'; c.style.height = h + 'px';
    try { const q = Object.assign({}, p, p.dead ? { born: S.time - (p.died - p.born), town: 0, army: 0 } : {}, kroon ? { job: 'vorst', prophet: 0 } : {}); App.portrait(q, c); if (p.dead) { const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, m = kroon && d[i] > 190 && d[i + 2] < 120 ? 0.25 : 0.78; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - m) + (g * 0.86 + 30) * m; } x.putImageData(im, 0, 0); } } catch (e) { /* an empty frame */ } return c;
  }
  const B = 88, R = 126, TOP = 26, TEGEL = 58, rustig = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;      /* one box is 88 wide, a generation 126 high, the frame with the face 58 high */
  const HOE = { v: ['Vorsten', { kort: 1 }], k: ['Kinderen', { kort: 2 }], a: ['Iedereen', {}] };
  /* the camera over the tree: st.x, st.y = where its corner is on the glass, st.z = how large. It stays as it was when you come back from somebody's card */
  function boom(id, van) {
    const st = { wat: van ? 'p' : 'k', x: 0, y: 0, z: 0 }, wie = van ? C.anyone(van) : null; let nu = 0;
    const view = { key: `stamboom${id}/${van || 0}`, size: 'full', cls: 'stb', leave() { cancelAnimationFrame(nu); }, make(V) {
      const I = houseInfo(id); if (!I) { V.head({ title: 'Stamboom' }); V.bd.append(el('p', 'leeg', 'Van dit huis is niets meer bekend.')); return; }
      V.head({ pic: el('span', 'pc', houseShield(id, 38)), title: I.name, sub: `${plural(I.count, 'vorst', 'vorsten')}, ${I.living ? plural(I.living, 'levende', 'levenden') : 'niemand leeft meer'}` }); const vak = el('div', 'stv'), doek = el('div', 'stk'), keus = el('div', 'seg stm'); vak.append(doek); V.bd.append(vak, keus);
      let T = null, delen = [], W = 1, H = 1, lo = 0.3, wacht = [], tekent = 0, gezien = 0;
      const maat = () => [vak.clientWidth || innerWidth, vak.clientHeight || innerHeight];
      /* only what is in sight (and a little more) stands on the page, and a face is drawn when it comes near for the first time */
      const zicht = () => { const [w, h] = maat(), m = 0.55, l = (-st.x - w * m) / st.z, r = (-st.x + w * (1 + m)) / st.z, t = (-st.y - h * m) / st.z, b = (-st.y + h * (1 + m)) / st.z; for (const d of delen) { const in1 = d.r > l && d.l < r && d.b > t && d.t < b; if (in1 !== d.on) { d.on = in1; d.e.style.display = in1 ? '' : 'none'; } if (in1 && d.n && !d.f) { d.f = 1; wacht.push(d); } } if (!tekent && wacht.length) { tekent = 1; requestAnimationFrame(gezichten); } };
      const gezichten = () => { tekent = 0; for (let k = 0; k < 9 && wacht.length; k++) { const d = wacht.shift(), p = personOf(d.n.id); if (p) d.v.prepend(portret(p, d.n.ruled || d.n.rules, 42, 50)); } if (wacht.length) { tekent = 1; requestAnimationFrame(gezichten); } };
      const binnen = (v, c, w) => { const g = min(w / 2, c - w); return g <= 0 ? (w - c) / 2 : clamp(v, w - c - g, g); }, boven = () => max(0, Sheet.hd.offsetTop + Sheet.hd.offsetHeight - 20), onder = () => Sheet.side ? 0 : 74;      /* a tree that is smaller than the glass stands in the middle; the larger it is, the further it can be moved, until its edge is in the middle */
      const zet = () => { const [w, h] = maat(); st.x = binnen(st.x, W * st.z, w); { const b = boven(); st.y = binnen(st.y - b, H * st.z, h - b - onder()) + b; }      /* the field below the title and above the buttons */ doek.style.transform = `translate3d(${st.x.toFixed(1)}px,${st.y.toFixed(1)}px,0) scale(${st.z.toFixed(4)})`; vak.classList.toggle('ver', st.z < 0.68); vak.classList.toggle('heelver', st.z < 0.42); const n = performance.now(); if (n - gezien > 90) { gezien = n; zicht(); } };
      const klaar = () => { doek.classList.remove('los'); zicht(); };
      /* put a spot of the tree (in boxes) in the middle */
      const midden = (x, y) => { const [w, h] = maat(); st.x = w / 2 - x * B * st.z; st.y = h * 0.46 - (TOP + y * R) * st.z; /* a little above the middle: lying down his parents stand just below the buttons, and the names of his children are still in sight */ };
      const lijn = (l, t, w, h, c = '') => { const e = el('i', 'stl' + c); e.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px`; delen.push({ e, l, t, r: l + w, b: t + h, on: true }); doek.append(e); };
      const bouw = () => {
        T = familyTree(id, st.wat === 'p' ? { van } : HOE[st.wat][1]); if (!T || !T.nodes.length) T = familyTree(id, {}); doek.replaceChildren(); delen = []; wacht = []; W = max(1, T.w * B); H = max(1, TOP + T.h * R - 8); const Y = y => TOP + y * R;
        const baan = new Map(); for (const l of T.lines) { const op = T.nodes.some(n => n.y === l.y && Math.abs(n.x - l.x) < 0.06), xs = l.to.map(z => z[0] * B).concat(l.x * B), a = min(...xs), b = max(...xs), L = baan.get(l.y) || [], k = [0, 1, 2, 3].find(q => !L.some(z => z[2] === q && z[0] < b + 8 && z[1] > a - 8)) || 0, t = Y(l.y) + (op ? 101 : TEGEL / 2), m = Y(l.y) + R - 13 - k * 7; L.push([a, b, k]); baan.set(l.y, L);      /* children of different marriages hang on a line of their own */ lijn(l.x * B - 1, t, 2, m - t + 1); if (b - a > 1) lijn(a - 1, m - 1, b - a + 2, 2); for (const [x, y] of l.to) lijn(x * B - 1, m, 2, Y(y) - m + 2); }
        for (const n of T.nodes) if (n.mate) lijn((n.x - 1) * B + 22, Y(n.y) + TEGEL / 2 - 1, B - 44, 2, ' trouw');
        for (const n of T.nodes) {
          const v = el('span', 'stf'), c = `stn${n.dead ? ' dood1' : ''}${n.ruled || n.rules ? ' vorst' : ''}${n.rules ? ' heerst' : ''}${n.heir ? ' erft' : ''}${n.blood ? '' : ' ander'}${van && n.id === van ? ' deze' : ''}`, s = n.heir ? `erfgenaam\n${n.age < 1 ? 'nog geen jaar' : n.age + ' jaar'}` : n.sub.replace(/, (sinds )?jaar /, (q, z) => '\n' + (z || '')), e = btn(c, () => toon(n.id), v, el('b', '', (n.dead ? '† ' : '') + n.name), el('small', '', s)); lab(e, `${n.full}, ${n.dead ? 'overleden, ' : ''}${n.heir ? 'erfgenaam' : n.sub}`);
          e.style.left = (n.x - 0.5) * B + 'px'; e.style.top = Y(n.y) + 'px'; delen.push({ e, v, n, l: (n.x - 0.5) * B, t: Y(n.y), r: (n.x + 0.5) * B, b: Y(n.y) + R, on: true }); doek.append(e);
        }
        const [w, h] = maat(); lo = clamp(min((w - 30) / W, (h - 130) / H), 0.2, 1);
      };
      const start = () => { const n = van && T.nodes.find(z => z.id === van && !z.mate) || T.mid; const [w, h] = maat(), f = min((h - boven() - onder()) / H, (w - 24) / W); st.z = f > 0.8 ? min(1, f) : 1; midden(n.x, n.y); zet(); klaar(); };      /* a tree that almost fits is shown whole */
      const kiezen = () => keus.replaceChildren(...[...(wie ? [['p', ['Rond ' + (wie.name.length < 10 ? wie.name : wie.male ? 'hem' : 'haar')]]] : []), ...Object.entries(HOE)].map(([k, [n]]) => { const b = btn(st.wat === k ? 'aan' : '', () => { if (st.wat === k) return; stop(); st.wat = k; kiezen(); bouw(); start(); }, n); b.setAttribute('aria-pressed', st.wat === k); return b; }));
      /* the map goes to somebody who lives; who died has only his story */
      const toon = q => { const p = C.anyone(q); if (!p) { UI.toast('Van deze persoon is niets meer bekend.'); return; } App.follow(0); App.select({ k: 'person', id: q }); if (S.pById.has(q)) { if (!Sheet.side) Sheet.snap('half'); C.fly({ k: 'person', id: q }); } };

      /* fingers: one moves the tree, two make it larger or smaller around the spot between them. The list of touches itself is always right, so a finger that the phone forgets to sign off cannot stay */
      let A = null, weg = 0, vx = 0, vy = 0, lt = 0; const vingers = e => { const r = vak.getBoundingClientRect(); return [...e.touches].filter(t => vak.contains(t.target)).slice(0, 2).map(t => [t.clientX - r.left, t.clientY - r.top]); };
      const mid = P => P.length > 1 ? [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2] : P[0], ver = P => P.length > 1 ? max(24, hypot(P[0][0] - P[1][0], P[0][1] - P[1][1])) : 1, anker = P => { A = P.length ? { n: P.length, c: mid(P), d: ver(P), x: st.x, y: st.y, z: st.z } : null; };
      const stop = () => { cancelAnimationFrame(nu); vx = vy = 0; };
      const schuif = P => { const c = mid(P), z = A.n > 1 ? clamp(A.z * ver(P) / A.d, lo * 0.9, 1.9) : A.z, x = c[0] - (A.c[0] - A.x) / A.z * z, y = c[1] - (A.c[1] - A.y) / A.z * z, n = performance.now(), dt = max(1, n - lt); vx = vx * 0.55 + (x - st.x) / dt * 0.45; vy = vy * 0.55 + (y - st.y) / dt * 0.45; lt = n; weg = max(weg, hypot(c[0] - A.c[0], c[1] - A.c[1]), A.n > 1 ? 99 : 0); st.x = x; st.y = y; st.z = z; doek.classList.add('los'); zet(); };
      vak.addEventListener('touchstart', e => { e.stopPropagation(); stop(); const P = vingers(e); if (e.touches.length === 1) weg = 0; lt = performance.now(); anker(P); }, { passive: true });
      vak.addEventListener('touchmove', e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); const P = vingers(e); if (!P.length) return; if (!A || A.n !== P.length) { anker(P); return; } schuif(P); }, { passive: false });
      for (const n of ['touchend', 'touchcancel']) vak.addEventListener(n, e => { const P = vingers(e).filter((q, i) => i < e.touches.length); anker(P); if (!P.length) los(); });
      /* it glides on a little */
      const los = () => { A = null; if (weg < 10 || rustig() || performance.now() - lt > 90 || hypot(vx, vy) < 0.12) { klaar(); return; } let t = performance.now(); const gaan = () => { const n = performance.now(), dt = min(40, n - t); t = n; const k = Math.pow(0.9955, dt); vx *= k; vy *= k; st.x += vx * dt; st.y += vy * dt; zet(); if (hypot(vx, vy) > 0.03 && doek.isConnected) nu = requestAnimationFrame(gaan); else klaar(); }; nu = requestAnimationFrame(gaan); };
      /* a finger that moved the tree does not open anybody (the tap engine lets a tap slide 16 points) */
      vak.addEventListener('click', e => { if (weg > 9) { e.stopPropagation(); e.preventDefault(); } }, true); for (const n of ['gesturestart', 'gesturechange']) vak.addEventListener(n, e => e.preventDefault());
      /* a mouse */
      vak.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; stop(); weg = 0; let P = [[e.clientX, e.clientY]]; anker(P); const m = q => { if (A) schuif([[q.clientX, q.clientY]]); }, u = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); A = null; klaar(); }; addEventListener('pointermove', m); addEventListener('pointerup', u); });
      vak.addEventListener('wheel', e => { e.preventDefault(); const r = vak.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, z = clamp(st.z * Math.exp(-e.deltaY * 0.0016), lo * 0.9, 1.9); st.x = x - (x - st.x) / st.z * z; st.y = y - (y - st.y) / st.z * z; st.z = z; zet(); clearTimeout(A); setTimeout(klaar, 140); }, { passive: false });

      kiezen(); bouw(); if (st.z) { zet(); klaar(); } else start();
      /* turning the phone: what was in the middle stays there */
      let [w0, h0] = maat(); if (window.ResizeObserver) { const ro = new ResizeObserver(() => { const [w, h] = maat(); if (!doek.isConnected) { ro.disconnect(); return; } if (w === w0 && h === h0) return; st.x += (w - w0) / 2; st.y += (h - h0) / 2; w0 = w; h0 = h; lo = clamp(min((w - 30) / W, (h - 130) / H), 0.2, 1); zet(); klaar(); }); ro.observe(vak); }
      /* somebody is born or dies while you look: the tree is drawn again, and whoever was in the middle stays where he was */
      const tel = () => { const h = houseBy(id); return h ? [houseFolk(h).length, h.thr.length, h.thr.filter(z => z.t).length].join() : ''; }; let was = tel(); V.live.on(() => { if (A) return; const n = tel(); if (n === was) return; was = n; const [w, h] = maat(), cx = (w / 2 - st.x) / st.z, cy = (h / 2 - st.y) / st.z; let a = null, bd = 1e9; for (const d of delen) if (d.n) { const q = hypot((d.l + d.r) / 2 - cx, d.t + 40 - cy); if (q < bd) { bd = q; a = d; } } bouw(); const b = a && delen.find(d => d.n && d.n.id === a.n.id && d.n.mate === a.n.mate); if (b) { st.x += (a.l - b.l) * st.z; st.y += (a.t - b.t) * st.z; } zet(); klaar(); }, true);
    } };
    return view;
  }

  C.cards = App.cards; App.cards.huis = huis; C.portret = portret;
  Object.assign(UI, { house: open, tree(id, van) { const p = van && C.anyone(van); if (!houseBy(id)) { UI.toast('Van dit huis is niets meer bekend.'); return; } App.follow(0); Sheet.open(boom(id, p && p.hu === id ? van : 0)); } });
  /* as long as the tree covers the whole glass nobody sees the map: not drawing it keeps the tree smooth */
  let dicht = 0; if (typeof drawFrame === 'function') { const f = drawFrame; drawFrame = function (...a) { const on = Sheet.state !== 'dicht' && Sheet.view && Sheet.view.cls === 'stb'; if (!on) dicht = 0; else if (!dicht) dicht = performance.now(); else if (performance.now() - dicht > 420) return; return f.apply(this, a); }; }
})();
