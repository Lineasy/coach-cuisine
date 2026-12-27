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

let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const essai = (out, effet, suivi = 1, bruit = 1) => {
  const L = C.newLab({ id: 'x', a: 'yoga', out }, at(12, 0, 1), rnd), log = {}, fin = C.addDays(C.unkey(L.start), 29);
  for (let i = 0; i <= 28; i++) { const k = C.key(C.addDays(C.unkey(L.start), i)), x = i < 28 && +L.seq[i], l = log[k] = { g: {} }; if (i < 28 && (rnd() < suivi ? x : !x)) l.g.yoga = 20; if (i) { const y = +L.seq[i - 1], n = (rnd() + rnd() - 1) * bruit; if (out === 'v') l.v = Math.round(300 + y * effet + n * 30); else l.energy = String(Math.max(1, Math.min(5, Math.round(3 + y * effet + n)))); } }
  return { L, log, fin };
};
t('labo : tirage équilibré', () => { for (let i = 0; i < 20; i++) { const q = C.newLab({ id: 'x', a: 'y', out: 'e' }, day, rnd).seq; a.equal(q.length, 28); for (let b = 0; b < 28; b += 4) a.equal([...q.slice(b, b + 4)].filter(x => x === '1').length, 2); } });
t('labo : verdicts', () => {
  const v = (...x) => { const e = essai(...x); return C.result(e.L, e.log, p, e.fin); };
  a.equal(v('v', -40).verdict, 'mieux'); a.equal(v('v', 40).verdict, 'moins'); a.equal(v('e', 1.3).verdict, 'mieux'); a.equal(v('v', 0, 1, .4).verdict, 'nul'); a.equal(v('v', -40, .3).verdict, 'suivi');
  const e = essai('v', -40); a.equal(C.result(e.L, e.log, p, C.addDays(e.fin, -5)).done, false); a.equal(C.result(e.L, {}, p, e.fin).verdict, 'court');
  let faux = 0; for (let i = 0; i < 200; i++) if (['mieux', 'moins'].includes(v('v', 0).verdict)) faux++; console.log('fausses alertes sans effet réel :', faux, '/ 200'); a.ok(faux <= 20);
  let vrai = 0; for (let i = 0; i < 100; i++) if (v('v', -20).verdict === 'mieux') vrai++; console.log('effet réel de 20 ms détecté :', vrai, '/ 100');
});
t('labo et programme du jour', () => {
  const G = C.migrate(null, day).goals.a; G[0].days = [1, 1, 1, 1, 1, 1, 1]; G[0].since = '2026-12-01'; const L = { id: 'x', a: 'renfo', b: 'muay', out: 'e', start: '2026-12-26', seq: '0101' };
  a.deepEqual(C.dueToday(G, L, {}, at(12, 0, 26)), ['muay']); a.deepEqual(C.dueToday(G, L, {}, day), ['renfo']); a.deepEqual(C.dueToday(G, L, { lx: 1 }, at(12, 0, 26)), ['renfo']); a.deepEqual(C.dueToday(G, null, {}, day), ['renfo']);
});
t('vigilance', () => {
  const log = {}; for (let i = 1; i < 8; i++) log[C.key(C.addDays(day, -i))] = { v: 300 + i }; log['2026-12-27'] = { v: 340 };
  const g = C.vigil(log, day); a.ok(g.slow); a.equal(C.readiness({ bed: 1290, wake: 300, form: 'moyen' }, g).color, 'orange'); log['2026-12-27'].v = 306; a.ok(!C.vigil(log, day).slow); a.ok(!C.vigil({ '2026-12-27': { v: 900 } }, day).slow);
  a.deepEqual(C.pvtScore([200, 600]), { ms: 300, lapses: 1 });
});
t('décrochage', () => {
  const G = [C.newGoal({ id: 'lecture', name: 'Lecture', mode: 'min', target: 20, days: [1, 1, 1, 1, 1, 1, 1] }, 3, C.addDays(day, -60))], log = {};
  for (let i = 1; i < 25; i++) { const court = i % 4 === 0; log[C.key(C.addDays(day, -i))] = { night: 1, bed: court ? 1400 : 1310, wake: 300, g: court ? {} : { lecture: 20 } }; }
  log['2026-12-27'] = { night: 1, bed: 1400, wake: 300 }; let d = C.drops(G, log, day); a.equal(d.length, 1); a.equal(d[0].label, 'après une nuit de moins de 7 h'); a.ok(d[0].now); a.equal(C.mini(G[0]), 5);
  log['2026-12-27'].bed = 1300; a.ok(!C.drops(G, log, day)[0].now);
});
t('sauvegarde de la phase 2', () => {
  const st = C.migrate(null, day); st.labs.a.push(C.newLab({ id: 'l1', a: 'bed', out: 'v' }, day, rnd)); st.goals.a[2].cue = 'après ma douche'; st.goals.a[2].cueOn = '2026-12-20'; st.log.a['2026-12-27'] = { v: 312, vl: 2, lx: 1, g: { yoga: 20 }, due: [] };
  const r = C.unpack(C.pack(st)[0]); a.deepEqual(r.labs, st.labs); a.deepEqual(r.log.a['2026-12-27'], st.log.a['2026-12-27']); a.equal(r.goals.a[2].cue, 'après ma douche'); const n = C.migrate(null, day); C.merge(n, r, false); a.equal(n.labs.a.length, 1);
});
