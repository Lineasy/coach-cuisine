/* Logique partagée : réglages, moments de la journée, feu du matin, régularité. */
(function (root) {
  const SESSIONS = ['Muscu', 'Muay Thai', 'Boxe', 'Course', 'Mobilité', 'Repos'];
  const DEFAULTS = {
    a: { name: 'Profil 1', wake: 300, bed: 1320, garmin: true, snack: '', raceName: 'Semi-marathon', raceDate: '2027-05-08', week: ['', '', '', '', '', '', ''] },
    b: { name: 'Profil 2', wake: 420, bed: 1350, garmin: false, snack: '', raceName: '', raceDate: '', week: ['', '', '', '', '', '', ''] }
  };
  const mod = m => ((m % 1440) + 1440) % 1440;
  const hm = m => { m = mod(m); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const parseHm = s => { const [h, m] = String(s).split(':').map(Number); return mod(h * 60 + (m || 0)); };
  const dur = m => { m = Math.abs(m); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  /* écart signé le plus court entre deux heures, en minutes */
  const gap = (x, y) => { const d = mod(x - y); return d > 720 ? d - 1440 : d; };
  const mins = d => d.getHours() * 60 + d.getMinutes();
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  /* La journée d'une personne commence 90 min avant son réveil : à 0 h 30, on est encore « hier ». */
  const logicalDay = (now, p) => addDays(now, mins(now) < Math.max(0, p.wake - 90) ? -1 : 0);
  function phase(now, p) {
    const since = mod(mins(now) - (p.wake - 90));
    const evening = mod(p.bed - 240 - (p.wake - 90));
    if (since < Math.min(450, evening)) return 'matin';
    return since >= evening ? 'soir' : 'jour';
  }
  const session = (p, day) => p.week[(day.getDay() + 6) % 7] || '';
  const slept = l => mod(l.wake - l.bed);

  /* Règle simple et lisible, PAS un score validé scientifiquement (voir README). */
  function readiness(l) {
    if (l.form === 'mal') return { color: 'rouge', why: ['malade ou douleur'], sick: true };
    let n = 0; const why = [], s = slept(l);
    if (s < 360) { n += 2; why.push('nuit de ' + dur(s)); }
    else if (s < 420) { n += 1; why.push('nuit de ' + dur(s)); }
    if (l.form === 'vide') { n += 2; why.push('tu te sens vidé'); }
    if (l.form === 'moyen') { n += 1; why.push('forme moyenne'); }
    if (l.hrv === 'bas') { n += 1; why.push('VFC basse'); }
    return { color: n >= 3 ? 'rouge' : n === 2 ? 'orange' : 'vert', why: why.length ? why : ['bonne nuit, bonne forme'] };
  }
  function advice(r, s) {
    if (r.sick) return 'Repos aujourd’hui. Si ça dure ou si c’est fort, vois un médecin.';
    if (s === 'Repos') return 'Jour de repos : marche et mobilité si tu en as envie.';
    if (r.color === 'vert') return s ? 'Séance comme prévu.' : 'Tu peux y aller. Touche pour choisir la séance.';
    if (r.color === 'rouge') return 'Remplace par 20 à 30 min faciles, ou repose-toi.';
    return { 'Muscu': 'Garde les charges, enlève une série par exercice.', 'Muay Thai': 'Technique oui, sparring non.', 'Boxe': 'Garde les rounds, baisse l’intensité.', 'Course': 'Footing facile, pas de fractionné.' }[s] || 'Fais plus court et plus facile.';
  }
  /* Nuits des 7 derniers jours : endormissement ET réveil à ± 30 min de l'objectif. */
  function regularity(logs, p, day) {
    const nights = [];
    for (let i = 6; i >= 0; i--) {
      const l = logs[key(addDays(day, -i))];
      nights.push(l && l.night ? Math.abs(gap(l.bed, p.bed)) <= 30 && Math.abs(gap(l.wake, p.wake)) <= 30 : null);
    }
    return { nights, ok: nights.filter(x => x === true).length, known: nights.filter(x => x !== null).length };
  }
  const daysTo = (iso, day) => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null;
    return Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(day.getFullYear(), day.getMonth(), day.getDate())) / 864e5);
  };
  function clean(c) {
    const out = {};
    for (const id of ['a', 'b']) {
      const d = DEFAULTS[id], s = (c && c[id]) || {}, t = (v, n) => String(v == null ? '' : v).slice(0, n);
      const time = (v, x) => Number.isFinite(v) ? mod(Math.round(v)) : x;
      out[id] = { name: t(s.name, 16).trim() || d.name, wake: time(s.wake, d.wake), bed: time(s.bed, d.bed), garmin: s.garmin == null ? d.garmin : !!s.garmin, snack: t(s.snack, 60), raceName: t(s.raceName == null ? d.raceName : s.raceName, 24), raceDate: t(s.raceDate == null ? d.raceDate : s.raceDate, 10), week: d.week.map((_, i) => SESSIONS.includes((s.week || [])[i]) ? s.week[i] : '') };
    }
    return out;
  }
  const encode = c => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = s => { try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const api = { SESSIONS, DEFAULTS, mod, hm, parseHm, dur, gap, mins, key, addDays, logicalDay, phase, session, slept, readiness, advice, regularity, daysTo, clean, encode, decode, esc };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
