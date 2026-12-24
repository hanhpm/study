(function (root) {
  'use strict';
  var KEYS = /^(study-today-v1|destination-v1|francais-v1|destination-drafts|francais-drafts|game-sound|stats-(lesson|video)-\d{1,2}(-at)?)$/;
  function mine() { var a = []; for (var i = 0; i < localStorage.length; i++) if (KEYS.test(localStorage.key(i))) a.push(localStorage.key(i)); return a; }
  function pack() { var d = {}; mine().forEach(function (k) { d[k] = localStorage.getItem(k); }); return JSON.stringify({ app: 'study-all', v: 1, at: Date.now(), data: d }); }
  function obj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function unpack(text) {
    var f, out = {}, ok = true; try { f = JSON.parse(text); } catch (e) { return null; }
    if (!obj(f) || f.app !== 'study-all' || f.v !== 1 || !obj(f.data)) return null;
    Object.keys(f.data).forEach(function (k) {
      var v = f.data[k], x; if (!KEYS.test(k)) return; if (typeof v !== 'string') { ok = false; return; }
      if (/^game|\d$/.test(k) && !/-v1$/.test(k)) { if (/^\w{0,5}$/.test(v)) out[k] = v; return; }
      try { x = JSON.parse(v); } catch (e) { ok = false; return; }
      if (!obj(x)) { ok = false; return; }
      if (/^(destination|francais)-v1$/.test(k)) { if (x.v !== 1 || !['settings', 'days', 'srs', 'units'].every(function (n) { return obj(x[n]); }) || !Array.isArray(x.log)) { ok = false; return; } x = Study.clean(x, ['text', 'wrong']); }
      else if (k === 'study-today-v1') { if (!obj(x.days)) { ok = false; return; } delete x.opened; x = Study.clean(x); } // opened: books of the other computer
      else if (/-at$/.test(k)) { if (!Array.isArray(x.solved)) { ok = false; return; } x = Study.clean(x); }
      else x = Study.clean(x, ['text', 'a', 't']);
      out[k] = JSON.stringify(x);
    });
    return ok && Object.keys(out).length ? { at: +f.at || 0, data: out } : null;
  }
  function put(data) {
    var old = {}; mine().forEach(function (k) { old[k] = localStorage.getItem(k); });
    function write(d) { mine().forEach(function (k) { localStorage.removeItem(k); }); Object.keys(d).forEach(function (k) { localStorage.setItem(k, d[k]); }); }
    try { write(data); return true; } catch (e) { write(old); return false; }
  }
  function fill(dlg, after) {
    dlg.setAttribute('aria-label', 'Chuyển tiến độ'); dlg.classList.remove('wide');
    dlg.innerHTML = '<h2>Chuyển tiến độ sang máy khác</h2><p>Mỗi máy nhớ tiến độ riêng. Muốn học tiếp ở máy khác thì mang theo một tệp.</p>' +
      '<div class="move"><button id="mvOut" type="button"><b>1. Máy đang học</b>Lưu tiến độ ra tệp</button><button id="mvIn" type="button"><b>2. Máy muốn học tiếp</b>Mở tệp vừa lưu</button></div><input type="file" id="mvFile" accept=".json,application/json" hidden><p class="tip" role="status" id="mvSay">Gửi tệp qua Google Drive, email hoặc AirDrop. Trong tệp không có mật khẩu.</p><button class="close" type="button">Đóng</button>';
    function $(id) { return dlg.querySelector('#' + id); } function say(t) { $('mvSay').textContent = t; }
    dlg.querySelector('.close').onclick = function () { dlg.close(); };
    $('mvOut').onclick = function () {
      var name = 'tien-do-hoc-' + Study.today() + '.json', b = new Blob([pack()], { type: 'application/json' }), f = null;
      try { f = new File([b], name, { type: 'application/json' }); } catch (e) { /* an old browser downloads instead */ }
      if (f && navigator.maxTouchPoints > 1 && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).then(function () { say('Đã lưu. Mở tệp này trên máy kia.'); }, function (e) { if (e.name !== 'AbortError') down(); }); return; }
      down();
      function down() { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); say('Đã lưu ' + name + ' vào thư mục tải xuống. Mở tệp này trên máy kia.'); }
    };
    $('mvIn').onclick = function () { $('mvFile').click(); };
    $('mvFile').onchange = function () {
      var f = this.files[0], input = this; if (!f) return; if (f.size > 2e7) { input.value = ''; return say('Tệp này quá lớn, không phải tệp tiến độ.'); }
      f.text().then(function (t) {
        input.value = ''; var x = unpack(t); if (!x) return say('Tệp này không phải tệp tiến độ của trang học.');
        if (!confirm('Thay tiến độ trên máy này bằng tệp lưu lúc ' + new Date(x.at).toLocaleString('vi') + '?')) return;
        if (put(x.data)) { after(); say('Xong. Bạn học tiếp trên máy này được rồi.'); } else say('Trình duyệt không cho lưu. Tiến độ cũ vẫn còn nguyên.');
      }, function () { say('Không đọc được tệp này.'); });
    };
  }
  root.Transfer = { fill: fill, pack: pack, unpack: unpack, put: put };
})(window);
