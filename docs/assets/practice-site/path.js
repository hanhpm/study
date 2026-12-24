window.PathGame = function (api) {
  'use strict';
  var C = window.COURSE, FR = C.id === 'fr', L = C.lang, E = window.Engine, esc = E.esc, lib = api.lib, ALL = (window.PATHS || {})[C.id] || [], QUESTIONS = 18, ONCE = 8; // from the 8th level of each French chapter a recording plays once, as in the school final
  var CH = { a1: 'Chặng A1', a2: 'Chặng A2', b1: 'Chặng B1' }, tab = null; // French levels carry their chapter in d.ch (data/path-order.js)
  function mates(d) { return d.ch ? ALL.filter(function (x) { return x.ch === d.ch; }) : ALL; }
  function num(d) { return mates(d).indexOf(d) + 1; } // the number on the map: each chapter starts at 1
  function $(id) { return document.getElementById(id); }
  function path() { var s = api.state(); s.path = s.path || {}; s.path.done = s.path.done || {}; s.path.miss = s.path.miss || []; return s.path; }
  function level() { return window.Study && Study.level(C.id, api.state(), api.today()); }
  function byId(id) { return ALL.find(function (d) { return d.id === id; }); }
  function gap(t) { return esc(t).replace(/_{3,}/g, '<span class="gap"></span>'); }

  function quote(e) { return !e ? '' : /^Bài /.test(e) ? esc(e) : '“' + esc(e) + '”'; }
  function choice(qid, label, prompt, opts, right, why, ctx) {
    var tf = [['True', 'False', 'Not given'], ['Vrai', 'Faux', 'On ne sait pas']].find(function (x) { return opts.every(function (y) { return x.indexOf(y) >= 0; }); }), fixed = !!tf, o = tf || E.shuffle(opts);
    return { key: 'x:' + qid, qid: qid, kind: 'choice', label: label, prompt: prompt, options: o, answer: o.indexOf(right), why: why, text: prompt.replace(/<span class="gap"><\/span>/g, '___').replace(/<[^>]+>/g, ''), ctx: ctx, fixed: fixed };
  }
  function typed(qid, label, prompt, accept, why, ctx) { return { key: 'x:' + qid, qid: qid, kind: 'type', label: label, prompt: prompt, accept: accept, why: why, text: prompt.replace(/<span class="gap"><\/span>/g, '___').replace(/<[^>]+>/g, ''), ctx: ctx }; }
  function grammar(d, i) {
    var g = d.gr[i], qid = d.id + ':g' + i; if (!g) return null;
    if (g.g) return typed(qid, 'Điền từ còn thiếu', gap(g.g), g.a.split('|'), esc(g.e));
    var o = g[1].split('|'); return choice(qid, 'Chọn từ đúng', gap(g[0]), o, o[0], esc(g[2]));
  }
  function sentence(d, i) {
    var s = d.s && d.s[i]; if (!s) return null;
    var q = typed(d.id + ':s' + i, 'Viết câu theo mẫu', '<span class="formula"><b lang="' + L + '">' + esc(d.f[0]) + '</b><small>' + esc(d.f[1]) + '</small></span>' + esc(s[0]), s.slice(1), '');
    q.sent = 1; q.text = s[0]; q.vi = s[0]; q.au = 'path/' + d.id + '-s' + i; q.say = s[1]; return q;
  }
  function about(d, part, list, ctx, label) { return list.map(function (q, i) { var qid = d.id + ':' + part + i; return q.g ? typed(qid, label + ', điền một từ hoặc số', gap(q.g), q.a.split('|'), quote(q.e), ctx) : choice(qid, label, esc(q[0]), q.slice(1, 4), q[1], quote(q[4]), ctx); }); }
  function missed(ref) { var p = ref.split(':'), d = byId(p[0]), i = +p[1].slice(1); if (!d) return null; return p[1][0] === 'g' ? grammar(d, i) : p[1][0] === 's' ? sentence(d, i) : null; }
  function sum(list) { return list.reduce(function (a, x) { return a + x[2].length; }, 0); }
  function mock(d) {
    var m = MOCKS.find(function (x) { return x.id === d.mock; }), out = [{ kind: 'info', boss: 1, h: d.t, lines: ['Nghe ' + sum(m.co) + ' câu, đọc ' + sum(m.ce) + ' câu, viết 2 câu và 1 đoạn, nói 1 chủ đề có hỏi thêm.', 'Mỗi bài chỉ nghe được một lần, như thi thật. Đọc hết câu hỏi rồi mới bấm nghe.', 'Câu sai quay lại ở cuối, như mọi màn.'] }];
    m.co.forEach(function (x, i) { out = out.concat(about({ id: d.id }, 'l' + i, x[2], { au: m.id + '-' + (i + 1), h: x[0], lines: x[1], once: 1 }, 'Nghe')); });
    m.ce.forEach(function (x, i) { out = out.concat(about({ id: d.id }, 'd' + i, x[2], { text: x[1], h: x[0] }, 'Đọc')); });
    out.push(sentence(d, 0), sentence(d, 1), { kind: 'write', qid: d.id + ':w', label: 'Viết', d: d, p: d.wr.p, must: d.wr.must, min: d.wr.min, model: d.wr.model, vi: d.wr.vi },
      { kind: 'speak', qid: d.id + ':p', label: 'Nói', d: d, p: d.sp.p, model: d.sp.model, vi: d.sp.vi, au: 'path/' + d.id + '-p', ask: d.sp.ask });
    return out;
  }
  function build(d) {
    if (d.mock) return mock(d);
    var s = api.state(), p = path(), t = api.today(), no = ALL.indexOf(d), used = {}, core = [], warm = [], words = [];
    d.gr.forEach(function (_, i) { core.push(grammar(d, i)); }); (d.s || []).forEach(function (_, i) { core.push(sentence(d, i)); });
    core = core.concat(about(d, 'l', d.li.q, { au: 'path/' + d.id + '-l', lines: d.li.lines, once: FR && num(d) >= ONCE }, 'Nghe'), about(d, 'd', d.rd.q, { text: d.rd.text }, 'Đọc'));
    core.forEach(function (q) { used[q.key] = 1; });
    var big = FR && (d.words || []).length > 6, room = (big ? 26 : QUESTIONS) - core.length;
    function add(list, q, label) { if (q && room > 0 && !used[q.key + (q.kind === 'choice' && q.key[0] !== 'x' ? '' : 't')] && !used[q.key]) { used[q.key + (q.kind === 'choice' && q.key[0] !== 'x' ? '' : 't')] = 1; room--; if (label) q.label = label + ' · ' + q.label; list.push(q); } }
    p.miss.slice(0, big ? 2 : 3).forEach(function (r) { add(warm, missed(r), 'Câu sai hôm trước'); });
    E.dueKeys(s, t).slice(0, big ? 3 : 2).forEach(function (k) { add(warm, E.reviewQ(lib, s, k, false), 'Ôn lại'); });
    (big ? [no - 1] : [no - 1, no - 3]).forEach(function (i) { if (ALL[i] && ALL[i].gr && room > 4) add(warm, grammar(ALL[i], (no + i) % ALL[i].gr.length), 'Ôn màn ' + num(ALL[i])); });
    var ws = (d.words || []).map(function (w) { return (lib.byWord[w] || [])[0]; }).filter(Boolean);
    ws.forEach(function (w) { add(words, E.wordQ(lib, w, 'mean'), 'Từ mới'); });
    if (FR) ws.forEach(function (w) { add(words, E.wordQ(lib, w, 'fill'), 'Từ mới'); });
    if (room > 0) E.dailyQs(lib, s, t, false).forEach(function (q) { add(words, q); });
    var tip = [{ kind: 'info', d: d }], n = 0; if (big) tip.push({ kind: 'info', d: d, ws: ws }); warm.concat(words).forEach(function (q) { q.qid = 'v' + n++; });
    return warm.concat(tip, words, core, d.wr ? [{ kind: 'write', qid: d.id + ':w', label: 'Viết', d: d, p: d.wr.p, must: d.wr.must, f: d.f, key: d.wr.key, min: d.wr.min, model: d.wr.model, vi: d.wr.vi }] : [],
      [{ kind: 'speak', qid: d.id + ':p', label: 'Nói', d: d, p: d.sp.p, model: d.sp.model, vi: d.sp.vi, au: 'path/' + d.id + '-p', ask: d.sp.ask }]);
  }

  function play(id) {
    var now = level(), d = id && byId(id) || now && now.d || ALL[ALL.length - 1], p = path(), lv = (d.ch || '').toUpperCase(), set = api.state().settings; if (lv && C.levels.indexOf(lv) > C.levels.indexOf(set.level)) set.level = lv; // new words and grammar follow the map
    var qs = build(d), of = qs.filter(function (q) { return q.kind !== 'info'; }).length, o = { kind: 'path', d: d, title: (d.ch && d.ch !== 'a1' ? lv + ' màn ' : 'Màn ') + num(d) + ': ' + d.t, qs: qs, total: of }, at = p.at;
    if (at && at.id === d.id && at.c > 0 && at.of === of) { // go on where it stopped; mistakes stay for the end
      var cleared = {}, bad = {}; at.ok.forEach(function (x) { cleared[x] = 1; }); at.bad.forEach(function (x) { bad[x] = 1; });
      var rest = qs.filter(function (q) { return q.kind !== 'info' && !cleared[q.qid]; });
      o.qs = rest.filter(function (q) { return !bad[q.qid]; }).concat(rest.filter(function (q) { return bad[q.qid]; }).map(function (q) { return Object.assign(q, { again: 1 }); }));
      o.n = at.n; o.ok = at.right; o.clear = at.c; o.best = at.best || 0; o.wrong = at.wrong || []; o.t0 = Date.now() - (at.sec || 0) * 1000; o.essay = at.essay;
    }
    api.start(o);
  }
  function keep(s) {
    var p = path(), ok = {}, left = {}; s.qs.slice(s.i + (s.open ? 0 : 1)).forEach(function (q) { left[q.qid] = q.again ? 2 : 1; });
    build2(s).forEach(function (x) { if (!left[x]) ok[x] = 1; });
    p.at = { id: s.d.id, day: api.today(), c: s.clear, of: s.total, n: s.n, right: s.ok, best: s.best, ok: Object.keys(ok), bad: Object.keys(left).filter(function (x) { return left[x] === 2; }), wrong: s.wrong.slice(0, 30), sec: Math.round((Date.now() - s.t0) / 1000), essay: s.essay };
  }
  function build2(s) { if (!s.ids) { var at = path().at; s.ids = s.qs.map(function (q) { return q.qid; }).filter(Boolean).concat(at && at.id === s.d.id ? at.ok : []); } return s.ids; }
  function answered(s, q, ok) { // first try only
    var m = path().miss, r = q.key[0] === 'x' ? q.key.slice(2) : '', i = m.indexOf(r); if (!/:[gs]\d+$/.test(r)) return;
    if (!ok && i < 0) m.unshift(r); if (ok && i >= 0) m.splice(i, 1); if (m.length > 60) m.pop();
  }

  function doc(ctx, once, ahead) {
    if (once) return '<div class="ctx ear once"><button type="button" class="disc" id="once"' + (once === 2 ? ' disabled' : '') + ' aria-label="Nghe một lần">' + api.ICON + '</button><p id="onceText">' + (once === 2 ? 'Đã nghe' : 'Đọc câu hỏi trước. Chỉ nghe được 1 lần.') + '</p>' + (ahead.length ? '<div class="ahead"><b>Bài này còn hỏi:</b><ul lang="' + L + '">' + ahead.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>';
    if (ctx.text) return '<div class="ctx paper-doc" lang="' + L + '">' + (ctx.h ? '<b>' + esc(ctx.h) + '</b>\n' : '') + esc(ctx.text) + '</div>';
    return '<div class="ctx ear"><button type="button" class="disc" data-au="' + ctx.au + '" data-say="' + esc(ctx.lines.map(function (l) { return l[1]; }).join(' ')) + '" aria-label="Nghe">' + api.ICON + '</button><p><button type="button" id="slow">Nghe chậm</button></p></div>';
  }
  function lines(ctx) { return '<div class="lines" lang="' + L + '">' + ctx.lines.map(function (l) { return '<p>' + esc(l[1]) + '</p>'; }).join('') + '</div>'; }
  function top(s, q) { return '<div class="quiz stage">' + api.hud(s, q); }
  function note(r) { var n = (r[2] || '').trim(), v = r[1].replace(/[.!?]$/, ''); return n.indexOf(v) === 0 ? n.slice(v.length).replace(/^[\s.,;:!?]+/, '') : n; } // without repeating the translation
  function cards(q) { return '<p class="q-label">Bấm loa, nghe rồi đọc theo. Sau đó máy sẽ hỏi lại.</p><h1 tabindex="-1">' + q.ws.length + ' từ mới</h1><ul class="cards words">' + q.ws.map(function (w) { return '<li>' + api.sayBtn(w.word, w.au) + '<div><b lang="' + L + '">' + (/^(m|f|mpl|fpl)$/.test(w.pos) ? { m: 'un ', f: 'une ', mpl: 'des ', fpl: 'des ' }[w.pos] : '') + esc(w.word) + '</b><span>' + esc(w.short) + '</span></div></li>'; }).join('') + '</ul>'; }
  function info(s, q) {
    var d = q.d;
    api.render(top(s, q) + '<div class="q-body"><div class="lesson">' + (q.ws ? cards(q) : q.boss ? '<p class="bossTag">Màn trùm</p><h1 tabindex="-1">' + esc(q.h) + '</h1><ul>' + q.lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' :
      '<p class="q-label">Xong màn này bạn ' + esc(d.can) + '</p><h1 tabindex="-1">' + esc(d.tip.h) + '</h1><ul class="cards">' + d.tip.rows.map(function (r, i) { return '<li>' + api.sayBtn(r[0], 'path/' + d.id + '-t' + i) + '<div><b lang="' + L + '">' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span>' + (note(r) ? ' <small>' + esc(note(r)) + '</small>' : '') + '</div></li>'; }).join('') + '</ul><p class="note">' + esc(d.tip.note) + '</p>') +
      '</div></div><div class="q-foot"><p class="row"><button class="primary" id="next" type="button">' + (q.boss ? 'Vào trận' : 'Hiểu rồi') + '</button></p></div></div>');
    $('next').onclick = function () { api.next(); }; $('next').focus({ preventScroll: true });
  }
  function count(t) { return (t.match(/[\p{L}\p{N}’'-]+/gu) || []).length; }
  function checks(q, t) {
    var out = [], low = t.toLowerCase().replace(/[‘’]/g, "'"), n = count(t);
    if (n < q.min) out.push('Còn thiếu ' + (q.min - n) + ' từ.');
    if (q.key) { var miss = q.key.filter(function (k) { return !k.split('|').some(function (x) { return low.indexOf(x) >= 0; }); }); if (miss.length) out.push('Chưa thấy công thức của màn này: ' + miss.map(function (k) { return k.split('|')[0]; }).join(' … ') + '.'); }
    if (/(^|[.!?]\s+)[a-zà-ÿ]/.test(t)) out.push('Có câu chưa viết hoa chữ đầu.');
    if (t && !/[.!?…”"]\s*$/.test(t.trim()) && !/:/.test(t)) out.push('Câu cuối thiếu dấu chấm.');
    if (!FR) {
      if (/\b(don't|can't|won't|it's|isn't|aren't|doesn't|didn't|i'm|they're|we're|there's|i've)\b/.test(low)) out.push('Writing học thuật không viết tắt: do not, cannot, it is.');
      if (/(^|\s)i(\s|')/.test(t)) out.push('Chữ “I” luôn viết hoa.');
      var un = low.match(/\b(informations|advices|knowledges|equipments|furnitures|researches|homeworks|peoples|childrens|more better|although[^.]*, but)\b/); if (un) out.push('Xem lại: “' + un[0].slice(0, 40) + '”.');
      if (/\b(he|she|it) (go|have|do|make|help|want|need|think|believe)\b/.test(low)) out.push('He, she, it: động từ thêm s.');
    } else if (api.check) api.check(t).forEach(function (x) { out.push(x[0] + ': ' + x[1].slice(0, 3).join(', ') + '.'); });
    return out;
  }
  function write(s, q) {
    var draft = (s.essay || {})[q.qid] || '', seen = false;
    api.render(top(s, q) + '<div class="q-body two"><div class="ctx side" id="side"><p class="q-label">Viết · ít nhất ' + q.min + ' từ</p><p class="task">' + esc(q.p) + '</p>' + (q.must ? '<ul class="must">' + q.must.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (q.f && !FR ? '<p class="formula"><b lang="' + L + '">' + esc(q.f[0]) + '</b><small>' + esc(q.f[1]) + '</small></p>' : '') + '</div>' +
      '<div class="q-main"><textarea lang="' + L + '" spellcheck="false" aria-label="Bài viết của bạn">' + esc(draft) + '</textarea>' + (FR ? api.accents : '') + '</div></div><div class="q-foot"><p class="row"><span class="muted" id="wc"></span><button id="copy" type="button" hidden>Chép để Claude chấm</button><button class="primary" id="hand" type="button">Nộp bài</button><button class="primary" id="next" type="button" hidden>Tiếp tục</button></p></div></div>');
    var box = document.querySelector('.q-main textarea'), wc = $('wc'); function paint() { wc.textContent = count(box.value) + ' / ' + q.min + ' từ'; }
    paint(); box.focus({ preventScroll: true }); api.bindAccents(box);
    box.oninput = function () { s.essay = s.essay || {}; s.essay[q.qid] = box.value; paint(); clearTimeout(write.t); write.t = setTimeout(function () { keep(s); api.save(); }, 600); };
    $('hand').onclick = function () {
      if (count(box.value) < 3) { api.toast('Viết ít nhất một câu rồi nộp nhé.'); return box.focus(); }
      var c = checks(q, box.value);
      $('side').innerHTML = '<p class="q-label">' + (c.length ? 'Sửa được mấy chỗ này thì nộp lại' : 'Máy không thấy lỗi nào') + '</p>' + (c.length ? '<ul class="must">' + c.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (q.model ? '<details' + (c.length ? '' : ' open') + '><summary>Bài mẫu</summary><p class="model" lang="' + L + '">' + esc(q.model) + '</p></details>' + (q.vi ? '<details><summary>Bản dịch</summary><p class="model">' + esc(q.vi) + '</p></details>' : '') : '');
      document.querySelectorAll('#side details').forEach(function (x, i, all) { x.addEventListener('toggle', function () { if (x.open) all.forEach(function (y) { if (y !== x) y.open = false; }); }); });
      $('hand').textContent = 'Nộp lại'; $('hand').className = ''; $('next').hidden = $('copy').hidden = false; seen = true;
    };
    $('copy').onclick = function () { api.copy((FR ? 'Chấm bài viết tiếng Pháp trình độ ' + (q.d.ch || 'a1').toUpperCase() + ' này. Tôi là người Việt.' : 'Chấm đoạn viết IELTS này, mục tiêu band 7.0. Tôi là người Việt.') + ' Chỉ ra lỗi quan trọng nhất, cách sửa, giải thích ngắn bằng tiếng Việt.\n\nĐề: ' + q.p + '\n\nBài của tôi:\n' + box.value); };
    $('next').onclick = function () { api.cleared(q); };
  }
  function speak(s, q, turn) {
    var asks = q.ask || [], of = asks.length, i = turn || 0, x = i ? { p: asks[i - 1][0], hint: asks[i - 1][1], model: asks[i - 1][2], vi: asks[i - 1][3], q: 'path/' + q.d.id + '-q' + (i - 1), au: 'path/' + q.d.id + '-a' + (i - 1) } : q;
    api.render(top(s, q) + '<div class="q-body"><div class="lesson talk"><p class="q-label">' + (i ? 'Giám khảo hỏi · câu ' + i + ' / ' + of : 'Nói' + (q.sub ? ' · ' + esc(q.sub) : of ? ' · chủ đề' : '')) + '</p><h1 lang="' + L + '" tabindex="-1">' + (x.q ? api.sayBtn(x.p, x.q) + ' ' : '') + esc(x.p) + '</h1>' + (x.hint ? '<details><summary>Dịch câu hỏi</summary><p>' + esc(x.hint) + '</p></details>' : '') + '<p><button id="rec" class="mic" type="button">Bắt đầu nói</button></p><div id="plays"></div><div id="ex"></div></div></div><div class="q-foot"><p class="row"><button id="show" type="button"' + (x.model ? '' : ' hidden') + '>Xem câu trả lời mẫu</button><button class="primary" id="next" type="button">' + (i < of ? i ? 'Câu hỏi tiếp' : 'Nghe câu hỏi' : 'Tôi nói rồi') + '</button></p></div></div>');
    if (i) { api.bindHud(); api.say(x.p, x.q); }
    var rb = $('rec'), rec = null, off = null, tick = null;
    speak.stop = function () { clearInterval(tick); if (rec) { rec.onstop = null; rec.stop(); } if (off) off(); rec = off = null; };
    if (!navigator.mediaDevices || !window.MediaRecorder) { rb.disabled = true; rb.textContent = 'Hãy nói to câu trả lời'; }
    rb.onclick = function () {
      if (rec) return rec.stop();
      api.quiet(); navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        off = function () { st.getTracks().forEach(function (t) { t.stop(); }); }; if (!document.contains(rb)) return off();
        var chunks = [], t0 = Date.now(); rec = new MediaRecorder(st); rec.ondataavailable = function (e) { chunks.push(e.data); };
        rec.onstop = function () { off(); clearInterval(tick); rec = off = null; rb.classList.remove('on'); rb.textContent = 'Nói lại lần nữa'; $('plays').innerHTML = '<audio controls src="' + URL.createObjectURL(new Blob(chunks, { type: chunks[0] && chunks[0].type })) + '"></audio>'; };
        rec.start(); rb.classList.add('on'); function p() { var x = Math.floor((Date.now() - t0) / 1000); rb.textContent = 'Dừng · ' + Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); } p(); tick = setInterval(p, 500);
      }).catch(function () { api.toast('Chưa có quyền dùng micro. Bạn cứ nói to, rồi bấm “Tôi nói rồi”.'); });
    };
    $('show').onclick = function () { $('ex').innerHTML = '<div class="model">' + api.sayBtn(x.model, x.au) + '<p lang="' + L + '">' + esc(x.model) + '</p></div>' + (x.vi ? '<details><summary>Bản dịch</summary><p>' + esc(x.vi) + '</p></details>' : ''); $('show').hidden = true; };
    $('next').onclick = function () { speak.stop(); if (i < of) speak(s, q, i + 1); else api.cleared(q); };
  }
  function show(s, q) { ({ info: info, write: write, speak: speak })[q.kind](s, q); }
  function leave() { if (speak.stop) speak.stop(); }

  function diff(mine, right) {
    function w(t) { return t.trim().split(/\s+/); } function k(x) { return x.toLowerCase().replace(/[‘’]/g, "'").replace(/[.,!?;:]/g, ''); }
    var a = w(mine), b = w(right), t = [], i, j; for (i = a.length; i >= 0; i--) { t[i] = []; for (j = b.length; j >= 0; j--) t[i][j] = i === a.length || j === b.length ? 0 : k(a[i]) === k(b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]); }
    var A = [], B = []; i = j = 0; while (i < a.length || j < b.length) { if (i < a.length && j < b.length && k(a[i]) === k(b[j])) { A.push(esc(a[i++])); B.push(esc(b[j++])); } else if (j >= b.length || i < a.length && t[i + 1][j] >= t[i][j + 1]) A.push('<s>' + esc(a[i++]) + '</s>'); else B.push('<mark>' + esc(b[j++]) + '</mark>'); }
    return '<p lang="' + L + '">Bạn: ' + A.join(' ') + '</p><p lang="' + L + '">Mẫu: ' + B.join(' ') + '</p>';
  }

  function stars(n) { return '<span class="stars" aria-label="' + n + ' sao">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }
  function total(list) { var p = path().done; return list.reduce(function (a, d) { return a + (p[d.id] ? p[d.id].stars : 0); }, 0); }
  function map() {
    var now = level(), p = path(), here = now ? now.d.ch : (ALL.filter(function (d) { return p.done[d.id]; }).pop() || ALL[0]).ch, ch = tab || here, list = ch ? ALL.filter(function (d) { return d.ch === ch; }) : ALL, chs = Object.keys(CH).filter(function (c) { return ALL.some(function (d) { return d.ch === c; }); });
    var past = ch && chs.indexOf(ch) < chs.indexOf(here), cols = innerWidth < 760 ? 5 : FR ? 8 : 10, rows = Math.ceil(list.length / cols), pts = [];
    var nodes = list.map(function (d, i) {
      var r = Math.floor(i / cols), c = i % cols; if (r % 2) c = cols - 1 - c;
      var x = (c + .5) / cols * 100, y = (r + .5 + Math.sin(c * 1.9) * .11) / rows * 100, done = p.done[d.id], cur = now && now.d === d, boss = d.mock || !FR && (i + 1) % 5 === 0; pts.push(x.toFixed(2) + ',' + y.toFixed(2));
      return '<li style="left:' + x + '%;top:' + y + '%"><button type="button" data-id="' + d.id + '" class="node' + (done ? ' done' : cur ? ' cur' : past ? '' : ' lock') + (boss ? ' boss' : '') + '"' + (done || cur || past ? '' : ' disabled') + ' title="' + esc(d.t) + '" aria-label="Màn ' + (i + 1) + ': ' + esc(d.t) + (done ? ', ' + done.stars + ' sao' : cur ? ', màn hiện tại' : past ? ', chưa chơi' : ', chưa mở') + '"><span>' + (i + 1) + '</span></button>' + (done ? stars(done.stars) : '') + '</li>'; }).join('');
    var goal = FR ? ch === 'a1' ? '2027-01-16' : api.today() : api.state().settings.exam || C.exam, left = Math.round((new Date(goal + 'T12:00') - new Date(api.today() + 'T12:00')) / 864e5), old = p.at && now && p.at.id === now.d.id && p.at.c, exam = FR && ch === 'a1';
    var name = FR ? 'Tiếng Pháp ' + ch.toUpperCase() : 'IELTS 7.0–7.5', test = !FR || exam;
    api.render('<div class="world"><div class="score"><h1 tabindex="-1">' + name + '</h1>' + (chs.length ? '<div class="chapters" role="group" aria-label="Chặng">' + chs.map(function (c) { return '<button type="button" data-ch="' + c + '" aria-pressed="' + (c === ch) + '">' + c.toUpperCase() + '</button>'; }).join('') + '</div>' : '') + '<p>' + (!test ? 'Đã qua <b>' + list.filter(function (d) { return p.done[d.id]; }).length + '</b> / ' + list.length + ' màn' : left > 0 ? 'Còn <b>' + left + '</b> ngày tới trận cuối' : left === 0 ? 'Hôm nay là trận cuối. Bạn làm được!' : '') + '</p><p class="star-total">' + stars(1).replace(/<i class=""><\/i>/g, '').replace('1 sao', 'Tổng sao') + '<b>' + total(list) + '</b> / ' + list.length * 3 + '</p>' + (window.CLASS_PDF ? '<a class="pdf" href="' + CLASS_PDF + '" target="_blank">PDF bài tập trên lớp</a>' : '') + '</div>' +
      '<ol class="trail" style="--rows:' + rows + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.join(' ') + '"/></svg>' + nodes + '</ol>' +
      (now && now.rest && !old ? '<div class="launch"><div><p class="q-label">Hôm nay là ngày ôn</p><h2>20 câu trộn từ các màn đã qua</h2><p>Xong là đủ phần tiếng Pháp hôm nay. Màn mới để ngày mai cũng được.</p></div><button id="go" type="button">Chơi luôn màn ' + now.no + '</button><a class="btn primary" href="#/start">20 câu hôm nay</a></div>' :
      now ? '<div class="launch"><div><p class="q-label">' + (now.d.ch && now.d.ch !== 'a1' ? now.d.ch.toUpperCase() + ' màn ' : 'Màn ') + now.no + ' / ' + now.of + ' · ' + esc(now.d.vi) + '</p><h2 lang="' + L + '">' + esc(now.d.t) + '</h2><p>Xong màn này bạn ' + esc(now.d.can) + '.</p></div><button class="primary" id="go" type="button">' + (old ? 'Chơi tiếp' : 'Chơi màn ' + now.no) + '</button></div>' :
        '<div class="launch"><div><h2>Bạn đã qua ' + (ALL.every(function (d) { return p.done[d.id]; }) ? 'hết bản đồ' : 'chặng này') + '</h2><p>Mỗi ngày 20 câu trộn để giữ phong độ. Màn nào chưa đủ 3 sao thì bấm chơi lại.</p></div><a class="btn primary" id="go" href="#/start">20 câu hôm nay</a></div>') + '</div>');
    var go = $('go'); if (now) go.onclick = function () { play(); };
    document.querySelectorAll('[data-ch]').forEach(function (b) { b.onclick = function () { tab = b.dataset.ch === here ? null : b.dataset.ch; map(); document.querySelector('[data-ch="' + b.dataset.ch + '"]').focus(); }; });
    document.querySelectorAll('.node:not([disabled])').forEach(function (b) { b.onclick = function () { play(b.dataset.id); }; });
  }

  function finish(s) {
    var p = path(), d = s.d, q = s.n, rate = q ? s.ok / q : 1, n = rate >= .9 ? 3 : rate >= .7 ? 2 : 1, old = p.done[d.id], no = num(d), st = api.state();
    var beat = old && s.ok > old.ok; p.done[d.id] = { day: old ? old.day : api.today(), last: api.today(), ok: Math.max(s.ok, old ? old.ok : 0), n: q, stars: Math.max(n, old ? old.stars : 0) }; delete p.at;
    (d.words || []).forEach(function (x) { var w = (lib.byWord[x] || [])[0]; if (w && !st.srs[w.key]) st.srs[w.key] = { b: 0, due: E.addDays(api.today(), 1), n: 0, miss: 0, last: api.today() }; });
    st.log.push({ t: s.t0, kind: 'path', title: s.title, n: q, ok: s.ok, sec: Math.round((Date.now() - s.t0) / 1000), partial: 0, wrong: s.wrong.slice(0, 40), text: s.essay ? Object.keys(s.essay).map(function (k) { return s.essay[k]; }).join('\n\n') : undefined }); api.save();
    var live = {}, boxes, won, next = level(), need = Math.ceil(q * .9) - s.ok; live[C.id] = st; boxes = window.Study ? Study.board(live) : []; won = E.streak(st, api.today());
    api.sound('win');
    api.render('<div class="win"><div class="burst" aria-hidden="true">' + Array(14).join('<i></i>') + '</div><h1 tabindex="-1">' + (won.today && boxes.length ? 'Thắng cả ngày! Streak ' + won.now : 'Qua màn ' + no + '!') + '</h1>' + stars(n) + '<p>' + (n === 3 ? 'Điểm tuyệt đối về sao.' : 'Đúng thêm ' + need + ' câu ngay lần đầu là đủ 3 sao.') + (beat ? ' Bạn vừa phá kỷ lục cũ: ' + old.ok + ' câu.' : '') + '</p>' +
      '<div class="tiles"><div><b>' + s.ok + ' / ' + q + '</b>đúng ngay lần đầu</div><div><b>×' + s.best + '</b>combo dài nhất</div><div><b>' + api.time(Math.round((Date.now() - s.t0) / 1000)) + '</b>thời gian</div></div>' +
      '<ul class="board">' + boxes.map(function (b) { return '<li class="' + (b.done ? 'on' : '') + '">' + b.name + (b.done ? ' ✓' : '') + '</li>'; }).join('') + '</ul>' + (window.Videos ? Videos.card(C.id) : '') +
      '<p class="row"><a class="btn primary" href="../../index.html">' + (boxes.some(function (b) { return !b.done; }) ? 'Về Hôm nay, chọn ô tiếp' : 'Về Hôm nay') + '</a>' + (n < 3 ? '<button type="button" id="redo">Chơi lại lấy 3 sao</button>' : '') + (next ? '<button type="button" id="more">Màn tiếp</button>' : '') + '<a class="btn" href="#/">Bản đồ</a></p></div>');
    if (window.Videos) Videos.bind(document.querySelector('.win')); if ($('redo')) $('redo').onclick = function () { play(d.id); }; if ($('more')) $('more').onclick = function () { play(); };
  }

  var small = innerWidth < 760; window.addEventListener('resize', function () { if (innerWidth < 760 !== small) { small = !small; if (document.querySelector('.world')) map(); } });
  return { map: map, play: play, show: show, keep: keep, answered: answered, finish: finish, leave: leave, doc: doc, lines: lines, diff: diff, has: ALL.length > 0, build: build, ALL: ALL };
};
