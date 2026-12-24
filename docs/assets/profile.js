(function (root) {
  'use strict';
  var S = root.Study, D = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], FULL = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'], table = false, undo = null, said = '';
  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function vi(n) { return n.toLocaleString('vi'); }
  function weeks(b) { // points of this week up to today, and of the whole last week, Monday first
    var t = S.today(), n = (new Date(t + 'T12:00').getDay() + 6) % 7, now = [], last = [];
    for (var i = 0; i < 7; i++) { if (i <= n) now.push(b.points(S.add(t, i - n))); last.push(b.points(S.add(t, i - n - 7))); }
    return { now: now, last: last, today: n };
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function top(m) { var s = [20, 40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000]; return s.find(function (x) { return x >= m; }) || Math.ceil(m / 1000) * 1000; }

  function chart(el, w) {
    var W = Math.max(280, el.clientWidth), H = Math.max(120, el.clientHeight), L = 34, R = 22, T = 16, B = 24, max = top(Math.max.apply(null, w.now.concat(w.last)));
    function x(i) { return L + (W - L - R) * i / 6; } function y(v) { return T + (H - T - B) * (1 - v / max); }
    function line(a) { return a.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''); }
    function dots(a, c, r) { return a.map(function (v, i) { return '<circle class="' + c + '" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + r + '"/>'; }).join(''); }
    var k = w.today, v = w.now[k], above = y(v) > T + 14;
    el.innerHTML = '<svg width="' + W + '" height="' + H + '" role="group" aria-label="Điểm từng ngày, tuần này và tuần trước">' +
      [0, max / 2, max].map(function (g) { return '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text class="tick" x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + vi(g) + '</text>'; }).join('') +
      D.map(function (d, i) { return '<text class="tick' + (i === k ? ' now' : '') + '" x="' + x(i) + '" y="' + (H - 5) + '" text-anchor="middle">' + d + '</text>'; }).join('') +
      '<line class="cross" y1="' + T + '" y2="' + (H - B) + '" visibility="hidden"/><path class="was" d="' + line(w.last) + '"/>' + dots(w.last, 'was', 4) + '<path class="is" d="' + line(w.now) + '"/>' + dots(w.now, 'is', 5) +
      '<text class="val" x="' + x(k) + '" y="' + (above ? y(v) - 11 : y(v) + 20) + '" text-anchor="middle">' + vi(v) + '</text>' +
      D.map(function (d, i) { var h = (W - L - R) / 6; return '<rect tabindex="0" role="img" data-i="' + i + '" x="' + (x(i) - h / 2).toFixed(1) + '" y="0" width="' + h.toFixed(1) + '" height="' + H + '" aria-label="' + FULL[i] + ': ' + (i <= k ? 'tuần này ' + w.now[i] + ' điểm, ' : '') + 'tuần trước ' + w.last[i] + ' điểm"/>'; }).join('') + '</svg><div class="tip-box" hidden></div>';
    var tip = el.querySelector('.tip-box'), cross = el.querySelector('.cross');
    function show(i) {
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible'); tip.hidden = false;
      tip.innerHTML = '<span>' + FULL[i] + '</span>' + (i <= k ? '<p><i class="is"></i><b>' + vi(w.now[i]) + '</b> tuần này</p>' : '') + '<p><i class="was"></i><b>' + vi(w.last[i]) + '</b> tuần trước</p>';
      var left = x(i) + 12; if (left + tip.offsetWidth > W) left = x(i) - tip.offsetWidth - 12; tip.style.left = Math.max(0, left) + 'px';
    }
    function hide() { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); }
    el.querySelectorAll('rect').forEach(function (r) { r.onpointerenter = r.onclick = r.onfocus = function () { show(+r.dataset.i); }; r.onblur = hide; }); el.onpointerleave = hide;
  }
  function grid(w) { return '<table><thead><tr><th>Ngày</th>' + D.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '<th>Tổng</th></tr></thead><tbody>' + [['Tuần này', w.now], ['Tuần trước', w.last]].map(function (r) { return '<tr><th>' + r[0] + '</th>' + D.map(function (_, i) { return '<td>' + (i < r[1].length ? vi(r[1][i]) : '–') + '</td>'; }).join('') + '<td><b>' + vi(sum(r[1])) + '</b></td></tr>'; }).join('') + '</tbody></table>'; }

  function rows(b, steps) {
    var done = steps.filter(function (x) { return x.done; }).length, next = steps.find(function (x) { return !x.done; });
    var out = [{ tone: 'blue', name: 'Statistics', done: done, of: steps.length, unit: 'bước', next: next && (next.open ? 'Đang dở: ' : 'Tiếp theo: ') + next.t, href: 'lessons/index.html' }];
    [['en', 'IELTS', 'teal', 'english/ielts/index.html'], ['fr', 'Tiếng Pháp', 'plum', 'french/delf/index.html']].forEach(function (s) {
      var all = (root.PATHS || {})[s[0]] || [], p = (b.st[s[0]] && b.st[s[0]].path) || {}, d = p.done || {}, x = S.level(s[0], b.st[s[0]], S.today());
      out.push({ tone: s[2], name: s[1], done: all.filter(function (y) { return d[y.id]; }).length, of: all.length, unit: 'màn', next: x && (x.at && x.at.c ? 'Đang dở' : 'Tiếp theo') + ': màn ' + x.no + ', ' + x.d.t, href: s[3] });
    });
    return out;
  }
  function words(b) { return ['en', 'fr'].reduce(function (n, id) { return n + Object.keys((b.st[id] && b.st[id].srs) || {}).filter(function (k) { return k[0] === 'w'; }).length; }, 0); }

  function reload() { if (root.orderFrench) root.orderFrench(); root.dispatchEvent(new CustomEvent('hashchange')); }

  function draw(box, steps) {
    S.settle(); var b = S.book(), st = S.streak(S.today(), null, b), days = Object.keys(b.days).sort(), w = weeks(b), a = sum(w.now), z = sum(w.last), all = days.reduce(function (n, d) { return n + b.points(d); }, 0);
    box.innerHTML = '<div class="who"><h1 tabindex="-1">Hồ sơ</h1><p>' + (days.length ? 'Học từ ' + days[0].split('-').reverse().map(Number).join('/') + ' · ' + days.length + ' ngày có học' : 'Làm xong ô đầu tiên là hồ sơ có số.') + '</p></div>' +
      '<ul class="nums">' + [[vi(st.now), 'ngày streak', 1], [vi(st.best), 'streak dài nhất'], [vi(all), 'tổng điểm'], [vi(words(b)), 'từ đã gặp']].map(function (x) { return '<li' + (x[2] && st.now ? ' class="hot"' : '') + '><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ul>' +
      '<div class="cols"><section class="card"><div class="head"><h2>Điểm tuần này</h2><button type="button" id="asTable" aria-pressed="' + table + '">' + (table ? 'Biểu đồ' : 'Bảng số') + '</button></div>' +
      '<p class="legend"><span><i class="is"></i>Tuần này <b>' + vi(a) + '</b></span><span><i class="was"></i>Tuần trước <b>' + vi(z) + '</b></span></p><div class="plot">' + (table ? grid(w) : '') + '</div></section>' +
      '<section class="card"><div class="head"><h2>Đã học và chưa học</h2></div><ul class="left">' + rows(b, steps).map(function (x) { return '<li class="' + x.tone + '"><a href="' + x.href + '"><p><b>' + x.name + '</b><span>' + x.done + ' / ' + x.of + ' ' + x.unit + '</span></p><div class="meter"><i style="width:' + (x.of ? x.done / x.of * 100 : 0) + '%"></i></div><p class="tip">' + esc(x.next || (x.done === x.of ? 'Đã xong hết' : 'Hôm nay không có màn mới')) + '</p></a></li>'; }).join('') + '</ul></section></div>' +
      '<div class="keep"><p role="status">' + (said || 'Tự lưu dự phòng mỗi ngày trong trình duyệt này.') + '</p><span>' + (undo ? '<button type="button" id="undo">Hoàn tác</button>' : '') + '<button type="button" id="out">Lưu ra tệp</button><button type="button" id="in">Gộp từ tệp</button></span><input type="file" id="pick" accept=".json,application/json" hidden></div>';
    said = ''; function $(id) { return box.querySelector('#' + id); } function again(t) { said = t; draw(box, steps); }
    if (!table) { var plot = box.querySelector('.plot'); chart(plot, w); box.redraw = function () { if (!box.hidden && !table) chart(plot, w); }; }
    $('asTable').onclick = function () { table = !table; draw(box, steps); $('asTable').focus(); };
    $('out').onclick = function () { var n = 'tien-do-hoc-' + S.today() + '.json', e = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(Store.pack())], { type: 'application/json' })); e.href = u; e.download = n; e.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); box.querySelector('.keep p').textContent = 'Đã lưu ' + n + ' vào thư mục tải xuống.'; };
    $('in').onclick = function () { $('pick').click(); };
    $('pick').onchange = function () {
      var f = this.files[0]; if (!f) return; if (f.size > 2e7) return again('Tệp này quá lớn, không phải tệp tiến độ.');
      f.text().then(function (t) {
        var x = Store.unpack(t), was = Store.pack(); if (!x) return again('Tệp này không phải tệp tiến độ của trang học.');
        if (!Store.add(x.data)) return again('Trình duyệt hết chỗ lưu. Tiến độ cũ vẫn còn nguyên.');
        S.settle(true); undo = was; said = 'Đã gộp tệp vào tiến độ đang có. Không mất gì cả.'; reload();
      }, function () { again('Không đọc được tệp này.'); });
    };
    if ($('undo')) $('undo').onclick = function () { Store.back(undo); undo = null; said = 'Đã trả lại như trước khi gộp.'; reload(); };
    if (!days.length && root.indexedDB) Store.copies().then(function (c) { if (!c.length || !box.querySelector('.keep p')) return; var e = document.createElement('button'); e.type = 'button'; e.textContent = 'Lấy lại bản tự lưu ' + c[0].day.split('-').reverse().map(Number).join('/'); e.onclick = function () { Store.back(c[0]); reload(); }; box.querySelector('.keep span').prepend(e); });
  }
  root.addEventListener('resize', function () { var box = document.getElementById('profile'); if (box && box.redraw) box.redraw(); });
  root.Profile = { draw: draw, weeks: weeks };
})(window);
