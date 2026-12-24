(function () {
  'use strict';
  var C = window.COURSE, FR = C.id === 'fr', L = C.lang, E = window.Engine, esc = E.esc, app = document.getElementById('app');
  var lib = E.library({ VOCAB: window.VOCAB, GRAMMAR: window.GRAMMAR, TOPICS: window.TOPICS, PHRASALS: window.PHRASALS, COLLOCATIONS: window.COLLOCATIONS, VERBS: window.VERBS });
  var STORE = C.store, SET = 20;

  var state = load(), saveFailed = false;
  function load() {
    try { var s = JSON.parse(localStorage.getItem(STORE)); if (E.validState(s)) return s; } catch (e) { /* first visit, or storage blocked */ }
    return E.newState();
  }
  function save() {
    if (state.log.length > 1500) state.log.splice(0, state.log.length - 1500);
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch (e) { if (!saveFailed) { saveFailed = true; toast('Trình duyệt không lưu được tiến độ. Hãy vào Lịch sử và tải bản sao lưu.'); } }
  }
  window.addEventListener('storage', function (e) { if (e.key === STORE && !session) { state = load(); route(); } });

  function today() { return E.dateKey(new Date()); }
  function toast(t) { var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4500); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function bar(a, b) { return '<div class="bar"><i style="width:' + Math.min(100, pct(a, b)) + '%"></i></div>'; }
  function render(html) { app.innerHTML = html; }
  function on(sel, ev, fn) { app.querySelectorAll(sel).forEach(function (n) { n.addEventListener(ev, fn); }); }

  var canSay = 'speechSynthesis' in window;
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
  function voice() { return canSay && speechSynthesis.getVoices().find(function (v) { return (FR ? /^fr[-_]/i : /^en[-_]/i).test(v.lang); }); }
  if (canSay) speechSynthesis.getVoices(); // starts loading the voice list
  var player = new Audio();
  function say(t, id, rate) {
    if (id) { if (canSay) speechSynthesis.cancel(); player.src = 'audio/' + id + '.mp3'; player.playbackRate = rate || 1; player.play().catch(function (e) { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') toast('Không mở được tệp âm thanh.'); }); return; }
    if (!canSay || (FR && !voice())) return; player.pause(); speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t), v = voice(); u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; u.rate = .9; speechSynthesis.speak(u);
  }
  function sayBtn(t, id) { return id || (canSay && (!FR || voice())) ? '<button class="say" type="button" data-au="' + (id || '') + '" data-say="' + esc(t) + '" aria-label="Nghe ' + esc(t) + '">' + ICON + '</button>' : '<span></span>'; }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-say]'); if (b) say(b.dataset.say, b.dataset.au); });

  function chrome() {
    var t = today(), s = E.streak(state, t), n = E.dueKeys(state, t).length;
    document.getElementById('streak').textContent = s.now + ' ngày streak';
    document.getElementById('due').textContent = n || '';
    document.body.classList.toggle('focus', !!session); // only the question on screen during a session
    var here = '#/' + (location.hash.split('/')[1] || ''); if (!/^#\/(review|history|)$/.test(here)) here = '#/more';
    document.querySelectorAll('nav a').forEach(function (a) { if (a.getAttribute('href') === here && !session) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  var plan = (window.IELTS || window.DELF)({ state: function () { return state; }, save: function () { save(); chrome(); }, render: render, toast: toast, today: today, pct: pct, lib: lib, start: start, say: say, sayBtn: sayBtn, wrongList: wrongList,
    wide: function (x) { app.classList.toggle('wide', x); },
    copy: copy });
  function copy(t) {
      function old() { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var ok = document.execCommand('copy'); a.remove(); toast(ok ? 'Đã chép. Dán vào Claude để được chấm.' : 'Không chép được. Hãy chọn và chép bài bằng tay.'); }
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Đã chép. Dán vào Claude để được chấm.'); }, old); else old();
  }

  var session = null;
  var game = PathGame({ state: function () { return state; }, save: save, render: render, toast: toast, today: today, lib: lib, start: start, sayBtn: sayBtn, say: say, ICON: ICON, hud: hud, bindHud: bindHud, next: function () { next(); }, cleared: function (q) { cleared(q); }, accents: FR ? '<p class="accents">' + 'éèêëàâçùûîïôœ’'.split('').map(function (c) { return '<button type="button" tabindex="-1">' + c + '</button>'; }).join('') + '</p>' : '', bindAccents: bindAccents, copy: function (t) { copy(t); }, check: plan.check, quiet: function () { player.pause(); }, sound: sound, time: time });
  function start(o) {
    if (!o.qs.length) return toast('Chưa có câu hỏi nào cho lựa chọn này.');
    session = Object.assign({ i: 0, ok: 0, n: 0, clear: 0, combo: 0, best: 0, wrong: [], t0: Date.now(), total: o.qs.length, answers: [], back: location.hash || '#/' }, o);
    session.qs = o.qs.slice();
    ask(); chrome(); window.scrollTo(0, 0);
  }
  window.Game = { q: function () { return session && session.qs[session.i]; } }; // for the tests
  function kindName(k) { return { daily: 'Bài hôm nay', grammar: 'Ngữ pháp', vocab: 'Từ vựng', review: 'Ôn tập', test: 'Kiểm tra', placement: 'Kiểm tra đầu vào', reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: 'Speaking', verbs: 'Chia động từ', co: 'Nghe hiểu', ce: 'Đọc hiểu', pe: 'Viết', po: 'Nói', taxi: 'Bài trong sách', sounds: 'Cách đọc', quick: '5 câu', path: 'Màn chơi' }[k] || k; }

  var ACCENTS = '<p class="accents">' + 'éèêëàâçùûîïôœ’'.split('').map(function (c) { return '<button type="button" tabindex="-1">' + c + '</button>'; }).join('') + '</p>';
  function bindAccents(box) { on('.accents button', 'click', function () { if (box.readOnly) return; box.setRangeText(this.textContent, box.selectionStart, box.selectionEnd, 'end'); box.focus(); box.dispatchEvent(new Event('input')); }); }

  var SOUND = 'game-sound', ac = null; function loud() { try { return localStorage.getItem(SOUND) !== 'off'; } catch (e) { return true; } }
  function sound(k) {
    if (!loud() || !window.AudioContext) return;
    try { ac = ac || new AudioContext(); var t = ac.currentTime; ({ ok: [660, 880], no: [220, 180], win: [523, 659, 784, 1047] })[k].forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = k === 'no' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(.09, t + i * .09 + .015); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .2); o.connect(g).connect(ac.destination); o.start(t + i * .09); o.stop(t + i * .09 + .22); }); } catch (e) { /* no sound */ }
  }
  function hud(s, q) {
    var back = s.qs.slice(s.i).filter(function (x) { return x.again; }).length;
    return '<div class="quiz-top"><button type="button" id="quit" title="' + (s.exam ? 'Bỏ bài kiểm tra' : 'Dừng') + '" aria-label="' + (s.exam ? 'Bỏ bài kiểm tra' : 'Dừng') + '">✕</button>' + bar(s.exam ? s.i : s.clear, s.total) + '<b class="count-up">' + (s.exam ? s.i + 1 : s.clear) + ' / ' + s.total + '</b><b class="combo"' + (s.combo > 2 ? '' : ' hidden') + '>×' + s.combo + '</b><button type="button" id="mute" aria-pressed="' + !loud() + '" title="Tắt hoặc bật tiếng" aria-label="Tắt tiếng">' + (loud() ? '♪' : '✕♪') + '</button></div>' + (q.again ? '<p class="redo">Làm lại câu sai, còn ' + back + '</p>' : '');
  }
  function bindHud() {
    document.getElementById('quit').onclick = function () { if (session.kind === 'path') { game.leave(); game.keep(session); session = null; save(); chrome(); if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/'; return; } var b = session.back, n = session.n; finish(true); if (!n) location.hash === b ? route() : (location.hash = b); };
    document.getElementById('mute').onclick = function () { try { localStorage.setItem(SOUND, loud() ? 'off' : 'on'); } catch (e) { /* stays on */ } this.setAttribute('aria-pressed', !loud()); this.textContent = loud() ? '♪' : '✕♪'; };
  }

  function ask() {
    var s = session, q = s.qs[s.i]; s.open = true; window.scrollTo(0, 0);
    if (/^(info|write|speak)$/.test(q.kind)) { game.show(s, q); return bindHud(); }
    var once = q.ctx && q.ctx.once && !q.again ? (s.heard === q.ctx.au ? 2 : 1) : 0;
    var body = q.kind === 'choice'
      ? '<div class="options' + (q.fixed ? ' three' : '') + '">' + q.options.map(function (o, i) { return '<button type="button" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o) + '</span></button>'; }).join('') + '</div>'
      : (q.kind === 'listen' ? '<p>' + sayBtn(q.say, q.au) + ' <span class="muted">Bấm loa để nghe lại.' + (q.hint ? ' Nghĩa: ' + esc(q.hint) : '') + '</span></p>' : q.showHint ? '<p class="hint">' + esc(q.hint) + '</p>' : '') +
        '<form class="answer">' + (q.sent ? '<textarea name="a" rows="2" autocapitalize="off" spellcheck="false" lang="' + L + '" aria-label="Câu của bạn"></textarea>' : '<input name="a" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu trả lời">') + '<button class="primary">' + (s.exam ? 'Trả lời' : 'Kiểm tra') + '</button></form>' + (FR ? ACCENTS : '');
    render('<div class="quiz stage">' + hud(s, q) + '<div class="q-body' + (q.ctx ? ' two' : '') + '">' + (q.ctx ? game.doc(q.ctx, once, once === 1 ? s.qs.slice(s.i + 1).filter(function (x) { return !x.again && x.ctx && x.ctx.au === q.ctx.au; }).map(function (x) { return x.text; }) : []) : '') + '<div class="q-main"><p class="q-label">' + q.label + '</p><div class="prompt" lang="' + (q.sent ? 'vi' : L) + '">' + q.prompt + '</div>' + body + '</div></div><div class="q-foot" id="fb" aria-live="polite"></div></div>');
    bindHud(); var slow = document.getElementById('slow'); if (slow) slow.onclick = function () { say('', q.ctx.au, .75); };
    var disc = document.getElementById('once'); if (disc) disc.onclick = function () { s.heard = q.ctx.au; disc.disabled = true; document.getElementById('onceText').textContent = 'Đang phát. Nghe kỹ nhé!'; player.onended = function () { var x = document.getElementById('onceText'); if (x) x.textContent = 'Đã nghe'; player.onended = null; }; say('', q.ctx.au); };
    if (q.ctx && q.ctx.au && !once && s.heard !== q.ctx.au) { s.heard = q.ctx.au; say('', q.ctx.au); }
    if (q.kind === 'choice') { on('.options button', 'click', function () { answer(+this.dataset.i); }); app.focus({ preventScroll: true }); }
    else {
      var box = app.querySelector('[name=a]'), form = app.querySelector('form');
      form.onsubmit = function (e) { e.preventDefault(); if (!s.open) return; var v = box.value; if (v.trim()) answer(v); else if (s.exam && confirm('Bỏ trống câu này?')) answer(''); };
      if (q.sent) box.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } };
      box.focus({ preventScroll: true }); bindAccents(box);
      if (q.kind === 'listen') say(q.say, q.au);
    }
  }

  var CHEER = ['Đúng!', 'Chuẩn!', 'Quá tốt!', 'Chính xác!'];
  function answer(v) {
    var s = session, q = s.qs[s.i]; if (!s.open) return; s.open = false;
    var choice = q.kind === 'choice', j = choice ? { ok: v === q.answer } : E.judge(v, q), ok = j.ok || !!(q.sent && j.note), first = !q.again;
    var yours = choice ? q.options[v] : v, right = choice ? q.options[q.answer] : q.accept[0], t = today(), full = false;
    if (first) {
      s.n++; if (ok) s.ok++; else s.wrong.push([q.text, yours, right]);
      s.answers.push({ q: q, ok: ok });
      if (q.key[0] === 'x') game.answered(s, q, ok); else if (s.kind !== 'placement' && (q.key[0] !== 'g' || !ok || state.srs[q.key])) E.grade(state, q.key, ok, t);
      full = E.countAnswer(state, t, ok);
    }
    if (s.exam) { save(); return next(); }
    s.combo = ok ? s.combo + 1 : 0; s.best = Math.max(s.best, s.combo);
    if (ok) s.clear++; else s.qs.push(Object.assign({}, q, { again: 1 }));
    if (s.kind === 'path') game.keep(s); save(); if (full && s.kind !== 'path') toast('Đã đủ mục tiêu câu hỏi hôm nay.'); sound(ok ? 'ok' : 'no');
    app.querySelector('.quiz-top .bar i').style.width = pct(s.clear, s.total) + '%'; app.querySelector('.count-up').textContent = s.clear + ' / ' + s.total;
    var cb = app.querySelector('.combo'); cb.hidden = s.combo < 3; cb.textContent = '×' + s.combo;
    if (choice) app.querySelectorAll('.options button').forEach(function (b, i) { b.disabled = true; if (i === q.answer) b.classList.add('right'); else if (i === v) b.classList.add('wrong'); });
    else { app.querySelector('[name=a]').readOnly = true; app.querySelector('.answer button').hidden = true; if (FR) app.querySelector('.accents').hidden = true; }
    var more = q.ctx && q.ctx.lines && !s.qs.slice(s.i + 1).some(function (x) { return x.ctx && x.ctx.au === q.ctx.au; });
    var tail = q.sent ? (ok ? '<p lang="' + L + '"><b>' + esc(right) + '</b></p>' : game.diff(v, right)) + '<p>' + esc(q.vi) + '</p>' : q.why ? '<p>' + q.why + '</p>' : '';
    document.getElementById('fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><p><strong>' + (ok ? CHEER[s.n % CHEER.length] + (s.combo > 2 ? ' Combo ×' + s.combo : '') : 'Chưa đúng, sẽ gặp lại ở cuối') + '</strong>' + (j.note ? (ok ? ' Chú ý dấu.' : ' Sai dấu.') : '') +
      (ok && !j.note || q.sent ? '' : ' Đáp án: <b lang="' + L + '">' + esc(right) + '</b>') + '</p>' + tail + '</div><p class="row">' + (q.say || q.au ? sayBtn(q.say, q.au) : '') + (more ? '<button type="button" id="lines">Xem lời</button>' : '') + (q.sent && !ok ? '<button type="button" id="mine">Câu tôi cũng đúng</button>' : '') + '<button class="primary" id="next" type="button">Tiếp tục</button></p>';
    var nx = document.getElementById('next'); nx.onclick = next; nx.focus({ preventScroll: true }); chrome();
    if (more) document.getElementById('lines').onclick = function () { app.querySelector('.ctx').outerHTML = game.lines(q.ctx); this.remove(); };
    var mine = document.getElementById('mine'); if (mine) mine.onclick = function () { s.qs.pop(); s.clear++; if (first) { s.ok++; s.wrong.pop(); state.days[t].ok++; game.answered(s, q, true); } if (s.kind === 'path') game.keep(s); save(); next(); };
  }
  function next() { // a recording that plays once goes on while its questions are answered
    var a = session.qs[session.i].ctx, b = session.qs[session.i + 1]; if (!(a && a.once && b && b.ctx === a && !b.again)) player.pause(); session.i++; if (session.i < session.qs.length) { ask(); if (session.kind === 'path' && Study.load().short[today()] && session.n === 5 && !session.told) { session.told = 1; toast('Đủ bản ngắn rồi. Bạn dừng được, màn này sẽ chờ bạn.'); } } else finish(false); }
  function cleared(q) { var s = session; s.clear++; s.open = false; E.credit(state, today(), 1); game.keep(s); save(); next(); }

  function record(s, partial) {
    if (!s.n || s.logged || s.kind === 'path') return; s.logged = true;
    if (s.unit && !partial) { var u = state.units[s.unit] || {}; state.units[s.unit] = { best: Math.max(u.best || 0, pct(s.ok, s.n)), last: Date.now() }; }
    if (s.kind === 'daily') { // the daily mix covers a whole unit, so credit it
      var g = {}; s.answers.forEach(function (a) { if (a.q.unit) { var x = g[a.q.unit] = g[a.q.unit] || [0, 0]; x[1]++; if (a.ok) x[0]++; } });
      Object.keys(g).forEach(function (id) { if (g[id][1] < 5) return; var u = state.units[id] || {}; state.units[id] = { best: Math.max(u.best || 0, pct(g[id][0], g[id][1])), last: Date.now() }; });
    }
    state.log.push({ t: s.t0, kind: s.kind, title: s.title, n: s.n, ok: s.ok, sec: Math.round((Date.now() - s.t0) / 1000), partial: partial ? 1 : 0, wrong: s.wrong.slice(0, 40) });
    save();
  }
  window.addEventListener('pagehide', function () { if (session) record(session, session.n < session.total); });

  function wrongList(w) { return '<ol class="wrongs">' + w.map(function (x) { return '<li><span lang="' + L + '">' + esc(x[0]) + '</span><br><span class="muted">Bạn trả lời:</span> ' + (esc(x[1]) || '(bỏ trống)') + ' · <span class="muted">Đáp án:</span> <b>' + esc(x[2]) + '</b></li>'; }).join('') + '</ol>'; }
  function time(sec) { return sec < 60 ? sec + ' giây' : Math.floor(sec / 60) + ' phút' + (sec % 60 ? ' ' + sec % 60 + ' giây' : ''); }

  function finish(quit) {
    var s = session, partial = quit && s.n < s.total; record(s, partial); session = null; chrome();
    if (s.kind === 'path') { game.finish(s); chrome(); app.focus({ preventScroll: true }); return window.scrollTo(0, 0); }
    if (!s.n) return;
    var st = E.streak(state, today()), live = {}, boxes, need;
    live[C.id] = state; boxes = window.Study ? Study.board(live) : []; need = window.Study ? Study.book(live).need(C.id, today()) : state.settings.goal; var left = need - E.work(state.days[today()]);
    render('<div class="quiz"><h1>' + (partial ? 'Đã dừng: ' : 'Xong: ') + esc(s.title) + '</h1><div class="tiles"><div><b>' + s.ok + ' / ' + s.n + '</b>câu đúng</div><div><b>' + pct(s.ok, s.n) + '%</b>tỉ lệ đúng</div><div><b>' + time(Math.round((Date.now() - s.t0) / 1000)) + '</b>thời gian</div><div><b>' + st.now + '</b>ngày streak</div></div>' +
      (s.done && !partial ? s.done(s) : '') +
      '<ul class="board">' + boxes.map(function (b) { return '<li class="' + (b.done ? 'on' : '') + '">' + b.name + (b.done ? ' ✓' : '') + '</li>'; }).join('') + '</ul><p>' + (st.today ? '<b>Bạn thắng hôm nay rồi. +1 streak!</b>' : left > 0 && boxes.some(function (b) { return b.id === C.id && !b.done; }) ? 'Còn ' + left + ' câu nữa là xong ô này.' : '') + '</p>' +
      (s.wrong.length ? '<details class="review"><summary>Xem lại ' + s.wrong.length + ' câu sai</summary>' + (s.kind === 'placement' ? '' : '<p class="muted">Các câu này đã vào mục Ôn tập và sẽ gặp lại vào ngày mai.</p>') + wrongList(s.wrong) + '</details>' : '<p>Không sai câu nào.</p>') +
      '<p class="row"><a class="btn primary" href="../../index.html">' + (boxes.some(function (b) { return !b.done; }) ? 'Về Hôm nay, chọn ô tiếp' : 'Về Hôm nay') + '</a><button type="button" id="again">Làm tiếp ở mục này</button></p></div>');
    document.getElementById('again').onclick = function () { if (location.hash === s.back || (!location.hash && s.back === '#/')) route(); else location.hash = s.back; };
    app.focus(); window.scrollTo(0, 0);
  }

  document.addEventListener('keydown', function (e) {
    if (!session || !session.open || e.ctrlKey || e.altKey || e.metaKey) return;
    var q = session.qs[session.i];
    if (q.kind === 'choice' && /^[1-9]$/.test(e.key) && +e.key <= q.options.length) { e.preventDefault(); answer(+e.key - 1); }
  });

  function startDaily() { start({ kind: 'daily', title: 'Bài hôm nay', qs: E.dailyQs(lib, state, today(), !!voice()) }); }
  function startPlacement() {
    start({ kind: 'placement', title: 'Kiểm tra đầu vào', exam: true, qs: E.placementQs(lib), done: function (s) {
      var r = {}; E.LV.forEach(function (l) { r[l] = 0; }); s.answers.forEach(function (a) { if (a.ok) r[a.q.lv]++; });
      state.settings.level = E.placementLevel(r); save();
      return '<h2>Gợi ý: bắt đầu từ ' + state.settings.level + '</h2><p>' + E.LV.map(function (l) { return l + ': ' + r[l] + '/8'; }).join(' · ') + '</p><p class="muted">Đây chỉ là ước lượng từ ' + E.LV.length * 8 + ' từ vựng, không phải chứng nhận trình độ. Bạn đổi cấp độ được ở mục Luyện thêm.</p>';
    } });
  }

  function home() { return game.has ? game.map() : more(); }
  function more() {
    var goal = state.settings.goal, due = E.dueKeys(state, today()).length;
    var tiles = [['#/' + C.home, FR ? 'Đề và kỹ năng' : 'IELTS 4 kỹ năng', FR ? 'nghe, đọc, viết, nói, sách' : 'đề đủ 40 câu, viết, nói'], ['#/grammar', 'Ngữ pháp', lib.units.length + ' bài'], ['#/vocab', 'Từ vựng', lib.words.length.toLocaleString('vi') + ' từ']].concat(FR ? [['#/verbs', 'Chia động từ', lib.verbs.length + ' động từ'], ['#/delf/sounds', 'Cách đọc', 'nghe và nhại theo']] : [['#/ielts/collocations', 'Cụm từ hay dùng', 'cho Writing và Speaking']], [['#/test', 'Kiểm tra', '10, 20 hoặc 40 câu'], ['#/dict', 'Tra từ', 'không cần mạng']]);
    render('<h1>Luyện thêm</h1><p class="muted">Không bắt buộc. Mỗi ngày qua một màn trên <a href="#/">bản đồ</a> là đủ.</p><div class="tilesGrid"><button class="tile hot" id="daily" type="button"><b>20 câu trộn</b><span>' + (due ? due + ' câu ôn đến hạn, ' : '') + 'ngữ pháp, từ mới</span></button>' + tiles.map(function (x) { return '<a class="tile" href="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></a>'; }).join('') + '</div>' +
      '<details class="fold"><summary>Cài đặt và tiến độ từ vựng</summary><h2>Cài đặt</h2><div class="row"><label>Cấp độ đang học<select id="lv">' + E.LV.map(function (l) { return '<option' + (l === state.settings.level ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label>' +
      '<label>Mục tiêu mỗi ngày<select id="goal">' + [10, 20, 30, 50, 80].map(function (g) { return '<option value="' + g + '"' + (g === goal ? ' selected' : '') + '>' + g + ' câu</option>'; }).join('') + '</select></label>' +
      '<button id="place" type="button" style="align-self:end">Kiểm tra đầu vào</button>' + '</div>' +
      '<h2>Tiến độ từ vựng</h2><ul class="list">' + E.LV.map(function (l) {
        var ws = lib.byLevel[l], a = 0, b = 0; ws.forEach(function (w) { var c = state.srs[w.key]; if (c) { a++; if (c.b >= 4) b++; } });
        return '<li><a class="item" href="#/vocab/' + l + '"><span><b>' + l + '</b> <span class="muted">đã học ' + a + ' trong ' + ws.length + ' từ, nhớ lâu ' + b + '</span></span><span class="muted">' + pct(a, ws.length) + '%</span></a></li>'; }).join('') + '</ul>' +
      '<p class="muted small">“Nhớ lâu” là từ bạn trả lời đúng nhiều lần, cách nhau tới 2 tuần.</p></details>');
    document.getElementById('daily').onclick = startDaily;
    document.getElementById('place').onclick = startPlacement;
    document.getElementById('lv').onchange = function () { state.settings.level = this.value; save(); more(); };
    document.getElementById('goal').onchange = function () { state.settings.goal = +this.value; var x = state.days[today()]; if (x && E.work(x) >= state.settings.goal) x.done = 1; save(); more(); chrome(); };
  }

  function levelTabs(base, cur, levels) { return '<div class="levels">' + (levels || E.LV).map(function (l) { return '<a href="#/' + base + '/' + l + '"' + (l === cur ? ' aria-current="page"' : '') + '>' + l + '</a>'; }).join('') + '</div>'; }

  function grammar(a) {
    var u = lib.unit[a];
    if (u) {
      var p = state.units[u.id];
      render('<p><a href="#/grammar/' + u.lv + '">Ngữ pháp ' + u.lv + '</a></p><h1>' + esc(u.t) + '</h1><p class="muted">' + esc(u.vi) + (u.book ? ' · ' + (FR ? 'học cùng <a href="#/delf/taxi">' : 'cùng chủ đề với Destination B2, ') + u.book + (FR ? '</a>' : '') : '') + (p ? ' · điểm cao nhất ' + p.best + '%' : '') + '</p>' +
        '<div class="rule"><ul>' + u.rule.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul></div><button class="primary" id="go" type="button">Làm ' + u.q.length + ' câu</button>');
      document.getElementById('go').onclick = function () { start({ kind: 'grammar', title: u.lv + ': ' + u.t, unit: u.id, qs: E.shuffle(E.unitQs(u)) }); };
      return;
    }
    var lv = E.LV.indexOf(a) >= 0 ? a : state.settings.level;
    render('<h1>Ngữ pháp ' + lv + '</h1>' + levelTabs('grammar', lv) + (lv === 'B2' ? '<p class="muted">Thứ tự theo mục lục Destination B2, để bạn làm song song với sách.</p>' : '') + '<ul class="list">' +
      lib.units.filter(function (x) { return x.lv === lv; }).map(function (x) { var p = state.units[x.id]; return '<li><a class="item" href="#/grammar/' + x.id + '"><span><b>' + esc(x.t) + '</b><br><span class="muted small">' + esc(x.vi) + (x.book ? ' · ' + x.book : '') + '</span></span><span class="muted">' + (p ? p.best + '%' : 'Chưa làm') + '</span></a></li>'; }).join('') + '</ul>');
  }

  function wordRow(w, add) {
    return '<div class="word">' + sayBtn(w.word, w.au) + '<div><p><b lang="' + L + '">' + esc(w.word) + '</b> <span class="muted">' + (w.ipa ? '/' + esc(w.ipa) + '/ ' : '') + E.POS[w.pos] + '</span></p><p>' + esc(w.vi.replace(/ \| /g, '; ')) + '</p>' +
      (w.en ? '<p class="muted small" lang="' + L + '">' + esc(w.en) + '</p>' : '') +
      (w.s ? '<p class="small"><i lang="' + L + '">' + esc(w.s) + '</i>' + (w.svi ? ' <span class="muted">' + esc(w.svi) + '</span>' : '') + (FR ? ' ' + sayBtn(w.s, w.au + 's') : '') + (!w.sid ? '' : ' <a class="muted" href="https://tatoeba.org/en/sentences/show/' + w.sid + '" target="_blank" rel="noopener" title="Câu của ' + esc(w.suser) + ' trên Tatoeba">nguồn</a>') + '</p>' : '') +
      '</div><div>' + '<span class="tag">' + w.lv + '</span>' + (add ? '<br>' + (state.srs[w.key] ? '<span class="muted small">Đang học</span>' : '<button type="button" class="small" data-add="' + esc(w.key) + '">Thêm</button>') : '') + '</div></div>';
  }
  function wordPage(back, title, sub, words) {
    var learned = words.filter(function (w) { return state.srs[w.key]; }).length;
    render('<p>' + back + '</p><h1>' + title + '</h1><p class="muted">' + sub + ' · đã học ' + learned + ' / ' + words.length + '</p><p class="row"><button class="primary" id="learn" type="button">Luyện ' + words.length + ' từ</button><button id="exam" type="button">Kiểm tra nhanh</button></p>' + words.map(function (w) { return wordRow(w); }).join(''));
    document.getElementById('learn').onclick = function () { start({ kind: 'vocab', title: title, qs: E.learnQs(lib, words) }); };
    document.getElementById('exam').onclick = function () { start({ kind: 'test', title: 'Kiểm tra: ' + title, exam: true, qs: E.shuffle(words).map(function (w, i) { return E.wordQ(lib, w, ['mean', 'pick', 'fill'][i % 3]); }) }); };
  }
  function vocab(a, b) {
    var lv = E.LV.indexOf(a) >= 0 ? a : state.settings.level;
    if (FR) return render('<h1>Từ vựng ' + lv + '</h1>' + levelTabs('vocab', lv) + '<p class="muted">Mỗi từ và câu ví dụ đều có giọng đọc. Học danh từ luôn kèm giống.</p><ul class="list">' + lib.topics.filter(function (t) { return t.lv === lv; }).map(function (t) { var n = t.words.filter(function (w) { return state.srs[w.key]; }).length; return '<li><a class="item" href="#/topic/' + t.id + '"><span><b lang="fr">' + t.name + '</b> <span class="muted small">' + t.vi + '</span></span><span class="muted">' + n + ' / ' + t.words.length + '</span></a></li>'; }).join('') + '</ul>');
    var ws = lib.byLevel[lv], sets = Math.ceil(ws.length / SET);
    if (+b >= 1 && +b <= sets) return wordPage('<a href="#/vocab/' + lv + '">Từ vựng ' + lv + '</a>', lv + ' · Bộ ' + +b, 'Học từ mới rồi viết lại từ trong câu', ws.slice((b - 1) * SET, b * SET));
    var pv = lib.phrasals.filter(function (p) { return p.lv === lv; }), html = '';
    for (var i = 0; i < sets; i++) { var g = ws.slice(i * SET, (i + 1) * SET), n = g.filter(function (w) { return state.srs[w.key]; }).length; html += '<a href="#/vocab/' + lv + '/' + (i + 1) + '">Bộ ' + (i + 1) + bar(n, g.length) + '<span class="muted small">' + n + ' / ' + g.length + '</span></a>'; }
    render('<h1>Từ vựng ' + lv + '</h1>' + levelTabs('vocab', lv) + '<h2>Cụm động từ (phrasal verbs)</h2><p class="row"><a class="btn" href="#/phrasal/' + lv + '">' + pv.length + ' cụm động từ ' + lv + '</a></p>' +
      '<h2>14 chủ đề theo Destination B2</h2><ul class="list">' + lib.topics.map(function (t) { var n = t.words.filter(function (w) { return state.srs[w.key]; }).length; return '<li><a class="item" href="#/topic/' + t.id + '"><span><b>' + t.name + '</b> <span class="muted small">' + t.vi + ' · ' + t.book + '</span></span><span class="muted">' + n + ' / ' + t.words.length + '</span></a></li>'; }).join('') + '</ul>' +
      '<h2>' + ws.length + ' từ ' + lv + ', chia bộ ' + SET + ' từ</h2><div class="sets">' + html + '</div>');
  }
  function topic(i) { var t = lib.topics[+i]; if (!t) return vocab(); wordPage('<a href="#/vocab' + (FR ? '/' + t.lv : '') + '">Từ vựng</a>', t.name, FR ? t.vi : t.vi + ', cùng chủ đề với ' + t.book + ' của Destination B2', t.words); }
  function verbs(a) {
    var v = lib.verb[a], lv = state.settings.level;
    if (v) {
      render('<p><a href="#/verbs">Chia động từ</a></p><h1 lang="fr">' + v.inf + '</h1><p class="muted">' + v.vi + ' · trợ động từ ' + (v.aux === 'a' ? 'avoir' : 'être') + ' · quá khứ phân từ <b lang="fr">' + v.pp + '</b></p><p><button class="primary" id="go" type="button">Luyện động từ này</button></p><div class="tenses" lang="fr">' + E.TENSES.filter(function (t) { return t[0] !== 'ip' || v.ip; }).map(function (t) { return '<table><caption>' + t[1] + ' <span class="tag">' + t[3] + '</span></caption>' + (t[0] === 'ip' ? ['tu', 'nous', 'vous'] : E.WHO).map(function (w, i) { return '<tr><th>' + (w === 'elle' ? 'il, elle' : w === 'ils' ? 'ils, elles' : w === 'je' && /^[aeiouhéèêœ]/.test(E.conj(v, t[0], i)[0]) ? 'j’' : w) + '</th><td>' + (v.aux === 'e' && /^p[cp]$/.test(t[0]) ? E.conj(v, t[0], i)[0].split(' ')[0] + ' ' + v.pp + ['(e)', '(e)', '(e)', '(e)s', '(e)(s)', '(e)s'][i] : E.conj(v, t[0], i)[0]) + '</td></tr>'; }).join('') + '</table>'; }).join('') + '</div>');
      document.getElementById('go').onclick = function () { var ts = E.TENSES.filter(function (t) { return E.upTo(lv).indexOf(t[3]) >= 0 && (t[0] !== 'ip' || v.ip); }), qs = []; ts.forEach(function (t) { E.sample(t[0] === 'ip' ? [0, 1, 2] : [0, 1, 2, 3, 4, 5], ts.length > 4 ? 2 : 4).forEach(function (i) { qs.push(E.conjQ(v, t[0], i)); }); }); start({ kind: 'verbs', title: 'Chia động từ: ' + v.inf, qs: E.shuffle(qs) }); };
      return;
    }
    render('<h1>Chia động từ</h1><p>' + lib.verbs.length + ' động từ hay gặp nhất, 8 thì. Luyện trộn theo cấp độ ' + lv + ', hoặc chọn một thì.</p><p class="row"><button class="primary" data-t="" type="button">Luyện trộn 15 câu</button>' + E.TENSES.map(function (t) { return '<button type="button" data-t="' + t[0] + '">' + t[1] + ' <span class="muted small">' + t[3] + '</span></button>'; }).join('') + '</p><h2>Bảng chia</h2><div class="sets">' + lib.verbs.map(function (x) { return '<a href="#/verbs/' + encodeURIComponent(x.inf) + '"><b lang="fr">' + x.inf + '</b><br><span class="muted small">' + x.vi + ' · ' + x.lv + '</span></a>'; }).join('') + '</div>');
    on('[data-t]', 'click', function () { var t = this.dataset.t, name = (E.TENSES.find(function (x) { return x[0] === t; }) || [])[1]; start({ kind: 'verbs', title: 'Chia động từ' + (name ? ': ' + name : ' ' + lv), qs: E.conjQs(lib, lv, 15, t) }); });
  }
  function phrasal(a) {
    var lv = E.LV.indexOf(a) >= 0 ? a : state.settings.level, ps = lib.phrasals.filter(function (p) { return p.lv === lv; });
    render('<p><a href="#/vocab/' + lv + '">Từ vựng ' + lv + '</a></p><h1>Cụm động từ ' + lv + '</h1>' + levelTabs('phrasal', lv) + '<p><button class="primary" id="go" type="button">Luyện ' + ps.length + ' cụm</button></p>' +
      ps.map(function (p) { return '<div class="word">' + sayBtn(p.pv) + '<div><p><b lang="' + L + '">' + esc(p.pv) + '</b>: ' + esc(p.vi) + '</p><p class="small"><i lang="' + L + '">' + esc(p.s.replace('___', p.a)) + '</i></p></div><div></div></div>'; }).join(''));
    document.getElementById('go').onclick = function () { start({ kind: 'vocab', title: 'Cụm động từ ' + lv, qs: E.shuffle(ps).map(function (p) { return E.phrasalQ(lib, p, 'choice'); }).concat(E.shuffle(ps).map(function (p) { return E.phrasalQ(lib, p, 'type'); })) }); };
  }

  function review() {
    var t = today(), due = E.dueKeys(state, t), all = Object.keys(state.srs), soon = {};
    all.forEach(function (k) { var d = state.srs[k].due; if (d > t) soon[d] = (soon[d] || 0) + 1; });
    var hard = all.filter(function (k) { return state.srs[k].miss >= 2 && state.srs[k].b < 3; });
    render('<h1>Ôn tập</h1><p>' + (due.length ? '<b>' + due.length + '</b> mục đến hạn hôm nay.' : all.length ? 'Hôm nay không còn mục nào đến hạn.' : 'Chưa có gì để ôn. Từ bạn học và câu ngữ pháp bạn làm sai sẽ tự vào đây.') + '</p>' +
      '<p class="row">' + (due.length ? '<button class="primary" id="go" type="button">Ôn ' + Math.min(30, due.length) + ' mục</button>' : '') + (hard.length ? '<button id="hard" type="button">Luyện ' + Math.min(30, hard.length) + ' mục hay sai</button>' : '') + '</p>' +
      '<p class="muted">Trả lời đúng thì lần ôn sau cách xa hơn: 1, 3, 7, 14, 30, 60 rồi 120 ngày. Trả lời sai thì gặp lại vào ngày mai.</p>' +
      (Object.keys(soon).length ? '<h2>Sắp tới</h2><ul class="list">' + Object.keys(soon).sort().slice(0, 7).map(function (d) { return '<li><span class="item" style="display:flex;justify-content:space-between;padding:.5rem .4rem"><span>' + day(d) + '</span><span class="muted">' + soon[d] + ' mục</span></span></li>'; }).join('') + '</ul>' : ''));
    function go(keys, title) { return function () { start({ kind: 'review', title: title, qs: E.shuffle(E.compact(keys.slice(0, 30).map(function (k) { return E.reviewQ(lib, state, k, !!voice()); }))) }); }; }
    if (due.length) document.getElementById('go').onclick = go(due, 'Ôn tập');
    if (hard.length) document.getElementById('hard').onclick = go(E.shuffle(hard), 'Ôn mục hay sai');
  }

  function test() {
    var tests = state.log.filter(function (l) { return l.kind === 'test' || l.kind === 'placement'; }).slice(-8).reverse();
    render('<h1>Kiểm tra</h1><p>Không có gợi ý đúng sai giữa chừng. Kết quả và đáp án hiện ở cuối bài.</p><form class="row" id="f"><label>Nội dung<select name="what"><option value="vocab">Từ vựng</option><option value="mix">Từ vựng + ngữ pháp</option><option value="grammar">Ngữ pháp</option>' + (FR ? '<option value="verbs">Chia động từ</option>' : '') + '</select></label>' +
      '<label>Cấp độ<select name="level">' + E.LV.map(function (l) { return '<option' + (l === state.settings.level ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '<option value="all">Tất cả</option></select></label>' +
      '<label>Phạm vi từ<select name="scope"><option value="learned">Từ đã học</option><option value="all">Toàn bộ cấp độ</option></select></label><label>Số câu<select name="n"><option>10</option><option selected>20</option><option>40</option></select></label><button class="primary" style="align-self:end">Bắt đầu</button></form>' +
      '<h2>Kết quả gần đây</h2>' + (tests.length ? tests.map(entry).join('') : '<p class="muted">Chưa có bài kiểm tra nào.</p>'));
    var f = document.getElementById('f');
    f.what.onchange = function () { f.scope.disabled = f.what.value === 'grammar' || f.what.value === 'verbs'; };
    if (!Object.keys(state.srs).some(function (k) { return k[0] === 'w'; })) f.scope.value = 'all';
    f.onsubmit = function (e) {
      e.preventDefault();
      var o = { what: f.what.value, level: f.level.value, scope: f.scope.value, n: +f.n.value };
      start({ kind: 'test', title: 'Kiểm tra ' + f.what.selectedOptions[0].text.toLowerCase() + ' ' + (o.level === 'all' ? E.LV[0] + '–' + E.LV[E.LV.length - 1] : o.level), exam: true, qs: E.testQs(lib, state, o) });
    };
  }

  function dict() {
    render('<h1>Tra từ</h1><p><input type="search" id="q" placeholder="Gõ ' + C.langName + ' hoặc tiếng Việt" aria-label="Từ cần tra" style="width:100%"></p><div id="res" class="muted">' + lib.words.length.toLocaleString('vi') + ' mục từ A1–' + E.LV[E.LV.length - 1] + ', tra được khi không có mạng.</div>');
    var inp = document.getElementById('q'), res = document.getElementById('res');
    inp.oninput = function () { var r = E.search(lib, inp.value, 40); res.className = ''; res.innerHTML = r.length ? r.map(function (w) { return wordRow(w, true); }).join('') : inp.value.trim() ? '<p>Không tìm thấy “' + esc(inp.value) + '”. Thử dạng gốc của từ, ví dụ ' + (FR ? '“aller” thay vì “vais”' : '“go” thay vì “went”') + '.</p>' : ''; };
    res.onclick = function (e) { var b = e.target.closest('[data-add]'); if (!b) return; state.srs[b.dataset.add] = { b: 0, due: today(), n: 0, miss: 0, last: today() }; save(); chrome(); b.outerHTML = '<span class="muted small">Đã thêm vào Ôn tập</span>'; };
    inp.focus();
  }

  function day(k) { var p = k.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString('vi', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' }); }
  function entry(l) {
    return '<details class="entry"><summary><span class="muted">' + new Date(l.t).toLocaleString('vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '</span><span>' + esc(l.title) + (l.partial ? ' <span class="muted small">(dừng giữa chừng)</span>' : '') + '</span><b>' + (l.n ? l.ok + ' / ' + l.n : l.words ? l.words + ' từ' : '') + (l.band ? ' · ≈ ' + l.band : '') + (l.pts != null ? ' · ' + l.pts + '/25' : '') + '</b></summary>' +
      '<p class="muted small">' + kindName(l.kind) + (l.n ? ' · ' + pct(l.ok, l.n) + '%' : '') + ' · ' + time(l.sec) + '</p>' + (l.text ? '<p style="white-space:pre-wrap" lang="' + L + '">' + esc(l.text) + '</p>' : '') + (l.text && !l.wrong.length ? '' : l.wrong.length ? wrongList(l.wrong) : l.n ? '<p>Không sai câu nào.</p>' : '') + '</details>';
  }
  function heat() {
    var t = today(), dow = (new Date().getDay() + 6) % 7, k = E.addDays(t, -dow - 25 * 7), g = state.settings.goal, h = '';
    for (var i = 0; i < 26 * 7; i++, k = E.addDays(k, 1)) {
      if (k > t) { h += '<i class="off"></i>'; continue; }
      var d = state.days[k], c = !d ? '' : d.done ? (E.work(d) >= g * 2 ? 'h4' : 'h3') : E.work(d) >= g / 2 ? 'h2' : 'h1';
      h += '<i class="' + c + '" title="' + day(k) + ': ' + (d ? d.n + ' câu, đúng ' + d.ok + (d.w ? ', có viết hoặc nói' : '') + (d.done ? ', đạt mục tiêu' : '') : 'không học') + '"></i>';
    }
    return '<div class="heat-wrap"><div class="heat" role="img" aria-label="Lịch học 26 tuần gần đây, mỗi cột là một tuần. Chi tiết nằm trong nhật ký bên dưới.">' + h + '</div></div><div class="key"><i></i><span>Không học</span><i class="h1"></i><span>Dưới nửa mục tiêu</span><i class="h2"></i><span>Từ nửa mục tiêu</span><i class="h3"></i><span>Đạt</span><i class="h4"></i><span>Gấp đôi</span></div>';
  }
  var shown = 30;
  function history() {
    var st = E.streak(state, today()), n = 0, ok = 0, days = Object.keys(state.days); days.forEach(function (d) { n += state.days[d].n; ok += state.days[d].ok; });
    render('<h1>Lịch sử học</h1><div class="tiles"><div><b>' + st.now + '</b>streak hiện tại</div><div><b>' + st.best + '</b>streak dài nhất</div><div><b>' + days.length + '</b>ngày đã học</div><div><b>' + n.toLocaleString('vi') + '</b>câu đã làm</div><div><b>' + pct(ok, n) + '%</b>tỉ lệ đúng</div></div>' +
      '<h2>26 tuần gần đây</h2>' + heat() + '<h2>Nhật ký</h2>' + (state.log.length ? state.log.slice(-shown).reverse().map(entry).join('') + (state.log.length > shown ? '<p><button id="more" type="button">Xem thêm</button></p>' : '') : '<p class="muted">Chưa có buổi học nào. Làm xong bài đầu tiên, nhật ký sẽ hiện ở đây.</p>') +
      '<h2>Sao lưu</h2><p>Tiến độ chỉ nằm trong trình duyệt này. Xoá dữ liệu trình duyệt là mất, nên hãy tải bản sao lưu mỗi tuần.</p><p class="row"><button id="exp" type="button">Tải bản sao lưu</button><button id="imp" type="button">Khôi phục từ tệp</button><input type="file" id="file" accept=".json,application/json" hidden></p>');
    var m = document.getElementById('more'); if (m) m.onclick = function () { shown += 50; history(); };
    document.getElementById('exp').onclick = function () { var a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify({ site: STORE, state: state })], { type: 'application/json' })); a.href = url; a.download = C.file + '-' + today() + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 5000); };
    var file = document.getElementById('file'); document.getElementById('imp').onclick = function () { file.click(); };
    file.onchange = function () {
      if (!file.files[0]) return;
      file.files[0].text().then(function (x) {
        var s; try { s = JSON.parse(x); } catch (e) { s = null; }
        file.value = '';
        if (s && s.both) s = { site: STORE, state: s.both[STORE] };
        if (s && s.site && s.site !== STORE) return toast('Tệp này là bản sao lưu của trang học khác.');
        if (s && s.site) s = s.state; else if (FR) s = null;
        if (!E.validState(s)) return toast('Tệp này không phải bản sao lưu của trang.');
        if (!confirm('Thay tiến độ hiện tại (' + state.log.length + ' buổi) bằng bản sao lưu (' + s.log.length + ' buổi)?')) return;
        state = Study.clean(s, ['text', 'wrong']); save(); chrome(); history(); toast('Đã khôi phục.');
      });
    };
  }

  function history_(h) { window.history.replaceState(null, '', h); }
  function route() {
    if (session) { game.leave(); if (session.kind === 'path') { game.keep(session); save(); } record(session, session.n < session.total); session = null; }
    plan.leave(); player.pause();
    var p; try { p = decodeURIComponent(location.hash).split('/'); } catch (e) { p = ['#', '']; } // a broken address opens the map
    if (/^(start|quick|skill|play)$/.test(p[1])) {
      history_('#/');
      if (p[1] === 'play') return game.play(p[2]);
      if (p[1] === 'start') return startDaily();
      if (p[1] === 'quick') return start({ kind: 'quick', title: '5 câu', qs: E.dailyQs(lib, state, today(), !!voice()).slice(0, 5) });
      p = (plan.next() || '#/' + C.home).split('/'); history_(p.join('/'));
    }
    if (p[1] === C.home) { plan.page(p); return chrome(); }
    ({ grammar: grammar, vocab: vocab, topic: topic, phrasal: FR ? vocab : phrasal, verbs: FR ? verbs : home, review: review, test: test, dict: dict, history: history, more: more }[p[1]] || home)(p[2], p[3]);
    chrome();
  }
  window.addEventListener('hashchange', function () { route(); window.scrollTo(0, 0); });
  document.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !a.target && a.hash && a.href === location.href) { e.preventDefault(); route(); window.scrollTo(0, 0); } });
  var seen = today(); document.addEventListener('visibilitychange', function () { if (!document.hidden && today() !== seen) { seen = today(); if (!session) route(); } });
  route();
})();
