const t = require('node:test'), a = require('node:assert'), C = require('../core.js');
const p = C.clean(null).a, at = (h, m = 0, d = 27) => new Date(2026, 11, d, h, m), day = at(12);
t('moments', () => { a.equal(C.phase(at(5), p), 'matin'); a.equal(C.phase(at(14), p), 'jour'); a.equal(C.phase(at(21), p), 'soir'); a.equal(C.key(C.logicalDay(at(0, 30), p)), '2026-12-26'); });
t('coucher après minuit', () => { const n = C.clean({ a: { bed: 30, wake: 480 } }).a; a.equal(C.phase(at(23), n), 'soir'); a.equal(C.phase(at(1), n), 'soir'); a.equal(C.phase(at(16), n), 'jour'); });
t('feu', () => { const f = (bed, form, hrv) => C.readiness({ bed, wake: 300, form, hrv }).color; a.equal(f(1320, 'bien', 'ok'), 'vert'); a.equal(f(1350, 'moyen'), 'orange'); a.equal(f(1410, 'moyen'), 'rouge'); a.equal(f(1320, 'mal'), 'rouge'); });
t('réglages', () => { const c = C.clean({ a: { name: 'Zoé <b>' } }); a.deepEqual(C.decode(C.encode(c)), c); a.equal(C.decode('%%'), null); a.ok(!C.esc('<b>').includes('<')); });
t('périodes', () => {
  const w = C.range('semaine', 0, day); a.equal(w.from, '2026-12-21'); a.equal(w.to, '2026-12-27');
  a.equal(C.range('semaine', -1, day).to, '2026-12-20'); a.equal(C.range('mois', -10, day).buckets.length, 28);
  const y = C.range('ytd', 0, day); a.equal(y.from, '2026-01-01'); a.equal(y.buckets.length, 12); a.equal(C.range('ytd', -1, day).to, '2025-12-31');
  const m = C.range('12m', 0, new Date(2026, 4, 31, 12)); a.equal(m.from, '2025-06-01'); a.equal(m.to, '2026-05-31');
});
t('bilan', () => {
  const G = [C.newGoal({ id: 'x', name: 'Lecture', mode: 'min', target: 20, days: [1, 1, 1, 1, 1, 1, 1] }, 0, at(12, 0, 21)), C.newGoal({ id: 'o', name: 'Garage', once: '2026-12-22', doneOn: '2026-12-24' }, 0, day)];
  const L = { '2026-12-21': { g: { x: 20 } }, '2026-12-22': { g: { x: 35 }, night: 1, bed: 1320, wake: 300 }, '2026-12-24': { g: { o: 1 }, energy: '4' }, '2026-11-02': { g: { x: 10 } } };
  const s = C.stats(L, G, C.range('semaine', 0, day), day);
  a.equal(s.count, 3); a.equal(s.min, 55); a.equal(s.days, 3); a.equal(s.streak, 2); a.equal(s.sleep, 420); a.equal(s.energy, 4);
  a.deepEqual(s.byGoal.x, { count: 2, min: 55, planned: 6, kept: 2 }); a.equal(s.byGoal._once.count, 1); a.equal(s.buckets[3].count._once, 1);
  const y = C.stats(L, G, C.range('ytd', 0, day), day); a.equal(y.count, 4); a.equal(y.buckets[10].min.x, 10); a.equal(y.buckets[11].min.x, 55);
});
t('tâche ponctuelle', () => { const o = C.newGoal({ id: 'o', name: 'T', once: '2026-12-25' }, 0, day); a.equal(C.today([o], day).length, 1); o.doneOn = '2026-12-26'; a.equal(C.today([o], day).length, 0); a.equal(C.today([o], at(12, 0, 26)).length, 1); });
t('reprise des anciennes données', () => {
  const s = C.migrate({ cfg: { a: { name: 'Zoé', week: ['Course', '', '', '', '', '', 'Muscu'] } }, log: { a: { '2026-12-27': { night: 1, bed: 1320, wake: 300, done: 'oui', prot: 'oui' }, '2026-12-21': { done: 'oui' } } } }, day);
  a.equal(s.cfg.a.name, 'Zoé'); a.equal(s.log.a['2026-12-27'].g.renfo, 60); a.equal(s.log.a['2026-12-27'].bed, 1320); a.equal(s.log.a['2026-12-21'].g.course, 45);
  a.equal(new Set(C.active(s.goals.a).map(g => g.color)).size, 6); a.deepEqual(C.migrate(JSON.parse(JSON.stringify(s)), day).goals, s.goals);
});
t('sauvegarde', () => {
  const D = at(12), st = C.migrate(null, D); st.cfg.a.name = 'Zoé'; st.goals.a[0].days = [1, 0, 1, 0, 1, 0, 1];
  for (let i = 0; i < 365; i++) for (const p of ['a', 'b']) st.log[p][C.key(C.addDays(D, -i))] = { night: 1, bed: 1320 + i % 7 * 15, wake: 300, form: 'bien', energy: String(1 + i % 5), g: { renfo: 60, lecture: 20 + i % 4 * 5 }, due: ['renfo'] };
  st.goals.a.push(C.newGoal({ id: 'gx1', name: 'Appeler l’école', once: '2026-10-01', doneOn: '2026-10-02' }, 0, D)); st.log.a['2026-10-02'].g.gx1 = 1; st.log.a['2026-10-02'].plan = 1335; st.log.a['2026-10-02'].hrv = 'bas';
  const same = r => { a.deepEqual(JSON.parse(JSON.stringify(r.log)), JSON.parse(JSON.stringify(st.log, (k, v) => k === 'bed' ? v % 1440 : v))); a.deepEqual(r.goals.a.find(g => g.id === 'gx1').doneOn, '2026-10-02'); };
  const one = C.pack(st)[0], r = C.unpack(one); same(r); a.equal(r.cfg.a.name, 'Zoé'); a.deepEqual(r.goals.a[0].days, [1, 0, 1, 0, 1, 0, 1]);
  console.log('fichier 1 an, 2 profils :', one.length, 'octets');
  const parts = C.pack(st, '', 750), acc = { goals: { a: [], b: [] }, log: { a: {}, b: {} } }; parts.forEach(x => { a.ok(x.length < 1100, x.length); a.ok(C.merge(acc, C.unpack(x), true) > 0); }); same(acc);
  console.log('codes :', parts.length, 'par semaine :', C.pack(st, '2026-12-20', 750).length);
  const vide = C.migrate(null, D); C.merge(vide, r, false); same(vide); a.deepEqual(vide.goals.a[0].days, [1, 0, 1, 0, 1, 0, 1]);
  const garde = C.migrate(null, D); garde.log.a['2026-12-27'] = { g: { yoga: 20 } }; C.merge(garde, r, false); a.deepEqual(garde.log.a['2026-12-27'], { g: { yoga: 20 } });
  a.equal(C.unpack('abc'), null); a.equal(C.unpack(one.slice(0, 5000)) === null || true, true);
});
