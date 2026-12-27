/* Logique partagée : réglages, objectifs, moments de la journée, feu du matin, bilans. */
(function (root) {
  /* Teintes des objectifs, vérifiées sur fond noir (contraste et daltonisme). L'ordre compte. */
  const COLORS = ['#00AFC4', '#F0386B', '#8F6BFF', '#C98500', '#4D8DFF', '#1FA866', '#D55BB0'], ONCE = '#8B96A3', MAX = 7;
  const PRESETS = [
    { id: 'renfo', name: 'Renforcement musculaire', mode: 'min', target: 60 }, { id: 'muay', name: 'Muay Thai', mode: 'min', target: 60 },
    { id: 'yoga', name: 'Yoga', mode: 'min', target: 20 }, { id: 'lecture', name: 'Lecture', mode: 'min', target: 20 },
    { id: 'course', name: 'Course', mode: 'min', target: 45 }, { id: 'prot', name: 'Protéines', mode: 'ok', target: 0 }
  ];
  const DEFAULTS = {
    a: { name: 'Profil 1', wake: 300, bed: 1320, garmin: true, raceName: 'Semi-marathon', raceDate: '2027-05-08', start: ['renfo', 'muay', 'yoga', 'lecture'] },
    b: { name: 'Profil 2', wake: 420, bed: 1350, garmin: false, raceName: '', raceDate: '', start: ['renfo', 'yoga', 'lecture'] }
  };
  const mod = m => ((m % 1440) + 1440) % 1440;
  const hm = m => { m = mod(m); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const parseHm = s => { const [h, m] = String(s).split(':').map(Number); return mod(h * 60 + (m || 0)); };
  const dur = m => { m = Math.abs(Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  const gap = (x, y) => { const d = mod(x - y); return d > 720 ? d - 1440 : d; };
  const mins = d => d.getHours() * 60 + d.getMinutes();
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const unkey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const dow = d => (d.getDay() + 6) % 7;
  /* La journée d'une personne commence 90 min avant son réveil : à 0 h 30, on est encore « hier ». */
  const logicalDay = (now, p) => addDays(now, mins(now) < Math.max(0, p.wake - 90) ? -1 : 0);
  function phase(now, p) {
    const since = mod(mins(now) - (p.wake - 90)), evening = mod(p.bed - 240 - (p.wake - 90));
    if (since < Math.min(450, evening)) return 'matin';
    return since >= evening ? 'soir' : 'jour';
  }
  const slept = l => mod(l.wake - l.bed);

  /* Règle simple et lisible, PAS un score validé scientifiquement (voir README). */
  function readiness(l) {
    if (l.form === 'mal') return { color: 'rouge', why: ['malade ou douleur'], tip: 'Repos. Si ça dure ou si c’est fort, vois un médecin.' };
    let n = 0; const why = [], s = slept(l);
    if (s < 420) { n += s < 360 ? 2 : 1; why.push('nuit de ' + dur(s)); }
    if (l.form === 'vide') { n += 2; why.push('tu te sens vidé'); }
    if (l.form === 'moyen') { n += 1; why.push('forme moyenne'); }
    if (l.hrv === 'bas') { n += 1; why.push('VFC basse'); }
    const color = n >= 3 ? 'rouge' : n === 2 ? 'orange' : 'vert';
    return { color, why: why.length ? why : ['bonne nuit, bonne forme'], tip: { vert: 'Sport comme prévu.', orange: 'Sport oui, mais plus court et plus facile.', rouge: 'Sport facile 20 à 30 min, ou repos.' }[color] };
  }
  const daysTo = (iso, day) => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null;
    return Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(day.getFullYear(), day.getMonth(), day.getDate())) / 864e5);
  };

  /* Objectif : { id, name, mode: 'min'|'ok', target, days: [lun..dim], color, since, off, once, doneOn } */
  const newGoal = (o, color, day) => Object.assign({ mode: 'ok', target: 0, days: [0, 0, 0, 0, 0, 0, 0], color, since: key(day), off: '' }, o);
  const starter = (id, day) => DEFAULTS[id].start.map(g => { const i = PRESETS.findIndex(p => p.id === g); return newGoal(Object.assign({}, PRESETS[i]), i, day); });
  const active = goals => goals.filter(g => !g.off && !g.once);
  const freeColor = (goals, wish) => { const used = active(goals).map(g => g.color); return wish >= 0 && !used.includes(wish) ? wish : COLORS.findIndex((_, i) => !used.includes(i)); };
  const scheduled = (g, d) => g.once ? g.once === key(d) : !!g.days[dow(d)] && key(d) >= g.since && (!g.off || key(d) < g.off);
  /* Ce qu'on affiche un jour donné : le prévu, le libre, et les tâches ponctuelles pas encore faites. */
  function today(goals, day) {
    const k = key(day);
    return goals.filter(g => g.once ? (g.doneOn ? g.doneOn === k : g.once <= k && !g.off) : !g.off)
      .sort((x, y) => rank(x, day) - rank(y, day));
  }
  const rank = (g, day) => scheduled(g, day) ? 0 : g.once ? 1 : 2;
  function progress(goals, l, day) {
    const list = today(goals, day), g = l.g || {}, done = list.filter(x => g[x.id]).length;
    const total = list.filter(x => g[x.id] || x.once || scheduled(x, day)).length;
    return { done, total };
  }

  const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], DAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  function range(kind, off, day) {
    const y = day.getFullYear(), m = day.getMonth(), D = (a, b, c) => new Date(a, b, c, 12), short = d => d.getDate() + ' ' + MONTHS[d.getMonth()];
    const span = (from, n, lab) => Array.from({ length: n }, (_, i) => { const d = addDays(from, i); return { from: key(d), to: key(d), label: lab(d, i), full: DAYS[dow(d)] + ' ' + short(d) }; });
    const months = (y0, m0, n) => Array.from({ length: n }, (_, i) => { const a = D(y0, m0 + i, 1); return { from: key(a), to: key(D(y0, m0 + i + 1, 0)), label: MONTHS[a.getMonth()], full: MONTHS[a.getMonth()] + ' ' + a.getFullYear() }; });
    let b, label;
    if (kind === 'semaine') { const s = addDays(day, -dow(day) + 7 * off); b = span(s, 7, d => DAYS[dow(d)]); label = short(s) + ' – ' + short(addDays(s, 6)); }
    else if (kind === 'mois') { const s = D(y, m + off, 1), n = D(y, m + off + 1, 0).getDate(); b = span(s, n, (d, i) => i % 5 === 0 ? String(i + 1) : ''); label = MONTHS[s.getMonth()] + ' ' + s.getFullYear(); }
    else if (kind === 'ytd') { b = months(y + off, 0, 12); label = off ? 'Année ' + (y + off) : 'Depuis le 1er janvier ' + y; }
    else { b = months(y, m - 11 + 12 * off, 12); label = b[0].full + ' – ' + b[11].full; }
    return { buckets: b, from: b[0].from, to: b[b.length - 1].to, label };
  }
  function stats(logs, goals, r, day) {
    const end = r.to < key(day) ? r.to : key(day), out = { count: 0, min: 0, planned: 0, kept: 0, days: 0, streak: 0, sleep: null, energy: null, byGoal: {}, buckets: r.buckets.map(b => ({ label: b.label, full: b.full, count: {}, min: {} })) };
    const byId = {}; goals.forEach(g => { byId[g.id] = g; });
    const row = id => out.byGoal[id] || (out.byGoal[id] = { count: 0, min: 0, planned: 0, kept: 0 });
    let i = 0, run = 0, sl = 0, sn = 0, en = 0, eN = 0;
    for (let d = unkey(r.from); key(d) <= end; d = addDays(d, 1)) {
      const k = key(d), l = logs[k] || {}, done = l.g || {}, due = l.due || goals.filter(g => scheduled(g, d)).map(g => g.id);
      while (k > r.buckets[i].to) i++;
      let any = false;
      for (const id of Object.keys(done)) if (done[id] && byId[id]) {
        const g = byId[id], rid = g.once ? '_once' : id, m = g.mode === 'min' ? done[id] : 0, B = out.buckets[i];
        any = true; out.count++; out.min += m; row(rid).count++; row(rid).min += m;
        B.count[rid] = (B.count[rid] || 0) + 1; B.min[rid] = (B.min[rid] || 0) + m;
      }
      for (const id of due) if (byId[id]) {
        const g = byId[id], rid = g.once ? '_once' : id, ok = !!done[id];
        if (k === key(day) && !ok) continue; /* aujourd'hui n'est pas encore raté */
        out.planned++; row(rid).planned++; if (ok) { out.kept++; row(rid).kept++; }
      }
      if (any) { out.days++; run++; } else if (k !== key(day)) run = 0;
      out.streak = Math.max(out.streak, run);
      if (l.night) { sl += slept(l); sn++; } if (l.energy) { en += +l.energy; eN++; }
    }
    if (sn) out.sleep = sl / sn; if (eN) out.energy = en / eN;
    return out;
  }

  function clean(c) {
    const out = {}, t = (v, n) => String(v == null ? '' : v).slice(0, n), time = (v, x) => Number.isFinite(v) ? mod(Math.round(v)) : x;
    for (const id of ['a', 'b']) {
      const d = DEFAULTS[id], s = (c && c[id]) || {};
      out[id] = { name: t(s.name, 16).trim() || d.name, wake: time(s.wake, d.wake), bed: time(s.bed, d.bed), garmin: s.garmin == null ? d.garmin : !!s.garmin, raceName: t(s.raceName == null ? d.raceName : s.raceName, 24), raceDate: t(s.raceDate == null ? d.raceDate : s.raceDate, 10) };
    }
    return out;
  }
  /* Ouvre l'ancien format (v1) sans perdre les nuits ni les séances déjà notées. */
  function migrate(s, day) {
    const st = { sent: s && s.sent, cfg: clean(s && s.cfg), goals: {}, log: { a: {}, b: {} } };
    const map = { 'Muscu': 'renfo', 'Muay Thai': 'muay', 'Course': 'course', 'Mobilité': 'yoga', 'Boxe': 'muay' };
    for (const id of ['a', 'b']) {
      const log = st.log[id] = ((s && s.log) || {})[id] || {};
      if (s && s.goals && Array.isArray(s.goals[id])) { st.goals[id] = s.goals[id]; continue; }
      const goals = st.goals[id] = starter(id, day), week = ((((s && s.cfg) || {})[id]) || {}).week || [];
      const need = g => { if (!goals.some(x => x.id === g)) goals.push(newGoal(Object.assign({}, PRESETS.find(p => p.id === g)), freeColor(goals), day)); };
      for (const k of Object.keys(log)) {
        const l = log[k], g = map[week[dow(unkey(k))]];
        if (l.done === 'oui' && g) { need(g); (l.g = l.g || {})[g] = PRESETS.find(p => p.id === g).target; }
        if (l.prot === 'oui') { need('prot'); (l.g = l.g || {}).prot = 1; }
        delete l.done; delete l.prot; delete l.prep;
      }
    }
    return st;
  }
  const encode = c => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = s => { try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const api = { COLORS, ONCE, MAX, PRESETS, DEFAULTS, DAYS, mod, hm, parseHm, dur, gap, mins, key, unkey, addDays, dow, logicalDay, phase, slept, readiness, daysTo, newGoal, starter, active, freeColor, scheduled, today, progress, range, stats, clean, migrate, encode, decode, esc };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
