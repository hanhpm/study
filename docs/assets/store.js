(function (root) {
  'use strict';
  var DAY = 'study-today-v1', SITE = /^(destination|francais)-v1$/, DRAFT = /^(destination|francais)-drafts$/, FLAG = /^(game-sound|stats-(lesson|video)-\d{1,2})$/, AT = /^stats-(lesson|video)-\d{1,2}-at$/, COPIES = 7;
  function known(k) { return k === DAY || SITE.test(k) || DRAFT.test(k) || FLAG.test(k) || AT.test(k); }
  function obj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  function valid(k, x) {
    if (FLAG.test(k)) return typeof x === 'string' && /^\w{0,5}$/.test(x); if (!obj(x)) return false;
    if (SITE.test(k)) return x.v === 1 && ['settings', 'days', 'srs', 'units'].every(function (n) { return obj(x[n]); }) && Array.isArray(x.log);
    if (k === DAY) return obj(x.days); if (AT.test(k)) return Array.isArray(x.solved); return true;
  }
  function parse(k, text) { if (FLAG.test(k)) return valid(k, text) ? text : null; try { var x = JSON.parse(text); return valid(k, x) ? x : null; } catch (e) { return null; } }

  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function get(k) {
    var t = raw(k); if (t === null) return null;
    var x = parse(k, t); if (x !== null) return x;
    try { localStorage.setItem('damaged-' + k, t); localStorage.removeItem(k); } catch (e) { /* storage is full or blocked */ }
    copies().then(function (all) {
      var c = all.filter(function (y) { return y.data[k]; })[0], old = c && parse(k, c.data[k]); if (!old) return;
      var now = get(k); if (set(k, now ? merge(k, now, old) : old)) root.dispatchEvent(new CustomEvent('store-recovered', { detail: { key: k, day: c.day } }));
    });
    return null;
  }
  function set(k, x) { try { localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x)); return true; } catch (e) { return false; } }
  function keys() { var a = []; try { for (var i = 0; i < localStorage.length; i++) if (known(localStorage.key(i))) a.push(localStorage.key(i)); } catch (e) { /* blocked */ } return a.sort(); }

  function each(o, f) { Object.keys(o || {}).forEach(function (k) { f(k, o[k]); }); }
  function most(a, b) { each(b, function (k, v) { if (typeof v === 'number') a[k] = Math.max(num(a[k]), v); else if (a[k] == null) a[k] = v; }); return a; }
  function union(a, b) { b.forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); }); return a; }
  function merge(k, a, b) {
    if (FLAG.test(k)) return k === 'game-sound' ? a : a === '1' || b === '1' ? '1' : a;
    if (AT.test(k)) return a.of === b.of && b.solved.length > a.solved.length ? b : a;
    if (DRAFT.test(k)) { each(b, function (r, d) { if (!a[r] || JSON.stringify(d).length > JSON.stringify(a[r]).length) a[r] = d; }); return a; }
    each(b.days, function (d, x) { if (!obj(x)) a.days[d] = a.days[d] || x; else a.days[d] = obj(a.days[d]) ? most(a.days[d], x) : x; });
    if (k === DAY) {
      ['did', 'heard'].forEach(function (n) { a[n] = a[n] || {}; each(b[n], function (d, x) { a[n][d] = union(a[n][d] || [], x); }); });
      a.right = most(a.right || {}, b.right); a.short = most(a.short || {}, b.short); a.hist = a.hist || {};
      each(b.hist, function (d, h) { var o = a.hist[d]; a.hist[d] = o ? { w: o.w || h.w ? 1 : 0, p: o.p.map(function (x, i) { return Math.max(x, num(h.p[i])); }) } : h; });
      var ids = (a.notes = a.notes || []).map(function (n) { return n.id; }); (b.notes || []).forEach(function (n) { if (ids.indexOf(n.id) < 0) a.notes.push(n); });
      return a;
    }
    each(b.srs, function (w, y) { var x = a.srs[w]; if (!x || y.last > x.last || y.last === x.last && num(y.n) > num(x.n)) a.srs[w] = y; });
    each(b.units, function (u, y) { a.units[u] = a.units[u] ? most(a.units[u], y) : y; });
    var seen = {}; function mark(l) { return l.t + '|' + l.kind; } a.log.forEach(function (l) { seen[mark(l)] = l; });
    b.log.forEach(function (l) { var x = seen[mark(l)]; if (!x) a.log.push(l); else if (!x.band && l.band) x.band = l.band; }); a.log.sort(function (x, y) { return x.t - y.t; });
    if (b.path) {
      var p = a.path = a.path || {}, q = b.path; p.done = p.done || {};
      each(q.done, function (d, y) { var x = p.done[d]; if (!x) { p.done[d] = y; return; } if (y.day < x.day) x.day = y.day; if (y.last > x.last) x.last = y.last; x.stars = Math.max(num(x.stars), num(y.stars)); x.ok = Math.max(num(x.ok), num(y.ok)); });
      p.miss = union(p.miss || [], q.miss || []); if (!p.at || q.at && q.at.id === p.at.id && num(q.at.c) > num(p.at.c)) p.at = q.at;
      if (!p.at || p.done[p.at.id] && p.done[p.at.id].last >= p.at.day) delete p.at; // finished in the other version
    }
    return a;
  }

  function clean(x, safe) {
    if (typeof x === 'string') return x.replace(/[<>"]/g, function (c) { return { '<': '‹', '>': '›', '"': '”' }[c]; });
    if (!x || typeof x !== 'object') return x;
    if (Array.isArray(x)) return x.map(function (y) { return clean(y, safe); });
    var o = {}; Object.keys(x).forEach(function (k) { if (!/^(__proto__|constructor|prototype)$/.test(k)) o[clean(k)] = safe && safe.indexOf(k) >= 0 ? x[k] : clean(x[k], safe); }); return o;
  }
  function tidy(k, x) {
    function nums(o, names) { names.forEach(function (n) { if (n in o) o[n] = num(o[n]); }); return o; }
    function keep(o, f) { each(o, function (n, v) { if (!f(v, n)) delete o[n]; }); return o; }
    function date(d) { return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d); }
    if (k === DAY) {
      ['did', 'heard', 'right', 'short', 'hist'].forEach(function (n) { x[n] = obj(x[n]) ? x[n] : {}; keep(x[n], function (v, d) { return date(d) && (n === 'hist' ? obj(v) && Array.isArray(v.p) && v.p.length === 4 : n === 'did' || n === 'heard' ? Array.isArray(v) : num(v)); }); });
      each(x.hist, function (d, h) { x.hist[d] = { w: h.w ? 1 : 0, p: h.p.map(num) }; }); keep(x.days, function (v, d) { return date(d); });
      x.notes = (Array.isArray(x.notes) ? x.notes : []).filter(function (n) { return obj(n) && typeof n.id === 'string' && typeof n.t === 'string'; }); delete x.day;
    } else if (SITE.test(k)) {
      keep(x.days, function (v, d) { return date(d) && obj(v) && nums(v, ['n', 'ok', 'w', 'done']); }); each(x.days, function (d, v) { v.n = num(v.n); v.ok = num(v.ok); });
      keep(x.srs, function (v) { return obj(v) && date(v.due) && date(v.last) && nums(v, ['b', 'n', 'miss']) && v.b >= 0 && v.b < 8; }); keep(x.units, function (v) { return obj(v) && nums(v, ['best', 'last']); });
      x.settings.goal = num(x.settings.goal) || 20; if (!/^[ABC][12]$/.test(x.settings.level)) delete x.settings.level; if (!date(x.settings.exam)) delete x.settings.exam;
      x.log = x.log.filter(function (l) { return obj(l) && num(l.t) && typeof l.kind === 'string'; }).map(function (l) {
        l.title = String(l.title || ''); nums(l, ['n', 'ok', 'sec', 'partial', 'words', 'band']); if (l.pts != null) l.pts = num(l.pts); if ('text' in l) l.text = String(l.text);
        l.wrong = (Array.isArray(l.wrong) ? l.wrong : []).filter(Array.isArray).map(function (w) { return [0, 1, 2].map(function (i) { return w[i] == null ? '' : String(w[i]); }); });
        if (l.by) { if (obj(l.by)) keep(l.by, function (v) { return Array.isArray(v) && v.length === 2 && v.every(function (y) { return typeof y === 'number'; }); }); else delete l.by; } return l; });
      if (x.path) {
        var p = x.path = obj(x.path) ? x.path : {}; p.done = obj(p.done) ? keep(p.done, function (v) { return obj(v) && date(v.day) && date(v.last) && nums(v, ['ok', 'n', 'stars']); }) : {}; p.miss = (Array.isArray(p.miss) ? p.miss : []).filter(function (m) { return typeof m === 'string' && /^\w+:\w+$/.test(m); });
        var a = p.at; if (a && !(obj(a) && typeof a.id === 'string' && date(a.day) && Array.isArray(a.ok) && Array.isArray(a.bad) && Array.isArray(a.wrong) && nums(a, ['c', 'of', 'n', 'right', 'best', 'sec']))) delete p.at;
      }
    }
    return x;
  }
  function pack() { var d = {}; keys().forEach(function (k) { d[k] = raw(k); }); return { app: 'study-all', v: 1, at: Date.now(), data: d }; }
  function unpack(text) {
    var f, d = {}, out = {}, ok = true; try { f = JSON.parse(text); } catch (e) { return null; } if (!obj(f)) return null;
    if (f.app === 'study-all' && f.v === 1 && obj(f.data)) d = f.data; else if (SITE.test(f.site)) d[f.site] = JSON.stringify(f.state); else if (obj(f.both)) each(f.both, function (k, s) { d[k] = JSON.stringify(s); }); else if (f.v === 1 && f.srs) d['destination-v1'] = text; else return null;
    Object.keys(d).forEach(function (k) {
      if (!known(k)) return; var x = typeof d[k] === 'string' ? parse(k, d[k]) : null; if (x === null) { if (!FLAG.test(k)) ok = false; return; }
      if (k === DAY) delete x.opened; // books of the other computer
      out[k] = typeof x === 'string' ? x : tidy(k, clean(x, SITE.test(k) ? ['text', 'wrong'] : DRAFT.test(k) ? ['text', 'a', 't'] : null));
    });
    return ok && Object.keys(out).length ? { at: num(f.at), data: out } : null;
  }
  function add(data) {
    var old = {}, done = []; for (var k in data) { old[k] = raw(k); var now = get(k); done.push(k); if (!set(k, now === null ? data[k] : merge(k, now, data[k]))) { done.forEach(function (x) { if (old[x] !== null) set(x, old[x]); else localStorage.removeItem(x); }); return false; } }
    return true;
  }

  function back(p) { keys().forEach(function (k) { localStorage.removeItem(k); }); each(p.data, set); }

  function db(mode, f) {
    return new Promise(function (yes, no) {
      var o = root.indexedDB.open('study', 1); o.onupgradeneeded = function () { o.result.createObjectStore('copies'); }; o.onerror = no;
      o.onsuccess = function () { var t = o.result.transaction('copies', mode), r = f(t.objectStore('copies')); t.oncomplete = function () { o.result.close(); yes(r && r.result); }; t.onerror = t.onabort = no; };
    });
  }
  function copies() { try { return db('readonly', function (s) { return s.getAll(); }).then(function (a) { return a.sort(function (x, y) { return x.day < y.day ? 1 : -1; }); }, function () { return []; }); } catch (e) { return Promise.resolve([]); } }
  function copy(day, force) {
    var p = pack(), main = Object.keys(p.data).filter(function (k) { return k !== 'game-sound'; }); if (!main.length || main.some(function (k) { return parse(k, p.data[k]) === null; })) return Promise.resolve(false);
    return copies().then(function (a) {
      if (!force && a.some(function (x) { return x.day === day; })) return false;
      return db('readwrite', function (s) { s.put({ day: day, at: p.at, data: p.data }, day); a.filter(function (x) { return x.day !== day; }).slice(COPIES - 1).forEach(function (x) { s.delete(x.day); }); }).then(function () { return true; }, function () { return false; });
    });
  }
  function daily() {
    var d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return copy(day).then(function (made) { if (made && navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(function () { /* no promise, still fine */ }); return made; }); // Firefox would open a permission window
  }
  root.Store = { get: get, set: set, raw: raw, keys: keys, valid: valid, parse: parse, merge: merge, clean: clean, pack: pack, unpack: unpack, add: add, back: back, copy: copy, copies: copies, daily: daily };
  if (root.document && root.indexedDB) setTimeout(function () { daily().catch(function () { /* no copy today */ }); }, 400);
})(typeof window !== 'undefined' ? window : globalThis);
