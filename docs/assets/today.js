(function () {
  'use strict';
  var S = window.Study, box = document.getElementById('today'), $ = function (q) { return box.querySelector(q); };
  var EN = 'english/ielts/index.html', FR = 'french/delf/index.html';
  var STATS = [
    ['stats-lesson-1', '0001-reasoning-backwards', 'Reasoning backwards', 'Buổi 1 trong 14. Paper A, Problem 1', 30],
    ['stats-video-1', 'watch-total-probability', 'Watch: Conditional and total probability', 'Xem trước buổi 2', 55],
    ['stats-lesson-2', '0002-the-hidden-coin', 'The hidden coin', 'Buổi 2 trong 14. Paper B, Problem 2, Questions 1 and 2', 30],
    ['stats-video-2', 'watch-random-variables', 'Watch: Random variables and expectation', 'Xem trước buổi 3', 30],
    ['stats-video-3', 'watch-normal-distribution', 'Watch: The normal distribution', 'Xem trước buổi 3', 55],
    ['stats-lesson-3', '0003-likelihood', 'Likelihood', 'Buổi 3 trong 14. The tool behind every problem except the first', 30],
    ['stats-lesson-4', '0004-em-for-the-coins', 'EM for the coins', 'Buổi 4 trong 14. Paper B, Problem 2, Questions 3 and 4', 35],
    ['stats-video-4', 'watch-joint-distributions', 'Watch: Joint, conditional and marginal', 'Xem trước buổi 5', 55],
    ['stats-video-5', 'watch-covariance', 'Watch: Covariance and correlation', 'Xem trước buổi 5', 55],
    ['stats-lesson-5', '0005-gaussian-pairs', 'Two numbers that move together', 'Buổi 5 trong 14. Paper B, Problem 1a', 30],
    ['stats-lesson-6', '0006-fitting-the-gaussian', 'Fitting α and β', 'Buổi 6 trong 14. Paper B, Problems 1b and 1c', 35],
    ['stats-lesson-7', '0007-halfway-check', 'Halfway check', 'Buổi 7 trong 14. Three problems again, from a blank page', 45],
    ['stats-video-6', 'watch-multivariate-normal', 'Watch: The multivariate normal', 'Xem trước buổi 8', 50],
    ['stats-lesson-8', '0008-which-gaussian', 'Which Gaussian made this point?', 'Buổi 8 trong 14. Paper A, Problem 2, E-step', 30],
    ['stats-lesson-9', '0009-the-m-step-for-rho', 'The M-step for ρ', 'Buổi 9 trong 14. Paper A, Problem 2, parts c and d', 40],
    ['stats-video-7', 'watch-exponential', 'Watch: The exponential distribution', 'Xem trước buổi 10', 25],
    ['stats-lesson-10', '0010-likelihood-ratio-test', 'The likelihood ratio test', 'Buổi 10 trong 14. Paper A, Problem 3', 30],
    ['stats-lesson-11', '0011-the-computer-part', 'The computer part', 'Buổi 11 trong 14. Paper A, Problems 4a and 4b', 35],
    ['stats-video-8', 'watch-beta-distribution', 'Watch: The Beta distribution', 'Xem trước buổi 12', 55],
    ['stats-lesson-12', '0012-other-lecture-exercises', 'Three more lecture exercises', 'Buổi 12 trong 14. Lectures 6 and 10, not in either past paper', 30],
    ['stats-lesson-13', '0013-timed-paper-a', 'Paper A, on the clock', 'Buổi 13 trong 14. 90 minutes, no devices, then 30 minutes on a computer', 120],
    ['stats-lesson-14', '0014-timed-paper-b', 'Paper B, on the clock', 'Buổi 14 trong 14. 120 minutes, one two-page document allowed', 120]
  ];
  function step() { return STATS.find(function (x) { return !flag(x[0]); }); }
  function flag(k) { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function open(id) { try { return JSON.parse(localStorage.getItem(id + '-at')); } catch (e) { return null; } } // a session left halfway

  var TASKS = {
    stats: { sub: 'Statistics', tone: 'blue', get: function (b) {
      var x = step(); if (!x) return { t: 'Redo one past paper', min: 60, href: 'lessons/index.html', tip: 'Chọn đề bạn thấy khó nhất' };
      var o = open(x[0]); return { t: x[2], min: x[4], href: 'lessons/' + x[1] + '.html', tip: x[3].split('. ')[0], bar: b.s.short[S.today()] ? [b.s.right[S.today()] || 0, S.SHORT_STATS] : o && [o.solved.length, o.of] }; } },
    en: { sub: 'IELTS', tone: 'teal', get: function (b) { return game(b, 'en', EN); } },
    enskill: { sub: 'IELTS kỹ năng', tone: 'teal', get: function () { return { t: 'Một bài kỹ năng', min: 30, href: EN + '#/skill', tip: 'Mở đúng bài cần làm' }; } },
    fr: { sub: 'Tiếng Pháp', tone: 'plum', get: function (b) { return game(b, 'fr', FR); } },
    frskill: { sub: 'Tiếng Pháp kỹ năng', tone: 'plum', get: function () { return { t: 'Một bài trong sách hoặc luyện đề', min: 45, href: FR + '#/skill', tip: 'Mở đúng bài cần làm' }; } }
  };
  function game(b, id, page) {
    var t = S.today(), x = S.level(id, b.st[id], t); if (!x) return Object.assign(daily(b, id, page), id === 'fr' && t === '2027-01-16' ? { t: 'Hôm nay bạn thi. Bình tĩnh nhé!' } : {});
    if (x.rest && !(x.at && x.at.day === t)) return Object.assign(daily(b, id, page), { t: 'Ngày ôn: ' + b.need(id, t) + ' câu' });
    var bar = b.s.short[t] ? [S.amount(b.st[id], t), b.need(id, t)] : x.at && [x.at.c, x.at.of];
    return { t: 'Màn ' + x.no + ': ' + x.d.t, min: b.s.short[t] ? 5 : x.d.words && x.d.words.length > 6 ? 20 : 15, href: page + '#/play', tip: 'nghe, nói, đọc, viết', bar: bar && bar[0] ? bar : null };
  }
  function daily(b, id, page) { var t = S.today(), n = b.need(id, t), k = S.amount(b.st[id], t); return n > 5 ? { t: n + ' câu hôm nay', min: 15, href: page + '#/start', tip: 'Từ vựng và ngữ pháp', bar: k && [k, n] } : { t: n + ' câu', min: 4, href: page + '#/quick', tip: 'Từ vựng và ngữ pháp', bar: k && [k, n] }; }

  function esc(x) { var d = document.createElement('i'); d.textContent = x; return d.innerHTML.replace(/"/g, '&quot;'); }
  function change(f) { var s = S.load(); f(s); var ok = S.save(s); draw(); if (!ok) $('.say').textContent = 'Trình duyệt không cho lưu, nên thay đổi này sẽ mất khi đóng trang.'; }
  var TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.2 5.2L20 7"/></svg>', FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2.5-5 0 2 1 3 2 3 1.5-2 1.5-6 1.5-10z"/></svg>';

  var before = null; // boxes finished the last time the page was drawn, to celebrate only new ones
  function draw() {
    S.settle(); var b = S.book(), s = b.s, t = S.today(), st = S.streak(t, null, b), wk = S.week(b), short = !!s.short[t], away = !!st.last && st.last < t && !st.now;
    var all = S.board(null, b).map(function (x) { var k = TASKS[x.id]; return Object.assign({ id: x.id, done: x.done, sub: k.sub, tone: k.tone, hand: (s.did[t] || []).indexOf(x.id) >= 0 }, k.get(b)); });
    var ok = all.filter(function (x) { return x.done; }).length, left = all.length - ok, next = all.find(function (x) { return !x.done; });
    var head = !left ? ['Bạn thắng hôm nay rồi!', '+1 streak. Nghỉ thôi, mai chơi tiếp.'] : ok ? ['Còn ' + left + ' ô nữa là thắng', 'Xong hết thì streak lên ' + (st.now + 1) + ' ngày.'] :
      away ? ['Mừng bạn quay lại', 'Hôm nay chọn bản ngắn cũng được tính đủ.'] : ['Hôm nay có ' + all.length + ' ô', 'Bấm một ô để bắt đầu. Xong cả ' + all.length + ' ô thì được +1 streak.'];
    var H = s.heard[t] || [], path = ''; for (var i = 6; i >= 0; i--) { var d = S.add(t, -i), w = new Date(d + 'T12:00').getDay(), c = st.wins[d] ? 'win' : st.days[d] ? 'some' : ''; path += '<li class="' + c + (i ? '' : ' now') + '"><i>' + (c === 'win' ? TICK : '') + '</i>' + (w ? 'T' + (w + 1) : 'CN') + '<span class="vh">' + (c === 'win' ? ' thắng' : c ? ' có học' : ' chưa học') + '</span></li>'; }
    box.className = left ? '' : 'won';
    box.innerHTML = '<div class="top"><div><h1 tabindex="-1">' + head[0] + '</h1><p>' + head[1] + '</p></div><p class="fire' + (left ? '' : ' on') + '">' + FLAME + '<b>' + st.now + '</b><span>ngày streak</span></p></div>' +
      '<ul class="boxes">' + all.map(function (x, i) { return '<li class="box ' + x.tone + (x.done ? ' done' : x === next ? ' next' : '') + (x.done && before && before.indexOf(x.id) < 0 ? ' pop' : '') + '"><span class="num">' + (x.done ? TICK : i + 1) + '</span><p class="sub">' + x.sub + '</p><h2>' + esc(x.done && x.id === 'stats' ? 'Xong phần hôm nay' : x.t) + '</h2><p class="tip">' + (x.done ? 'Đã hoàn thành' : x.min + ' phút · ' + esc(x.tip)) + '</p>' +
        '<div class="meter"' + (x.done || x.bar ? '' : ' hidden') + '><i style="width:' + (x.done ? 100 : x.bar ? Math.min(100, x.bar[0] / x.bar[1] * 100) : 0) + '%"></i></div>' +
        '<a class="go" href="' + x.href + '">' + (x.done ? 'Chơi thêm' : x.bar ? 'Chơi tiếp' : 'Bắt đầu') + '</a>' + (x.done && !x.hand ? '<span class="mark"></span>' : '<button class="mark" data-mark="' + x.id + '" type="button">' + (x.done ? 'Bỏ đánh dấu' : 'Đánh dấu đã xong') + '</button>') + '</li>'; }).join('') + '</ul>' +
      '<div class="foot"><ol class="path" aria-label="7 ngày gần đây">' + path + '</ol>' +
      '<div class="duel"><p><b>' + wk.now + '</b> điểm tuần này' + (wk.last ? wk.now > wk.last ? '. Bạn đã thắng tuần trước (' + wk.last + ')!' : '. Cần ' + (wk.last + 1) + ' để thắng tuần trước.' : '') + '</p>' + (wk.last ? '<div class="meter"><i style="width:' + Math.min(100, wk.now / (wk.last + 1) * 100) + '%"></i></div>' : '') + '</div>' +
      '<div class="tools">' + (left ? '<button id="short" type="button" aria-pressed="' + short + '">' + (short ? 'Về bản đầy đủ' : 'Mệt? Chơi bản ngắn') + '</button>' : '') + '<button id="hear" type="button">Nghe lúc rảnh' + (H.length ? ' ✓' : '') + '</button><button id="open" type="button">Ghi chú' + (s.notes.length ? ' (' + s.notes.length + ')' : '') + '</button></div></div><p class="say" role="status">' + (short && left ? 'Bản ngắn: ' + S.SHORT_STATS + ' câu đúng Statistics, 5 câu mỗi ngoại ngữ rồi dừng. Vẫn được +1 streak.' : '') + '</p>';
    before = all.filter(function (x) { return x.done; }).map(function (x) { return x.id; });

    box.querySelectorAll('[data-mark]').forEach(function (a) { a.onclick = function () { var id = a.dataset.mark, x = step(); change(function (s) {
      var d = s.did[t] = s.did[t] || [], k = d.indexOf(id);
      if (k >= 0) { d.splice(k, 1); if (id === 'stats' && s.hand) { try { localStorage.removeItem(s.hand); } catch (e) { /* stays finished */ } } if (id === 'stats') delete s.hand; }
      else { d.push(id); s.days[t] = 1; if (id === 'stats' && x) { s.hand = x[0]; try { localStorage.setItem(x[0], '1'); } catch (e) { /* the same session is offered again */ } } }
    }); $('h1').focus(); }; });
    var sh = $('#short'); if (sh) sh.onclick = function () { change(function (s) { if (s.short[t]) delete s.short[t]; else s.short[t] = 1; }); $('#short') && $('#short').focus(); };
    $('#hear').onclick = function () { videos(); dlg.showModal(); };
    $('#open').onclick = function () { notes(); dlg.showModal(); dlg.querySelector('input').focus(); };
  }

  var dlg = document.createElement('dialog'); dlg.className = 'notes'; dlg.setAttribute('aria-label', 'Ghi chú'); document.body.appendChild(dlg);
  dlg.onclick = function (e) { if (e.target === dlg) dlg.close(); };
  function videos() {
    dlg.setAttribute('aria-label', 'Video hôm nay');
    dlg.classList.add('wide'); dlg.innerHTML = '<h2>Nghe lúc rảnh</h2><div class="pair">' + ['en', 'fr'].map(function (id) { return Videos.card(id); }).join('') + '</div>' + '<button class="close" type="button">Đóng</button>';
    Videos.bind(dlg, function () { draw(); }); dlg.querySelector('.close').onclick = function () { dlg.close(); };
  }
  function notes() {
    dlg.setAttribute('aria-label', 'Ghi chú'); dlg.classList.remove('wide');
    var list = S.load().notes;
    dlg.innerHTML = '<form class="jot"><input name="x" maxlength="120" autocomplete="off" placeholder="Chợt nhớ ra gì? Ghi vào đây rồi học tiếp" aria-label="Ghi chú nhanh"><button>Ghi</button></form><ul>' + list.map(function (n) { return '<li><button data-del="' + n.id + '" type="button" aria-label="Xong: ' + esc(n.t) + '"></button><span>' + esc(n.t) + '</span></li>'; }).join('') + '</ul>' + (list.length ? '<p class="tip">Bấm vào ô tròn khi đã xong.</p>' : '') + '<button class="close" type="button">Đóng</button>';
    dlg.querySelector('.close').onclick = function () { dlg.close(); };
    dlg.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { change(function (s) { s.notes = s.notes.filter(function (x) { return x.id !== b.dataset.del; }); }); notes(); dlg.querySelector('input').focus(); }; });
    dlg.querySelector('form').onsubmit = function (e) { e.preventDefault(); var v = this.x.value.trim(); if (!v) return; change(function (s) { s.notes.push({ id: 'n' + Date.now(), t: v }); }); notes(); dlg.querySelector('input').focus(); };
  }

  var me = document.getElementById('profile');
  var tabs = document.querySelectorAll('.tabs a[href^="#"]'), lib = document.getElementById('library'), search = document.getElementById('q');
  if (lib) search.addEventListener('input', function () { lib.classList.toggle('searching', !!search.value.trim()); });
  function show() {
    var inLib = !!lib && /^#(library|s\d\d|paths)$/.test(location.hash), inMe = location.hash === '#profile', at = inLib ? '#library' : inMe ? '#profile' : '#today';
    box.hidden = inLib || inMe; me.hidden = !inMe; if (lib) lib.hidden = !inLib; document.documentElement.classList.toggle('in-library', inLib);
    tabs.forEach(function (a) { if (a.hash === at) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (inLib) {
      var one = location.hash !== '#library' && document.querySelector(location.hash);
      if (search.value) { search.value = ''; search.oninput(); }
      lib.className = one ? 'one' : ''; lib.querySelectorAll('section').forEach(function (s) { s.classList.toggle('open', s === one); }); recent();
    } else if (inMe) Profile.draw(me, STATS.map(function (x) { return { t: x[2], done: flag(x[0]), open: !!open(x[0]) }; })); else draw();
    window.scrollTo(0, 0);
  }
  function recent() { var o = S.load().opened, r = document.getElementById('recent'); r.hidden = !o.length; r.innerHTML = 'Mở gần đây: ' + o.map(function (x) { return '<a href="' + esc(x.h) + '">' + esc(x.t) + '</a>'; }).join(' '); }
  if (lib) lib.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a || a.hash && a.pathname === location.pathname || a.closest('.site')) return; var h = a.getAttribute('href'), name = a.classList.contains('m') ? a.closest('h2').firstChild.textContent.trim() : a.textContent.trim(), s = S.load(); s.opened = [{ h: h, t: name }].concat(s.opened.filter(function (x) { return x.h !== h; })).slice(0, 3); S.save(s); });
  window.addEventListener('hashchange', show);
  function refresh() { if (!document.hidden && (!box.hidden || !me.hidden)) show(); }
  document.addEventListener('visibilitychange', refresh); window.addEventListener('pageshow', function (e) { if (e.persisted) show(); }); window.addEventListener('storage', refresh); window.addEventListener('store-recovered', refresh);
  show();
})();
