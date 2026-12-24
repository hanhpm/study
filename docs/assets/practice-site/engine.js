(function (root) {
  'use strict';
  var C = root.COURSE || { id: 'en', levels: ['A2', 'B1', 'B2', 'C1', 'C2'], level: 'B2', exam: '2027-03-20' }, FR = C.id === 'fr';

  function norm(s) {
    if (FR) return String(s).toLowerCase().replace(/[‘’`´]/g, "'").replace(/œ/g, 'oe').replace(/[.,!?;:«»"“”()\u00a0\u202f-]+/g, ' ').replace(/\s*'\s*/g, "'").replace(/\s+/g, ' ').trim();
    return String(s).toLowerCase()
      .replace(/[‘’`´]/g, "'").replace(/[“”"]/g, '')
      .replace(/\bcan't\b|\bcan not\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\bshan't\b/g, 'shall not')
      .replace(/n't\b/g, ' not').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'re\b/g, ' are').replace(/\bi'm\b/g, 'i am')
      .replace(/is(e|ed|es|ing|ation|ations)\b/g, 'iz$1').replace(/([a-z]{3,})our/g, '$1or') // UK and US spelling
      .replace(/[.,!?;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function matches(input, accept) { var n = norm(input); return n !== '' && accept.some(function (a) { return norm(a) === n; }); }

  function bare(s) { return norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function judge(input, q) {
    if (matches(input, q.accept)) return { ok: true };
    var near = FR && bare(input) !== '' && q.accept.some(function (a) { return bare(a) === bare(input); });
    return { ok: near && q.key[0] === 'w' && !q.strict, note: near };
  }

  function dateKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(key, n) { var p = key.split('-'); return dateKey(new Date(+p[0], p[1] - 1, +p[2] + n, 12)); }

  function newState() { return { v: 1, settings: { goal: 20, level: C.level, exam: C.exam }, days: {}, log: [], srs: {}, units: {} }; }
  function validState(s) {
    return !!s && s.v === 1 && ['settings', 'days', 'srs', 'units'].every(function (k) { return s[k] && typeof s[k] === 'object'; }) && Array.isArray(s.log);
  }
  function countAnswer(state, today, ok) {
    var d = state.days[today] || (state.days[today] = { n: 0, ok: 0 });
    d.n++; if (ok) d.ok++;
    return reached(state, d);
  }
  function credit(state, today, k) {
    var d = state.days[today] || (state.days[today] = { n: 0, ok: 0 });
    d.w = (d.w || 0) + k;
    return reached(state, d);
  }
  function work(d) { return d ? d.n + (d.w || 0) : 0; }
  function reached(state, d) { var just = !d.done && work(d) >= state.settings.goal; if (just) d.done = 1; return just; }
  function streak(state, today) {
    if (root.Study) { var live = {}; live[C.id] = state; return root.Study.streak(today, live); }
    function done(k) { return !!(state.days[k] && state.days[k].done); }
    var k = done(today) ? today : addDays(today, -1), now = 0;
    while (done(k)) { now++; k = addDays(k, -1); }
    var best = 0, run = 0, prev = null;
    Object.keys(state.days).filter(done).sort().forEach(function (d) {
      run = prev && addDays(prev, 1) === d ? run + 1 : 1; prev = d; if (run > best) best = run;
    });
    return { now: now, best: best, today: done(today) };
  }

  var GAPS = [1, 1, 3, 7, 14, 30, 60, 120]; // days until the next review, by box
  function grade(state, key, ok, today) {
    var c = state.srs[key];
    if (!c) { state.srs[key] = c = { b: ok ? 1 : 0, due: addDays(today, 1), n: 1, miss: ok ? 0 : 1, last: today }; return c; }
    c.n++;
    if (!ok) { c.miss++; c.b = 0; c.due = addDays(today, 1); }
    else if (c.due <= today) { c.b = Math.min(c.b + 1, GAPS.length - 1); c.due = addDays(today, GAPS[c.b]); }
    c.last = today;
    return c;
  }
  function dueKeys(state, today) {
    return Object.keys(state.srs).filter(function (k) { return state.srs[k].due <= today; })
      .sort(function (a, b) { return state.srs[a].b - state.srs[b].b || (state.srs[a].due < state.srs[b].due ? -1 : 1); });
  }

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sample(a, n) { return shuffle(a).slice(0, n); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function library(raw) {
    var lib = { words: [], byKey: {}, byLevel: {}, byWord: {}, units: raw.GRAMMAR, unit: {}, topics: [], phrasals: [] };
    raw.VOCAB.forEach(function (r) {
      var w = { key: 'w:' + r[0] + '|' + r[1], word: r[0], pos: r[1], lv: r[2], ipa: r[3], vi: r[4], en: r[5], s: r[6], svi: r[7], sid: r[8], suser: r[9], form: r[10], topic: r[11], au: r[12] };
      w.short = w.vi.split(' | ')[0];
      w.cue = cueFor(w);
      w.parts = w.vi.toLowerCase().split(/\s*[|,;]\s*/).filter(Boolean);
      lib.words.push(w); lib.byKey[w.key] = w;
      (lib.byLevel[w.lv] = lib.byLevel[w.lv] || []).push(w);
      (lib.byWord[w.word] = lib.byWord[w.word] || []).push(w);
    });
    raw.GRAMMAR.forEach(function (u) { lib.unit[u.id] = u; });
    lib.topics = raw.TOPICS.map(function (t, i) {
      return FR ? { id: i, name: t[0], vi: t[1], lv: t[2], words: lib.words.filter(function (w) { return w.topic === i; }) } : { id: i, name: t[0], vi: t[1], book: t[2], words: t[3].split(' ').map(function (x) { return (lib.byWord[x] || [])[0]; }).filter(Boolean) };
    });
    lib.verbs = (raw.VERBS || []).map(verb); lib.verb = {}; lib.verbs.forEach(function (v) { lib.verb[v.inf] = v; });
    lib.phrasals = (raw.PHRASALS || []).map(function (p) { var o = { key: 'p:' + p[0], pv: p[0], lv: p[1], vi: p[2], s: p[3], a: p[4] }; lib.byKey[o.key] = o; return o; })
      .concat((raw.COLLOCATIONS || []).map(function (c) { var o = { key: 'p:' + c[0], pv: c[0], lv: 'IELTS', group: c[1], vi: c[2], s: c[3], a: c[4] }; lib.byKey[o.key] = o; return o; }));
    return lib;
  }

  var POS = FR ? { m: 'danh từ giống đực', f: 'danh từ giống cái', mf: 'danh từ, đực hoặc cái', mpl: 'danh từ đực, số nhiều', fpl: 'danh từ cái, số nhiều', v: 'động từ', a: 'tính từ', d: 'trạng từ', x: 'từ, cụm từ' } : { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ' };
  function blank(html) { return html.replace(/___/g, '<span class="gap"></span>'); }
  function hintFor(a) { return a.split(' ').map(function (w) { return w[0] + ' _'.repeat(Math.max(0, w.length - 1)); }).join('   ') + '  (' + a.replace(/ /g, '').length + ' chữ cái)'; }
  function choices(right, wrong) { var o = shuffle([right].concat(wrong)); return { options: o, answer: o.indexOf(right) }; }

  function similar(lib, w, n) {
    var pool = (lib.byLevel[w.lv] || []).filter(function (x) {
      return x.pos === w.pos && x.word !== w.word && x.short !== w.short && !x.parts.some(function (p) { return w.parts.indexOf(p) >= 0; });
    });
    var out = [], seen = {}, noun = /^(m|f|mf|mpl|fpl)$/; seen[w.short] = seen[w.word] = 1; pool = shuffle(pool);
    if (FR && noun.test(w.pos) && pool.length < 20) pool = pool.concat(shuffle(lib.byLevel[w.lv].filter(function (x) { return noun.test(x.pos) && x.pos !== w.pos && !x.parts.some(function (p) { return w.parts.indexOf(p) >= 0; }); })));
    pool.some(function (x) { if (!seen[x.short] && !seen[x.word]) { seen[x.short] = seen[x.word] = 1; out.push(x); } return out.length === n; });
    return out;
  }
  function cueFor(w) {
    var own = FR ? whole(w.word, 'iu') : new RegExp('\\b' + w.word + '\\b', 'i');
    return w.vi.split(' | ').concat(w.en || []).find(function (x) { return !own.test(x); }) || w.short.replace(whole(w.word, 'giu'), '…');
  }
  function whole(t, flags) { return new RegExp('(?<![\\p{L}\\p{N}_])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', flags); }
  function cloze(w) { return esc(w.s).replace(whole(FR ? esc(w.form) : w.word, FR ? 'iu' : 'giu'), '___'); }
  function wordWhy(w) {
    return '<b>' + esc(w.word) + '</b> <span class="muted">' + (w.ipa ? '/' + esc(w.ipa) + '/ ' : '') + POS[w.pos] + '</span>: ' + esc(w.vi.replace(/ \| /g, '; ')) +
      (w.s ? '<br><i>' + esc(w.s) + '</i>' + (w.svi ? ' <span class="muted">' + esc(w.svi) + '</span>' : '') : '');
  }
  function wordQ(lib, w, type) {
    if (FR) return frWordQ(lib, w, type);
    var q = { key: w.key, say: w.word, why: wordWhy(w) };
    if ((type === 'fill' || type === 'pick') && !w.s) type = type === 'fill' ? 'recall' : 'name';
    if (type === 'mean') {
      var c = choices(w.short, similar(lib, w, 3).map(function (x) { return x.short; }));
      return Object.assign(q, c, { kind: 'choice', label: 'Chọn nghĩa đúng', prompt: '<span class="big">' + esc(w.word) + '</span> <span class="muted">' + POS[w.pos] + '</span>', text: w.word + ' (nghĩa là gì?)' });
    }
    if (type === 'pick' || type === 'name') {
      var d = choices(w.word, similar(lib, w, 3).map(function (x) { return x.word; }));
      return Object.assign(q, d, { kind: 'choice', label: type === 'pick' ? 'Chọn từ điền vào câu' : 'Chọn từ đúng nghĩa',
        prompt: (type === 'pick' ? blank(cloze(w)) + '<br>' : '') + '<span class="cue">' + esc(w.cue) + '</span> <span class="muted">' + POS[w.pos] + '</span>', text: (type === 'pick' ? cloze(w) + ' ' : '') + '(' + w.cue + ')' });
    }
    if (type === 'listen') return Object.assign(q, { kind: 'listen', label: 'Nghe và viết lại từ', prompt: '', accept: [w.word], hint: w.cue, text: '(nghe) ' + w.cue });
    return Object.assign(q, { kind: 'type', label: type === 'fill' ? 'Điền từ vào câu' : 'Viết từ tiếng Anh',
      prompt: (type === 'fill' ? blank(cloze(w)) + '<br>' : '') + '<span class="cue">' + esc(w.cue) + '</span> <span class="muted">' + POS[w.pos] + '</span>',
      accept: [w.word], hint: hintFor(w.word), showHint: true, text: (type === 'fill' ? cloze(w) + ' ' : '') + '(' + w.cue + ')' });
  }
  function frWordQ(lib, w, type) {
    var q = { key: w.key, say: w.word, au: w.au, why: wordWhy(w) }, pos = ' <span class="muted">' + POS[w.pos] + '</span>', form = w.form.toLowerCase();
    if (type === 'gender' && w.pos !== 'm' && w.pos !== 'f') type = 'pick';
    if (type === 'gender') return Object.assign(q, { options: ['un', 'une'], answer: w.pos === 'm' ? 0 : 1, kind: 'choice', label: 'Giống đực hay giống cái?', prompt: '<span class="big">___ ' + esc(w.word) + '</span> <span class="muted">' + esc(w.short) + '</span>', text: '___ ' + w.word });
    if (type === 'mean') return Object.assign(q, choices(w.short, similar(lib, w, 3).map(function (x) { return x.short; })), { kind: 'choice', label: 'Chọn nghĩa đúng', prompt: '<span class="big">' + esc(w.word) + '</span>' + pos, text: w.word + ' (nghĩa là gì?)' });
    if (type === 'pick') {
      var seen = {}, wrong = []; seen[form] = 1;
      similar(lib, w, 12).forEach(function (x) { var f = x.form.toLowerCase(); if (!seen[f] && wrong.length < 3) { seen[f] = 1; wrong.push(f); } });
      return Object.assign(q, choices(form, wrong), { kind: 'choice', au: w.au + 's', say: w.s, label: 'Chọn từ điền vào câu', prompt: blank(cloze(w)) + '<br><span class="cue">' + esc(w.cue) + '</span>' + pos, text: cloze(w) + ' (' + w.cue + ')' });
    }
    if (type === 'listen') return Object.assign(q, { kind: 'listen', label: 'Nghe và viết lại từ', prompt: '', accept: withArticle(w), hint: w.cue, text: '(nghe) ' + w.cue });
    if (type === 'dict') return Object.assign(q, { kind: 'listen', strict: true, au: w.au + 's', say: w.s, label: 'Nghe và chép lại cả câu', prompt: '', accept: [w.s], hint: '', why: '<i>' + esc(w.s) + '</i> <span class="muted">' + esc(w.svi) + '</span>', text: '(chính tả) ' + w.svi });
    return Object.assign(q, { kind: 'type', au: w.au + 's', say: w.s, label: 'Điền từ vào câu, đúng dạng', prompt: blank(cloze(w)) + '<br><span class="cue">' + esc(w.cue) + '</span>' + pos, accept: form === w.word && w.pos.length < 4 ? withArticle(w) : [form], hint: hintFor(form), showHint: true, text: cloze(w) + ' (' + w.cue + ')' });
  }
  function withArticle(w) { return [w.word].concat(/^(m|f|mf|mpl|fpl)$/.test(w.pos) ? ['un ', 'une ', 'le ', 'la ', "l'", 'des ', 'les '].filter(function (a) { return w.pos === 'mf' || (w.pos === 'm' ? /^(un |le |l')/ : w.pos === 'f' ? /^(une |la |l')/ : /^(des |les )/).test(a); }).map(function (a) { return a + w.word; }) : []); }

  var END = { im: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], fu: ['ai', 'as', 'a', 'ons', 'ez', 'ont'] };
  var TENSES = [['pr', 'présent', 'hiện tại', 'A1'], ['pc', 'passé composé', 'quá khứ, việc đã xảy ra', 'A1'], ['ip', 'impératif', 'mệnh lệnh', 'A1'], ['im', 'imparfait', 'quá khứ, tả và thói quen', 'A2'], ['fu', 'futur simple', 'tương lai', 'A2'], ['co', 'conditionnel présent', 'lịch sự, giả định', 'A2'], ['su', 'subjonctif présent', 'sau que: ý muốn, cảm xúc', 'B1'], ['pp', 'plus-que-parfait', 'quá khứ trước quá khứ', 'B1']];
  function verb(r) {
    var inf = r[0], reg = r[3] === '-', st = inf.slice(0, -2), pr = reg ? ['e', 'es', 'e', 'ons', 'ez', 'ent'].map(function (e) { return st + e; }) : r[3].split(' ');
    var fut = r[6] || inf, sub = r[7] || st, nous = pr[3].replace(/ons$/, ''), v = { inf: inf, vi: r[1], lv: r[2], pp: r[4], aux: r[5], pr: pr };
    var soft = /[gc]er$/.test(inf) ? st : nous, base = inf === 'être' ? 'ét' : nous;
    v.im = END.im.map(function (e, i) { return (i === 3 || i === 4) && inf !== 'être' ? soft + e : base + e; });
    v.fu = END.fu.map(function (e) { return fut + e; }); v.co = END.im.map(function (e) { return fut + e; });
    if (sub.indexOf(' ') > 0) v.su = sub.split(' ');
    else { var a = sub.split('|'); v.su = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map(function (e, i) { return (i === 3 || i === 4 ? a[1] || a[0] : a[0]) + e; }); }
    v.ip = r[8] === '-' ? null : r[8] ? r[8].split(' ') : [/es$/.test(pr[1]) ? pr[1].slice(0, -1) : pr[1], pr[3], pr[4]];
    return v;
  }
  var AUX = { a: { pr: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], im: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'] }, e: { pr: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], im: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'] } };
  var WHO = ['je', 'tu', 'elle', 'nous', 'vous', 'ils'];
  function conj(v, t, i) {
    if (t === 'ip') return [v.ip[i]];
    if (t === 'pc' || t === 'pp') {
      var ax = AUX[v.aux][t === 'pc' ? 'pr' : 'im'][i], p = v.pp;
      return (v.aux === 'a' ? [''] : [['', 'e'], ['', 'e'], ['e'], ['s', 'es'], ['', 's', 'e', 'es'], ['s']][i]).map(function (e) { return ax + ' ' + p + e; });
    }
    var f = v[t][i];
    return v.inf === 'payer' && /pai/.test(f) ? [f, f.replace('pai', 'pay')] : [f];
  }
  function conjQ(v, t, i) {
    var T = TENSES.find(function (x) { return x[0] === t; }), a = conj(v, t, i), vowel = /^[aeiouhéèêœ]/.test(a[0]), who = t === 'ip' ? ['(tu)', '(nous)', '(vous)'][i] : WHO[i];
    var pre = t === 'su' ? (/^[ei]/.test(who) ? 'il faut qu’' : 'il faut que ') : '', show = who === 'je' && vowel ? pre + 'j’___' : pre + who + ' ___';
    var plainWho = who === 'je' && vowel ? "j'" : who + ' ', acc = a.concat(t === 'ip' ? [] : a.map(function (x) { return plainWho + x; }));
    var full = (t === 'ip' ? '' : pre + (who === 'je' && vowel ? 'j’' : who + ' ')) + a[0];
    return { key: 'c:' + v.inf + '|' + t + '|' + i, kind: 'type', label: 'Chia động từ', accept: acc, say: full, prompt: '<b class="kw">' + v.inf + '</b> <span class="muted">' + esc(v.vi) + '</span><br>' + blank(show) + '<br><span class="cue">' + T[1] + '</span> <span class="muted">' + T[2] + '</span>',
      why: (t === 'ip' ? v.ip.join(', ') : WHO.map(function (_, k) { return conj(v, t, k)[0]; }).join(', ')) + (t === 'pc' || t === 'pp' ? ' <span class="muted">(trợ động từ ' + (v.aux === 'a' ? 'avoir' : 'être') + ')</span>' : ''), text: v.inf + ', ' + T[1] + ': ' + show };
  }
  function upTo(lv) { return C.levels.slice(0, C.levels.indexOf(lv) + 1); }
  function conjQs(lib, lv, n, tense) {
    var ls = upTo(lv), vs = lib.verbs.filter(function (v) { return ls.indexOf(v.lv) >= 0; }), ts = TENSES.filter(function (t) { return tense ? t[0] === tense : ls.indexOf(t[3]) >= 0; }), out = [], used = {};
    for (var k = 0; out.length < n && k < n * 20; k++) {
      var v = sample(vs, 1)[0], t = sample(ts, 1)[0][0]; if (t === 'ip' && !v.ip) continue;
      var q = conjQ(v, t, Math.floor(Math.random() * (t === 'ip' ? 3 : 6))); if (!used[q.key]) { used[q.key] = 1; out.push(q); }
    }
    return out;
  }
  function frDaily(lib, state, today) {
    var due = compact(dueKeys(state, today).slice(0, 12).map(function (k) { return reviewQ(lib, state, k, true); })), used = {}; due.forEach(function (q) { used[q.key] = 1; });
    var lv = state.settings.level, u = nextUnit(lib, state), g = u ? unitQs(u).filter(function (q) { return !used[q.key]; }) : [], nw = newWords(lib, state, 4);
    var known = lib.words.filter(function (w) { return state.srs[w.key] && !used[w.key]; }), dic = sample(known.length >= 10 ? known : nw, 2);
    return shuffle(due.concat(g, conjQs(lib, lv, 8).filter(function (q) { return !used[q.key]; }).slice(0, 4), nw.map(function (w) { return wordQ(lib, w, 'mean'); }))).concat(shuffle(nw.map(function (w) { return wordQ(lib, w, 'fill'); }).concat(dic.map(function (w) { return wordQ(lib, w, 'dict'); }))));
  }

  function phrasalQ(lib, p, type) {
    var why = '<b>' + esc(p.pv) + '</b>: ' + esc(p.vi) + '<br><i>' + esc(p.s.replace('___', p.a)) + '</i>';
    var base = { key: p.key, say: p.pv, why: why, prompt: blank(esc(p.s)) + '<br><span class="cue">' + esc(p.vi) + '</span>', text: p.s + ' (' + p.vi + ')' };
    if (type === 'type') return Object.assign(base, { kind: 'type', label: p.group ? 'Điền cụm từ' : 'Điền cụm động từ', accept: [p.a], hint: hintFor(p.a), showHint: true });
    var wrong = sample(lib.phrasals.filter(function (x) { return x !== p && (x.lv === 'IELTS') === (p.lv === 'IELTS') && x.a !== p.a; }), 3).map(function (x) { return x.a; });
    return Object.assign(base, choices(p.a, wrong), { kind: 'choice', label: p.group ? 'Chọn cụm từ' : 'Chọn cụm động từ' });
  }
  var GLABEL = { g: FR ? 'Điền từ, dùng gợi ý trong ngoặc nếu có' : 'Chia động từ hoặc tính từ trong ngoặc', k: 'Viết lại câu, dùng từ cho sẵn', f: 'Biến đổi từ trong ngoặc' };
  function grammarQ(u, i) {
    var r = u.q[i], q = { key: 'g:' + u.id + ':' + i, unit: u.id };
    if (r[0] === 'k') {
      return Object.assign(q, { kind: 'type', label: GLABEL.k, accept: r[4].split('|'), why: esc(r[5]),
        prompt: esc(r[1]) + '<br><b class="kw">' + esc(r[2]) + '</b><br>' + blank(esc(r[3])), text: r[1] + ' [' + r[2] + '] ' + r[3] });
    }
    if (r[0] === 'c') {
      var o = r[2].split('|');
      return Object.assign(q, choices(o[0], o.slice(1)), { kind: 'choice', label: 'Chọn đáp án đúng', prompt: blank(esc(r[1])), why: esc(r[3]), text: r[1] });
    }
    return Object.assign(q, { kind: 'type', label: GLABEL[r[0]], accept: r[2].split('|'), prompt: blank(esc(r[1])), why: esc(r[3]), text: r[1] });
  }
  function unitQs(u) { return u.q.map(function (_, i) { return grammarQ(u, i); }); }

  function reviewQ(lib, state, key, canListen) {
    if (key[0] === 'g') { var p = key.split(':'), u = lib.unit[p[1]]; return u && u.q[+p[2]] ? grammarQ(u, +p[2]) : null; }
    if (key[0] === 'c') { var c = key.slice(2).split('|'), vb = lib.verb && lib.verb[c[0]]; return vb ? conjQ(vb, c[1], +c[2]) : null; }
    var it = lib.byKey[key]; if (!it) return null;
    var b = state.srs[key] ? state.srs[key].b : 0;
    if (it.pv) return phrasalQ(lib, it, b < 2 ? 'choice' : 'type');
    if (FR) return wordQ(lib, it, b < 1 ? 'mean' : b < 2 ? sample(['pick', 'gender'], 1)[0] : sample(['fill', 'fill', 'listen', 'dict'], 1)[0]);
    if (b < 1) return wordQ(lib, it, 'mean');
    if (b < 2) return wordQ(lib, it, 'pick');
    return wordQ(lib, it, canListen && Math.random() < .3 ? 'listen' : 'fill');
  }
  function compact(a) { return a.filter(Boolean); }

  function learnQs(lib, words) {
    return shuffle(words).map(function (w) { return wordQ(lib, w, 'mean'); }).concat(shuffle(words).map(function (w) { return wordQ(lib, w, 'fill'); }));
  }
  function nextUnit(lib, state) {
    var us = lib.units.filter(function (u) { return u.lv === state.settings.level; });
    return us.find(function (u) { return !state.units[u.id]; }) || us.slice().sort(function (a, b) { return state.units[a.id].last - state.units[b.id].last; })[0];
  }
  function newWords(lib, state, n) {
    function fresh(lv) { return (lib.byLevel[lv] || []).filter(function (w) { return !state.srs[w.key]; }); }
    var lv = state.settings.level, now = fresh(lv), low = FR ? [].concat.apply([], C.levels.slice(0, C.levels.indexOf(lv)).map(fresh)).slice(0, Math.max(Math.floor(n / 4), n - now.length)) : [];
    return now.slice(0, n - low.length).concat(low);
  }

  function dailyQs(lib, state, today, canListen) {
    if (FR) return frDaily(lib, state, today);
    var due = compact(dueKeys(state, today).slice(0, 12).map(function (k) { return reviewQ(lib, state, k, canListen); }));
    var used = {}; due.forEach(function (q) { used[q.key] = 1; });
    var u = nextUnit(lib, state), g = u ? unitQs(u).filter(function (q) { return !used[q.key]; }) : [];
    var nw = newWords(lib, state, 5), nc = lib.phrasals.filter(function (p) { return p.lv === 'IELTS' && !state.srs[p.key]; }).slice(0, 2); // 6 grammar + 7 new items twice = 20, the default goal
    return shuffle(due.concat(g, nw.map(function (w) { return wordQ(lib, w, 'mean'); }), nc.map(function (p) { return phrasalQ(lib, p, 'choice'); })))
      .concat(shuffle(nw.map(function (w) { return wordQ(lib, w, 'fill'); }).concat(nc.map(function (p) { return phrasalQ(lib, p, 'type'); }))));
  }
  function testQs(lib, state, o) {
    if (o.what === 'verbs') return conjQs(lib, o.level === 'all' ? C.levels[C.levels.length - 1] : o.level, o.n);
    var words = o.scope === 'learned' ? lib.words.filter(function (w) { return state.srs[w.key] && (o.level === 'all' || w.lv === o.level); })
      : o.level === 'all' ? lib.words.filter(function (w) { return FR || w.lv !== 'A1'; }) : lib.byLevel[o.level] || [];
    var gs = []; lib.units.forEach(function (u) { if (o.level === 'all' || u.lv === o.level) u.q.forEach(function (_, i) { gs.push([u, i]); }); });
    var nv = o.what === 'vocab' ? o.n : o.what === 'grammar' ? 0 : Math.min(Math.round(o.n / 2), words.length); // few learned words: grammar fills the gap
    var types = FR ? ['mean', 'pick', 'fill', 'gender', 'dict'] : ['mean', 'pick', 'fill'];
    var v = sample(words, nv).map(function (w, i) { return wordQ(lib, w, types[i % types.length]); });
    var g = sample(gs, o.what === 'vocab' ? 0 : o.n - nv).map(function (x) { return grammarQ(x[0], x[1]); });
    return shuffle(v.concat(g));
  }
  var LV = C.levels;
  function placementQs(lib) {
    return [].concat.apply([], LV.map(function (lv) { return sample(lib.byLevel[lv], 8).map(function (w) { return Object.assign(wordQ(lib, w, 'mean'), { lv: lv }); }); }));
  }
  function placementLevel(right) { var i = 0; while (i < LV.length && right[LV[i]] >= 6) i++; return LV[Math.min(i, LV.length - 1)]; }

  function testNorm(s) {
    s = String(s).toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”"]/g, '').replace(/(\d)[,\s](?=\d{3}\b)/g, '$1').replace(/(\d):(?=\d\d)/g, '$1.')
      .replace(/[£$€%]/g, '').replace(/\s*-\s*/g, '-').replace(/[.,;!?]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
    return s.replace(/is(e|ed|es|ing|ation|ations)\b/g, 'iz$1').replace(/([a-z]{3,})our/g, '$1or');
  }
  var SHORT = { t: 'true', f: 'false', ng: 'not given', y: 'yes', n: 'no', notgiven: 'not given' };
  function letters(s) { return (String(s).toUpperCase().match(/[A-Z]/g) || []).sort().join(''); }
  function testMatch(input, accept) {
    var n = testNorm(input); if (!n) return false;
    return accept.some(function (a) {
      var k = testNorm(a);
      if (/^(true|false|yes|no|not given)$/.test(k)) return (SHORT[n.replace(/\s/g, '')] || n) === k;
      if (/^[A-Z](, [A-Z])+$/.test(a)) return /^[a-z](\s*(,|and|&|\/|\s)?\s*[a-z])*$/.test(n) && letters(n.replace(/\band\b/g, '')) === letters(a);
      return n === k || n.replace(/-/g, ' ') === k.replace(/-/g, ' ');
    });
  }
  function markTest(cells, given) {
    var used = {};
    return cells.map(function (c, i) {
      if (!c[2]) return testMatch(given[i], c[1]);
      var hit = c[1].find(function (a) { return testMatch(given[i], [a]); });
      if (!hit || used[c[2] + hit]) return false;
      used[c[2] + hit] = 1; return true;
    });
  }
  var BANDS = { listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [19, 5.5], [16, 5], [13, 4.5], [10, 4]], reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4]] };
  function band(kind, right) { var r = BANDS[kind].find(function (x) { return right >= x[0]; }); return r ? r[1].toFixed(1) : 'dưới 4.0'; }
  function roundBand(a) { return (Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length * 2 + 1e-9) / 2).toFixed(1); }
  function qType(k) {
    if (/^(TRUE|FALSE|YES|NO|NOT GIVEN)\.?$/i.test(k)) return 'True / False / Not Given, Yes / No';
    if (/^[ivx]+\.?$/.test(k)) return 'Nối tiêu đề đoạn';
    if (/^[A-Z](\s*[,\/&]\s*[A-Z])*(\s*\(.*order.*\))?\.?$/i.test(k)) return 'Chọn hoặc nối chữ cái';
    return 'Điền từ, số';
  }
  var COMMON = {}; 'about after again also although always among because been before being between both could does doing down during each even every from have having here however into itself just like made make many more most much must need only other over people same should since some such than that their them then there these they this those through under until very well were what when where which while will with within without would your'.split(' ').forEach(function (w) { COMMON[w] = 1; });
  function essayCheck(t) {
    var words = t.toLowerCase().match(/[a-z][a-z'’-]*/g) || [], n = {}, sentences = t.split(/[.!?]+(?:\s|$)/).filter(function (s) { return /[a-z]/i.test(s); }).length || 1;
    words.forEach(function (w) { if (w.length > 3 && !COMMON[w]) n[w] = (n[w] || 0) + 1; });
    var con = {}; (t.match(/\b[a-z]+(?:n['’]t|['’](?:re|ve|ll|m|d))\b|\b(?:it|he|she|that|there|what|let)['’]s\b/gi) || []).forEach(function (w) { con[w.toLowerCase()] = 1; });
    return { paras: t.split(/\n+/).filter(function (p) { return p.trim(); }).length, avg: Math.round(words.length / sentences), contractions: Object.keys(con),
      repeated: Object.keys(n).filter(function (w) { return n[w] >= Math.max(4, words.length / 60); }).sort(function (a, b) { return n[b] - n[a]; }).slice(0, 6).map(function (w) { return w + ' ×' + n[w]; }) };
  }

  function plain(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function search(lib, text, max) {
    var t = text.trim().toLowerCase(); if (!t) return [];
    var p = plain(t), accented = p !== t, hits = [];
    lib.words.forEach(function (w) {
      var wd = FR && !accented ? w.pw || (w.pw = plain(w.word).replace(/œ/g, 'oe')) : w.word, s = wd === t ? 0 : wd.indexOf(t) === 0 ? 1 : 9;
      if (s === 9) {
        var vi = accented ? w.parts : w.plain || (w.plain = w.parts.map(plain));
        if (vi.indexOf(p === t ? p : t) >= 0) s = 2; else if (t.length > 2 && vi.some(function (x) { return (' ' + x + ' ').indexOf(' ' + t + ' ') >= 0; })) s = 3;
      }
      if (s < 9) hits.push([s, w]);
    });
    hits.sort(function (a, b) { return a[0] - b[0] || a[1].word.length - b[1].word.length || (a[1].word < b[1].word ? -1 : 1); });
    return hits.slice(0, max || 40).map(function (h) { return h[1]; });
  }

  root.Engine = { judge: judge, bare: bare, conj: conj, conjQ: conjQ, conjQs: conjQs, TENSES: TENSES, WHO: WHO, upTo: upTo, norm: norm, matches: matches, dateKey: dateKey, addDays: addDays, newState: newState, validState: validState, countAnswer: countAnswer, credit: credit, work: work, testMatch: testMatch, markTest: markTest, band: band, roundBand: roundBand, qType: qType, essayCheck: essayCheck, streak: streak, grade: grade,
    dueKeys: dueKeys, shuffle: shuffle, sample: sample, esc: esc, library: library, wordQ: wordQ, phrasalQ: phrasalQ, grammarQ: grammarQ, unitQs: unitQs, reviewQ: reviewQ, learnQs: learnQs,
    nextUnit: nextUnit, newWords: newWords, dailyQs: dailyQs, testQs: testQs, placementQs: placementQs, placementLevel: placementLevel, search: search, compact: compact, LV: LV, POS: POS };
})(typeof window !== 'undefined' ? window : globalThis);
