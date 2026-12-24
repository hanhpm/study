window.DELF = function (api) {
  'use strict';
  var E = window.Engine, esc = E.esc, DRAFT = 'francais-drafts', TARGET = 'DELF B1', lib = api.lib;
  var tick = null, rec = null, stopRec = null;
  var PART = { co: ['Nghe hiểu', 'Compréhension de l’oral'], ce: ['Đọc hiểu', 'Compréhension des écrits'], pe: ['Viết', 'Production écrite'], po: ['Nói', 'Production orale'] }, KEYS = ['co', 'ce', 'pe', 'po'];
  var MINS = { A1: { co: 12, ce: 20, pe: 30 }, A2: { co: 15, ce: 25, pe: 45 }, B1: { co: 20, ce: 35, pe: 45 } };

  function $(id) { return document.getElementById(id); }
  function url(p) { return /^https?:/.test(p) ? p : encodeURI(p).replace(/\?/g, '%3F'); }
  function drafts() { try { return JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } }
  function setDraft(ref, d) { var a = drafts(); if (d) a[ref] = d; else delete a[ref]; try { localStorage.setItem(DRAFT, JSON.stringify(a)); } catch (e) { /* only the draft is lost */ } }
  function clock(s) { var a = Math.abs(s); return (s < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); }
  function last(ref) { return api.state().log.filter(function (l) { return l.ref === ref; }).slice(-1)[0]; }
  function exam() { return api.state().settings.exam || COURSE.exam; }
  function daysTo(a, b) { return Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5); }
  function phase(day) { return PLAN.find(function (p) { return day <= p.to; }) || PLAN[PLAN.length - 1]; }
  function vi(d) { return +d.slice(8) + '/' + +d.slice(5, 7); }
  function back(to, name) { return '<p><a href="#/delf">DELF</a>' + (to ? ' / <a href="#/delf/' + to + '">' + name + '</a>' : '') + '</p>'; }
  function streakToast(just) { if (just) api.toast('Đã đủ mục tiêu câu hỏi hôm nay.'); }

  var lessons = [];
  TAXI.forEach(function (t) { t.lessons.forEach(function (x, i) { var u = Math.floor(i / 4), page = t.open[u] + 1 + 2 * (i % 4); lessons.push({ id: 'taxi-' + t.n + '-' + (i + 1), book: t, no: i + 1, unit: u, fr: x.split('|')[0], vi: x.split('|')[1], page: page, pdf: page + t.shift }); }); });
  function nextLesson() { var u = api.state().units; return lessons.find(function (l) { return !u[l.id]; }); }
  function taxi() {
    var u = api.state().units, nx = nextLesson();
    function book(p, t, page) { return p ? '<a target="_blank" rel="noopener" href="' + url(p) + (page || '') + '">' + t + '</a>' : t; } // the website lists the lessons without the book
    api.render(back() + '<h1>Le Nouveau Taxi, từng bài</h1><p>' + (TAXI[0].file ? '' : 'Sách không có trên web: mở bản của bạn. ') + 'Mỗi bài hai trang, khoảng 45 phút: đọc lời thoại, làm bài trong sách, rồi luyện ngữ pháp cùng số bài ở mục <a href="#/grammar">Ngữ pháp</a>. Máy bạn không có đĩa kèm sách, nên phần nghe hãy đọc lời thoại ở cuối sách và luyện nghe bằng trang này.</p>' + TAXI.map(function (t) {
      return '<h2>Taxi ' + t.n + ' (' + t.lv + ')' + (t.work ? ' <span class="small">' + book(t.work, 'sách bài tập') + '</span>' : '') + '</h2>' + t.units.map(function (n, k) {
        return '<h3 lang="fr">Unité ' + (k + 1) + ' : ' + n + '</h3><ul class="list">' + lessons.filter(function (l) { return l.book === t && l.unit === k; }).map(function (l) {
          return '<li><span class="item typeRow"><span>' + book(t.file, '<b lang="fr">' + l.no + '. ' + l.fr + '</b>', '#page=' + l.pdf) + ' <span class="muted small">' + l.vi + ' · trang ' + l.page + '</span></span><label class="tick"><input type="checkbox" data-l="' + l.id + '"' + (u[l.id] ? ' checked' : '') + '> Đã học</label></span></li>'; }).join('') + '</ul>'; }).join(''); }).join(''));
    document.querySelectorAll('[data-l]').forEach(function (c) { c.onchange = function () {
      var s = api.state(), id = c.dataset.l, l = lessons.find(function (x) { return x.id === id; });
      if (c.checked) { u[id] = { best: 100, last: Date.now() }; if (!s.log.some(function (x) { return x.ref === id; })) { s.log.push({ t: Date.now(), kind: 'taxi', ref: id, title: 'Taxi ' + l.book.n + ', bài ' + l.no + ': ' + l.fr, n: 0, ok: 0, sec: 0, partial: 0, wrong: [] }); streakToast(E.credit(s, api.today(), 10)); } }
      else delete u[id];
      api.save();
    }; });
    if (nx) { var here = document.querySelector('[data-l="' + nx.id + '"]'); if (here && Object.keys(u).some(function (k) { return /^taxi/.test(k); })) here.scrollIntoView({ block: 'center' }); }
  }

  function mocksOf(lv) { return MOCKS.filter(function (m) { return m.lv === lv; }); }
  function score(m) { var a = KEYS.map(function (k) { var x = last(m.id + '/' + k); return x ? x.pts : null; }); return { parts: a, done: a.every(function (x) { return x != null; }), sum: a.reduce(function (x, y) { return x + (y || 0); }, 0) }; }
  function nextPart(k) { var ms = mocksOf(api.state().settings.level), m = ms.find(function (x) { return !last(x.id + '/' + k); }) || ms[0]; return '#/delf/test/' + m.id + '/' + k; }
  function nextMock() { var ms = mocksOf(api.state().settings.level); return '#/delf/test/' + (ms.find(function (x) { return !score(x).done; }) || ms[0]).id; }
  function kind(k) { return function (l) { return l.kind === k && !l.partial; }; }
  var TASKS = {
    daily: ['Màn hôm nay trên bản đồ', '4 kỹ năng, 15 phút', function () { return '#/'; }, function (l) { return /^(path|daily)$/.test(l.kind) && !l.partial; }],
    sounds: ['Cách đọc tiếng Pháp', 'nghe và nhại theo, 10 phút', function () { return '#/delf/sounds'; }, kind('sounds')],
    taxi: ['', '45 phút', function () { return '#/delf/taxi'; }, kind('taxi')],
    verbs: ['Chia động từ', '15 câu', function () { return '#/verbs'; }, kind('verbs')],
    review: ['Ôn tập các mục đến hạn', '15 phút', function () { return '#/review'; }, kind('review')],
    listen: ['Nghe nguồn thật: RFI hoặc TV5MONDE', '20 phút, nghe hai lần rồi mới xem lời', function () { return '#/delf/sources'; }],
    read: ['Đọc một bài báo ngắn, ghi 10 từ mới', '20 phút', function () { return '#/delf/sources'; }],
    pe: ['Viết một bài DELF', 'có bấm giờ, gửi Claude chấm', function () { return nextPart('pe'); }, kind('pe')],
    po: ['Nói một đề DELF, có ghi âm', '15 phút', function () { return nextPart('po'); }, kind('po')],
    mock: ['Đề thi thử rút gọn, 4 kỹ năng', 'khoảng 90 phút', nextMock, function (l) { return /^(co|ce|pe|po)$/.test(l.kind); }],
    official: ['Đề mẫu chính thức của DELF', 'đúng thời gian thi thật', function () { return '#/delf/sources'; }],
  };
  function taskList() {
    var t = api.today(), p = phase(t), dow = (new Date().getDay() + 6) % 7, logs = api.state().log.filter(function (l) { return E.dateKey(new Date(l.t)) === t; });
    return '<ul class="list">' + p.days[dow].map(function (k) {
      var x = TASKS[k], nx = k === 'taxi' && nextLesson(), done = x[3] && logs.some(x[3]);
      var title = k === 'taxi' ? (nx ? 'Taxi ' + nx.book.n + ', bài ' + nx.no + ': <span lang="fr">' + nx.fr + '</span>' : 'Ôn lại một bài Taxi') : x[0];
      return '<li><a class="item" href="' + x[2]() + '"><span><b>' + title + '</b> <span class="muted small">' + x[1] + '</span></span><span class="' + (done ? 'okText' : 'muted') + '">' + (done ? 'Đã xong' : 'Mở') + '</span></a></li>'; }).join('') + '</ul>';
  }
  function next() { // the first of today's tasks still open, apart from the daily mix
    var t = api.today(), logs = api.state().log.filter(function (l) { return E.dateKey(new Date(l.t)) === t; });
    var k = phase(t).days[(new Date().getDay() + 6) % 7].find(function (k) { return k !== 'daily' && !(TASKS[k][3] && logs.some(TASKS[k][3])); });
    return k && TASKS[k][2]();
  }
  function overview() {
    var t = api.today(), left = daysTo(t, exam()), p = phase(t), st = api.state();
    api.render('<h1>' + TARGET + '</h1><p>' + (left > 0 ? 'Còn <b>' + left + ' ngày</b> tới ngày thi dự kiến.' : left === 0 ? 'Hôm nay là ngày thi. Bon courage !' : 'Ngày thi dự kiến đã qua. Hãy đặt ngày mới.') + ' <label style="flex-direction:row;align-items:center;gap:.5rem">Ngày thi <input type="date" id="exam" value="' + exam() + '"></label></p>' +
      '<h2>Việc hôm nay</h2>' + taskList() + '<p class="muted">' + p.name + ' · ' + p.mins + '. ' + p.note + '</p>' +
      (st.settings.level !== p.lv ? '<p>Giai đoạn này học <b>' + p.lv + '</b>, bạn đang đặt ' + st.settings.level + '. <button type="button" id="lvl">Chuyển sang ' + p.lv + '</button></p>' : '') +
      '<h2>Đề thi thử</h2><p>Đề rút gọn, mỗi kỹ năng 25 điểm. Đậu khi tổng từ 50/100 và không kỹ năng nào dưới 5.</p><ul class="list">' + MOCKS.map(function (m) { var s = score(m); return '<li><a class="item" href="#/delf/test/' + m.id + '"><span><b>' + name(m) + '</b> <span class="muted small">' + KEYS.map(function (k, i) { return PART[k][0] + ' ' + (s.parts[i] == null ? '–' : s.parts[i]); }).join(' · ') + '</span></span><span class="' + (s.done && s.sum >= 50 ? 'okText' : 'muted') + '">' + (s.done ? s.sum + ' / 100' : 'Mở') + '</span></a></li>'; }).join('') + '</ul>' +
      '<h2>Học và tra</h2><p class="row"><a class="btn" href="#/delf/sounds">Cách đọc</a><a class="btn" href="#/delf/taxi">Bài trong Taxi</a><a class="btn" href="#/delf/sources">Nguồn học, đề chính thức</a></p>' +
      '<h2>Lộ trình</h2><ul class="list">' + PLAN.map(function (x) { return '<li><span class="item typeRow"><span><b>' + x.name + '</b><br><span class="muted small">' + vi(x.from) + (x === PLAN[PLAN.length - 1] ? ' đến ngày thi' : ' đến ' + vi(x.to)) + ' · ' + x.mins + '</span></span><span class="muted">' + (x === p ? 'Đang ở đây' : '') + '</span></span></li>'; }).join('') + '</ul>');
    $('exam').onchange = function () { if (!this.value) return; st.settings.exam = this.value; api.save(); overview(); };
    if ($('lvl')) $('lvl').onclick = function () { st.settings.level = p.lv; api.save(); overview(); };
  }
  function name(m) { return 'Đề ' + m.lv + ' số ' + m.id.split('-')[1]; }

  function test(m) {
    var s = score(m), low = s.parts.some(function (x) { return x != null && x < 5; });
    api.render(back() + '<h1>' + name(m) + '</h1><p>Đề do trang này soạn, ngắn hơn đề thật. Làm từng phần, hoặc cả bốn phần liền nhau để giống ngày thi.</p><ul class="list">' + KEYS.map(function (k, i) { return '<li><a class="item" href="#/delf/test/' + m.id + '/' + k + '"><span><b>' + PART[k][0] + '</b> <span class="muted small" lang="fr">' + PART[k][1] + '</span>' + (MINS[m.lv][k] ? ' <span class="muted small">' + MINS[m.lv][k] + ' phút</span>' : '') + '</span><span class="muted">' + (s.parts[i] == null ? 'Chưa làm' : s.parts[i] + ' / 25' + (k[0] === 'p' ? ' (tự chấm)' : '')) + '</span></a></li>'; }).join('') + '</ul>' +
      (s.done ? '<p>Tổng <b>' + s.sum + ' / 100</b>. ' + (s.sum >= 50 && !low ? 'Đủ điểm đậu ở đề này. Đề thật dài hơn, nên hãy nhắm từ 60.' : low ? 'Có kỹ năng dưới 5 điểm, theo luật DELF là trượt.' : 'Chưa đủ 50 điểm.') + '</p>' : ''));
  }
  function save(m, k, x) {
    var s = api.state(), entry = Object.assign({ t: Date.now(), kind: k, ref: m.id + '/' + k, title: name(m) + ': ' + PART[k][0], n: 0, ok: 0, wrong: [], partial: 0, sec: 0 }, x);
    s.log.push(entry); return entry;
  }
  function doc(d, i, file) { return '<h2>Đoạn ' + (i + 1) + '</h2><audio controls preload="none" src="audio/' + file + '.mp3"></audio>'; }
  function mcq(m, k) {
    var docs = m[k], qs = [], mins = MINS[m.lv][k], used = 0, run = false, t0 = 0;
    docs.forEach(function (d, i) { d[2].forEach(function (q) { qs.push({ d: i, q: q[0], right: q[1], opts: E.shuffle(q.slice(1)) }); }); });
    function questions(i, given) { return qs.map(function (q, n) { if (q.d !== i) return ''; return '<div class="mcq" role="radiogroup" aria-label="Câu ' + (n + 1) + '"><p lang="fr">' + (n + 1) + '. ' + esc(q.q) + '</p>' + q.opts.map(function (o, j) { var g = given && given[n] === j; return '<label class="' + (given ? (o === q.right ? 'right' : g ? 'wrong' : '') : '') + '"><input type="radio" name="q' + n + '" value="' + j + '"' + (given ? ' disabled' : '') + (g ? ' checked' : '') + '><span lang="fr">' + esc(o) + '</span></label>'; }).join('') + '</div>'; }).join(''); }
    api.render(back('test/' + m.id, name(m)) + '<h1>' + PART[k][0] + '</h1><p>' + (k === 'co' ? 'Đọc câu hỏi trước, nghe hai lần, rồi trả lời. Đề thật cũng cho nghe hai lần với đa số đoạn.' : 'Đọc câu hỏi trước, rồi tìm ý trong bài.') + '</p><p class="row"><b class="timer" id="time">' + clock(mins * 60) + '</b><span class="muted small">Đồng hồ chạy khi bạn ' + (k === 'co' ? 'bấm nghe' : 'chọn câu đầu tiên hoặc bấm') + '</span>' + (k === 'ce' ? '<button type="button" id="go">Bắt đầu</button>' : '') + '</p><form id="f">' +
      docs.map(function (d, i) { return (k === 'co' ? doc(d, i, m.id + '-' + (i + 1)) : '<h2 lang="fr">' + esc(d[0]) + '</h2><div class="doc" lang="fr">' + esc(d[1]) + '</div>') + questions(i); }).join('') + '<p><button class="primary">Nộp bài</button></p></form>');
    function begin() { if (!run) { run = true; t0 = Date.now(); if ($('go')) $('go').hidden = true; } }
    tick = setInterval(function () { if (!run || !$('time')) return; var before = used; used = Math.round((Date.now() - t0) / 1000); $('time').textContent = clock(mins * 60 - used); $('time').classList.toggle('late', used > mins * 60); if (before < mins * 60 && used >= mins * 60) api.toast('Hết giờ. Hãy nộp bài.'); }, 500);
    if ($('go')) $('go').onclick = begin;
    $('f').onchange = begin; document.querySelectorAll('audio').forEach(function (a) { a.onplay = begin; });
    $('f').onsubmit = function (e) {
      e.preventDefault(); var f = this, given = qs.map(function (_, n) { var c = f.querySelector('[name=q' + n + ']:checked'); return c ? +c.value : -1; }), empty = given.filter(function (x) { return x < 0; }).length;
      if (empty === qs.length) return api.toast('Bạn chưa trả lời câu nào.');
      if (empty && !confirm('Còn ' + empty + ' câu chưa trả lời. Nộp luôn?')) return;
      leave(); var s = api.state(), day = api.today(), ok = 0, wrong = [];
      qs.forEach(function (q, n) { var good = q.opts[given[n]] === q.right; if (good) ok++; else wrong.push([q.q, given[n] < 0 ? '' : q.opts[given[n]], q.right]); streakToast(E.countAnswer(s, day, good)); });
      var pts = Math.round(ok / qs.length * 50) / 2; save(m, k, { n: qs.length, ok: ok, pts: pts, wrong: wrong, sec: used }); api.save();
      api.render(back('test/' + m.id, name(m)) + '<h1>' + PART[k][0] + ': ' + pts + ' / 25</h1><p>' + ok + ' / ' + qs.length + ' câu đúng, ' + clock(used) + ' trên ' + mins + ' phút.' + (k === 'co' ? ' Nghe lại từng đoạn kèm lời, đánh dấu chỗ bạn không nghe ra.' : ' Tìm câu trong bài chứa mỗi đáp án.') + '</p>' +
        docs.map(function (d, i) { return (k === 'co' ? doc(d, i, m.id + '-' + (i + 1)) + '<div class="doc" lang="fr"><b>' + esc(d[0]) + '</b>\n' + d[1].map(function (l) { return (d[1].length > 1 ? '– ' : '') + esc(l[1]); }).join('\n') + '</div>' : '<h2 lang="fr">' + esc(d[0]) + '</h2><div class="doc" lang="fr">' + esc(d[1]) + '</div>') + questions(i, given); }).join('') + '<p class="row"><a class="btn primary" href="#/delf/test/' + m.id + '">Về đề này</a></p>');
      window.scrollTo(0, 0);
    };
  }

  var CRIT = {
    pe: ['Đúng yêu cầu đề, đủ số từ', 'Ý rõ, có trình tự, nối câu hợp lý', 'Từ vựng đủ dùng, đúng chính tả', 'Ngữ pháp: chia động từ, giống, số', 'Đúng mức lịch sự (tu / vous)'],
    po: ['Trả lời đúng câu hỏi, đủ ý', 'Nói liền mạch, ít dừng lâu', 'Từ vựng đủ dùng', 'Ngữ pháp: thì, giống, số', 'Phát âm dễ hiểu'],
  };
  function selfForm(k) { return '<h2>Tự chấm, mỗi mục 0–5</h2><form id="self"><ul class="list">' + CRIT[k].map(function (c, i) { return '<li><label class="item typeRow" style="font-size:1rem;color:inherit"><span>' + c + '</span><select name="c' + i + '">' + [0, 1, 2, 3, 4, 5].map(function (n) { return '<option' + (n === 2 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></li>'; }).join('') + '</ul><p class="muted small">Năm mục này là bản rút gọn để tự soát, không phải thang chấm chính thức.</p><p class="row"><button class="primary">Lưu điểm</button>' + (k === 'pe' ? '<button type="button" id="copy">Chép bài để gửi Claude chấm</button>' : '') + '</p></form>'; }
  function sumForm(f) { return [0, 1, 2, 3, 4].reduce(function (a, i) { return a + +f['c' + i].value; }, 0); }
  function count(t) { return (t.match(/[\p{L}\p{N}][^\s]*/gu) || []).length; }
  function check(t) {
    var out = [], low = t.toLowerCase().replace(/[’]/g, "'");
    [[/(?<![\p{L}])(je|le|la|de|ne|que|me|te|se)\s+((?:[aeiouéèêàâîôœ]|h(?:abi|omm|ôte|ôpi|eure|isto|iver|uil|erb|um|ora|orr))[\p{L}]*)/gu, 'Cần rút gọn trước nguyên âm (j’, l’, d’, n’, qu’…)', /^(je|me|te|se|ne|le|la|de|que)\s+(oui|onze|y\b.*yaourt)/], [/(?<![\p{L}])à\s+(le|les)\s+(?!\p{L}+(er|ir|re)\b)[\p{L}]+/gu, 'à + le = au, à + les = aux'], [/(?<![\p{L}])de\s+(le|les)\s+(?!\p{L}+(er|ir|re)\b)[\p{L}]+/gu, 'de + le = du, de + les = des'], [/(?<![\p{L}])si\s+ils?(?![\p{L}])/gu, 'si + il = s’il'], [/(?<![\p{L}])je\s+(est|a|sont|ont)(?![\p{L}])/gu, 'je đi với suis hoặc ai'], [/(?<![\p{L}])(beaucoup|peu|trop|plus)\s+des\s+[\p{L}]+/gu, 'Sau từ chỉ lượng thường dùng de, không dùng des']].forEach(function (r) { var hit = (low.match(r[0]) || []).filter(function (h) { return !r[2] || !r[2].test(h); }).filter(function (h, i, all) { return all.indexOf(h) === i; }); if (hit.length) out.push([r[1], hit.slice(0, 4)]); });
    return out;
  }
  function pe(m) {
    var ref = m.id + '/pe', mins = MINS[m.lv].pe, d = drafts()[ref] || { t: m.pe.map(function () { return ''; }), used: 0 }, run = false, at = 0, saved = null;
    api.render(back('test/' + m.id, name(m)) + '<h1>' + PART.pe[0] + '</h1><p class="row"><b class="timer" id="time"></b><span class="muted small">Đồng hồ chạy khi bạn bắt đầu gõ. Bài tự lưu.</span></p>' + m.pe.map(function (x, i) { return '<h2>' + (i + 1) + '. ' + x[0] + '</h2><div class="rule"><p lang="fr">' + esc(x[1]) + '</p></div><textarea data-i="' + i + '" lang="fr" spellcheck="false" aria-label="Bài ' + (i + 1) + '" style="min-height:' + (x[2] >= 160 ? 22 : 11) + 'rem">' + esc(d.t[i] || '') + '</textarea><p class="muted small" data-wc="' + i + '"></p>'; }).join('') + '<p class="row"><button class="primary" id="done" type="button">Xong, soát bài</button></p><div id="after"></div>');
    var boxes = [].slice.call(document.querySelectorAll('textarea'));
    function paint() { var s = mins * 60 - d.used; $('time').textContent = clock(s); $('time').classList.toggle('late', s < 0); boxes.forEach(function (b, i) { document.querySelector('[data-wc="' + i + '"]').textContent = count(b.value) + ' / ' + m.pe[i][2] + ' từ'; }); }
    tick = setInterval(function () { if (!run) return; var s = Math.floor((Date.now() - at) / 1000); if (s < 1) return; at += s * 1000; d.used += s; paint(); }, 500);
    boxes.forEach(function (b, i) { b.oninput = function () { if (!run) { run = true; at = Date.now(); } d.t[i] = b.value; setDraft(ref, d); paint(); }; });
    $('done').onclick = function () {
      var all = boxes.map(function (b) { return b.value.trim(); }).filter(Boolean).join('\n\n'), n = count(all); if (n < 10) return api.toast('Bài còn quá ngắn để soát.');
      run = false; var s = api.state(), c = check(all), short = m.pe.map(function (x, i) { return [i + 1, x[2] - count(boxes[i].value)]; }).filter(function (x) { return x[1] > 0; });
      if (!saved) { saved = save(m, 'pe', { pts: null }); streakToast(E.credit(s, api.today(), m.lv === 'B1' ? 20 : 12)); }
      saved.text = all; saved.words = n; saved.sec = d.used; api.save(); setDraft(ref);
      $('after').innerHTML = '<h2>Soát nhanh</h2><ul>' + (short.length ? short.map(function (x) { return '<li>Bài ' + x[0] + ' còn thiếu ' + x[1] + ' từ.</li>'; }).join('') : '<li>Đủ số từ.</li>') + c.map(function (x) { return '<li>' + x[0] + ': <b lang="fr">' + x[1].map(esc).join(', ') + '</b></li>'; }).join('') + '</ul><p class="muted small">Máy chỉ bắt được vài lỗi cơ bản. Hãy gửi Claude để được chấm đầy đủ.</p>' + selfForm('pe');
      $('self').onsubmit = function (e) { e.preventDefault(); saved.pts = sumForm(this); api.save(); api.toast('Đã lưu: ' + saved.pts + ' / 25. Bài nằm trong Lịch sử.'); };
      $('copy').onclick = function () { api.copy('Chấm bài viết DELF ' + m.lv + ' (production écrite) này theo tiêu chí DELF, thang 25. Tôi là người Việt, mục tiêu DELF B1. Chỉ ra lỗi quan trọng nhất kèm cách sửa và giải thích bằng tiếng Việt, rồi viết lại bản tốt hơn ở đúng trình độ ' + m.lv + '.\n\n' + m.pe.map(function (x, i) { return 'ĐỀ ' + (i + 1) + ': ' + x[1] + '\n\nBÀI ' + (i + 1) + ':\n' + boxes[i].value; }).join('\n\n')); };
      $('after').scrollIntoView();
    };
    paint();
  }
  function po(m) {
    var t0 = Date.now(), saved = null, end = 0;
    api.render(back('test/' + m.id, name(m)) + '<h1>' + PART.po[0] + '</h1>' + m.po.map(function (x, i) { return '<h2 lang="fr">' + (i + 1) + '. ' + esc(x[0]) + '</h2><div class="rule"><p lang="fr">' + esc(x[1]) + '</p></div><p class="row"><button type="button" data-min="' + x[2] + '">Bấm giờ ' + x[2] + ' phút</button>' + (m.lv === 'B1' && i === 2 ? '<button type="button" data-min="10">10 phút chuẩn bị</button>' : '') + '</p>'; }).join('') +
      '<p><b class="timer" id="time" aria-live="off"></b></p><h2>Ghi âm</h2><p class="row"><button id="rec" type="button">Bắt đầu ghi âm</button></p><div id="plays"></div><p class="muted small">Bản ghi mất khi bạn rời trang. Bấm tải xuống nếu muốn giữ. Phần đóng vai: nhờ bạn học, gia sư, hoặc bảo Claude đóng vai người đối thoại.</p>' + selfForm('po'));
    document.querySelectorAll('[data-min]').forEach(function (b) { b.onclick = function () { end = Date.now() + b.dataset.min * 60000; }; });
    tick = setInterval(function () { if (!end) return; var x = Math.ceil((end - Date.now()) / 1000); if (x <= 0) { end = 0; $('time').textContent = 'Hết giờ'; api.toast('Hết giờ.'); } else $('time').textContent = clock(x); }, 250);
    var rb = $('rec');
    if (!navigator.mediaDevices || !window.MediaRecorder) { rb.disabled = true; rb.textContent = 'Trình duyệt này không ghi âm được'; }
    rb.onclick = function () {
      if (rec) { rec.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        var here = $('plays'), chunks = []; function off() { st.getTracks().forEach(function (t) { t.stop(); }); }
        if (!here || !document.contains(rb)) return off();
        rec = new MediaRecorder(st); stopRec = off; rec.ondataavailable = function (e) { chunks.push(e.data); };
        rec.onstop = function () { off(); rec = null; rb.textContent = 'Ghi âm lần nữa'; if (!document.contains(here)) return; var u = URL.createObjectURL(new Blob(chunks, { type: chunks[0] && chunks[0].type })), p = document.createElement('p'); p.className = 'row'; p.innerHTML = '<audio controls src="' + u + '"></audio><a download="delf-' + m.id + (/mp4/.test(chunks[0] && chunks[0].type) ? '.m4a' : '.webm') + '" href="' + u + '">Tải xuống</a>'; here.appendChild(p); };
        rec.start(); rb.textContent = 'Dừng ghi âm';
      }).catch(function () { api.toast('Chưa có quyền dùng micro. Hãy cho phép trong trình duyệt rồi bấm lại.'); });
    };
    $('self').onsubmit = function (e) { e.preventDefault(); if (!saved) { saved = save(m, 'po', {}); streakToast(E.credit(api.state(), api.today(), 10)); } saved.pts = sumForm(this); saved.sec = Math.round((Date.now() - t0) / 1000); api.save(); location.hash = '#/delf/test/' + m.id; };
  }

  function sounds() {
    var t = api.today(), before = api.state().log.filter(function (l) { return l.kind === 'sounds' && E.dateKey(new Date(l.t)) !== t; }).length, k = 0, SHOW = 3;
    function draw() {
      var s = SOUNDS[(before * SHOW + k) % SOUNDS.length], end = k === SHOW - 1;
      api.render('<div class="quiz"><div class="quiz-top"><span class="muted">Cách đọc tiếng Pháp</span><button type="button" id="sq">Nghe và viết lại 10 từ</button></div><div class="bar"><i style="width:' + (k + 1) / SHOW * 100 + '%"></i></div><p class="muted small">Nhóm ' + (k + 1) + ' / ' + SHOW + '</p><h1 tabindex="-1">' + s[0] + '</h1><p>' + s[1] + '</p><p class="sound grid" lang="fr">' + s[2].map(function (w) { var x = lib.byWord[w][0]; return '<span>' + api.sayBtn(x.word, x.au) + '<b>' + esc(x.word) + '</b> <span class="muted small">/' + esc(x.ipa) + '/</span></span>'; }).join('') + '</p><p class="muted">Bấm loa, nghe, rồi nhại theo ba lần.</p><p class="row">' + (k ? '<button id="sb" type="button">Quay lại</button>' : '') + '<button class="primary" id="' + (end ? 'sd' : 'sn') + '" type="button">' + (end ? 'Xong, về Hôm nay' : 'Tiếp') + '</button></p></div>');
      if (k) $('sb').onclick = function () { k--; draw(); };
      if (!end) $('sn').onclick = function () { k++; draw(); };
      else $('sd').onclick = function () { var s = api.state(); if (!s.log.some(function (l) { return l.kind === 'sounds' && E.dateKey(new Date(l.t)) === t; })) { s.log.push({ t: Date.now(), kind: 'sounds', title: 'Luyện cách đọc', n: 0, ok: 0, sec: 0, partial: 0, wrong: [] }); E.credit(s, t, 10); api.save(); } location.href = '../../index.html'; };
      $('sq').onclick = function () { var ws = {}; SOUNDS.forEach(function (s) { s[2].forEach(function (w) { ws[w] = lib.byWord[w][0]; }); }); api.start({ kind: 'vocab', title: 'Nghe và viết lại', qs: E.sample(Object.keys(ws), 10).map(function (k) { return E.wordQ(lib, ws[k], 'listen'); }) }); };
    }
    draw();
  }
  function sources() { api.render(back() + '<h1>Nguồn học và đề chính thức</h1>' + SOURCES.map(function (g) { return '<h2>' + g[0] + '</h2><ul class="list">' + g[1].map(function (b) { return '<li><a class="item" target="_blank" rel="noopener" href="' + url(b[1]) + '"><span><b>' + b[0] + '</b><br><span class="muted small">' + b[2] + '</span></span></a></li>'; }).join('') + '</ul>'; }).join('')); }

  function leave() { clearInterval(tick); tick = null; if (rec) { rec.stop(); if (stopRec) stopRec(); rec = null; } }
  function page(p) {
    var a = p[2], m = MOCKS.find(function (x) { return x.id === p[3]; });
    if (a === 'test' && m) return p[4] === 'co' || p[4] === 'ce' ? mcq(m, p[4]) : p[4] === 'pe' ? pe(m) : p[4] === 'po' ? po(m) : test(m);
    ({ taxi: taxi, sounds: sounds, sources: sources }[a] || overview)();
  }
  return { page: page, leave: leave, check: check, taskList: taskList, next: next, daysLeft: function () { return daysTo(api.today(), exam()); }, target: TARGET };
};
