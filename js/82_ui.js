'use strict';
/* Interface, part 1: a small toolkit, the clock and the counter, time control, the tool bar with its trays, map layers,
   news, and the sheet that carries every card. Part 2 (84) holds the cards, part 3 (86) the start screen and menu.
   Everything here is Delft blue: white glazed tiles with cobalt painting, orange only for what is active. Works without network. */

/* ================================================================== toolkit */
var Kit = (() => {
  /* names inside a sentence: 'van Het Regenwoud' -> 'van het Regenwoud', 'Jan Van Dam' -> 'Jan van Dam', but 'familie Van Dam' stays */
  const net = s => s.replace(/([A-Za-zÀ-ÿ'’-]+,?) (Het|De|Van)(?= (?:[A-ZÀ-Þ]|de |den |der |het ))/g, (m, w, a) => /^(familie|huis)$/i.test(w) ? m : w + ' ' + a.toLowerCase());
  const add = (e, kids) => { for (const k of kids) { if (k === null || k === undefined || k === false || k === '') continue; if (Array.isArray(k)) add(e, k); else e.append(typeof k === 'string' ? net(k) : k); } return e; };
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; return add(e, kids); };
  const snd = k => { try { if (window.Sound && Sound.fx) Sound.fx(k, 0, 1); } catch (e) { /* silence is fine */ } };
  const btn = (cls, fn, ...kids) => { const b = el('button', cls, ...kids); b.type = 'button'; if (fn) b.addEventListener('click', e => { snd('tap'); fn(b, e); }); return b; };
  const lab = (e, text) => { e.setAttribute('aria-label', text); return e; };
  /* asks once more before something that cannot be undone; the label sits in .l */
  const sure = (b, fn, ask = 'Zeker weten?') => { const l = b.querySelector('.l') || b, was = l.textContent; let t = 0, at = 0; b.addEventListener('click', () => { snd('tap'); if (t && performance.now() - at < 800) return; /* a double tap is not a yes */ if (t) { clearTimeout(t); t = 0; b.classList.remove('ask'); l.textContent = was; fn(b); } else { at = performance.now(); b.classList.add('ask'); l.textContent = ask; t = setTimeout(() => { t = 0; b.classList.remove('ask'); l.textContent = was; }, 3400); } }); return b; };

  /* values that follow the world: every binding writes only when its value changed */
  class Live {
    constructor() { this.a = []; this.b = []; this.n = 0; }
    on(f, slow) { (slow ? this.b : this.a).push(f); f(); return this; }
    text(e, f, slow) { let o; this.on(() => { const v = f(); if (v !== o) { o = v; e.textContent = typeof v === 'string' ? net(v) : v; } }, slow); return e; }
    style(e, k, f, slow) { let o; this.on(() => { const v = f(); if (v !== o) e.style.setProperty(k, o = v); }, slow); return e; }
    flag(e, c, f, slow) { let o; this.on(() => { const v = !!f(); if (v !== o) e.classList.toggle(c, o = v); }, slow); return e; }
    show(e, f, slow) { let o; this.on(() => { const v = !!f(); if (v !== o) e.hidden = !(o = v); }, slow); return e; }
    /* a list is rebuilt when its signature changes, never while a finger is on it */
    list(box, sig, make, slow = true) { let o; this.on(() => { const s = sig(); if (s === o || (o !== undefined && Kit.busy())) return; o = s; box.replaceChildren(); add(box, [make()]); }, slow); return box; }
    run(all) { this.n++; for (const f of this.a) f(); if (all || this.n % 4 === 0) for (const f of this.b) f(); }
  }

  let down = 0, last = -1e9;
  const watch = root => { root.addEventListener('pointerdown', () => { down = 1; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (down) { down = 0; last = performance.now(); } }, true); root.addEventListener('scroll', () => { last = performance.now(); }, true); };
  const busy = () => down > 0 || performance.now() - last < 350;

  const store = { get(k, d) { try { const v = localStorage.getItem('eeuwenland-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('eeuwenland-' + k, JSON.stringify(v)); } catch (e) { /* no storage */ } } };
  /* 'Koninkrijk Eikenland' -> 'Eikenland' */
  const PRE = typeof PREFIX !== 'undefined' ? PREFIX : /^(Koninkrijk|Hertogdom|Graafschap|Rijk van|Hof van|Kring van|Klan|Bergrijk|De Hallen van|Horde|Stam van|Gemeenschap|Het|De)\s+/;
  const short = n => (n.replace(PRE, '') || n).replace(/^./, c => c.toUpperCase());
  const plural = (n, one, many) => fmt(n) + '\u00a0' + (n === 1 ? one : many);
  return { add, el, btn, lab, sure, snd, Live, watch, busy, store, short, plural };
})();

/* ================================================================== the sheet: one panel, a stack of views */
/* a view = { key, size: 'half'|'full'|'auto', sel, make(V) }; make fills V.head(...) and V.bd and may use V.live and V.ft.
   Resting places: 'kijk' = a peek (name, what is going on, the main actions), 'half', 'full', and 'auto' = as high as its content.
   Upright the sheet comes from below. Lying down (side) it is a narrow panel on the right, and the map stays usable next to it. */
const Sheet = {
  root: null, hd: null, bd: null, ft: null, inn: null, stack: [], view: null, V: null, state: 'dicht', vis: 0, full: 700, half: 400, top60: 480, side: false, drag: null, _t: 0,

  init(ui) {
    const { el, btn, lab } = Kit, me = this; this.more = lab(btn('meerb', () => this.snap('full'), el('i')), 'Toon meer'); this.root = el('section', 'sheet', this.hd = el('header', 'hd'), this.bd = el('div', 'bd scr', this.inn = el('div', 'in')), this.ft = el('div', 'ft'), this.more); this.root.hidden = true; this.root.setAttribute('role', 'dialog'); ui.append(this.root); Kit.watch(this.root);
    this.back = lab(btn('rb back', () => this.goBack(), icon('terug', 20)), 'Terug'); this.x = lab(btn('rb sluit', () => this.dismiss(), icon('sluit', 20)), 'Sluiten');
    /* a thumb that slides a little is still a tap (79_tap.js lets a press live up to 16 points): a pull or a swipe only begins beyond that, and only when it clearly goes one way.
       Every gesture follows its own finger, so another finger that rests on the glass changes nothing. */
    const SLOP = 17, clear = (a, b) => Math.abs(a) >= SLOP && Math.abs(a) > Math.abs(b) * 1.5, mine = (e, q) => { for (const f of e.changedTouches) if (f.identifier === q.id) return f; return null; }, gone = (e, q) => { for (const f of e.touches) if (f.identifier === q.id) return false; return true; }, free = e => !(e.target.closest && e.target.closest('.slid,.slid2,.maat,.baan,input'));
    // upright: drag by the header, also when the pull starts on a tab or a star; the cross only closes
    const hd = this.hd; let may = null; hd.addEventListener('pointerdown', e => { if ((may && may.on) || this.side || (e.pointerType === 'mouse' && e.button) || e.target.closest('input,.sluit')) return; may = { id: e.pointerId, x: e.clientX, y: e.clientY, on: 0 }; });
    hd.addEventListener('pointermove', e => { if (!may || may.id !== e.pointerId) return; if (!may.on) { if (!clear(e.clientY - may.y, e.clientX - may.x)) return; may.on = 1; try { hd.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } this.dragStart(e.clientY); } this.dragMove(e.clientY); });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!may || may.id !== e.pointerId) return; const on = may.on; may = null; if (on) this.dragEnd(); }, true);
    // upright: pull the content down when it is at the top, or up while only the peek is showing
    let t = null; const bd = this.bd; bd.addEventListener('touchstart', e => { if (t && gone(e, t)) t = null; if (t || this.side || !free(e)) return; const f = e.changedTouches[0]; t = { id: f.identifier, x: f.clientX, y: f.clientY, on: 0, sc: (e.target.closest && e.target.closest('.scr')) || bd }; }, { passive: true });
    bd.addEventListener('touchmove', e => {
      if (!t) return; const f = mine(e, t); if (!f) return; const dy = f.clientY - t.y, dx = f.clientX - t.x; if (!t.on) { if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; if (t.sc.scrollTop <= 4 && (dy > 0 || this.state === 'kijk') && Math.abs(dy) > Math.abs(dx) * 1.5 && e.cancelable) t.on = 1; else { t = null; return; } }
      if (e.cancelable) e.preventDefault(); if (t.on === 1) { if (Math.abs(dy) < SLOP) return; t.on = 2; t.sc.scrollTop = 0; this.dragStart(f.clientY, true); } this.dragMove(f.clientY);
    }, { passive: false });
    for (const n of ['touchend', 'touchcancel']) bd.addEventListener(n, e => { if (!t || !mine(e, t)) return; const on = t.on; t = null; if (on === 2) this.dragEnd(); });
    // lying down: push the panel off its own edge, or pull the peek further open
    let s = null; const r = this.root; r.addEventListener('touchstart', e => { if (s && gone(e, s)) s = null; if (s || !this.side || !free(e)) return; const f = e.changedTouches[0]; s = { id: f.identifier, x: f.clientX, y: f.clientY, on: 0, dx: 0, x0: 0, v: 0, lt: performance.now(), sc: e.target.closest && e.target.closest('.scx') }; }, { passive: true });
    r.addEventListener('touchmove', e => {
      /* the browser has to hear at the very first move that this finger is ours (on = 1), or it starts a scroll of its own; the panel itself only moves beyond SLOP (on = 2) */
      if (!s) return; const f = mine(e, s); if (!f) return; const dx = f.clientX - s.x, dy = f.clientY - s.y; if (!s.on) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.5 && !(s.sc && s.sc.scrollLeft > 0) && e.cancelable) s.on = 1; else if (dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.5 && me.state === 'kijk' && bd.scrollTop <= 4) s.on = 3; else { s = null; return; } }
      if (s.on === 3) { if (dy >= SLOP) { s = null; me.snap('full'); } return; } if (e.cancelable) e.preventDefault(); if (s.on === 1) { if (dx < SLOP) return; s.on = 2; s.x0 = dx; } const n = performance.now(); s.v = s.v * 0.6 + (dx - s.dx) / Math.max(1, n - s.lt) * 0.4; s.lt = n; s.dx = dx; r.style.transition = 'none'; r.style.transform = `translate3d(${Math.max(0, dx - s.x0)}px,0,0)`;
    }, { passive: false });
    for (const n of ['touchend', 'touchcancel']) r.addEventListener(n, e => { if (!s || !mine(e, s)) return; const q = s; s = null; if (q.on !== 2) return; r.style.transition = ''; void r.offsetWidth; r.style.transform = ''; if (n === 'touchend' && (q.dx > 80 || (q.v > 0.45 && q.dx > 24))) this.dismiss(); });
  },

  open(v, o = {}) {
    if (this.view && this.view.key === v.key && !o.force) { this.V.live.run(true); if (o.size) this.snap(o.size); return; }
    const was = this.krap ? 'kijk' : this.state; if (was === 'dicht') { Kit.snd('open'); this.stack.length = 0; } if (this.view && this.view.leave) this.view.leave(); if (this.view) { this.view.top = this.bd.scrollTop; this.view.state = was; if (!o.back && !o.force && !o.replace) { this.stack.push(this.view); if (this.stack.length > 30) this.stack.shift(); } } if (o.root) this.stack.length = 0;
    this.view = v; App.sel = v.sel || null; this.root.hidden = false; this.build(); this.bd.scrollTop = o.back ? v.top || 0 : 0;
    const want = o.size || (o.back && v.state) || v.size || 'half'; this.snap(want === 'half' && !o.size && !o.back ? (was === 'full' || was === 'half' ? was : 'kijk') : want);
  },
  build() {
    const { el, Live } = Kit, v = this.view, me = this, r = this.root, keep = ['in2', 'glij', 'kijk'].filter(c => r.classList.contains(c)); this.hd.replaceChildren(); this.inn.replaceChildren(); this.ft.replaceChildren(); r.className = ['sheet', v.cls || '', this.side ? 'side' : '', ...keep].filter(Boolean).join(' ');
    this.V = { live: new Live(), bd: this.inn, ft: this.ft, view: v, head(o) {
      const L = this.live, h2 = el('h2'), p = el('p', 'sub'); L.text(h2, typeof o.title === 'function' ? o.title : () => o.title); L.text(p, typeof o.sub === 'function' ? o.sub : () => o.sub || ''); this.h2 = h2; if (h2.textContent.length > 17) h2.className = 'lang'; this.tt = el('div', 'tt', h2, o.sub ? p : null);
      me.hd.replaceChildren(el('i', 'grab')); me.hd.append(...[me.stack.length ? me.back : null, o.pic ? el('div', 'pic', o.pic) : null, this.tt, ...(o.extra || []), me.x].filter(Boolean)); r.setAttribute('aria-label', h2.textContent); return this.tt;
    } };
    this.hd.append(el('i', 'grab'), this.x); try { v.make(this.V); } catch (e) { console.error(e); this.inn.append(el('p', 'leeg', 'Hier ging iets mis. Sluit dit venster en probeer het nog eens.')); }
  },
  /* the same view once more, for example after an action that changes its shape */
  redo() { if (!this.view) return; const y = this.bd.scrollTop; this.build(); this.bd.scrollTop = y; if (this.state === 'auto' || this.state === 'kijk') this.snap(this.state); },
  /* for a card whose top changes altogether while it is open: a peek takes its new height */
  hermeet(key) { if (this.view && this.view.key === key && !this.drag && (this.state === 'kijk' || this.state === 'auto' || this.krap)) this.snap(this.state === 'auto' ? 'auto' : 'kijk'); },
  goBack() { const v = this.stack.pop(); if (v) this.open(v, { back: true }); else this.dismiss(); },
  /* closed by the player */
  dismiss() { Kit.snd('close'); if (App.sel) App.select(null); else { this.close(); UI.refresh(true); } },
  close() { if (this.state === 'dicht') return; if (this.view && this.view.leave) this.view.leave(); this.view = null; this.V = null; this.stack.length = 0; App.sel = null; this.snap('dicht'); const a = document.activeElement; if (a && this.root.contains(a)) a.blur(); },

  /* how high a peek is: down to the row of actions; cards without actions are simply as high as they are */
  peek() { const a = this.inn.querySelector('.acts'), low = this.side ? 36 : UI.safe().b > 0 ? 38 : 6; if (!a) return Math.min(this.top60, this.hd.offsetHeight + this.ft.offsetHeight + this.inn.offsetHeight + this.low()); return Math.ceil(a.getBoundingClientRect().bottom - this.root.getBoundingClientRect().top + this.bd.scrollTop + low); },
  /* lying down: the height of the panel. A peek stays 8 points short of the full height, for the rim of its handle */
  sideH(st) { return st === 'full' ? this.full : st === 'kijk' ? Math.min(this.full - 8, this.peek()) : Math.min(this.full, this.hd.offsetHeight + this.ft.offsetHeight + this.inn.offsetHeight); },
  target(st) { return st === 'full' ? this.full : st === 'half' ? this.half : st === 'kijk' ? Math.min(this.half, this.peek()) : st === 'auto' ? Math.min(this.top60, Math.ceil(this.hd.offsetHeight + this.ft.offsetHeight + this.inn.offsetHeight + this.low())) : 0; },
  /* upright the content ends above the round corners of the glass (--hk): that strip belongs to the height of a card that is as high as its content */
  low() { return this.side ? 0 : parseFloat(getComputedStyle(this.bd).marginBottom) || 0; },
  /* lying down: a peek that is higher than the glass would be cut off in the middle of its buttons. Then the card takes the whole height and can be rolled (krap); the next card is a peek again */
  /* move to a resting place: upright only the transform animates, the real height is set before or after */
  snap(st) {
    const r = this.root, from = this.vis; clearTimeout(this._t); r.hidden = false; if (this.side && st === 'half') st = 'full'; this.krap = false; if (this.side && st === 'kijk') { r.classList.add('kijk'); r.style.height = 'auto'; if (this.peek() > this.full - 8) { st = 'full'; this.krap = true; } } this.state = st; r.classList.toggle('kijk', st === 'kijk'); if (st === 'kijk') this.bd.scrollTop = 0; const y = this.bd.scrollTop, stay = () => { if (this.bd.scrollTop !== y) this.bd.scrollTop = y; };   /* while it is measured the card is as high as its content, and then a list has nothing to scroll: the browser puts it back at the top */
    if (this.side) {
      r.style.transform = ''; r.style.transition = ''; this.vis = 0; r.classList.remove('glij'); if (st === 'dicht') { r.classList.remove('in2'); this._t = setTimeout(() => { if (this.state === 'dicht') r.hidden = true; }, 240); } else { r.style.height = st === 'full' ? this.full + 'px' : 'auto'; const h = this.sideH(st); r.style.height = h + 'px'; stay(); void r.offsetWidth; r.classList.add('in2'); } UI.place(); return;
    }
    r.classList.remove('in2', 'glij'); if (st === 'auto' || st === 'kijk') r.style.height = 'auto'; const to = this.target(st), H = Math.max(from, to, 1); r.style.height = H + 'px'; stay(); r.style.transform = `translate3d(0,${H - from}px,0)`; void r.offsetWidth; r.classList.add('glij'); r.style.transform = `translate3d(0,${H - to}px,0)`; this.vis = to; UI.place();
    this._t = setTimeout(() => { r.classList.remove('glij'); r.style.transform = ''; if (this.state === 'dicht') r.hidden = true; else r.style.height = this.vis + 'px'; }, 250);
  },
  /* after turning the phone or any other change of size: put the open sheet in its right place, without animation */
  fit() {
    if (this.state === 'dicht') { this.vis = 0; return; } const r = this.root, y = this.bd.scrollTop; clearTimeout(this._t); this.drag = null; r.hidden = false; if (this.krap) { this.krap = false; this.state = 'kijk'; } r.classList.toggle('side', this.side); r.classList.remove('glij'); r.style.transform = ''; r.style.transition = 'none';
    if (this.side) { if (this.state === 'half') this.state = 'full'; r.classList.toggle('kijk', this.state === 'kijk'); r.classList.add('in2'); r.style.height = 'auto'; if (this.state === 'kijk' && this.peek() > this.full - 8) { this.krap = true; this.state = 'full'; r.classList.remove('kijk'); } const h = this.sideH(this.state); r.style.height = h + 'px'; this.vis = 0; }
    else { r.classList.remove('in2'); if (this.state === 'auto' || this.state === 'kijk') r.style.height = 'auto'; this.vis = this.target(this.state); r.style.height = this.vis + 'px'; }
    if (this.state !== 'kijk' && this.bd.scrollTop !== y) this.bd.scrollTop = y; void r.offsetWidth; r.style.transition = '';
  },
  dragStart(y, body) { clearTimeout(this._t); this.lowest = Math.min(this.half, this.peek()); const r = this.root; r.classList.remove('glij'); r.style.height = this.full + 'px'; r.style.transform = `translate3d(0,${this.full - this.vis}px,0)`; this.drag = { y, v0: this.vis, ly: y, lt: performance.now(), v: 0, hd: !body, moved: 0 }; },
  dragMove(y) { const d = this.drag; if (!d) return; const t = performance.now(), q = Math.max(1, t - d.lt); d.v = d.v * 0.6 + (y - d.ly) / q * 0.4; d.ly = y; d.lt = t; d.moved = Math.max(d.moved, Math.abs(y - d.y)); this.vis = clamp(d.v0 - (y - d.y), 0, this.full); this.root.style.transform = `translate3d(0,${this.full - this.vis}px,0)`; UI.place(true); },
  /* let go: on to the next resting place in the direction of the finger, or closed when it is pulled well below the lowest one */
  dragEnd() {
    const d = this.drag; this.drag = null; if (!d) return; const small = this.view && this.view.size === 'auto', v = this.vis, fast = performance.now() - d.lt < 120 ? d.v : 0; if (d.moved < 5) { this.snap(this.state); return; }
    const L = small ? [['auto', Math.min(d.v0, this.top60)]] : this.view && this.view.size === 'full' ? [['full', this.full]] : [['kijk', Math.min(this.half, this.lowest || 220)], ['half', this.half], ['full', this.full]], low = L[0][1]; let st;
    if (v < low * 0.7 || (fast > 0.45 && v < low + 12) || (fast > 0.9 && v < low * 2.2) || (d.moved > this.full * 0.6 && v < low * 1.15)) st = 'dicht'; else if (fast > 0.45) st = (L.filter(q => q[1] < v + 4).pop() || L[0])[0]; else if (fast < -0.45) st = (L.find(q => q[1] > v - 4) || L[L.length - 1])[0]; else st = L.reduce((a, q) => Math.abs(q[1] - v) < Math.abs(a[1] - v) ? q : a)[0];
    if (st === 'dicht') { this.dismiss(); if (this.state !== 'dicht') this.snap('dicht'); } else this.snap(st);
  },
  run(force) { if (this.V && this.state !== 'dicht' && !this.drag) this.V.live.run(force); },
};

/* ================================================================== the tools of the god */
const TOOLS = (() => {
  const mens = (race, ic) => ({ cat: 'leven', k: RACES[race].key, race, n: RACES[race].many, ic, one: RACES[race].one, many: RACES[race].many.toLowerCase() });
  const dier = (k, n, one, many) => ({ cat: 'dier', k, n, ic: k, one, many });
  const land = (k, n, ic, t) => ({ cat: 'land', k, n, ic, t, area: 1 }), act = cat => (k, n, ic, t) => { const q = typeof POWER_INFO !== 'undefined' && POWER_INFO[k]; return { cat, k, n: n || (q && q.n) || k, ic: ic || k, t: q && (cat !== 'volken' || !t) ? q.uitleg : t, area: q && q.reach ? 1 : 0, brush: q && q.brush }; }, hem = act('hemel'), too = act('toorn'), vol = act('volken');
  /* animals in groups by the land they come from; everything that flies also has a group of its own */
  const beest = k => dier(k, cap1(SPEC[k].kort || SPEC[k].many), SPEC[k].n, SPEC[k].many), GROEP = { bos: ['Bos', 'hert', 'Dieren van het bos'], gras: ['Weide', 'paard', 'Dieren van de weide'], toendra: ['Pool-streek', 'mammoet', 'Dieren van de poolstreek'], bergen: ['Bergen', 'geit', 'Dieren van de bergen'], savanne: ['Savanne', 'olifant', 'Dieren van de savanne'], woestijn: ['Woestijn', 'kameel', 'Dieren van de woestijn'], oerwoud: ['Oerwoud', 'tijger', 'Dieren van het oerwoud'], water: ['Rivier', 'krokodil', 'Dieren van rivier, meer en moeras'], zee: ['Zee', 'walvis', 'Dieren van de zee'], dorp: ['Boerderij', 'koe', 'Dieren die bij mensen wonen'], vogels: ['Vogels', 'arend', 'Alles wat vliegt'] };
  const groepen = [...FAUNA_TOOLS, ['vogels', SPECK.filter(k => SPEC[k].fly)]].map(([g, L], i) => { const [n, ic, vraag] = GROEP[g] || [cap1(g), L[0], 'Kies een dier']; return { cat: 'groep', k: 'g_' + g, n, ic, vraag, gap: i ? 0 : 1, list: L.slice().sort((a, b) => g === 'dorp' ? (SPEC[a].fly ? 1 : 0) - (SPEC[b].fly ? 1 : 0) : 0).map(beest) }; });
  const T0 = {
    leven: { vraag: 'Wie zet je op de wereld?', list: [mens(0, 'mens'), mens(1, 'elf'), mens(2, 'dwerg'), mens(3, 'ork'), mens(4, 'kabouter'), { cat: 'hand', k: 'hand', n: 'Hand', ic: 'grijp', t: 'Sleep een mens of dier op en zet het ergens anders neer.', gap: 1 }, ...groepen, Object.assign(dier('draak', 'Draak', 'draak', 'draken'), { gap: 1 })] },
    land: { vraag: 'Wat wil je aan het land veranderen?', list: [land('hoger', 'Land omhoog', 'hoger', 'Veeg en het land komt omhoog. Zee wordt kust.'), land('lager', 'Land omlaag', 'lager', 'Veeg en het land zakt. Kust wordt zee.'), land('gum', 'Gum', 'gum', 'Veeg dode bomen, stronken, ruïnes en roet weg.'), land('bos', 'Bos', 'bos', 'Veeg om bos te planten.'), land('gras', 'Grasland', 'gras', 'Veeg om er groen grasland van te maken.'), land('bloem', 'Bloemen', 'bloem', 'Veeg om bloemenweides te zaaien.'), land('rivier', 'Water', 'rivier', 'Kleine kwast: een rivier. Grote kwast: een meer.'), land('berg', 'Gebergte', 'berg', 'Veeg om bergen op te duwen.'), land('zand', 'Woestijn', 'zand', 'Veeg om het land te laten verdrogen.'), land('sneeuw', 'Sneeuw', 'sneeuwland', 'Veeg om het land te laten bevriezen.'), land('moeras', 'Moeras', 'moeras', 'Veeg om het land drassig te maken.'), land('struik', 'Bessen', 'struik', 'Veeg voor bessenstruiken. Eten voor wie ze vindt.'), land('rots', 'Rotsen', 'rots', 'Veeg voor rotsen. Mijnwerkers halen er steen.'), land('erts', 'IJzererts', 'erts', 'Veeg voor erts. Smeden maken er gereedschap en wapens van.'), land('goud', 'Goud', 'goud', 'Veeg voor goud. Goed voor de handel en mooie huizen.'), land('wis', 'Kaal maken', 'wis', 'Veeg om bomen, struiken en rotsen weg te halen.')] },
    hemel: { vraag: 'Wat geef je de wereld?', list: [hem('zegen', 'Zegen', 'zegen', 'Tik op mensen: ze worden gezond, blij en sterk.'), hem('genees', 'Genees', 'genees', 'Tik op zieken en gewonden en ze zijn beter.'), hem('oogst', 'Goede oogst', 'oogst', 'Tik op een dorp en de akkers staan vol graan.'), hem('vrucht', 'Vruchtbaar', 'vrucht', 'Tik op een dorp: meer groei en meer kinderen.'), hem('regen', 'Regen', 'regen', 'Tik en het gaat overal regenen. Blust ook branden.'), hem('zon', 'Zon', 'zon', 'Tik en de lucht klaart overal op.'), hem('waai', 'Wind', 'waai', 'Veeg en de wind waait die kant op. Tik en hij gaat liggen.'), hem('sneeuw', 'Sneeuw', 'sneeuw', 'Tik en het gaat overal sneeuwen.'), hem('wijsheid', 'Wijsheid', 'wijsheid', 'Tik op een dorp: het hele rijk leert sneller.'), hem('goudregen', 'Goud-regen', 'goudregen', 'Tik op een dorp en het regent er goud.'), hem('pijl', 'Liefdes-pijl', 'pijl', 'Zoom in en tik op iemand. Die wordt verliefd.'), hem('held', 'Held maken', 'held', 'Zoom in en tik op iemand. Die wordt een halfgod.'), hem('eiland', 'Eiland'), hem('komeet', 'Staart-ster'), hem('beek', 'Beek'), hem('zweef', 'Zweven'), hem('vuurwerk', 'Vuur-werk')].filter(q => typeof POWER_INFO === 'undefined' || POWER_INFO[q.k]) },
    toorn: { vraag: 'Waarmee straf je de wereld?', list: [too('bliksem', 'Bliksem'), too('vuur', 'Vuur'), too('meteoor', 'Vallende ster'), too('kernbom', 'Atoom-bom'), too('bommen', 'Bommen'), too('tsaar', 'Tsar-bomba'), too('laser', 'Laser-straal'), too('zwartgat', 'Zwart gat'), too('vulkaan', 'Vulkaan'), too('beving', 'Aard-beving'), too('rolsteen', 'Rollende rots'), too('zinkgat', 'Zinkgat'), too('vloed', 'Vloed-golf'), too('wind', 'Wervel-wind'), too('storm', 'Onweer'), too('zandstorm', 'Zand-storm'), too('sprinkhanen', 'Sprink-hanen'), too('misoogst', 'Misoogst'), too('droogte', 'Droogte'), too('plaag', 'Ziekte'), too('ijstijd', 'IJstijd'), too('eclips', 'Zons-verduistering'), { cat: 'dier', k: 'draak', n: 'Draak', ic: 'draak', one: 'draak', many: 'draken' }].filter(q => q.cat === 'dier' || typeof POWER_INFO === 'undefined' || POWER_INFO[q.k]) },
    volken: { vraag: 'Zet je volken tegen elkaar op, of juist niet?', list: [vol('praat', 'Audiëntie', 'praat', 'Tik op een rijk en praat met de vorst.'), vol('oorlog', 'Oorlog stoken', 'zwaard', 'Tik op een rijk en daarna op zijn vijand.'), vol('vrede', 'Vrede stichten', 'duif', 'Tik op twee rijken die met elkaar vechten.'), vol('verbond', 'Verbond sluiten', 'hand', 'Tik op twee rijken die bondgenoten worden.'), vol('twist', 'Ruzie zaaien', 'ruzie', 'Tik op twee rijken om hun band te vergiftigen.'), vol('opstand', 'Opstand stoken', 'opstand', 'Tik op een rijk en het volk keert zich tegen de macht.'), vol('kalm', 'Volk kalmeren', 'kalm', 'Tik op een rijk en de onrust zakt weg.'), vol('profeet', 'Profeet roepen', 'profeet', 'Zoom in en tik op iemand. Die verkondigt jouw geloof.')] },
  };
  T0.hemel.list[0].gap = 1; T0.hemel.list.unshift({ cat: 'tijd', k: 'tijden', n: 'Lange tijden', ic: 't_dag' }); T0.volken.list[0].gap = 1; T0.volken.list.unshift({ cat: 'lijst', k: 'oorlogen', n: 'Oorlogen', ic: 'leger', t: 'Tik om te zien wie er met wie vecht.' });
  for (const k in LANDTOOLS) if (!T0.land.list.some(t => t.k === k)) T0.land.list.push(land(k, LANDTOOLS[k], hasIcon(k) ? k : 'landschap', 'Veeg over het land.'));
  T0.leven.list.find(t => t.k === 'draak').t = T0.toorn.list.find(t => t.k === 'draak').t = 'Tik en een draak daalt neer. Dorpen, berg je.'; return T0;
})();
const TOOL_CATS = [['kijken', 'Kijken', 'oog'], ['leven', 'Leven', 'mensje'], ['land', 'Land', 'landschap'], ['hemel', 'Hemel', 'hemel'], ['toorn', 'Toorn', 'bliksem'], ['volken', 'Volken', 'volken'], ['overzicht', 'Overzicht', 'boekrol']];

/* ================================================================== UI */
window.UI = (() => {
  const { el, btn, lab, snd, store, short } = Kit;
  let stopB, stopT, tijdB, top2, lief, liefB, liefL, pleaB, filmB, filmT, ui, top, clockB, popB, sky, news, legend, float, strip, stripB = {}, layB, layP, chip, held, ground, tray, trayHint, trayCtl, bar, barB = {}, toastE, probe, hideB, showB, ready = false;
  const cov = { top: 0, bottom: 0, left: 0, right: 0 }, NONE = { top: 0, bottom: 0, left: 0, right: 0 };
  let cat = 'kijken', count = store.get('groep', 5), begin = false, safe = { t: 0, r: 0, b: 0, l: 0 }, trayH = 0, barH = 60, side = false, before = null, toastT = 0, bare = !!store.get('kaal', 0), size = '', mx = 8, my = 8, top0 = 6, rows = '', stripT = 0, foldT = 0, folded = false, groundT = 0;
  const race = i => (typeof RACE_HEX !== 'undefined' ? RACE_HEX : ['#d9883a', '#4fae6a', '#7f8fa8', '#a8433a', '#b06fc4'])[i];

  /* ------------------------------------------------ clock: a tiny Delft scene with sun, moon and weather */
  const SUNP = ['....#....', '.#.....#.', '...###...', '..#www#..', '#.#www#.#', '..#www#..', '...###...', '.#.....#.', '....#....'], MOONP = ['..www..', '.ww....', 'ww.....', 'ww.....', 'ww.....', '.ww....', '..www..'], CLOUDP = ['....###.....', '..##www##...', '.#wwwwwww##.', '#wwwwwwwwww#', '.##########.'];
  const MILLP = ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#.#.#.', '#.###.#', '..###..', '.#####.', '.#####.'];
  let skyKey = ''; function drawSky() {
    const w = S.weather, fast = App.speed >= 30 && !App.paused, h = fast ? 12 : hourNow(), a = S.age ? S.age.k : 'gewoon', long = a !== 'gewoon', dk = !long ? 0 : a === 'nacht' ? 1 : fast || a === 'dag' ? 0 : DARK, nt = Thema.donker, key = [a, fast ? 'f' : Math.floor(h * 3), w.k, Math.round(dk * 5), nt].join(); if (key === skyKey) return; skyKey = key;
    const c = sky.getContext('2d'), W = 46, H = 36, px = (x, y, q, a = 1, b = 1) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), a, b); }; c.setTransform(3, 0, 0, 3, 0, 0);
    const day = long ? 1 - dk : clamp((h - 5) / 1.8, 0, 1) * clamp((20.4 - h) / 1.8, 0, 1), dusk = day > 0 && day < 1, cold = a === 'winter' || a === 'nacht', gold = { '#': '#d1961a', w: '#f7dc93' }, bg = nt ? hexMix('#0a1130', dusk ? '#5670bb' : cold ? '#7f97cf' : '#6d92dd', dusk ? 0.75 : day) : hexMix('#1b3576', dusk ? '#8ba6e0' : cold ? '#cbd8ee' : '#dce6f8', dusk ? 0.75 : day); px(0, 0, bg, W, H); if (day > 0.2) { const hi = nt ? '#3b5cae' : '#a9bfe8'; px(0, 0, hexMix(bg, hi, 0.35), W, 7); px(0, 7, hexMix(bg, hi, 0.16), W, 6); } else for (const [x, y] of [[5, 5], [13, 11], [22, 4], [31, 9], [39, 5], [42, 15], [9, 18], [27, 15]]) px(x, y, '#c9d7f5');
    const put = (m, x, y, P) => m.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (P[r[i]]) px(x + i, y + j, P[r[i]]); }), ink = day > 0.3 ? '#1c3b8a' : '#0c1c48', glow = (q, y0) => { for (let y = y0; y < 30; y++) px(0, y, hexMix(bg, q, (y - y0 + 1) / (31 - y0) * 0.85), W, 1); };
    if (day > 0.2 && a === 'schemer') glow('#efc873', 13); if (day > 0.2 && a === 'dageraad') glow('#f3cfa6', 15);
    if (a === 'nacht') for (let x = 0; x < W; x++) { const y = 9 + Math.sin(x * 0.21) * 3 + Math.sin(x * 0.47 + 1) * 1.3; ['#a6ecd6', '#6cc4c8', '#4a93c4', '#3767ab', '#28508f'].forEach((q, k) => px(x, y + k, q)); if (x % 3 === 0) px(x, y - 2, '#3b7fb0', 1, 2); }
    if (long) { if (day > 0.2) { const low = a === 'dageraad' ? [5, 17] : a === 'schemer' ? [19, 18] : a === 'dag' ? [4 + clamp((h - 3) / 20, 0, 1) * 28, h < 6 || h > 20 ? 12 : 4] : [12, 15]; put(SUNP, low[0], low[1], cold ? { '#': '#8fa9de', w: '#fbfcfa' } : gold); } else put(MOONP, a === 'nacht' ? 36 : 31, 2, { w: '#fbfcfa' }); }
    else { if (h > 5 && h < 20.6) { const t = (h - 5) / 15.6; put(SUNP, 1 + t * (W - 11), 24 - Math.sin(t * Math.PI) * 22, { '#': '#1c3b8a', w: '#fbfcfa' }); } if (h < 6 || h > 19.4) { const t = ((h + 24 - 19.4) % 24) / 10.6; put(MOONP, 3 + t * (W - 13), 22 - Math.sin(t * Math.PI) * 18, { w: '#fbfcfa' }); } }
    const cl = { '#': hexMix(bg, '#1c3b8a', 0.55), w: day > 0.3 ? '#fbfcfa' : '#8fa5d6' }; if (w.k !== 'helder' && w.k !== 'mist') { put(CLOUDP, 4, 6, cl); put(CLOUDP, 25, 3, cl); put(CLOUDP, 17, 11, cl); } if (w.k === 'regen' || w.k === 'storm') for (let i = 0; i < 9; i++) px(5 + i * 4.5, 17 + (i * 5) % 9, day > 0.3 ? '#3b5fb3' : '#a9bfe8', 1, 3); if (w.k === 'storm') put(['..##', '.##.', '####', '.##.', '##..', '#...'], 21, 16, { '#': day > 0.3 ? '#1c3b8a' : '#fbfcfa' }); if (w.k === 'sneeuw' || a === 'winter') for (let i = 0; i < 12; i++) px(3 + i * 3.6, 6 + (i * 7) % 22, day > 0.3 && w.k === 'sneeuw' ? '#5b7fcb' : '#fbfcfa');
    /* the land: dark, or under snow with only the mill and the water showing */
    const land = cold ? day > 0.3 ? '#fbfcfa' : '#c3d2ee' : ink; for (let x = 0; x < W; x++) { const y = 29 - Math.round(Math.sin(x * 0.16 + 0.6) * 1.4); px(x, y, land, 1, H - y); if (cold) px(x, y - 1, hexMix(bg, '#1c3b8a', 0.35)); } put(MILLP, 32, 18, { '#': ink }); px(6, 26, ink, 5, 4); px(7, 25, cold ? land : ink, 3, 1); px(8, 24, cold ? land : ink); if (cold) { px(33, 21, land, 5, 1); px(34, 20, land, 3, 1); }
    if (a === 'dageraad') { for (const x of [2, 15, 25, 41]) px(x, 30 + x % 2, '#fbfcfa', 4, 1); for (const x of [12, 21, 29]) { px(x, 27, ink, 1, 2); px(x - 1, 26, '#4f74c4'); px(x + 1, 26, '#4f74c4'); } } if (a === 'schemer') for (const [x, y] of [[4, 12], [13, 20], [29, 14], [41, 21], [36, 9]]) { px(x, y, '#b97a14', 2, 1); px(x + 1, y + 1, '#d1961a'); }
    for (let x = 1; x < W; x += 5) { px(x, 32, cold ? '#a9bfe8' : '#5b7fcb', 3, 1); px(x + 2, 34, cold ? '#b9cbee' : '#3b5fb3', 3, 1); } if (w.k === 'mist') for (let i = 0; i < 4; i++) px(i % 2 ? 6 : 0, 14 + i * 5, 'rgba(246,247,243,.72)', W - 6, 2);
  }
  /* a long time takes the place of the season: 'Lange Winter' / 'jaar 62, 3e winterjaar' */
  const longTime = () => { const a = App.age ? App.age() : null; return a && a.k !== 'gewoon' ? a : null; };
  const clockLine = () => { const l = longTime(), j = l && { dag: 'dagjaar', winter: 'winterjaar', nacht: 'nachtjaar' }[l.k]; if (j) return `${l.year}e ${j}`; const h = hourNow(), w = (WEATHER[S.weather.k] || '').toLowerCase(), v = App.speed; if (v >= 30) return Math.max(1, Math.round(App.eff)) + ' keer zo snel'; if (v >= 10) return (h < 6 ? 'nacht' : h < 12 ? 'ochtend' : h < 18 ? 'middag' : 'avond') + ', ' + w; const m = v > 1 ? 0 : Math.floor((h % 1) * 6) * 10; return `${Math.floor(h)}:${m < 10 ? '0' + m : m}, ${w}`; };

  /* ------------------------------------------------ building the page */
  function init() {
    if (ready) return; ready = true; ui = document.getElementById('ui'); Thema.pas(); Thema.verf(); Thema.bij(() => { /* a conversation (85_talk.js) paints itself and may not start again */ if (Sheet.state !== 'dicht' && !(Sheet.view && /\bhof\b/.test(Sheet.view.cls || ''))) Sheet.redo(); layout(); refresh(true); });
    /* a bomb that is thrown while the time stands still hangs in the air: say so, or the thumb taps again and again */
    { const use = App.use; App.use = function (px, py) { const n = (S.bombs || []).length; use.call(this, px, py); const m = (S.bombs || []).length - n; if (App.paused && m > 0) toast(`De tijd staat stil. De ${m > 1 ? 'bommen vallen' : 'bom valt'} zodra je hem laat lopen.`, 3200, 'pauze'); }; }
    probe = el('i', 'probe'); ui.append(probe);
    // top
    sky = el('canvas', 'sky'); sky.width = 138; sky.height = 108; clockB = lab(btn('tile clock', () => { learn('tijden'); if (App.agesLive || longTime()) UI.times(); else UI.overview('kroniek'); }, sky, el('span', 'ct', el('b'), el('small'))), 'Tijd en weer');
    /* the long times have a button of their own: which time it is now, and a tap to choose another */
    tijdB = btn('tile tijdb', () => { learn('tijden'); UI.times(); }, el('i'), el('span', 'ct', el('b'), el('small', '', 'kies een tijd')), el('i', 'pijl neer')); tijdB.hidden = true;
    popB = lab(btn('tile count', () => UI.census(), icon('mensen', 20), el('span', 'ct', el('b'), el('small', '', 'wezens'))), 'Levende wezens'); const menuB = lab(btn('tile sq', () => UI.menu(), icon('menu', 20)), 'Menu'); top = el('div', 'top', clockB, el('span', 'grow'), el('span', 'grow'), popB, menuB); top2 = el('div', 'top2');
    // favourites at the edge of the map: a star that folds them away, their faces, and a way to the whole list
    liefB = lab(btn('tile sq', () => { store.set('liefdicht', store.get('liefdicht', 0) ? 0 : 1); refresh(true); }), 'Lievelingen tonen of verbergen'); liefL = el('div', 'liefl'); pleaB = lab(btn('tile sq bid', () => { pleaB.classList.remove('klopt'); UI.pleas(); }, icon('bede', 20), el('small')), 'Gebeden'); pleaB.hidden = true; lief = el('div', 'lief', pleaB, liefB, liefL); lief.hidden = true;
    news = el('div', 'news'); news.setAttribute('aria-live', 'polite');
    // time: a small pill with pause and the speed of now; a tap on the speed shows all of them for a moment
    stopB = lab(btn('tile stop', () => App.toggle(), icon('pauze', 30)), 'Tijd stilzetten'); stopT = lab(btn('tile stil', () => App.toggle(), icon('pauze', 20, 'wit'), el('span', 'lang', 'De tijd staat stil'), el('span', 'kort', 'Pauze')), 'De tijd staat stil. Tik om verder te gaan.'); stopT.hidden = true; strip = el('div', 'tile strip dicht'); for (const v of App.SPEEDS) { const b = lab(btn('sp', () => { learn('snel'); if (strip.classList.contains('dicht')) { speeds(true); return; } App.setSpeed(v); speeds(true, 2600); }, el('span', '', v === 0.5 ? '½' : '' + v), el('em', '', '×')), `Snelheid ${v === 0.5 ? 'half' : v + ' keer'}`); stripB[v] = b; strip.append(b); }
    layB = lab(btn('tile sq lay', () => togglePop(), icon('lagen', 20)), 'Kaartlagen'); layP = el('div', 'tile laypop'); layP.hidden = true; for (const [m, n, ic, d] of [['', 'Gewoon', 'landschap', 'het land zoals het is'], ['rijk', 'Rijken', 'schild', 'wie bezit welk land'], ['geloof', 'Geloof', 'geloof', 'waar men in gelooft'], ['volk', 'Volken', 'mensen', 'waar elk volk woont']]) { const b = btn('lr', () => { before = null; if ((App.mode || '') !== m) App.setMode(m || App.mode); togglePop(false); }, icon(ic, 30), el('span', '', el('b', '', n), el('small', '', d))); b.dataset.m = m; layP.append(b); }
    if (typeof Binnen !== 'undefined' && Binnen.on) { const b = btn('lr', () => { const on = App.daken(); togglePop(false); if (on) toast('Alle daken zijn open. Zoom in en kijk wie er thuis is.', 3200, 'huis'); }, icon('huis', 30), el('span', '', el('b', '', 'Daken open'), el('small', '', 'kijk bij iedereen binnen'))); b.dataset.m = 'daken'; layP.append(b); }
    hideB = lab(btn('tile sq lay', () => clean(true), icon('verberg', 20)), 'Verberg alle knoppen'); showB = lab(btn('terugb', () => clean(false), el('span', 'tile', icon('toon', 20))), 'Toon de knoppen');
    filmB = lab(btn('tile sq lay', () => { if (App.film) App.film(true); }, icon('film', 30)), 'Meekijken'); filmT = el('div', 'filmt', el('b'), el('span')); filmT.setAttribute('aria-live', 'polite');
    legend = el('div', 'legend scx'); legend.hidden = true; chip = el('div', 'tile chip'); chip.hidden = true; held = el('div', 'tile chip gereed'); held.hidden = true; ground = el('div', 'tile chip grond'); ground.hidden = true; float = el('div', 'float', legend, el('div', 'chips', ground, chip, held), el('div', 'fr', stopB, strip, el('span', 'grow'), App.film ? filmB : null, layB, hideB), layP);
    // tools
    trayHint = el('p', 'hint'); trayCtl = el('div', 'ctl'); tray = el('div', 'tray', el('div', 'th', trayHint, trayCtl), el('div', 'tl scx')); tray.hidden = true; bar = el('nav', 'bar'); lab(bar, 'Gereedschap'); for (const [k, n, ic] of TOOL_CATS) { const b = btn('tb hoek', () => tapCat(k), icon(ic, 30), el('span', '', n)); barB[k] = b; bar.append(b); }
    toastE = el('div', 'tile toast'); toastE.hidden = true; toastE.setAttribute('role', 'status'); ui.append(top, top2, lief, news, float, toastE, tray, bar, showB, filmT); Sheet.init(ui); ui.classList.toggle('kaal', bare);
    /* the size of the page itself decides, never the numbers a phone reports while it is still turning */
    addEventListener('resize', layout); addEventListener('pageshow', layout); document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const ms of [0, 300, 1200]) setTimeout(layout, ms); }); addEventListener('orientationchange', () => { for (const ms of [0, 120, 350, 700, 1200]) setTimeout(layout, ms); }); if (window.visualViewport) visualViewport.addEventListener('resize', layout); addEventListener('focusout', () => setTimeout(steady, 60)); document.addEventListener('touchstart', () => { }, { passive: true });
    /* the page itself never scrolls. A finger that barely moves is left alone, so that a tap stays a tap for the phone too */
    const T0 = new Map(); document.addEventListener('touchstart', e => { if (e.touches.length <= e.changedTouches.length) T0.clear(); for (const f of e.changedTouches) T0.set(f.identifier, [f.clientX, f.clientY]); }, { passive: true, capture: true }); for (const n of ['touchend', 'touchcancel']) document.addEventListener(n, e => { for (const f of e.changedTouches) T0.delete(f.identifier); }, { passive: true, capture: true });
    /* a list may roll, but only the way it can really go: a row that fits would hand the move on to the page itself */
    const rolls = (el, dx, dy) => { const flat = Math.abs(dx) > Math.abs(dy); for (let q = el; q && q !== ui; q = q.parentElement) { const c = q.classList; if (!c) break; if (c.contains('slid') || q.tagName === 'INPUT') return true; if (flat ? c.contains('scx') && q.scrollWidth > q.clientWidth + 1 : c.contains('scr') && q.scrollHeight > q.clientHeight + 1) return true; } return false; };
    document.addEventListener('touchmove', e => { if (!e.cancelable || !e.target.closest || e.target.id === 'map') return; for (const f of e.changedTouches) { const a = T0.get(f.identifier), dx = a ? f.clientX - a[0] : 99, dy = a ? f.clientY - a[1] : 0; if (Math.hypot(dx, dy) > 8 && !rolls(e.target, dx, dy)) { e.preventDefault(); return; } } }, { passive: false });
    /* a finger on the map: small windows fold away (the map itself reports its taps: UI.show and UI.beside) */
    const onMap = e => e.target && e.target.id === 'map'; document.addEventListener('pointerdown', e => { touchT = performance.now(); if (!layP.hidden && !(e.target.closest && e.target.closest('.laypop,.lay'))) togglePop(false); if (App.tool) workT = performance.now(); if (onMap(e)) { speeds(false); if (App.tool && !tray.hidden) { viaTouch = 1; try { fold(true); } finally { viaTouch = 0; } } } }, true);
    layout(); pixelFont().then(layout);
  }
  const togglePop = on => { layP.hidden = on === undefined ? !layP.hidden : !on; layB.classList.toggle('aan', !layP.hidden || !!App.mode || typeof Binnen !== 'undefined' && Binnen.all); for (const b of layP.children) b.classList.toggle('aan', b.dataset.m === 'daken' ? Binnen.all : b.dataset.m === (App.mode || '')); };
  function speeds(on, ms = 4500) { clearTimeout(stripT); if (strip.classList.contains('dicht') === !on && !on) return; strip.classList.toggle('dicht', !on); float.classList.toggle('tempo', on); if (on) stripT = setTimeout(() => speeds(false), ms); }
  /* the game as a film: every button leaves the picture, only the line below it stays. A touch on the map ends it (66_input.js) */
  App.onFilm = on => { ui.classList.toggle('film', on); document.body.classList.toggle('infilm', on); filmT.classList.remove('er'); filmK = ''; if (on) { learn('film'); clearTimeout(foldT); togglePop(false); speeds(false); clearNews(); toastE.hidden = ground.hidden = true; const l = news.querySelector('.lfn'); if (l) l.remove(); if (!tray.hidden || App.tool) { leaveTool(); setCat('kijken'); } if (Sheet.state !== 'dicht') Sheet.close(); } else { textT = performance.now(); toast('Je hebt de camera weer zelf.', 1900, 'film'); } layout(); refresh(true); };
  let filmK = '', filmW = 0; function film(a, b) { if (!ready) return; const k = (a || '') + '|' + (b || ''); if (k === filmK) return; filmK = k; clearTimeout(filmW); filmT.classList.remove('er'); if (!a || !App.filming) return; const dot = a.length > 70 ? a.indexOf('. ') : -1, t = dot > 0 ? a.slice(0, dot + 1) : a; filmW = setTimeout(() => { if (!App.filming) return; const [h, u] = [el('b', t.length > 44 ? 'lang' : '', t), el('span', '', b || '')]; filmT.replaceChildren(h, u); filmT.classList.add('er'); }, 420); }
  /* nothing but the world: one small button brings everything back */
  function clean(on) { learn('kaal'); bare = on; store.set('kaal', on ? 1 : 0); togglePop(false); speeds(false); toastE.hidden = true; if (on) { clearNews(); if (!App.tool && !tray.hidden) setCat('kijken'); else if (App.tool) fold(true); } ui.classList.toggle('kaal', on); layout(); refresh(true); if (on && !store.get('kaaluitleg', 0)) { store.set('kaaluitleg', 1); toast('Alleen nog de wereld. Tik op het knopje in de hoek om alles terug te halen.', 4200); } }

  /* ---- the guide: short tips, one at a time, each only once on this phone, and never about something the player found alone.
     Rules: never two texts on the screen, never while a card is open or a tool is being used, and at least 25 seconds between two tips. */
  let touchT = performance.now(), hintT = -1e9, textT = -1e9, workT = -1e9, worldS = null, folk = false, folkT = 0, ageK = ''; const known = k => !!store.get('hint-' + k, 0), learn = k => { if (!known(k)) store.set('hint-' + k, 1); };
  /* a tool that is only resting in the hand does not count as work */
  const working = () => !!App.tool && performance.now() - workT < 10000;
  const GIDS = [   // na = seconds after the first people came, als = only when this is so
    { k: 'wie', ic: 'oog', na: 10, t: 'Tik op iemand en je ziet wie het is.' },
    { k: 'snel', ic: 'ziel', na: 40, t: 'Duurt het lang? Tik op 1× en laat de tijd sneller lopen.', als: () => App.speed <= 1 },
    { k: 'volk2', ic: 'mensen', na: 85, t: 'Zoom uit en zet verderop nog een volk neer. Dan krijgen ze buren.', als: () => S.towns.length < 2 && S.people.length < 40 },
    { k: 'macht', ic: 'hemel', na: 140, t: 'Jij bent hier de god. Onder Hemel geef je regen, onder Toorn bliksem.' },
    { k: 'dieren', ic: 'hert', na: 210, t: 'Onder Leven vind je ook dieren, van konijn tot draak.' },
    { k: 'film', ic: 'film', na: 180, t: 'Achterover leunen? Tik op de filmcamera en kijk mee.', als: () => !!App.film && performance.now() - touchT > 75000 },
    { k: 'verhaal', ic: 'boekrol', na: 270, t: 'Er is al van alles gebeurd. Lees het verhaal onder Overzicht.', als: () => yearNow() > 2 },
    { k: 'kaal', ic: 'verberg', na: 420, t: 'Meer van de wereld zien? Met dit hoekje verberg je alle knoppen.' },
  ];
  /* somebody who played before this guide existed knows the basics; only the new things are still told */
  if (!store.get('gids', 0)) { store.set('gids', 1); if (store.get('nieuw', null) !== null) for (const k of ['wie', 'snel', 'volk2', 'macht', 'verhaal', 'kaal']) learn(k); }
  function guide() {
    const now = performance.now(); if (S !== worldS) { worldS = S; folk = S.people.length > 0; folkT = now; ageK = S.age ? S.age.k : ''; }
    /* the first people of a world. The tool stays in the hand and the map stays where it is: whoever taps on puts more people down */
    if (!folk && S.people.length) { folk = true; folkT = now; const t = App.tool, more = t && t.cat === 'leven'; clearNews(); toast(more ? 'Daar zijn ze. Tik verder voor meer, of kies Kijken om ze te volgen.' : 'Daar zijn ze. Vanaf nu redden ze zichzelf.', 4200, t && t.race !== undefined ? RACES[t.race].key : 'mensen'); return; } else if (folk && !S.people.length) folk = false;
    const k = S.age ? S.age.k : '', fresh = k !== ageK && k !== 'gewoon'; if (k !== ageK) ageK = k; if (fresh) nieuweTijd = 1;
    if (!folk || App.filming || App.paused || Sheet.state !== 'dicht' || !toastE.hidden || shown.length || queue.length || App.tool || now - textT < 3000) return;
    if (nieuweTijd && App.agesLive && !known('tijden')) { nieuweTijd = 0; tip({ k: 'tijden', ic: 't_' + k, t: 'Een nieuwe tijd is begonnen. Met de knop bij de klok kies je er zelf een.' }); return; }
    if (now - hintT < 25000) return; const q = GIDS.find(q => !known(q.k) && now - folkT > q.na * 1000 && (!q.als || q.als())); if (q) tip(q);
  }
  let nieuweTijd = 0; const tip = q => { learn(q.k); hintT = performance.now(); toast(q.t, 5600, q.ic); };
  /* a tip that belongs to what the player does right now */
  function once(k, ic, t, wait = 500) { if (known(k) || performance.now() - hintT < 9000 || begin || App.demo) return; hintT = performance.now(); setTimeout(() => { if (begin || bare || App.filming || !toastE.hidden) { hintT = -1e9; return; } tip({ k, ic, t }); }, wait); }

  /* ------------------------------------------------ where everything sits */
  const steady = () => { const a = document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName)) return; if (scrollX || scrollY) scrollTo(0, 0); for (const e of [document.documentElement, document.body]) if (e.scrollTop || e.scrollLeft) e.scrollTop = e.scrollLeft = 0; };
  const measure = () => { const c = getComputedStyle(probe), [w, h] = App.screen ? App.screen() : [innerWidth, innerHeight]; return [w, h, c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].join(); };
  function layout() {
    if (!ready) return; steady(); size = measure(); const [W, H, t, r, b, l] = size.split(',').map(q => parseFloat(q) || 0), V = (k, v) => ui.style.setProperty(k, v + 'px'); if (!W || !H) return; ui.style.width = W + 'px'; ui.style.height = H + 'px'; safe = { t, r, b, l }; side = W > H || W >= 820; ui.classList.toggle('breed', side); ui.classList.toggle('laag', H < 540); ui.classList.toggle('smal', W < 372);
    /* the glass has round corners of about 58 points: nothing may be cut off by them. Upright the bar floats clear of the lower two; lying down the safe area already does it */
    /* lying down iOS keeps a strip of about 20 points along the top and the bottom for its own swipes: touches there come late or never, so nothing to tap sits within 22 points of those edges */
    const lying = W > H, up = lying ? l > 20 : t > 20, low = lying ? l > 20 : b > 0, n = TOOL_CATS.length; mx = low && !lying ? 16 : 8; my = lying ? Math.max(22, b + 1) : low ? Math.max(18, b - 14) : 8; top0 = lying ? Math.max(22, t + 6) : t + 6; V('--top', top0); V('--w', W); V('--rt', up ? 56 : 0); V('--rb', low ? 56 : 0); V('--mx', mx); V('--my', my); V('--hk', low && !lying ? 30 : 0); V('--dokh', (lying ? H - top0 - my : H - t - 10) - 158); V('--tbh', lying ? clamp(Math.floor((H - top0 - my - 16) / n), 44, 50) : clamp(Math.floor((H - 18) / n) - 1, 38, 50));
    /* lying down the button for the long times and the sign of the pause sit in the top row, upright in a row of their own below it */
    if (rows !== (side ? 'een' : 'twee')) { rows = side ? 'een' : 'twee'; if (side) { clockB.after(tijdB); top.children[2].after(stopT); } else top2.append(tijdB, stopT); }
    const pw = Math.round(clamp(W * 0.38, Math.min(300, W - 16), 392)), pr = r || 8; V('--pw', pw); V('--pr', pr); Sheet.side = side; Sheet.pw = pw + pr; Sheet.full = Math.round(side ? H - top0 - my : H - t - 10); Sheet.half = Math.round(Math.min(Sheet.full, clamp(H * 0.5, 280, Math.max(280, Math.min(470, H - 190))))); Sheet.top60 = side ? Sheet.full : Math.round(Math.max(Sheet.half, Math.min(H * 0.62, H - t - 150)));
    barH = side ? 0 : bar.offsetHeight + my; trayH = tray.hidden ? 0 : tray.offsetHeight; Sheet.fit(); place(true);
  }
  /* the free part of the screen: beside the panel, above whatever covers the bottom */
  function place(now) {
    if (!ready) return; const open = Sheet.state !== 'dicht', bh = bare || side ? 0 : barH, th = tray.hidden ? 0 : trayH, dock = side ? th + my - 8 + (th ? 4 : 0) : Math.max(bh + (th ? th + 6 : 0), Sheet.vis, bare ? my : 0), wide = side && open && !!(Sheet.view && Sheet.view.wide), full = wide || (!side && open && Sheet.vis > Sheet.top60 + 20), left = safe.l + (side && !bare ? 70 : 8), right = side && open ? Sheet.pw + 8 : Math.max(8, safe.r + (side ? 2 : 8));
    ui.style.setProperty('--vl', left + 'px'); ui.style.setProperty('--vr', right + 'px'); ui.style.setProperty('--dok', dock + 'px'); ui.style.setProperty('--tb', (full ? Math.max(18, safe.b + 10) : dock + (side ? 60 : 58) + (held.hidden && chip.hidden && ground.hidden ? 0 : 50) + (legend.hidden ? 0 : 40)) + 'px'); float.classList.toggle('glij', !now); float.style.transform = `translate3d(0,${-dock}px,0)`; float.classList.toggle('weg', full); ui.classList.toggle('open', open); ui.classList.toggle('vol', full);
    cov.top = bare ? safe.t : side ? safe.t : top.offsetTop + top.offsetHeight; cov.bottom = dock; cov.left = side && !bare ? left : 0; cov.right = side && open ? right : 0;
  }

  /* ------------------------------------------------ tools */
  function tapCat(k) {
    togglePop(false); if (App.picks && Sheet.state !== 'dicht') Sheet.close(); const same = cat === k && !tray.hidden; if (cat === k && folded && App.tool) { fold(false); return; } leaveTool(); if (k === 'overzicht') { learn('verhaal'); setCat('kijken'); UI.overview(); return; } setCat(k === 'kijken' || same ? 'kijken' : k);
  }
  /* the realm layer is switched on for the tools that need it, and put back afterwards */
  const layerBack = () => { const b = before; before = null; if (b !== null && (App.mode || '') !== b) App.setMode(b || App.mode); };
  function leaveTool() { App.pick = 0; layerBack(); if (App.tool) App.setTool(null); }
  function setCat(k) {
    cat = k; sub = null; folded = false; clearTimeout(foldT); const D = TOOLS[k]; tray.hidden = !D; if (D) { fill(); ctl(); } hintKey = ''; refresh(true); trayH = tray.hidden ? 0 : tray.offsetHeight; place();
  }
  /* the tiles in the tray: all of a kind, or the animals of one group with a way back in front */
  /* where an animal feels at home, best land first */
  const WAAR = { FOREST: 'in het bos', GRASS: 'op het gras', MEADOW: 'tussen de bloemen', TUNDRA: 'op de toendra', HILL: 'in de heuvels', SAVANNA: 'op de savanne', JUNGLE: 'in het oerwoud', SWAMP: 'in het moeras', SNOW: 'in de sneeuw', MOUNTAIN: 'in de bergen', PEAK: 'op de bergtoppen', DESERT: 'in de woestijn', RIVER: 'langs rivieren', LAKE: 'op meren', BEACH: 'op het strand', SHALLOW: 'in ondiep water', SEA: 'in zee', DEEP: 'in de diepe zee' };
  function homeOf(k) { const s = SPEC[k]; if (!s || k === 'draak') return ''; if (s.feral) return 'bij een dorp'; if (s.town && !s.dens) return 'op de daken van een dorp'; const a = Object.keys(WAAR).filter(q => s.hab && s.hab[T[q]] >= 0.45).sort((x, y) => s.hab[T[y]] - s.hab[T[x]]).slice(0, 2); return a.map(q => WAAR[q]).join(' en '); }
  let sub = null, subX = 0; const zoek = t => { const D = TOOLS[cat]; return D && t ? D.list.flatMap(q => q.list || [q]).find(q => q.k === t.k && q.cat === t.cat) || null : null; };
  function fill(x = 0) {
    const D = TOOLS[cat], tl = tray.lastChild, act = App.tool; { tl.replaceChildren(); if (sub) tl.append(btn('tt2 naart', () => { leaveTool(); sub = null; fill(subX); ctl(); hintKey = ''; refresh(true); }, icon('terug', 30), el('span', '', 'Terug'))); for (const t of (sub || D).list) { const tijd = t.cat === 'tijd'; if (tijd && !App.agesLive) continue; if (t.gap) tl.append(el('i', 'gap')); const b = btn('tt2 hoek' + (act && act.k === t.k && act.cat === t.cat ? ' aan' : ''), () => pickTool(t), icon(tijd ? 't_' + App.age().k : t.ic, 40), el('span', '', ...t.n.split('-').flatMap((s, i) => i ? ['\u00ad', s] : [s]))); b._t = t; tl.append(b); if (t.k === 'hand') tl.append(el('i', 'gap')); } tl.scrollLeft = x; }
  }
  /* the row of tools steps aside when it is not used, while the chosen tool stays in the hand */
  function fold(on) { clearTimeout(foldT); if (on === folded || !TOOLS[cat]) return; folded = on; tray.hidden = on; trayH = on ? 0 : tray.offsetHeight; hintKey = ''; refresh(true); place(); if (!on) foldLater(); }
  function foldLater(ms = 6000) { clearTimeout(foldT); if (App.tool && !tray.hidden) foldT = setTimeout(() => { if (Kit.busy()) { foldLater(1500); return; } if (App.tool && !tray.hidden) fold(true); }, ms); }
  function pickTool(t) {
    workT = performance.now(); if (t.cat === 'hemel' || t.cat === 'toorn') learn('macht'); else if (t.cat === 'groep' || t.cat === 'dier') learn('dieren'); else if (t.cat === 'tijd') learn('tijden');
    if (t.cat === 'tijd') { leaveTool(); UI.times(); return; } if (t.cat === 'lijst') { leaveTool(); setCat('kijken'); UI.wars(); return; } if (t.cat === 'volken' && /^(oorlog|vrede|verbond|twist)$/.test(t.k) && UI.sides && App.sides) { leaveTool(); setCat('kijken'); UI.sides(t.k); return; } if (t.cat === 'groep') { leaveTool(); subX = tray.lastChild.scrollLeft; sub = t; fill(); ctl(); hintKey = ''; refresh(true); return; }
    if (App.tool && App.tool.k === t.k && App.tool.cat === t.cat) { leaveTool(); return; } const need = t.cat === 'volken' && t.k !== 'profeet'; if (!need) layerBack(); else if (before === null) { before = App.mode || ''; if (App.mode !== 'rijk') App.setMode('rijk'); }
    toastE.hidden = true; App.pick = 0; App.setTool({ cat: t.cat, k: t.k, n: t.n.replace('-', ''), race: t.race, count: t.k === 'draak' ? 1 : count, brush: t.cat === 'land' || !!t.brush, area: !!t.area }); ctl(); foldLater(); if (t.area) once('kring', t.ic, 'Met de bolletjes kies je hoe groot de kring is.', 900);
  }
  /* how far a power reaches: five dots, also to slide over. One size for blessing, striking and painting the land */
  const REACH = () => App.REACH, reach = () => App.reach;
  /* bombs: the circle decides how many fall at once, so the hand and the line above it say how many */
  const BOMW = { kernbom: ['atoombom', 'atoombommen', 'Het land blijft jaren ziek.'], bommen: ['bom', 'bommen', 'Ze vallen dwars door de kring.'] }, bombs = t => t && BOMW[t.k] && typeof BOMBN !== 'undefined' && BOMBN[t.k] ? byReach(REACH()[reach()].r, BOMBN[t.k]) : 0, toolName = t => bombs(t) > 1 ? `${bombs(t)} ${side ? BOMW[t.k][1] : 'bommen'}` : t.n; /* upright the chip is short of room: the picture says which bomb it is */
  function sizer() {
    const list = REACH(), box = el('div', 'maat', list.map((q, i) => el('i', '', el('s')))); box.tabIndex = 0; box.setAttribute('role', 'slider'); lab(box, 'Hoe groot de kring is'); box.setAttribute('aria-valuemin', 0); box.setAttribute('aria-valuemax', list.length - 1); const show = () => { const n = reach(); [...box.children].forEach((d, i) => d.classList.toggle('aan', i === n)); box.setAttribute('aria-valuenow', n); box.setAttribute('aria-valuetext', list[n].n); }; box._show = show;
    const set = n => { if (n === reach()) return; sizeT = performance.now(); hintKey = ''; App.setReach(n); show(); const b = held.querySelector('.ht b'); if (b && App.tool) b.textContent = toolName(App.tool); }; let on = false; const at = e => { const r = box.getBoundingClientRect(); set(clamp(Math.floor((e.clientX - r.left) / r.width * list.length), 0, list.length - 1)); };
    box.addEventListener('pointerdown', e => { on = true; try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } snd('tap'); at(e); }); box.addEventListener('pointermove', e => { if (on) at(e); }); for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { on = false; }); box.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); set(clamp(reach() + d, 0, list.length - 1)); } }); show(); return box;
  }
  const groups = again => { const s = el('div', 'seg'); for (const n of [1, 5, 20]) s.append(lab(btn(count === n ? 'aan' : '', () => { count = n; store.set('groep', n); if (App.tool) App.setTool(Object.assign({}, App.tool, { count: n })); hintKey = ''; again(); refresh(true); }, '' + n), `Groepen van ${n}`)); return s; };
  /* what belongs to the chosen tool: group size for the living, reach for powers and land */
  const extras = again => { const t = App.tool, o = []; if (cat === 'leven' && (!t || t.cat !== 'hand') && !(t && t.k === 'draak')) o.push(groups(again)); if (cat === 'land' || (t && t.area)) o.push(sizer()); return o; };
  function ctl() { trayCtl.replaceChildren(...extras(ctl)); if (App.tool) trayCtl.append(btn('klaar', () => { leaveTool(); setCat('kijken'); }, 'Klaar')); }
  /* the chip appears because a finger landed on the map; that same touch must go on to the map, so the chip lets everything through until the finger lifts */
  let viaTouch = 0; const untilUp = e => { e.classList.add('vers'); const off = () => { e.classList.remove('vers'); for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, off, true); }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, off, true); setTimeout(off, 1500); };
  function chipTool() { const t = App.tool, show = !!t && folded; if (show && held.hidden && viaTouch) untilUp(held); held.hidden = !show; held.replaceChildren(); place(); if (!show) return; const d = zoek(t); held.append(lab(btn('ht', () => fold(false), icon(d ? d.ic : 'mand', 30), el('b', '', toolName(t))), `${t.n}, toon al het gereedschap`), ...extras(chipTool), lab(btn('x', () => { leaveTool(); setCat('kijken'); }, icon('sluit', 20)), `Leg ${t.n.toLowerCase()} weg`)); if (BOMW[t.k]) { const b = held.querySelector('.ht b'), n = b.textContent; b.textContent = side || t.k === 'bommen' ? `${byReach(99, BOMBN[t.k])} ${BOMW[t.k][1]}` : t.n; b.style.minWidth = Math.ceil(b.getBoundingClientRect().width) + 'px'; b.textContent = n; } }   /* the name keeps one width: the dots stay where they are while the thumb slides over them */
  let sizeT = -1e9, hintKey = ''; function hintText() {
    const t = App.tool, D = TOOLS[cat]; if (!D) return ''; const nb = bombs(t); if (nb) return nb === 1 ? `Eén ${BOMW[t.k][0]}. Een grotere kring geeft er meer.` : `${nb} ${BOMW[t.k][1]} tegelijk. ${BOMW[t.k][2]}`; if ((cat === 'land' || (t && t.area)) && performance.now() - sizeT < 1600) { return ['Eén plek of één persoon.', 'Een kleine kring.', 'Een middelgrote kring.', 'Een grote kring.', 'Een reusachtige kring.'][reach()]; }
    if (!t) return sub ? sub.vraag : D.vraag; if (t.cat === 'volken' && App.pick) { const r = S && S.rById.get(App.pick), n = r ? short(r.name) : ''; if (n) return { oorlog: `${n} tegen …? Tik op het andere rijk.`, vrede: `Vrede tussen ${n} en …? Tik op het andere rijk.`, verbond: `Verbond tussen ${n} en …? Tik op het andere rijk.`, twist: `Ruzie tussen ${n} en …? Tik op het andere rijk.` }[t.k] || n; }
    const d = zoek(t); if (!d) return D.vraag; if (d.t) return d.t; if (d.cat === 'dier') return `Tik voor ${Kit.plural(count, d.one, d.many)}. ${count === 1 ? 'Voelt' : 'Voelen'} zich thuis ${homeOf(d.k)}.`; return `Tik op het land voor ${Kit.plural(count, d.one, d.many)}.`;
  }
  /* bare ground gets a small line instead of a card; a tap on it opens the card */
  function groundLine(sel) { const v = Cards.view(sel); if (!v || !v.line) return; clearTimeout(groundT); const [ic, a, b] = v.line(); ground.replaceChildren(btn('ht', () => { ground.hidden = true; App.select(sel); }, icon(ic, 30), el('span', '', el('b', '', a), el('small', '', b)))); ground.hidden = false; place(); groundT = setTimeout(() => { ground.hidden = true; place(); }, 3400); }

  /* ------------------------------------------------ what the colours on the map mean */
  function legendTap(sel) { if (App.picks && sel.k === 'realm' && UI.pickSide) { UI.pickSide(sel.id); return; } const t = App.tool; if (t && t.cat === 'volken' && t.k !== 'profeet' && sel.k === 'realm') { const r = S.rById.get(sel.id), c = r && S.tById.get(r.cap); if (c) App.use(View.sx(c.x + 0.5), View.ly ? View.ly(c.x + 0.5, c.y + 0.5) : View.sy(c.y + 0.5)); refresh(true); } else App.select(sel); }
  let legKey = ''; function drawLegend() {
    const m = App.mode || ''; let list = [], key = m; if (m === 'rijk') { list = S.realms.slice().sort((a, b) => realmPop(b) - realmPop(a)).map(r => [realmShield(r, 16), short(r.name), { k: 'realm', id: r.id }]); key += S.realms.map(r => r.id + r.name).join(); } else if (m === 'geloof') { list = S.faiths.slice().sort((a, b) => b.n - a.n).map(f => [faithBadge(f, 20), f.name, { k: 'faith', id: f.id }]); key += S.faiths.map(f => f.id + f.name).join(); } else if (m === 'volk') { const c = [0, 0, 0, 0, 0]; for (const t of S.towns) c[t.race] += t.people.length; list = c.map((n, i) => [n, i]).filter(q => q[0]).sort((a, b) => b[0] - a[0]).map(([, i]) => { const d = el('i', 'stip'); d.style.background = race(i); return [d, RACES[i].many, null]; }); key += list.map(q => q[1]).join(); }
    if (key === legKey) return; legKey = key; legend.replaceChildren(); legend.hidden = !m; layB.classList.toggle('aan', !!m || !layP.hidden); if (!m) return; if (!list.length) legend.append(el('span', 'lg', m === 'geloof' ? 'Nog niemand gelooft in iets.' : 'Er zijn nog geen dorpen.')); for (const [i, n, sel] of list) legend.append(sel ? btn('lg', () => legendTap(sel), i, n) : el('span', 'lg', i, n));
  }

  /* ------------------------------------------------ keeping up with the world, about four times a second */
  const last = {}; const put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
  function refresh(force) {
    if (!ready) return; if (measure() !== size) layout(); else if (scrollX || scrollY) steady(); if (!S || begin) return; if (force) skyKey = '';
    const lt = longTime(), ak = App.age ? App.age().k : 'gewoon', metT = !!(App.agesLive || lt); put('jaar', lt ? `Jaar ${fmt(yearNow())}` : `${SEASON_NAMES[seasonNow()]}, jaar ${fmt(yearNow())}`, v => { clockB.querySelector('b').textContent = v; });
    put('tijdb', metT + ak, () => { tijdB.hidden = !metT; ui.classList.toggle('mettijd', metT); if (metT) { const a = App.age(); tijdB.firstChild.replaceWith(icon('t_' + ak, 30)); tijdB.querySelector('b').textContent = a.n.replace(/^De /, ''); lab(tijdB, `${ak === 'gewoon' ? 'Het zijn nu gewone jaren' : 'Het is nu ' + a.kort}. Kies een andere tijd.`); } liefK = ''; }); put('uur', clockLine(), v => { clockB.querySelector('small').textContent = v; }); drawSky(); put('pop', fmt(S.people.length + S.animals.length), v => { popB.querySelector('b').textContent = v; });
    put('tijd', App.paused + '/' + App.speed, () => { stopB.classList.toggle('aan', App.paused); stopB.replaceChildren(icon(App.paused ? 'speel' : 'pauze', 30, App.paused ? 'wit' : 'blauw')); lab(stopB, App.paused ? 'Tijd laten lopen' : 'Tijd stilzetten'); ui.classList.toggle('pauze', App.paused); stopT.hidden = !App.paused; for (const v of App.SPEEDS) { stripB[v].classList.toggle('aan', !App.paused && v === App.speed); stripB[v].classList.toggle('straks', App.paused && v === App.speed); stripB[v].classList.toggle('vnu', v === App.speed); stripB[v].setAttribute('aria-pressed', v === App.speed); } });
    put('kring', reach(), () => { for (const m of ui.querySelectorAll('.maat')) if (m._show) m._show(); const b = held.querySelector('.ht b'); if (b && App.tool) b.textContent = toolName(App.tool); hintKey = ''; });   /* the size can also be set from elsewhere, for example after an audience */
    const t = App.tool; if (!t && before !== null && last.tool !== '-') layerBack(); put('tool', t ? t.cat + t.k : '-', () => { ui.classList.toggle('vast', !!t); for (const q of tray.lastChild.children) if (q._t && q._t.cat !== 'tijd') q.classList.toggle('aan', !!t && q._t.k === t.k && q._t.cat === t.cat); if (TOOLS[cat]) ctl(); }); put('hand', (t && folded ? t.cat + t.k + count + side : '-'), chipTool); const ov = !!(Sheet.view && Sheet.view.key === 'overzicht'); put('cat', cat + ov, () => { for (const k in barB) { const on = k === 'overzicht' ? ov : k === cat && !(ov && k === 'kijken'); barB[k].classList.toggle('aan', on); barB[k].setAttribute('aria-pressed', on); } });
    /* what had to wait for another text */
    if (queue.length && toastE.hidden && !shown.length && !(side && news.querySelector('.lfn'))) { const e = queue.shift(); recent.delete(e.text); if (performance.now() - (e._q || 0) < 14000) log(e); } if (!App.demo) guide();
    put('krapk', [size, side && Sheet.state !== 'dicht', clockB.textContent.length, popB.textContent.length, metT + ak].join(), () => { ui.classList.remove('krap'); if (!side || Sheet.state === 'dicht') return; const w = e => Math.max(...[...e.querySelectorAll('.ct *')].map(q => q.scrollWidth)); ui.classList.toggle('krap', w(clockB) + 78 + (metT ? w(tijdB) + 72 : 0) + w(popB) + 46 + 44 + 14 > top.clientWidth); });
    const h = hintText(); if (h !== hintKey) { hintKey = h; trayHint.textContent = h; trayHint.classList.toggle('doe', !!App.tool); if (!tray.hidden && tray.offsetHeight !== trayH) { trayH = tray.offsetHeight; place(); } }
    put('tijdk', App.age ? App.age().k : '', () => { if (cat === 'hemel' && !sub && !tray.hidden) fill(tray.lastChild.scrollLeft); }); favs(); drawLegend(); const fo = App.followId ? App.followKind === 'animal' ? S.animals.find(q => q.id === App.followId) : S.pById.get(App.followId) : null, own = fo && App.sel && App.sel.id === App.followId; put('volg', fo && !own ? App.followId : 0, id => { chip.hidden = !id; place(); chip.replaceChildren(); if (id) chip.append(btn('', () => App.select({ k: App.followKind, id }), icon('volg', 20), el('span', '', 'Je volgt ', el('b', '', fo.name || SPEC[fo.k].n))), lab(btn('x', () => { App.follow(0); refresh(true); }, icon('sluit', 20)), 'Stop met volgen')); }); Sheet.run(force);
  }

  /* ------------------------------------------------ favourites: faces with a ring that shows how they feel */
  let pleaN = -1, liefK = '', liefM = []; function favs() {
    const a = (S.favs || []).filter(f => !f.died && S.pById.has(f.id)), shut = !!store.get('liefdicht', 0), room = side ? 4 : clamp(Math.floor((View.h - safe.t - cov.bottom - (tijdB.hidden ? 250 : 302)) / 46), 1, 6), k = [shut, room, App.followId, ...a.map(f => f.id + S.pById.get(f.id).job)].join(); const np = App.pleas ? App.pleas().length : 0; if (np !== pleaN) { pleaN = np; pleaB.hidden = !np; pleaB.querySelector('small').textContent = np > 1 ? '' + np : ''; lab(pleaB, np === 1 ? 'Er is een gebed voor je' : `Er zijn ${np} gebeden voor je`); } liefB.hidden = !a.length; lief.hidden = !a.length && !np; ui.classList.toggle('metlief', !!a.length && !shut); ui.classList.toggle('metrij', !lief.hidden);
    if (k !== liefK) { liefK = k; liefB.replaceChildren(icon('ster', 20, 'oranje'), shut ? el('small', '', '' + a.length) : ''); liefM = []; liefL.replaceChildren(); if (!shut && a.length) { for (const f of a.slice(0, room)) { const p = S.pById.get(f.id), b = lab(btn('gez' + (App.followId === f.id ? ' aan' : ''), () => { const q = S.pById.get(f.id); if (!q) return; if (App.followId === f.id) { App.select({ k: 'person', id: f.id }); return; } if (Sheet.state !== 'dicht') Sheet.close(); App.follow(f.id); App.flyTo(q.x - 0.5, q.y - 0.5, Math.max(View.s, 26)); refresh(true); }, Cards.face(p, 30, 37, 'face kl')), `${p.name} volgen`); liefM.push([p, b]); liefL.append(b); } liefL.append(lab(btn('gez alle', () => UI.favs(), a.length > room ? el('span', '', '+' + (a.length - room)) : icon('menu', 20)), 'Alle lievelingen')); } }
    put('lw', lief.hidden ? 0 : lief.offsetWidth, v => ui.style.setProperty('--lw', v + 'px'));
    for (const [p, b] of liefM) { const m = p.sick || p.hp < p.mhp * 0.5 ? 'erg' : p.mood < 35 ? 'droef' : p.mood > 60 ? 'blij' : ''; if (b._m !== m) { b._m = m; b.classList.remove('erg', 'droef', 'blij'); if (m) b.classList.add(m); } }
  }

  /* ------------------------------------------------ news */
  /* something happened to a favourite: always a small tile, whatever else is going on */
  let favT = 0; function favNews(f, text) {
    if (!ready || begin || bare || App.busy || App.filming || !text) return; clearTimeout(favT); const old = news.querySelector('.lfn'); if (old) old.remove(); if (side) for (const q of shown.slice()) drop(q, true);       /* lying down there is room for one message: news about a favourite goes first */ const n = btn('tile nw lfn', () => { n.remove(); const p = S.pById.get(f.id); if (p) { App.follow(0); App.select({ k: 'person', id: f.id }); App.flyTo(p.x - 0.5, p.y - 0.5, Math.max(View.s, 24)); } else if (S.past && S.past[f.id]) App.select({ k: 'person', id: f.id }); else UI.favs(); }, icon('ster', 20, 'oranje'), el('span', '', `${f.n.split(' ')[0]} ${text.charAt(0).toLowerCase() + text.slice(1)}`)); n.classList.add('vers'); setTimeout(() => n.classList.remove('vers'), 500); news.append(n); favT = setTimeout(() => { n.classList.add('uit'); setTimeout(() => n.remove(), 200); }, 4600);
  }
  const shown = [], queue = [], recent = new Map(); let nieuwsT = 0; function log(e) {
    const work = working() || (tray && !tray.hidden), open = ready && ui.classList.contains('open'); if (!ready || begin || App.busy || App.filming || e.imp < 2 || (e.imp < 3 && (App.speed >= 30 || open || work)) || ui.classList.contains('vol') || bare) return; const now = performance.now(); if (now - (recent.get(e.text) || -1e9) < 9000) return; recent.set(e.text, now); if (recent.size > 60) recent.delete(recent.keys().next().value);
    if ((!toastE.hidden && e.imp < 5) || (side && news.querySelector('.lfn'))) { if (!queue.length || queue[0].imp <= e.imp) { queue.length = 0; e._q = now; queue.push(e); } return; } const big = e.imp >= 3 && !work && !App.tool && !(side && open), rival = shown.find(n => n.big === big || work || open); if (rival) { if (!big && !work) return; if (now - rival.t < 1600) { queue.length = 0; e._q = now; queue.push(e); return; } queue.length = 0; drop(rival, true); } showNews(e, big);
  }
  function showNews(e, big) {
    const n = { e, big, t: performance.now() }, dot = e.text.indexOf('. '), text = !big && dot > 0 ? e.text.slice(0, dot + 1) : e.text; n.el = btn('tile nw' + (big ? ' groot hoek' : ''), () => { drop(n); UI.goLog(e); }, icon(hasIcon(e.k) ? e.k : 'boekrol', big ? 40 : 20), el('span', '', text)); n.el.classList.add('in1', 'vers'); setTimeout(() => n.el.classList.remove('vers'), 500); textT = performance.now(); if (big) news.prepend(n.el); else news.append(n.el); shown.push(n); void n.el.offsetWidth; n.el.classList.remove('in1'); n.to = setTimeout(() => drop(n), big ? 4200 : 3600); if (big && n.t - nieuwsT > 3000) { nieuwsT = n.t; snd('news'); }
  }
  function drop(n, quiet) { const i = shown.indexOf(n); if (i < 0) return; shown.splice(i, 1); clearTimeout(n.to); n.el.classList.add('uit'); if (quiet) { n.el.remove(); return; } setTimeout(() => { n.el.remove(); if (queue.length) { const e = queue.shift(); recent.delete(e.text); log(e); } }, 180); }
  const clearNews = () => { queue.length = 0; for (const n of shown.slice()) { clearTimeout(n.to); n.el.remove(); } shown.length = 0; };
  function toast(t, ms = 2600, ic) { if (!ready || !t || App.filming) return; textT = performance.now() + ms; toastE.replaceChildren(...(ic ? [icon(ic, 30)] : []), el('span', '', t)); toastE.hidden = false; toastE.classList.remove('uit'); clearTimeout(toastT); toastT = setTimeout(() => { toastE.classList.add('uit'); toastT = setTimeout(() => { toastE.hidden = true; }, 200); }, ms); }

  /* ------------------------------------------------ for the rest of the game */
  return {
    init, layout, place, refresh, log, toast, race, clearNews, safe: () => safe, covered: () => begin || !ready || App.filming ? NONE : cov, film, isSide: () => side, hush() { toastE.hidden = true; }, homeOf, favNews, clean,
    /* a new prayer: the folded hands pulse softly, nothing covers the map */
    pleaNew() { if (!ready || begin) return; refresh(true); pleaB.classList.remove('klopt'); void pleaB.offsetWidth; pleaB.classList.add('klopt', 'vers'); setTimeout(() => pleaB.classList.remove('vers'), 500); once('bede', 'bede', 'Iemand bidt tot jou. Tik op de gevouwen handen om te antwoorden.', 400); }, get bare() { return bare; },
    /* open a card. A tap on the map beside an open sheet closes it; on bare ground a small line appears */
    show(sel) {
      if (!ready || begin) return; const map = !!App.fromMap, open = Sheet.state !== 'dicht', none = () => { App.sel = null; if (Sheet.state !== 'dicht') { snd('close'); Sheet.close(); } refresh(true); }; if (map) { ground.hidden = true; if (open && (sel.k === 'tile' || !Sheet.view.sel)) { none(); return; } if (sel.k === 'tile') { App.sel = null; groundLine(sel); refresh(true); return; } }
      const v = Cards.view(sel); if (!v) { none(); return; } togglePop(false); if (!App.tool && !tray.hidden) setCat('kijken'); Sheet.open(v); refresh(true); if (sel.k === 'person') learn('wie'); if (sel.k === 'person' && !(S.favs || []).length && S.pById.has(sel.id)) once('ster', 'ster', 'Tik op de ster en je houdt deze persoon in de gaten.', 900);
    },
    hide() { if (!ready) return; Sheet.close(); refresh(true); },
    /* a small offer just above the bottom row: one line to tap, gone again after a while */
    offer(ic, a, b, fn, ms = 9000) { if (!ready || begin) return; clearTimeout(groundT); ground.replaceChildren(btn('ht', () => { ground.hidden = true; place(); fn(); }, icon(ic, 30), el('span', '', el('b', '', a), el('small', '', b)))); ground.hidden = false; place(); groundT = setTimeout(() => { ground.hidden = true; place(); }, ms); },
    /* what is open now, and a tap on the map beside it: the card closes. True when something closed */
    get view() { return ready && Sheet.state !== 'dicht' ? Sheet.view : null; },
    beside() { if (!ready || begin || Sheet.state === 'dicht') return false; App.follow(0); App.sel = null; snd('close'); Sheet.close(); refresh(true); return true; },
    /* the start screen hides everything that belongs to a running game */
    begin(on) { begin = on; ui.classList.toggle('begin', on); document.body.classList.toggle('inbegin', on); if (on) { ui.classList.remove('pauze'); stopT.hidden = true; clearNews(); togglePop(false); Sheet.close(); App.tool = null; cat = 'kijken'; tray.hidden = true; folded = false; trayH = 0; before = null; } else { skyKey = legKey = hintKey = ''; for (const k in last) delete last[k]; layout(); refresh(true); } }, get beginning() { return begin; },
    category(k) { leaveTool(); setCat(k); }, foldTool() { fold(true); }, tool(k) { for (const c in TOOLS) for (const g of TOOLS[c].list) { const t = g.k === k ? g : g.list && g.list.find(q => q.k === k); if (!t) continue; if (cat !== c) setCat(c); if (g.list && t !== g && sub !== g) { sub = g; fill(); } pickTool(t); return true; } return false; },
    /* from a line in the chronicle to the place where it happened */
    goLog(e) { const w = Cards.warAt ? Cards.warAt(e) : null; if (w) { if (Sheet.state !== 'dicht') { App.sel = null; Sheet.close(); } if (Cards.openWar(w)) return; } const p = e.who && S.pById.get(e.who); if (Sheet.state !== 'dicht') { App.sel = null; Sheet.close(); } App.follow(0); if (e.x || e.y) App.flyTo(p ? p.x : e.x, p ? p.y : e.y, clamp(View.s, 12, 26)); if (p) App.select({ k: 'person', id: p.id }); else { toast(e.text, 3800, e.k); refresh(true); } },
  };
})();
