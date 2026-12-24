(function () {
  var asks = [].slice.call(document.querySelectorAll(".ask")), id = window.LESSON, AT = id + "-at", row = 0, onSolved = function () {};
  var saved; try { saved = JSON.parse(localStorage.getItem(AT)); } catch (e) { saved = null; }
  if (!saved || saved.of !== asks.length) saved = { solved: [], first: 0, at: 0, of: asks.length };
  function keep() { try { localStorage.setItem(AT, JSON.stringify(saved)); } catch (e) { /* the session starts again next time */ } }
  function right(box, first) {
    if (box.dataset.solved) return ""; box.dataset.solved = 1; var n = 0;
    if (first) { saved.first++; row++; } else row = 0;
    saved.solved.push(asks.indexOf(box)); keep();
    if (window.Study) n = Study.right();
    if (saved.solved.length === asks.length) {
      if (window.Study) Study.finish("stats");
      try { localStorage.setItem(id, "1"); } catch (e) { /* the Today tab offers the session again */ }
    }
    onSolved(n);
    return row > 2 ? row + " in a row! " : "";
  }
  function parse(s) {
    s = s.trim().replace(/\s+/g, "").replace(/[\u2212\u2013]/g, "-").replace(/,/g, ".");
    var pct = /%$/.test(s); if (pct) s = s.slice(0, -1);
    var parts = s.split("/");
    if (parts.length > 2 || !parts.every(function (p) { return /^-?(\d+\.?\d*|\.\d+)$/.test(p); })) return NaN;
    var v = parts.length === 2 ? parts[0] / parts[1] : +parts[0];
    return pct ? v / 100 : v;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function feedback(box) { var f = el("p", "fb"); f.setAttribute("role", "status"); box.appendChild(f);
    return function (ok, text) { f.className = "fb " + (ok ? "ok" : "no"); f.textContent = text; }; }

  document.querySelectorAll(".ask[data-num]").forEach(function (box) {
    var target = +box.dataset.num, tol = +(box.dataset.tol || 0.0015), misses = 0, shown = false;
    var tpl = box.querySelector("template"), form = el("form"), input = el("input");
    input.type = "text"; input.autocomplete = "off"; input.setAttribute("aria-label", box.querySelector("p").textContent);
    form.append(input, " ", el("button", "", "Check")); box.appendChild(form);
    var say = feedback(box);
    function reveal() { if (shown || !tpl) return; shown = true; var w = el("div", "working"); w.appendChild(tpl.content.cloneNode(true)); box.appendChild(w); }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = parse(input.value);
      if (isNaN(v)) return say(false, "Type a number, such as 0.25 or 1/4.");
      if (Math.abs(v - target) <= tol) { say(true, "Correct. " + right(box, !misses) + (box.dataset.ok || "")); return reveal(); }
      misses++;
      say(false, "Not yet. " + box.dataset.hint);
      if (misses === 2 && tpl) { var b = el("button", "", "Show the working"); b.type = "button"; b.onclick = function () { b.remove(); reveal(); }; form.append(" ", b); }
    });
  });

  document.querySelectorAll("a.video").forEach(function (a) { a.addEventListener("click", function () { if (window.Study) Study.touch(); }); });

  document.querySelectorAll(".ask[data-self]").forEach(function (box) {
    var show = el("button", "", "Show the solution"); show.type = "button"; box.appendChild(show);
    show.onclick = function () {
      var w = el("div", "working"), row = el("p", "row"); w.appendChild(box.querySelector("template").content.cloneNode(true)); show.replaceWith(w); box.appendChild(row);
      var say = feedback(box);
      [["I got it", "Good."], ["Not yet", "Good to know. Try this one again tomorrow."]].forEach(function (x, i) {
        var b = el("button", "", x[0]); b.type = "button"; b.onclick = function () { say(!i, x[1]); right(box, !i); }; row.append(b, " ");
      });
    };
  });

  document.querySelectorAll("[data-timer]").forEach(function (box) {
    var total = +box.dataset.timer * 60, end = 0, id = 0, b = el("button", "", "Start " + box.dataset.timer + " minutes"), t = el("span", "clock"); b.type = "button"; box.append(b, " ", t);
    function tick() { var s = Math.max(0, Math.round((end - Date.now()) / 1000)); t.textContent = s ? Math.ceil(s / 60) + " min left" : "Time is up. Put the pen down and mark yourself."; if (!s) { clearInterval(id); b.hidden = false; } }
    b.onclick = function () { end = Date.now() + total * 1000; b.hidden = true; clearInterval(id); id = setInterval(tick, 1000); tick(); };
  });

  document.querySelectorAll(".ask[data-choice]").forEach(function (box) {
    var list = box.querySelector("ul"), wrap = el("div", "choices"), items = [].slice.call(list.children), missed = 0;
    list.replaceWith(wrap);
    var say = feedback(box);
    items.forEach(function (li) {
      var b = el("button"); b.type = "button"; b.innerHTML = li.innerHTML; wrap.appendChild(b);
      b.onclick = function () { var ok = "right" in li.dataset, run = ok ? right(box, !missed) : ""; if (!ok) missed = 1; b.className = ok ? "right" : "wrong"; say(ok, run + li.dataset.why); };
    });
  });

  var main = document.querySelector("main"), nav = main.querySelector(".nav"), end = main.querySelector(".end"); if (!id) return;
  var parts = [].slice.call(main.children).filter(function (e) { return e !== nav && e !== end && e.tagName !== "SCRIPT"; }), screens = [], cur = 0, done = false;
  document.body.classList.add("play");
  var bar = el("div", "progress"), fill = el("i"), stage = el("div", "stage"), foot = el("div", "controls");
  var back = el("button", "", "Back"), peek = el("button", "", "Look back"), next = el("button", "next", "Next"), note = el("p", "note"); note.setAttribute("role", "status");
  [back, peek, next].forEach(function (b) { b.type = "button"; }); bar.appendChild(fill); foot.append(back, peek, note, next); main.append(bar, stage, foot);
  parts.concat(end || []).forEach(function (n) { n.remove(); }); // so the stage has its real height when measuring
  var dlg = el("dialog"); document.body.appendChild(dlg); dlg.onclick = function (e) { if (e.target === dlg) dlg.close(); };
  function show(nodes) { dlg.textContent = ""; nodes.forEach(function (n) { dlg.appendChild(n); }); var b = el("button", "", "Close"); b.onclick = function () { dlg.close(); }; dlg.appendChild(b); dlg.showModal(); dlg.scrollTop = 0; }
  parts.forEach(function (d) { if (d.tagName !== "DETAILS") return; d.firstElementChild.onclick = function (e) { e.preventDefault(); show([].slice.call(d.children, 1).map(function (x) { return x.cloneNode(true); })); }; });

  var REF = ".eq, table, .tables, svg, ol";
  function ghost(a, on) {
    if (!on) return a.querySelectorAll(".ghost").forEach(function (g) { g.remove(); });
    var t = a.querySelector("template"); if (!t || a.querySelector(".working")) return;
    var w = el("div", "working ghost"); w.appendChild(t.content.cloneNode(true)); a.appendChild(w);
  }
  function squeeze(sec) { sec.querySelectorAll(".eq, table, pre").forEach(function (e) { e.style.fontSize = ""; var box = e.tagName === "TABLE" ? e.parentNode : e, w = box.clientWidth, k = e.scrollWidth; if (k > w + 1) e.style.fontSize = Math.max(.55, w / k * .97) * parseFloat(getComputedStyle(e).fontSize) + "px"; }); }
  function make(read, ask, wide) {
    var sec = el("section", "screen"), a = el("div", "read"); read.forEach(function (n) { a.appendChild(n); });
    if (read.length) sec.appendChild(a); if (ask) sec.appendChild(ask); if (wide && read.length && ask) sec.classList.add("two");
    stage.appendChild(sec); squeeze(sec); return sec;
  }
  function fits(read, ask, wide) {
    var sec = make(read, ask, wide); if (ask) ghost(ask, true); squeeze(sec);
    var ok = sec.scrollHeight <= stage.clientHeight + 1 && !(wide && [].some.call(sec.querySelectorAll(".eq, table"), function (e) { return parseFloat(e.style.fontSize) < 15; }));
    if (ask) ghost(ask, false); sec.remove(); return ok;
  }
  function build() {
    var keepAt = parts[saved.at] || parts[0], wide = stage.clientWidth >= 860, groups = [], g = { r: [], a: null };
    function flush() { if (g.r.length || g.a) groups.push(g); g = { r: [], a: null }; }
    parts.forEach(function (n) { if (n.tagName === "H2" && !(g.r.length && g.r.every(function (x) { return x.tagName === "H1"; }))) flush(); if (n.classList.contains("ask")) { g.a = n; flush(); } else g.r.push(n); }); flush();
    stage.textContent = ""; stage.classList.add("measure"); var plan = [];
    groups.forEach(function (x) {
      var r = x.r.slice();
      while (r.length || x.a) {
        if (x.a) { if (fits(r, x.a, false)) { plan.push([r, x.a, false]); break; } if (wide && r.length && fits(r, x.a, true)) { plan.push([r, x.a, true]); break; } if (!r.length) { plan.push([r, x.a, false]); break; } }
        else if (fits(r, null)) { plan.push([r, null]); break; }
        var k = r.length - (x.a ? 0 : 1); while (k > 1 && !fits(r.slice(0, k), null)) k--;
        if (k > 1 && /^H/.test(r[k - 1].tagName)) k--; // no heading alone at the bottom
        plan.push([r.slice(0, k = Math.max(1, k)), null]); r = r.slice(k); if (!r.length && !x.a) break;
      }
    });
    plan.forEach(function (p) {
      if (p[0].length || !p[1] || p[1].dataset.self !== undefined) return;
      var i = parts.indexOf(p[1]) - 1, refs = []; for (; i >= 0 && parts[i].tagName !== "H2"; i--) if (parts[i].matches(REF)) refs.unshift(parts[i]);
      for (refs = refs.slice(-3); refs.length; refs.shift()) { var c = refs.map(function (n) { return n.cloneNode(true); }); if (fits(c, p[1], false)) { p[0] = c; p[3] = 1; return; } if (wide && fits(c, p[1], true)) { p[0] = c; p[2] = true; p[3] = 1; return; } }
    });
    stage.classList.remove("measure");
    screens = plan.map(function (p) { return { el: make(p[0], p[1], p[2]), ask: p[1], from: parts.indexOf(p[3] || !p[0].length ? p[1] : p[0][0]) }; });
    screens.push({ el: last(), end: true });
    cur = 0; if (done) cur = screens.length - 1; else screens.forEach(function (s, i) { if (!s.end && s.from <= parts.indexOf(keepAt)) cur = i; });
    go(cur, true);
  }
  var lastEl;
  function last() { if (!lastEl) { lastEl = el("section", "screen"); lastEl.appendChild(el("div", "finished")); if (end) lastEl.appendChild(end); } stage.appendChild(lastEl); return lastEl; }
  function seen() { // formulas, tables and pictures from this topic and the one before it
    var i = screens[cur].from, h = 0, out = []; for (; i >= 0 && h < 2; i--) { var p = parts[i]; if (p.tagName === "H2") h++; if (p.matches(REF) && !screens[cur].el.contains(p)) out.unshift(p); } return out;
  }
  function open(s) { return s.ask && !s.ask.dataset.solved; }
  function go(i, quiet) {
    cur = i; var s = screens[i]; screens.forEach(function (x, k) { x.el.hidden = k !== i; });
    if (s.end && !done) { done = true; score(); }
    if (!s.end) { saved.at = s.from; if (!done && !quiet) keep(); }
    fill.style.width = i / (screens.length - 1) * 100 + "%"; back.disabled = !i; next.hidden = !!s.end; next.disabled = !!open(s); note.textContent = open(s) ? "Answer to go on" : "";
    peek.hidden = s.end || (s.ask && s.ask.dataset.self !== undefined) || !seen().length;
    stage.scrollTop = 0; if (!quiet) { var f = s.el.querySelector(".ask input"); if (f && open(s)) f.focus({ preventScroll: true }); else if (!next.disabled && !next.hidden) next.focus(); }
  }
  function score() {
    var f = lastEl.querySelector(".finished"), n = asks.length; f.textContent = "";
    f.append(el("h1", "", "Session done"), el("p", "stars", saved.first + " of " + n + " right at the first try"));
    var left = window.Study ? Study.board().filter(function (b) { return !b.done; }).length : 0, a = el("a", "go", left ? "Next box: " + left + " left today" : "You won today. See your streak"); a.href = "../index.html"; f.appendChild(a);
    try { localStorage.removeItem(AT); } catch (e) { /* the bar on the Today tab stays */ }
  }
  onSolved = function (n) {
    next.disabled = false; note.textContent = ""; setTimeout(function () { next.focus(); }, 0);
    if (window.Study && n === Study.SHORT_STATS && Study.load().short[Study.today()]) note.innerHTML = 'Short game won. <a href="../index.html">Stop here</a> or go on.';
  };
  back.onclick = function () { go(cur - 1); }; next.onclick = function () { go(cur + 1); };
  peek.onclick = function () { show(seen().map(function (n) { var c = n.cloneNode(true); c.style.fontSize = ""; return c; })); };
  saved.solved.forEach(function (k) { var a = asks[k]; if (!a) return; a.dataset.solved = 1; a.classList.add("before"); var f = a.querySelector(".fb"); if (f) { f.className = "fb ok"; f.textContent = "You solved this one already."; } });
  stage.addEventListener("click", function (e) { if (!e.target.closest("[data-half]")) return; if (window.Study) Study.finish("stats"); location.href = "../index.html"; });
  var size = ""; function fit() { var z = innerWidth + "x" + innerHeight; if (z !== size) { size = z; build(); } }
  var t = 0; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { if (!(document.activeElement && document.activeElement.tagName === "INPUT" && matchMedia("(pointer: coarse)").matches)) fit(); }, 150); }); // a phone keyboard must not cut the screens again
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fit);
})();
