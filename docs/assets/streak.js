(function (root) {
  'use strict';
  var KEY = 'study-today-v1', SITES = { en: 'destination-v1', fr: 'francais-v1' }, SMALL = 5, SHORT_STATS = 3;
  var STATS_UNTIL = '2027-01-23'; // the exam is in the week of 18 to 23 January 2027
  var IELTS_UNTIL = '2027-03-20';
  var RULE = '2026-12-23'; // before this day any study counted as a won day
  var NAMES = { stats: 'Statistics', en: 'IELTS', enskill: 'IELTS kỹ năng', fr: 'Tiếng Pháp', frskill: 'Tiếng Pháp kỹ năng' };
  var PATH_END = { fr: '2027-01-15' }; // the school final in French A1 is on 16 January 2027; the levels marked pin belong to the last days before it. After it come the later chapters (d.ch) of the map
  var KINDS = { en: ['en', ['path']], enskill: ['en', ['reading', 'listening', 'writing', 'speaking', 'review']], frskill: ['fr', ['taxi', 'verbs', 'co', 'ce', 'pe', 'po', 'review']], fr: ['fr', ['sounds', 'path']] };
  var Store = root.Store, read = Store.get;
  function key(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function add(k, n) { var p = k.split('-'); return key(new Date(+p[0], p[1] - 1, +p[2] + n, 12)); }
  function today() { return key(new Date()); }
  function load() {
    var s = read(KEY); if (!s || typeof s.days !== 'object' || !s.days) s = { days: {} };
    ['notes', 'opened'].forEach(function (k) { s[k] = s[k] || []; }); ['did', 'short', 'right', 'heard', 'hist'].forEach(function (k) { s[k] = s[k] || {}; });
    if (s.day) { // data from the earlier version of this page
      if (s.day.done.length && !s.did[s.day.date]) s.did[s.day.date] = s.day.done.slice();
      s.day.own.forEach(function (o) { if (s.day.done.indexOf(o.id) < 0) s.notes.push(o); }); delete s.day;
    }
    return s;
  }
  function save(s) { return Store.set(KEY, s); }
  function site(id, live) { return (live && live[id]) || read(SITES[id]); }
  function amount(st, t) { var d = st && st.days && st.days[t]; return d ? d.n + (d.w || 0) : 0; }

  function plan(t, short) {
    var ids = t <= STATS_UNTIL ? ['stats', 'en', 'fr'] : t <= IELTS_UNTIL ? ['en', 'enskill', 'fr'] : ['fr', 'frskill'];
    return short ? ids.filter(function (x) { return !/skill/.test(x); }) : ids;
  }
  function level(id, st, t) {
    var all = (root.PATHS || {})[id], p = (st && st.path) || {}, done = p.done || {}, end = PATH_END[id], rest = 0; if (!all || end && t === add(end, 1)) return null;
    if (end) {
      var late = t > end, ch = all[0].ch, next = all.find(function (d) { return d.ch !== ch && !done[d.id]; }); if (late) { if (!next) return null; ch = next.ch; }
      all = all.filter(function (d) { return d.ch === ch; });
      if (late) { var days = Object.keys(done).map(function (k) { return done[k].day; }); rest = days.indexOf(add(t, -1)) >= 0 && days.indexOf(t) < 0 ? 1 : 0; }
    }
    var x = all.find(function (d) { return !done[d.id]; });
    if (end && !late) { var pins = all.filter(function (d) { return d.pin; }), left = Math.round((new Date(end + 'T12:00') - new Date(t + 'T12:00')) / 864e5) + 1, y = pins[pins.length - left]; if (y && !done[y.id]) x = y; }
    return x ? { d: x, no: all.indexOf(x) + 1, of: all.length, rest: rest, at: p.at && p.at.id === x.id ? p.at : null } : null;
  }
  function book(live, fresh) { // fresh: work out past days again instead of reading hist
    var s = load(), now = today(), st = { en: site('en', live), fr: site('fr', live) }, kinds = {};
    ['en', 'fr'].forEach(function (id) { ((st[id] && st[id].log) || []).forEach(function (l) { if (!l.partial) kinds[id + l.kind + key(new Date(l.t))] = 1; }); });
    function need(id, t) { return id === 'stats' ? SHORT_STATS : s.short[t] ? SMALL : Math.min((st[id] && st[id].settings && st[id].settings.goal) || 20, 20); }
    function done(id, t) {
      if ((s.did[t] || []).indexOf(id) >= 0) return true;
      if (id === 'stats') return !!s.short[t] && (s.right[t] || 0) >= SHORT_STATS;
      var at = st[id] && st[id].path && st[id].path.at; // a level started today counts when it is finished, mistakes included
      if ((id === 'en' || id === 'fr') && (s.short[t] || !at || at.day !== t) && amount(st[id], t) >= need(id, t)) return true;
      var k = KINDS[id]; return !!k && k[1].some(function (x) { return kinds[k[0] + x + t]; });
    }
    function old(t) { return !fresh && t < now && s.hist[t]; }
    function studied(t) { return !!(old(t) || s.days[t] || (s.did[t] || []).length || amount(st.en, t) >= SMALL || amount(st.fr, t) >= SMALL); }
    function won(t) { var h = old(t); if (h) return !!h.w; return t < RULE ? studied(t) : plan(t, s.short[t]).every(function (id) { return done(id, t); }); }
    function parts(t) {
      var h = old(t); if (h) return h.p; var p = [5 * (s.right[t] || 0), amount(st.en, t), amount(st.fr, t), 10 * (s.heard[t] || []).length + (studied(t) && won(t) ? 20 : 0)];
      plan(t, s.short[t]).forEach(function (id) { if (done(id, t)) p[id === 'stats' ? 0 : /^en/.test(id) ? 1 : 2] += 10; }); return p;
    }
    function points(t) { return parts(t).reduce(function (a, b) { return a + b; }, 0); }
    var all = {}; [fresh ? {} : s.hist, s.days, s.did, st.en && st.en.days, st.fr && st.fr.days].forEach(function (o) { Object.keys(o || {}).forEach(function (t) { if (studied(t)) all[t] = 1; }); });
    return { s: s, st: st, need: need, done: done, won: won, points: points, parts: parts, days: all };
  }
  function streak(t, live, b) {
    b = b || book(live); var list = Object.keys(b.days).filter(function (d) { return d <= t; }).sort(), run = 0, best = 0, gap = 0, wins = {};
    if (list.length) for (var d = list[0]; d <= t; d = add(d, 1)) {
      if (b.won(d)) { run++; gap = 0; wins[d] = 1; best = Math.max(best, run); } else if (b.days[d]) gap = 0; else if (d < t && ++gap > 1) run = 0;
    }
    return { now: run, best: best, today: !!wins[t], last: list[list.length - 1] || null, days: b.days, wins: wins };
  }
  function board(live, b) { var t = today(); b = b || book(live); return plan(t, b.s.short[t]).map(function (id) { return { id: id, name: NAMES[id], done: b.done(id, t) }; }); }
  function week(b) { var t = today(), n = (new Date(t + 'T12:00').getDay() + 6) % 7, now = 0, last = 0, i; for (i = 0; i <= n; i++) now += b.points(add(t, -i)); for (i = 1; i <= 7; i++) last += b.points(add(t, -n - i)); return { now: now, last: last }; }

  function settle(all) {
    var b = book(null, true), s = b.s, t = today(), n = 0;
    Object.keys(b.days).forEach(function (d) {
      var o = s.hist[d]; if (d >= t || o && !all) return;
      var h = { w: b.won(d) ? 1 : 0, p: b.parts(d) }; if (o) h = { w: o.w || h.w, p: h.p.map(function (x, i) { return Math.max(x, o.p[i] || 0); }) };
      s.hist[d] = h; n++;
    });
    if (n) save(s); return n;
  }

  function touch() { var s = load(), t = today(); if (!s.days[t]) { s.days[t] = 1; save(s); } }
  function right() { var s = load(), t = today(); s.days[t] = 1; s.right[t] = (s.right[t] || 0) + 1; save(s); return s.right[t]; }
  function finish(id) { var s = load(), t = today(), d = s.did[t] = s.did[t] || []; s.days[t] = 1; if (d.indexOf(id) < 0) d.push(id); save(s); }
  function heard(id) { var s = load(), t = today(), h = s.heard[t] = s.heard[t] || [], k = h.indexOf(id); if (k < 0) { h.push(id); s.days[t] = 1; } else h.splice(k, 1); save(s); return k < 0; }
  root.Study = { level: level, heard: heard, load: load, save: save, today: today, add: add, site: site, amount: amount, plan: plan, book: book, board: board, week: week, streak: streak, settle: settle, touch: touch, right: right, finish: finish, STATS_UNTIL: STATS_UNTIL, SHORT_STATS: SHORT_STATS };
})(window);
