window.IELTS = function (api) {
  'use strict';
  var E = window.Engine, esc = E.esc, DRAFT = 'destination-drafts', TARGET = 'IELTS 7.0–7.5';
  var OWN = window.OWN || {}, HERE = READING.length > 0; // the website has no test papers and no books: they are not ours to publish
  var tests = {}; READING.forEach(function (r) { (tests[r[0]] = tests[r[0]] || []).push({ n: r[0], p: r[1], title: r[2], first: r[3], file: 'tests/' + r[4], key: r[5], orig: OWN.reading + r[6], same: r[7] }); });
  var listen = {}; LISTENING.forEach(function (l) { listen[l[0]] = { n: l[0], file: 'tests/' + l[1], mp3: '../' + l[2], key: l[3], orig: OWN.listening + l[0] + '.pdf' }; });
  var tick = null, rec = null, stopRec = null;

  function url(p) { return encodeURI(p).replace(/#/g, '%23').replace(/\?/g, '%3F'); }
  function isFull(ps) { return ps.length === 3 && ps[0].first === 1 && ps.reduce(function (a, p) { return a + p.key.length; }, 0) === 40; }
  function main3(n) { return (tests[n] || []).filter(function (p) { return p.p <= 3; }); }
  function drafts() { try { return JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } }
  function setDraft(ref, d) { var a = drafts(); if (d) a[ref] = d; else delete a[ref]; try { localStorage.setItem(DRAFT, JSON.stringify(a)); } catch (e) { /* the test still works, only the draft is lost */ } }
  function clock(s) { var a = Math.abs(s); return (s < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); }
  function best(ref) { return api.state().log.filter(function (l) { return l.ref === ref && !l.partial; }).slice(-1)[0]; }
  function exam() { return api.state().settings.exam || '2027-03-20'; }
  function phase(day) { return PLAN.find(function (p) { return day <= p.to; }) || PLAN[PLAN.length - 1]; }
  function daysTo(a, b) { return Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5); }

  function nextPassage() {
    for (var n in tests) for (var i = 0; i < tests[n].length; i++) { var p = tests[n][i]; if (!p.same && !best('R' + n + '-' + p.p) && !best('R' + n)) return n + '/' + p.p; }
    return '1/1';
  }
  function nextFull() { return Object.keys(tests).map(Number).sort(function (a, b) { return b - a; }).find(function (n) { return isFull(main3(n)) && !main3(n).some(function (p) { return p.same || best('R' + n + '-' + p.p); }) && !best('R' + n); }) || 1; }
  function nextListening() { return Object.keys(listen).map(Number).sort(function (a, b) { return b - a; }).find(function (n) { return !best('L' + n); }) || 1; } // later tests follow the current format
  function nextWriting(k) { var list = k === 1 ? TASK1.map(function (t) { return t.id; }) : TASK2.map(function (_, i) { return 't2-' + (i + 1); }); return list.find(function (r) { return !best(r); }) || list[0]; }
  function nextSpeaking() { return SPEAKING.findIndex(function (_, i) { return !best('S' + i); }) + 1 || 1; }
  var TASKS = {
    daily: ['Màn hôm nay trên bản đồ', '4 kỹ năng, 15 phút', function () { return '#/'; }, function (l) { return /^(path|daily)$/.test(l.kind) && !l.partial; }],
    reading: ['Reading: 1 passage, 20 phút', 'chấm tự động', function () { return '#/ielts/reading/' + nextPassage(); }, function (l) { return l.kind === 'reading' && l.n < 20; }],
    reading3: ['Reading: đề đủ 40 câu, 60 phút', 'có quy đổi band', function () { return '#/ielts/reading/' + nextFull(); }, function (l) { return l.kind === 'reading' && l.n === 40; }],
    listening: ['Listening: 1 đề, 40 câu', 'có quy đổi band', function () { return '#/ielts/listening/' + nextListening(); }, function (l) { return l.kind === 'listening'; }],
    writing1: ['Writing Task 1, 20 phút', 'ít nhất 150 từ', function () { return '#/ielts/writing/' + nextWriting(1); }, function (l) { return l.kind === 'writing' && /^t1/.test(l.ref); }],
    writing2: ['Writing Task 2, 40 phút', 'ít nhất 250 từ', function () { return '#/ielts/writing/' + nextWriting(2); }, function (l) { return l.kind === 'writing' && /^t2/.test(l.ref); }],
    speaking: ['Speaking: 1 chủ đề, có ghi âm', '15 phút', function () { return '#/ielts/speaking/' + nextSpeaking(); }, function (l) { return l.kind === 'speaking'; }],
    review: ['Ôn tập và xem lại câu sai của tuần', '20 phút', function () { return '#/review'; }, function (l) { return l.kind === 'review'; }],
  };
  function todayTasks() {
    var t = api.today(), left = daysTo(t, exam()), p = phase(t), dow = (new Date().getDay() + 6) % 7;
    var ks = left >= 0 && left <= 3 ? ['daily', 'review'] : p.days[dow].map(function (k) { return HERE ? k : { reading: 'review', reading3: 'writing2', listening: 'speaking' }[k] || k; }).filter(function (k, i, a) { return a.indexOf(k) === i; }), logs = api.state().log.filter(function (l) { return E.dateKey(new Date(l.t)) === t; });
    return ks.map(function (k) { var x = TASKS[k]; return { title: x[0], sub: x[1], href: x[2](), done: logs.some(x[3]) }; });
  }
  function taskList() { return '<ul class="list">' + todayTasks().map(function (x) { return '<li><a class="item" href="' + x.href + '"><span><b>' + x.title + '</b> <span class="muted small">' + x.sub + '</span></span><span class="' + (x.done ? 'okText' : 'muted') + '">' + (x.done ? 'Đã xong' : 'Mở') + '</span></a></li>'; }).join('') + '</ul>'; }

  function bands(kind) { return api.state().log.filter(function (l) { return l.kind === kind && l.band; }); }
  function overview() {
    var t = api.today(), left = daysTo(t, exam()), p = phase(t), by = {}, st = api.state();
    st.log.forEach(function (l) { if (l.by) Object.keys(l.by).forEach(function (k) { var x = by[k] = by[k] || [0, 0]; x[0] += l.by[k][0]; x[1] += l.by[k][1]; }); });
    function tile(kind, name) { var b = bands(kind).slice(-3); return '<div><b>' + (b.length ? '≈ ' + b[b.length - 1].band : 'Chưa đo') + '</b>' + name + (b.length > 1 ? ' · trước đó ' + b.slice(0, -1).map(function (x) { return x.band; }).join(', ') : '') + '</div>'; }
    var types = Object.keys(by).filter(function (k) { return by[k][1] >= 5; }).sort(function (a, b) { return by[a][0] / by[a][1] - by[b][0] / by[b][1]; });
    api.render('<h1>' + TARGET + '</h1><p>' + (left > 0 ? 'Còn <b>' + left + ' ngày</b> tới ngày thi dự kiến.' : left === 0 ? 'Hôm nay là ngày thi. Chúc bạn làm bài tốt.' : 'Ngày thi dự kiến đã qua. Hãy đặt ngày mới.') + ' <label style="flex-direction:row;align-items:center;gap:.5rem">Ngày thi <input type="date" id="exam" value="' + exam() + '"></label></p>' +
      '<h2>Việc hôm nay</h2>' + taskList() + '<p class="muted">' + p.name + ' · ' + p.mins + '. ' + p.note + '</p>' +
      '<h2>Band gần nhất</h2><div class="tiles">' + tile('listening', 'Listening') + tile('reading', 'Reading') + tile('writing', 'Writing (tự chấm)') + tile('speaking', 'Speaking (tự chấm)') + '</div>' +
      '<p class="muted small">Để đạt trung bình 7.0, một cách thực tế là Listening 7.5, Reading 7.5, Writing 6.5, Speaking 6.5. Để đạt 7.5: hai kỹ năng 8.0 và hai kỹ năng 7.0.</p>' +
      (types.length ? '<h2>Tỉ lệ đúng theo dạng câu, từ yếu đến mạnh</h2><ul class="list">' + types.map(function (k) { return '<li><span class="item typeRow"><span>' + k + '</span><span class="muted">' + by[k][0] + ' / ' + by[k][1] + ' · ' + api.pct(by[k][0], by[k][1]) + '%</span></span></li>'; }).join('') + '</ul>' : '') +
      '<h2>Luyện theo kỹ năng</h2><p class="row"><a class="btn" href="#/ielts/reading">Reading</a><a class="btn" href="#/ielts/listening">Listening</a><a class="btn" href="#/ielts/writing">Writing</a><a class="btn" href="#/ielts/speaking">Speaking</a><a class="btn" href="#/ielts/collocations">Collocations</a>' + (LIBRARY.length ? '<a class="btn" href="#/ielts/library">Sách của bạn</a>' : '') + '</p>' +
      '<h2>Lộ trình</h2><ul class="list">' + PLAN.map(function (x) { return '<li><span class="item typeRow"><span><b>' + x.name + '</b><br><span class="muted small">' + vi(x.from) + (x.to > '2027-06' ? ' đến ngày thi' : ' đến ' + vi(x.to)) + ' · ' + x.mins + '</span></span><span class="muted">' + (x === p ? 'Đang ở đây' : '') + '</span></span></li>'; }).join('') + '</ul>');
    document.getElementById('exam').onchange = function () { if (!this.value) return; api.state().settings.exam = this.value; api.save(); overview(); };
  }
  function vi(d) { return +d.slice(8) + '/' + +d.slice(5, 7); }

  function back(kind, name) { return '<p><a href="#/ielts">IELTS</a>' + (kind ? ' / <a href="#/ielts/' + kind + '">' + name + '</a>' : '') + '</p>'; }
  function away(name, what) { api.render(back() + '<h1>' + name + '</h1><p>Đề đủ 40 câu nằm trên máy tính của bạn, không đưa lên web vì là tài liệu có bản quyền.</p><p>Ở đây bạn vẫn luyện được ' + what + ' trong mỗi màn trên bản đồ.</p><p class="row"><a class="btn primary" href="#/">Mở bản đồ</a></p>'); }
  function readingList() {
    if (!HERE) return away('Reading', 'đọc');
    api.render(back() + '<h1>Reading</h1><p>Làm từng passage 20 phút, hoặc cả đề 60 phút. Đề nằm trong máy bạn, chấm tự động theo đáp án in trong tài liệu.</p><ul class="list">' + Object.keys(tests).map(function (n) {
      var b = best('R' + n), full = isFull(main3(n));
      return '<li class="testRow"><span>' + (full ? '<a href="#/ielts/reading/' + n + '"><b>Đề ' + n + '</b></a>' : '<b>Đề ' + n + '</b>') + (b ? ' <span class="muted">' + b.ok + '/40 · ≈ ' + b.band + '</span>' : full ? '' : ' <span class="muted small">không đủ 40 câu</span>') + '</span><span>' +
        tests[n].map(function (p) { var x = best('R' + n + '-' + p.p); return '<a href="#/ielts/reading/' + n + '/' + p.p + '">' + esc(p.title) + '</a>' + (x ? ' <span class="muted">' + x.ok + '/' + x.n + '</span>' : '') + (p.same ? ' <span class="muted small">(trùng đề ' + p.same.split('-')[0] + ')</span>' : ''); }).join('<br>') + '</span></li>'; }).join('') + '</ul>');
  }
  function listeningList() {
    if (!HERE) return away('Listening', 'nghe');
    api.render(back() + '<h1>Listening</h1><p>196 đề có audio. Các đề số lớn gần với dạng thi hiện nay hơn, nên kế hoạch lấy từ đề 200 trở xuống.</p><div class="sets">' + Object.keys(listen).reverse().map(function (n) { var b = best('L' + n); return '<a href="#/ielts/listening/' + n + '">Đề ' + n + '<br><span class="muted small">' + (b ? b.ok + '/40 · ≈ ' + b.band : 'Chưa làm') + '</span></a>'; }).join('') + '</div>');
  }

  function room(o) {
    var d = drafts()[o.ref] || { a: {}, used: 0 }, qs = [];
    o.parts.forEach(function (p) { p.key.forEach(function (k, i) { qs.push({ n: p.first + i, k: k }); }); });
    api.wide(true);
    api.render('<div class="room"><div class="paper"><div class="row paperTop">' + (o.parts.length > 1 ? o.parts.map(function (p, i) { return '<button type="button" data-part="' + i + '">Passage ' + (i + 1) + '</button>'; }).join('') : '') + '<a id="tab" target="_blank" rel="noopener" href="">Mở đề ở tab mới</a></div><iframe id="pdf" title="Đề bài"></iframe></div>' +
      '<form class="sheet" autocomplete="off"><h1>' + esc(o.title) + '</h1>' + (o.mp3 ? '<audio id="au" controls preload="metadata" src="' + url(o.mp3) + '"></audio><p class="muted small">Đi thi chỉ được nghe một lần. Hãy cố không tua lại.</p>' : '') +
      '<p class="row"><b class="timer" id="time"></b><button type="button" id="go">' + (d.used ? 'Làm tiếp' : 'Bắt đầu tính giờ') + '</button></p><div class="boxes">' + qs.map(function (q) { return '<label><span>' + q.n + '</span><input name="q' + q.n + '" value="' + esc(d.a[q.n] || '') + '" autocapitalize="off" spellcheck="false" aria-label="Câu ' + q.n + '"></label>'; }).join('') + '</div>' +
      '<p class="muted small">True/False/Not Given: gõ T, F, NG. Yes/No: gõ Y, N, NG. Câu trả lời tự lưu, bạn thoát ra rồi làm tiếp được.</p><p class="row"><button class="primary">Nộp bài</button><button type="button" id="clear">Xoá làm lại</button></p></form></div>');
    var f = document.querySelector('.sheet'), time = document.getElementById('time'), go = document.getElementById('go'), au = document.getElementById('au'), run = false, last = 0;
    function show(i) { var p = o.parts[i]; var fr = document.getElementById('pdf'); fr.src = url(p.file) + '#navpanes=0&zoom=' + Math.max(50, Math.min(150, Math.floor((fr.clientWidth - 40) / 8.16))); /* 816 px = letter width at 100% */ document.getElementById('tab').href = url(p.file); document.querySelectorAll('[data-part]').forEach(function (b, j) { b.classList.toggle('primary', i === j); }); }
    document.querySelectorAll('[data-part]').forEach(function (b) { b.onclick = function () { show(+b.dataset.part); }; }); show(0);
    function paint() { var s = o.mins * 60 - d.used; time.textContent = clock(s); time.classList.toggle('late', s < 0); }
    function keep() { qs.forEach(function (q) { d.a[q.n] = f['q' + q.n].value; }); setDraft(o.ref, d); }
    function toggle(x) { run = x; last = Date.now(); go.textContent = x ? 'Tạm dừng' : 'Làm tiếp'; if (!x && au) au.pause(); }
    tick = setInterval(function () { if (!run) return; var s = Math.floor((Date.now() - last) / 1000); if (s < 1) return; last += s * 1000; var before = d.used; d.used += s; paint(); if (d.used % 5 < s) keep(); if (before < o.mins * 60 && d.used >= o.mins * 60) api.toast('Hết giờ. Bạn vẫn viết tiếp được, thời gian quá giờ sẽ được ghi lại.'); }, 500);
    go.onclick = function () { toggle(!run); if (run && au) au.play().catch(function () { api.toast('Không mở được audio của đề này.'); }); };
    if (au) au.onplay = function () { if (!run) toggle(true); };
    f.oninput = function () { if (!run) toggle(true); keep(); };
    document.getElementById('clear').onclick = function () { if (confirm('Xoá mọi câu trả lời và thời gian của bài này?')) { setDraft(o.ref); leave(); room(o); } };
    f.onsubmit = function (e) {
      e.preventDefault(); keep();
      var empty = qs.filter(function (q) { return !d.a[q.n].trim(); }).length;
      if (empty && !confirm('Còn ' + empty + ' câu chưa trả lời. Nộp luôn?')) return;
      if (empty === qs.length) return;
      leave(); result(o, qs, d);
    };
    paint();
  }
  function result(o, qs, d) {
    var given = qs.map(function (q) { return d.a[q.n] || ''; }), marks = E.markTest(qs.map(function (q) { return q.k; }), given), at = Date.now();
    var entry = { t: at, kind: o.kind, ref: o.ref, title: o.title, n: qs.length, sec: d.used, partial: 0 };
    function fill() {
      entry.ok = marks.filter(Boolean).length; entry.by = {}; entry.wrong = [];
      if (qs.length === 40) entry.band = E.band(o.kind, entry.ok);
      qs.forEach(function (q, i) { var x = entry.by[E.qType(q.k[0])] = entry.by[E.qType(q.k[0])] || [0, 0]; x[1]++; if (marks[i]) x[0]++; else entry.wrong.push(['Câu ' + q.n, given[i], q.k[0]]); });
    }
    fill(); setDraft(o.ref);
    var s = api.state(), day = api.today(); s.log.push(entry);
    marks.forEach(function (ok) { if (E.countAnswer(s, day, ok)) api.toast('Đã đủ mục tiêu câu hỏi hôm nay.'); });
    api.save(); draw(); window.scrollTo(0, 0);
    function draw() {
      api.render(back(o.kind, o.kind === 'reading' ? 'Reading' : 'Listening') + '<h1>' + esc(o.title) + '</h1><div class="tiles"><div><b>' + entry.ok + ' / ' + entry.n + '</b>câu đúng</div>' + (entry.band ? '<div><b>≈ ' + entry.band + '</b>band ước lượng</div>' : '') + '<div><b>' + clock(d.used) + '</b>trên ' + o.mins + ' phút</div></div>' +
        (entry.band ? '<p class="muted small">Mốc chính thức trung bình: ' + (o.kind === 'reading' ? '23' : '23') + ' câu là 6.0, 30 câu là 7.0, 35 câu là 8.0. Nửa band là ước lượng của trang này, và mỗi đề thật lệch một chút.</p>' : '') +
        '<p>Đọc lại từng câu sai: tìm chỗ chứa đáp án' + (o.mp3 ? ' trong audio' : ' trong bài') + ', rồi ghi lý do mình sai. Nếu máy chấm sai câu bạn viết đúng, bấm “Tính đúng”.</p>' +
        '<p class="row">' + o.parts.map(function (p, i) { return '<a class="btn" target="_blank" rel="noopener" href="' + url(p.orig) + '">Đề gốc kèm đáp án' + (o.parts.length > 1 ? ' ' + (i + 1) : '') + '</a>'; }).join('') + '</p>' + (o.mp3 ? '<audio controls preload="none" src="' + url(o.mp3) + '"></audio>' : '') +
        '<table class="marks"><thead><tr><th>Câu</th><th>Bạn viết</th><th>Đáp án</th><th></th></tr></thead><tbody>' + qs.map(function (q, i) { return '<tr class="' + (marks[i] ? 'ok' : 'no') + '"><td>' + q.n + '</td><td>' + (esc(given[i]) || '<span class="muted">bỏ trống</span>') + '</td><td>' + esc(q.k[0]) + '</td><td>' + (marks[i] ? 'Đúng' : 'Sai <button type="button" data-fix="' + i + '">Tính đúng</button>') + '</td></tr>'; }).join('') + '</tbody></table><p class="row"><a class="btn primary" href="#/ielts">Về trang IELTS</a></p>');
      document.querySelectorAll('[data-fix]').forEach(function (b) { b.onclick = function () { marks[+b.dataset.fix] = true; var x = s.days[day]; if (x) x.ok++; fill(); api.save(); draw(); }; });
    }
  }

  var CRIT = [['Task', 'Trả lời đủ mọi phần của đề', 'Quan điểm rõ và nhất quán', 'Ý chính được mở rộng và có ví dụ'], ['Coherence', 'Mỗi đoạn một ý trung tâm', 'Các ý nối tiếp hợp lý', 'Từ nối đa dạng, không lạm dụng'], ['Vocabulary', 'Dùng được từ ít phổ biến đúng ngữ cảnh', 'Kết hợp từ tự nhiên', 'Ít lỗi chính tả'], ['Grammar', 'Có nhiều kiểu câu phức', 'Phần lớn câu không có lỗi', 'Dấu câu đúng']];
  function writingList() {
    function row(ref, tag, q) { var b = best(ref); return '<li><a class="item" href="#/ielts/writing/' + ref + '"><span><span class="tag">' + tag + '</span> ' + esc(q) + '</span><span class="muted">' + (b ? b.words + ' từ' + (b.band ? ' · ' + b.band : '') : 'Viết') + '</span></a></li>'; }
    api.render(back() + '<h1>Writing</h1><p>Viết có bấm giờ, tự soát theo tiêu chí Band 7, rồi gửi bài cho Claude chấm chi tiết.</p><h2>Task 2 (40 phút, ít nhất 250 từ)</h2><ul class="list">' + TASK2.map(function (t, i) { return row('t2-' + (i + 1), t[0], t[1]); }).join('') + '</ul><h2>Task 1 (20 phút, ít nhất 150 từ)</h2><ul class="list">' + TASK1.map(function (t) { return row(t.id, 'Table', t.q); }).join('') + '</ul>' + (OWN.samples ? '<p>Đề có biểu đồ đường, cột, tròn, bản đồ: mở <a target="_blank" rel="noopener" href="' + url(OWN.samples) + '">Writing Task 1: bài mẫu</a>.</p>' : ''));
  }
  function writing(ref) {
    var one = TASK1.find(function (t) { return t.id === ref; }), two = TASK2[+ref.replace('t2-', '') - 1]; if (!one && !(two && /^t2-/.test(ref))) return writingList();
    var mins = one ? 20 : 40, min = one ? 150 : 250, d = drafts()[ref] || { text: '', used: 0 }, old = best(ref);
    var q = one ? one.q + ' Summarise the information by selecting and reporting the main features, and make comparisons where relevant.' : two[1] + ' Give reasons for your answer and include any relevant examples from your own knowledge or experience.';
    api.render(back('writing', 'Writing') + '<h1>Writing Task ' + (one ? 1 : 2) + '</h1><div class="rule"><p lang="en">' + esc(q) + '</p>' + (one ? '<table>' + one.table.map(function (r, i) { return '<tr>' + r.map(function (c) { return i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</table>' : '') + '</div>' +
      '<p class="row"><b class="timer" id="time"></b><span class="muted" id="wc"></span></p><textarea id="txt" lang="en" spellcheck="false" aria-label="Bài viết">' + esc(d.text) + '</textarea><p class="muted small">Đồng hồ chạy khi bạn bắt đầu gõ. Bài tự lưu. Kiểm tra chính tả đang tắt, giống lúc thi.</p><p class="row"><button class="primary" id="done" type="button">Xong, tự soát bài</button></p><div id="after"></div>' + (old && old.text ? '<details><summary>Bài nộp lần trước (' + old.words + ' từ)</summary><p style="white-space:pre-wrap" lang="en">' + esc(old.text) + '</p></details>' : ''));
    var txt = document.getElementById('txt'), time = document.getElementById('time'), wc = document.getElementById('wc'), run = false, last = 0, saved = null;
    function count() { return (txt.value.match(/[A-Za-z0-9$£€%][^\s]*/g) || []).length; }
    function paint() { var s = mins * 60 - d.used; time.textContent = clock(s); time.classList.toggle('late', s < 0); wc.textContent = count() + ' / ' + min + ' từ'; }
    tick = setInterval(function () { if (!run) return; var s = Math.floor((Date.now() - last) / 1000); if (s < 1) return; last += s * 1000; d.used += s; paint(); }, 500);
    txt.oninput = function () { if (!run) { run = true; last = Date.now(); } d.text = txt.value; setDraft(ref, d); paint(); };
    document.getElementById('done').onclick = function () {
      var n = count(); if (n < 50) return api.toast('Bài còn quá ngắn để soát (' + n + ' từ).');
      run = false; var c = E.essayCheck(txt.value), s = api.state(), day = api.today();
      if (!saved) { saved = { t: Date.now(), kind: 'writing', ref: ref, title: 'Writing Task ' + (one ? 1 : 2), n: 0, ok: 0, wrong: [], partial: 0 }; s.log.push(saved); if (E.credit(s, day, one ? 15 : 25)) api.toast('Đã đủ mục tiêu câu hỏi hôm nay.'); }
      saved.text = txt.value; saved.words = n; saved.sec = d.used; api.save(); setDraft(ref);
      document.getElementById('after').innerHTML = '<h2>Soát nhanh</h2><ul><li>' + n + ' từ' + (n < min ? ', <b>thiếu ' + (min - n) + ' từ</b>' : ', đủ độ dài') + ', ' + c.paras + ' đoạn, trung bình ' + c.avg + ' từ mỗi câu.</li>' + (c.contractions.length ? '<li>Dạng viết tắt, không hợp văn trang trọng: <b lang="en">' + esc(c.contractions.join(', ')) + '</b></li>' : '') + (c.repeated.length ? '<li>Từ lặp nhiều: <b lang="en">' + esc(c.repeated.join(', ')) + '</b>. Thử từ đồng nghĩa hoặc đại từ.</li>' : '') + '</ul>' +
        '<h2>Tự chấm theo tiêu chí Band 7</h2><form id="self"><div class="crit">' + CRIT.map(function (k, i) { return '<fieldset><legend>' + k[0] + '</legend>' + k.slice(1).map(function (x) { return '<p>' + x + '</p>'; }).join('') + '<select name="c' + i + '" aria-label="Band ' + k[0] + '">' + [5, 5.5, 6, 6.5, 7, 7.5, 8].map(function (b) { return '<option' + (b === 6 ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></fieldset>'; }).join('') + '</div><p class="row"><button class="primary">Lưu điểm tự chấm</button><button type="button" id="copy">Chép bài để gửi Claude chấm</button>' + (OWN.writing ? '<a target="_blank" rel="noopener" href="' + url(OWN.writing) + '">Xem tiêu chí chính thức</a>' : '') + '</p></form><p class="muted small">Tự chấm thường lệch cao. Hãy nhờ Claude hoặc giáo viên chấm lại ít nhất mỗi tuần một bài.</p>';
      document.getElementById('self').onsubmit = function (e) { e.preventDefault(); var f = this; saved.band = E.roundBand([0, 1, 2, 3].map(function (i) { return +f['c' + i].value; })); api.save(); api.toast('Đã lưu: ' + saved.band + '. Bài nằm trong Lịch sử.'); };
      document.getElementById('copy').onclick = function () {
        var t = 'Chấm bài IELTS Writing Task ' + (one ? 1 : 2) + ' này theo 4 tiêu chí chính thức. Mục tiêu của tôi là 7.0–7.5. Cho band từng tiêu chí, chỉ ra 5 lỗi quan trọng nhất kèm cách sửa, rồi viết lại một đoạn ở mức band 7.5.\n\nĐỀ:\n' + q + (one ? '\n' + one.table.map(function (r) { return r.join(' | '); }).join('\n') : '') + '\n\nBÀI (' + n + ' từ, ' + Math.round(d.used / 60) + ' phút):\n' + txt.value;
        api.copy(t);
      };
      document.getElementById('after').scrollIntoView();
    };
    paint();
  }

  function speakingList() { api.render(back() + '<h1>Speaking</h1><p>Mỗi chủ đề gồm Part 1, 2, 3. Ghi âm, nghe lại, rồi nói lại lần hai.</p><ul class="list">' + SPEAKING.map(function (s, i) { var b = best('S' + i); return '<li><a class="item" href="#/ielts/speaking/' + (i + 1) + '"><span><b>' + s.t + '</b> <span class="muted small" lang="en">' + esc(s.cue) + '</span></span><span class="muted">' + (b ? 'Đã luyện' + (b.band ? ' · ' + b.band : '') : 'Mở') + '</span></a></li>'; }).join('') + '</ul>'); }
  function speaking(i) {
    var s = SPEAKING[i]; if (!s) return speakingList(); var t0 = Date.now(), saved = null;
    function qs(a) { return '<ul lang="en">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
    api.render(back('speaking', 'Speaking') + '<h1>' + s.t + '</h1><h2>Part 1: mỗi câu 20–30 giây</h2>' + qs(s.p1) + '<h2>Part 2: chuẩn bị 1 phút, nói 1–2 phút</h2><div class="rule"><p lang="en"><b>' + esc(s.cue) + '</b> You should say:</p>' + qs(s.pts) + '</div><p class="row"><button id="prep" type="button">Bấm giờ: 1 phút chuẩn bị, 2 phút nói</button><b class="timer" id="time"></b></p><h2>Part 3: mỗi câu 40–60 giây</h2>' + qs(s.p3) +
      '<h2>Ghi âm</h2><p class="row"><button id="rec" type="button">Bắt đầu ghi âm</button></p><div id="plays"></div><p class="muted small">Bản ghi chỉ ở trong trang này và mất khi bạn rời trang. Bấm tải xuống nếu muốn giữ.</p>' +
      '<h2>Nghe lại và tự chấm</h2><ul><li>Có chỗ nào dừng lâu để tìm từ không?</li><li>Có lặp một từ nối (so, and, I think) quá nhiều không?</li><li>Thì quá khứ và số nhiều có đúng không?</li><li>Phụ âm cuối (-s, -ed, -t, -d) có nghe rõ không?</li></ul><form class="row" id="self"><label>Band tự chấm<select name="b">' + [5, 5.5, 6, 6.5, 7, 7.5, 8].map(function (b) { return '<option' + (b === 6 ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></label><button class="primary" style="align-self:end">Hoàn thành chủ đề</button></form>' + (OWN.speaking ? '<p><a target="_blank" rel="noopener" href="' + url(OWN.speaking) + '">Xem tiêu chí chính thức</a></p>' : ''));
    var time = document.getElementById('time'), end = 0, stage = 0;
    document.getElementById('prep').onclick = function () { stage = 1; end = Date.now() + 60000; };
    tick = setInterval(function () { if (!stage) return; var x = Math.ceil((end - Date.now()) / 1000); if (x <= 0) { if (stage === 1) { stage = 2; end = Date.now() + 120000; x = 120; api.toast('Bắt đầu nói.'); } else { stage = 0; time.textContent = 'Hết giờ'; api.toast('Hết 2 phút.'); return; } } time.textContent = (stage === 1 ? 'Chuẩn bị ' : 'Nói ') + clock(x); }, 250);
    var rb = document.getElementById('rec');
    if (!navigator.mediaDevices || !window.MediaRecorder) { rb.disabled = true; rb.textContent = 'Trình duyệt này không ghi âm được'; }
    rb.onclick = function () {
      if (rec) { rec.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        var here = document.getElementById('plays'), chunks = [];
        function off() { st.getTracks().forEach(function (t) { t.stop(); }); }
        if (!here || !document.contains(rb)) return off(); // left the page while the permission box was open
        rec = new MediaRecorder(st); stopRec = off;
        rec.ondataavailable = function (e) { chunks.push(e.data); };
        rec.onstop = function () { off(); rec = null; rb.textContent = 'Ghi âm lần nữa'; if (!document.contains(here)) return; var u = URL.createObjectURL(new Blob(chunks, { type: chunks[0] && chunks[0].type })), p = document.createElement('p'); p.className = 'row'; p.innerHTML = '<audio controls src="' + u + '"></audio><a download="speaking-' + s.t.toLowerCase() + (/mp4/.test(chunks[0] && chunks[0].type) ? '.m4a' : '.webm') + '" href="' + u + '">Tải xuống</a>'; here.appendChild(p); };
        rec.start(); rb.textContent = 'Dừng ghi âm';
      }).catch(function () { api.toast('Chưa có quyền dùng micro. Hãy cho phép trong trình duyệt rồi bấm lại.'); });
    };
    document.getElementById('self').onsubmit = function (e) {
      e.preventDefault(); var st = api.state(), day = api.today();
      if (!saved) { saved = { t: Date.now(), kind: 'speaking', ref: 'S' + i, title: 'Speaking: ' + s.t, n: 0, ok: 0, wrong: [], partial: 0, sec: Math.round((Date.now() - t0) / 1000) }; st.log.push(saved); if (E.credit(st, day, 10)) api.toast('Đã đủ mục tiêu câu hỏi hôm nay.'); }
      saved.band = +this.b.value; api.save(); location.hash = '#/ielts';
    };
  }

  function library() { api.render(back() + '<h1>Sách của bạn</h1><p>Mở thẳng từ thư mục 11_IELTS-and-English trên máy.</p>' + LIBRARY.map(function (g) { return '<h2>' + g[0] + '</h2><ul class="list">' + g[1].map(function (b) { return '<li><a class="item" target="_blank" rel="noopener" href="' + url(b[1]) + '"><span><b>' + b[0] + '</b><br><span class="muted small">' + b[2] + '</span></span></a></li>'; }).join('') + '</ul>'; }).join('')); }
  function collocations() {
    var cs = api.lib.phrasals.filter(function (p) { return p.lv === 'IELTS'; }), groups = {}; cs.forEach(function (c) { (groups[c.group] = groups[c.group] || []).push(c); });
    api.render(back() + '<h1>Collocations cho IELTS</h1><p>Cụm từ dùng được ngay trong Writing và Speaking. “Bài hôm nay” tự thêm dần 2 cụm mỗi ngày.</p>' + Object.keys(groups).map(function (g) { return '<h2>' + g + '</h2><p><button type="button" data-g="' + g + '">Luyện ' + groups[g].length + ' cụm</button></p>' + groups[g].map(function (c) { return '<p><b lang="en">' + esc(c.pv) + '</b>: ' + esc(c.vi) + '<br><i class="small" lang="en">' + esc(c.s.replace('___', c.a)) + '</i></p>'; }).join(''); }).join(''));
    document.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { var x = groups[b.dataset.g]; api.start({ kind: 'vocab', title: 'Collocations: ' + b.dataset.g, qs: E.shuffle(x).map(function (c) { return E.phrasalQ(api.lib, c, 'choice'); }).concat(E.shuffle(x).map(function (c) { return E.phrasalQ(api.lib, c, 'type'); })) }); }; });
  }

  function leave() { clearInterval(tick); tick = null; api.wide(false); if (rec) { rec.stop(); if (stopRec) stopRec(); rec = null; } }
  function page(p) {
    var a = p[2], b = p[3], c = p[4];
    if (a === 'reading') {
      var ps = main3(b), one = (tests[b] || []).find(function (x) { return x.p === +c; });
      if (one) return room({ ref: 'R' + b + '-' + c, kind: 'reading', title: one.title, mins: 20, parts: [one] });
      if (isFull(ps)) return room({ ref: 'R' + b, kind: 'reading', title: 'Reading đề ' + b, mins: 60, parts: ps });
      return readingList();
    }
    if (a === 'listening') { var l = listen[b]; return l ? room({ ref: 'L' + b, kind: 'listening', title: 'Listening đề ' + b, mins: 32, mp3: l.mp3, parts: [{ file: l.file, orig: l.orig, first: 1, key: l.key }] }) : listeningList(); }
    if (a === 'writing') return b ? writing(b) : writingList();
    if (a === 'speaking') return b ? speaking(+b - 1) : speakingList();
    if (a === 'library') return library();
    if (a === 'collocations') return collocations();
    overview();
  }
  return { page: page, leave: leave, taskList: taskList, next: function () { var x = todayTasks().find(function (k) { return !k.done && k.href !== '#/'; }); return x && x.href; }, daysLeft: function () { return daysTo(api.today(), exam()); }, target: TARGET };
};
