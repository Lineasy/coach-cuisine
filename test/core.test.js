const t = require('node:test'), a = require('node:assert'), C = require('../core.js');
const p = C.clean(null).a, at = (h, m = 0, d = 27) => new Date(2026, 11, d, h, m);
t('moments', () => { a.equal(C.phase(at(5), p), 'matin'); a.equal(C.phase(at(14), p), 'jour'); a.equal(C.phase(at(21), p), 'soir'); a.equal(C.phase(at(0, 30), p), 'soir'); a.equal(C.key(C.logicalDay(at(0, 30), p)), '2026-12-26'); });
t('coucher après minuit', () => { const n = C.clean({ a: { bed: 30, wake: 480 } }).a; a.equal(C.phase(at(23), n), 'soir'); a.equal(C.phase(at(1), n), 'soir'); a.equal(C.phase(at(8), n), 'matin'); a.equal(C.phase(at(16), n), 'jour'); });
t('sommeil et écarts', () => { a.equal(C.slept({ bed: 1320, wake: 300 }), 420); a.equal(C.gap(10, 1430), 20); a.equal(C.gap(1430, 10), -20); });
t('feu', () => {
  const f = (bed, form, hrv) => C.readiness({ bed, wake: 300, form, hrv }).color;
  a.equal(f(1320, 'bien', 'ok'), 'vert'); a.equal(f(1350, 'moyen', 'ok'), 'orange'); a.equal(f(1410, 'moyen'), 'rouge'); a.equal(f(1320, 'mal'), 'rouge'); a.equal(f(1320, 'bien', 'bas'), 'vert');
});
t('régularité', () => { const l = { '2026-12-27': { night: 1, bed: 1335, wake: 300 }, '2026-12-26': { night: 1, bed: 0, wake: 300 } }; const r = C.regularity(l, p, at(6)); a.equal(r.ok, 1); a.equal(r.known, 2); });
t('compte à rebours', () => { a.equal(C.daysTo('2027-05-08', at(6)), 132); a.equal(C.daysTo('', at(6)), null); });
t('réglages', () => { const c = C.clean({ a: { name: 'Zoé <b>', week: ['Muscu', 'x'] } }); a.deepEqual(C.decode(C.encode(c)), c); a.equal(c.a.week[1], ''); a.equal(C.decode('%%'), null); a.ok(!C.esc('<b>').includes('<')); });
