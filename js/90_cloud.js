'use strict';
/* Second copy of saved worlds outside this browser, so a world also survives another phone or cleared browser data.
   Works only when the page runs as a claude.ai artifact and the player may store data; everything else keeps working without it. */

const Cloud = {
  ready: false, db: null, base: '', last: 0, busy: false, PART: 190000,
  async init() { try { const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; this.db = db; this.base = 'data/users/' + id; this.ready = true; if (window.UI && UI.refresh) UI.refresh(true); } catch (e) { console.warn('geen online opslag', e); } },
  doc(id) { return this.db.doc(this.base + '/' + id); },
  /* two sets of parts take turns: a save that breaks off never damages the previous one */
  async save(meta, buf) {
    if (!this.ready || this.busy || typeof buf === 'string') return false; this.busy = true; try {
      const old = await this.doc('w_' + meta.slot).get(), prev = old.exists ? old.data() : null, set = prev ? 1 - (prev.set | 0) : 0, s = b64(new Uint8Array(buf)), n = Math.ceil(s.length / this.PART), rev = Date.now();
      for (let k = 0; k < n; k++) await this.doc(`p_${meta.slot}_${set}_${k}`).set({ d: s.slice(k * this.PART, (k + 1) * this.PART), rev });
      await this.doc('w_' + meta.slot).set(Object.assign({ kind: 'world', set, n, rev }, meta)); this.last = Date.now(); return true;
    } catch (e) { console.warn('online bewaren lukt niet', e && e.code); if (e && (e.code === 'revoked' || e.code === 'not_granted' || e.code === 'invalid_argument')) this.ready = false; return false; } finally { this.busy = false; }
  },
  async list() { if (!this.ready) return []; try { const q = await this.db.collection(this.base).where('kind', '==', 'world').get(); return q.docs.map(d => d.data()); } catch (e) { return []; } },
  async load(slot) { const m = (await this.doc('w_' + slot).get()).data(); if (!m) return null; let s = ''; for (let k = 0; k < m.n; k++) { const p = (await this.doc(`p_${slot}_${m.set}_${k}`).get()).data(); if (!p || p.rev !== m.rev) return null; s += p.d; } return unb64(s).buffer; },
  async del(slot) { if (!this.ready) return; try { const m = (await this.doc('w_' + slot).get()).data(); await this.doc('w_' + slot).delete(); for (const set of [0, 1]) for (let k = 0; k < (m ? m.n + 2 : 6); k++) await this.doc(`p_${slot}_${set}_${k}`).delete(); } catch (e) { /* stays behind, harmless */ } },
};
window.Cloud = Cloud;
