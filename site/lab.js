/* Docanchor site: interactive examples and one-shot diagrams. Every verdict and query output is real docanchor.py 0.6.0 output. */
(function () {
  "use strict";
  var doc = document, D = window.Docanchor || {};
  var $ = D.$ || function (s, c) { return (c || doc).querySelector(s); };
  var $$ = D.$$ || function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduced = D.reduced || function () { return false; };
  var wait = D.wait || function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var tween = D.tween || function (ms, step) { step(1); };
  var onView40 = D.onView40 || function (el, fn) { fn(el); };
  var fmt = D.fmt || function (n) { return n.toLocaleString("en-US"); };
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function attr(n, k, v) { if (v == null) n.removeAttribute(k); else n.setAttribute(k, v); }
  function mk(tag, attrs) { var n = doc.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function on(n, ev, fn) { if (n) n.addEventListener(ev, fn); }
  function swap(n, rem, add) { n.classList.remove(rem); n.classList.add(add); }
  var DOC = "docs/architecture/";
  function moveTok(tok, pts, ms, alive, onSeg) {
    tok.classList.add("is-on");
    var seg = 0;
    (function next() {
      if (!alive() || seg >= pts.length - 1) { if (alive()) tok.classList.remove("is-on"); return; }
      if (onSeg) onSeg(seg);
      var a = pts[seg], b = pts[seg + 1];
      tween(ms, function (k) {
        tok.setAttribute("cx", (a[0] + (b[0] - a[0]) * k).toFixed(1));
        tok.setAttribute("cy", (a[1] + (b[1] - a[1]) * k).toFixed(1));
        if (k >= 1) { seg++; next(); }
      }, alive);
    })();
  }
  function type30(target, text, alive) {
    return new Promise(function (resolve) {
      if (reduced()) { target.textContent = text; resolve(); return; }
      var i = 0;
      (function next() {
        if (alive && !alive()) { resolve(); return; }
        target.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(next, 30); else resolve();
      })();
    });
  }

  /* ---------- V-L2: A-000 coupling demo ---------- */
  (function initCoupling() {
    var fig = $("#coupling");
    if (!fig) return;
    var controls = $("#coupling-controls"), panelMap = $("#map-panel");
    var btnEdit = $("#btn-edit"), btnUpdate = $("#btn-update"), btnReset = $("#btn-reset");
    var hot = $("#hot"), hotNew = $(".hot-new", hot);
    var stamp = $("#stamp"), stampWord = $(".stamp-word", stamp), stampSub = $(".stamp-sub", stamp);
    var docFlag = $("#doc-flag"), redline = $("#redline"), redOld = $(".redline-old", redline), redNew = $(".redline-new", redline);
    var mapEl = $("#map-text"), count = $("#map-count"), flags = $$("[data-flag]", mapEl);
    var bytesEl = $("#map-bytes"), bytesDim = $("#map-bytes-dim"), dim = $("#map-dim"), log = $("#coupling-log");
    var railItems = $$("#coupling-rail li");
    var NEW_RULE = "Quantity is not an integer from 1 to 100", OLD_RULE = "Quantity is not a positive integer";
    var state = "synced", runId = 0, shownBytes = 0;

    controls.hidden = false;
    var tag = el("span", "hot-tag", "click to edit lines 25–26");
    tag.setAttribute("aria-hidden", "true");
    hot.insertBefore(tag, hot.firstChild);
    attr(hot, "role", "button");
    attr(hot, "tabindex", "0");
    attr(hot, "aria-describedby", "btn-edit");

    function setRail(stage) {
      var idx = ["edit", "held", "update", "synced"].indexOf(stage);
      railItems.forEach(function (li, i) {
        li.classList.toggle("is-done", idx >= 0 && i < idx);
        li.classList.toggle("is-active", i === idx);
      });
    }
    function mapBytes() { return new TextEncoder().encode(mapEl.textContent + "\n").length; }
    function setBytes(n, animate) {
      var from = shownBytes, my = runId;
      shownBytes = n;
      dim.style.setProperty("--used", n);
      if (!animate || reduced() || from === n) { bytesEl.textContent = bytesDim.textContent = fmt(n); return; }
      tween(780, function (k) {
        var v = fmt(Math.round(from + (n - from) * k));
        bytesEl.textContent = bytesDim.textContent = v;
      }, function () { return my === runId; });
    }
    function say(kind, html) {
      log.className = "log" + (kind === "stale" ? " is-stale" : kind === "synced" ? " is-synced" : "");
      log.innerHTML = html;
    }
    function setStamp(kind, sub) {
      attr(stamp, "data-state", kind);
      stampWord.textContent = kind === "stale" ? "Stale" : "Synced";
      stampSub.textContent = sub;
      docFlag.textContent = kind === "stale" ? "STALE · evidence-changed" : "SYNCED";
      stamp.classList.remove("is-fade");
      void stamp.offsetWidth;
      if (!reduced()) stamp.classList.add("is-fade");
    }
    function moveFocus(from, to) {
      var a = doc.activeElement;
      if (a === from || a === hot || a === doc.body || (a && a.disabled)) to.focus({ preventScroll: true });
    }

    function edit() {
      if (state !== "synced") return;
      state = "busy";
      var my = ++runId;
      if (panelMap) panelMap.open = true;
      hot.classList.add("is-edited", "is-done");
      attr(hot, "role", null); attr(hot, "aria-describedby", null); attr(hot, "tabindex", "-1");
      hotNew.hidden = false;
      btnEdit.disabled = true;
      setRail("edit");
      say("", '<span class="log-k">edit</span> order_service.py lines 25–26: quantity must be an integer from 1 to 100.');
      wait(420).then(function () {
        if (my !== runId) return;
        attr(fig, "data-state", "stale");
        setStamp("stale", "Evidence changed · L20–L38");
        count.textContent = "5 stale";
        count.classList.add("is-stale");
        flags.forEach(function (f, i) {
          setTimeout(function () {
            if (my !== runId) return;
            f.textContent = f.getAttribute("data-flag");
            f.classList.remove("is-new"); void f.offsetWidth; f.classList.add("is-new");
            if (i === flags.length - 1) setBytes(mapBytes(), true);
          }, reduced() ? 0 : i * 70);
        });
        if (reduced()) setBytes(mapBytes(), false);
        say("stale", '<span class="log-k">Stop hook</span>Docanchor: 5 handbook page(s) cite code you changed (README.md, context.md, runtime/submit-order.md, data.md +1). They update when Claude commits, or run /docanchor:update to refresh them.<span class="log-sub"><span class="log-k">status</span>1 fresh, 5 stale, 0 review, 0 unsynced.<br>STALE docs/architecture/runtime/submit-order.md [FLOW-001] evidence-changed order_service.py#L20-L38 (submit_order); review: modified order_service.py<br>STALE docs/architecture/decisions/ADR-001.md [ADR-001] modified order_service.py</span>');
        state = "stale";
        btnUpdate.disabled = false;
        moveFocus(btnEdit, btnUpdate);
      });
    }

    function update() {
      if (state !== "stale") return;
      state = "busy";
      var my = ++runId, alive = function () { return my === runId; };
      btnUpdate.disabled = true;
      setRail("held");
      say("stale", '<span class="log-k">commit gate</span>Docanchor: this commit would leave handbook pages stale: README.md, context.md, runtime/submit-order.md, data.md +1. Before committing, invoke the docanchor:update skill with pages INDEX CONTEXT FLOW-001 DATA ADR-001. It runs in the background: wait for its result, then stage the updated pages, the handbook\'s .docanchor-state.json, and map.json if it changed, and run the commit again. If the user said not to touch documentation, run the same commit again unchanged.');
      wait(1200).then(function () {
        if (!alive()) return;
        setRail("update");
        say("", '<span class="log-k">update</span>Background Sonnet task runs <code>brief</code> (diff hunks inside L20–L38 and the 5 citing sections) and edits what changed.');
        return wait(600);
      }).then(function () {
        if (!alive()) return;
        redline.classList.add("is-struck");
        return wait(380);
      }).then(function () {
        if (!alive()) return;
        return type30(redNew, NEW_RULE, alive);
      }).then(function () {
        if (!alive()) return;
        redNew.removeAttribute("aria-hidden");
        attr(redOld, "aria-hidden", "true");
        return wait(450);
      }).then(function () {
        if (!alive()) return;
        attr(fig, "data-state", "updated");
        setStamp("synced", "FLOW-001 · new baseline");
        flags.forEach(function (f) { f.textContent = ""; f.classList.remove("is-new"); });
        count.textContent = "0 stale";
        count.classList.remove("is-stale");
        setBytes(mapBytes(), true);
        setRail("synced");
        say("synced", '<span class="log-k">commit</span>Rule 3 rewritten in runtime/submit-order.md, and the 4 other stale pages verified and synced with <code>sync --page ... --expect ...</code>. The commit runs again: order_service.py, the updated pages, and .docanchor-state.json land together. The map is back to 6 pages, 0 stale.');
        state = "updated";
        moveFocus(btnUpdate, btnReset);
      });
    }

    function reset() {
      runId++; state = "synced";
      attr(fig, "data-state", "synced");
      hot.classList.remove("is-edited", "is-done");
      attr(hot, "role", "button"); attr(hot, "tabindex", "0"); attr(hot, "aria-describedby", "btn-edit");
      hotNew.hidden = true;
      redline.classList.remove("is-struck");
      redOld.textContent = OLD_RULE; redOld.removeAttribute("aria-hidden");
      redNew.textContent = ""; attr(redNew, "aria-hidden", "true");
      stamp.classList.remove("is-fade");
      setStamp("synced", "FLOW-001 · baseline recorded");
      flags.forEach(function (f) { f.textContent = ""; f.classList.remove("is-new"); });
      count.textContent = "0 stale"; count.classList.remove("is-stale");
      setBytes(mapBytes(), false); setRail("");
      btnEdit.disabled = false; btnUpdate.disabled = true;
      say("", '<span class="log-k">status</span> 6 pages, 0 stale. Click <em>Edit the code</em> or the marked lines 25–26.');
    }

    on(btnEdit, "click", edit);
    on(btnUpdate, "click", update);
    on(btnReset, "click", function () { reset(); btnEdit.focus({ preventScroll: true }); });
    on(hot, "click", edit);
    on(hot, "keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); edit(); } });
    setBytes(mapBytes(), false);

    var coupler = $(".coupler", fig), rowHot = $(".row-hot", fig), wideMQ = window.matchMedia("(min-width: 901px)"), leader = null;
    function drawLeader() {
      if (!coupler || !rowHot) return;
      if (!wideMQ.matches) {
        if (leader) { coupler.removeChild(leader); leader = null; }
        coupler.classList.remove("has-leader");
        return;
      }
      var cb = coupler.getBoundingClientRect();
      var hb = (hot.classList.contains("is-edited") ? hotNew : hot).getBoundingClientRect();
      var rb = rowHot.getBoundingClientRect();
      var w = cb.width, y1 = hb.top + hb.height / 2 - cb.top, y2 = rb.top + rb.height / 2 - cb.top, mid = Math.round(w / 2);
      if (!leader) {
        leader = mk("svg", { class: "coupler-svg", "aria-hidden": "true" });
        leader.appendChild(mk("path", {}));
        leader.appendChild(mk("circle", { r: "3.5" }));
        leader.appendChild(mk("circle", { r: "3.5" }));
        coupler.appendChild(leader);
      }
      attr(leader, "width", w); attr(leader, "height", Math.max(cb.height, y1, y2) + 8);
      $("path", leader).setAttribute("d", "M0 " + y1.toFixed(1) + "H" + mid + "V" + y2.toFixed(1) + "H" + w);
      var dots = $$("circle", leader);
      attr(dots[0], "cx", 0); attr(dots[0], "cy", y1.toFixed(1));
      attr(dots[1], "cx", w); attr(dots[1], "cy", y2.toFixed(1));
      coupler.style.setProperty("--label-y", ((y1 + y2) / 2).toFixed(1) + "px");
      coupler.style.setProperty("--label-x", mid + "px");
      coupler.classList.add("has-leader");
    }
    drawLeader();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(drawLeader);
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(drawLeader);
      $$(".panel-code, .panel-doc", fig).forEach(function (p) { ro.observe(p); });
      ro.observe(hot);
    } else window.addEventListener("resize", drawLeader);
    if (wideMQ.addEventListener) wideMQ.addEventListener("change", drawLeader);
  })();

  /* ---------- V-L5: A-101 cards one-shot + replay ---------- */
  (function initCards() {
    $$('[data-viz="card"]').forEach(function (card) {
      var btn = $(".viz-replay", card);
      function play() {
        if (reduced()) return;
        card.classList.remove("is-anim");
        void card.offsetWidth;
        card.classList.add("is-anim");
      }
      on(btn, "click", play);
      if (!reduced()) onView40(card, play);
    });
  })();

  /* ---------- V-L3: A-201 loop step-through + 6px edge marker ---------- */
  (function initLoop() {
    var loop = $("#loop");
    if (!loop) return;
    var playBtn = $("#loop-play"), chips = $$(".loop-chip", loop), playing = false, paused = false, runId = 0;
    function activate(step) {
      var s = step != null ? String(step) : null;
      $$("[data-step]", loop).forEach(function (n) {
        var on = s !== null && n.getAttribute("data-step") === s;
        n.classList.toggle("is-active", on);
        if (n.classList.contains("loop-chip")) attr(n, "aria-pressed", on ? "true" : "false");
      });
    }
    function parsePathPts(d) {
      var pts = [], m, re = /([MHV])\s*(-?[\d.]+)(?:[ ,](-?[\d.]+))?/g, x = 0, y = 0;
      while ((m = re.exec(d))) {
        if (m[1] === "M") { x = +m[2]; y = +m[3]; }
        else if (m[1] === "H") x = +m[2];
        else y = +m[2];
        pts.push([x, y]);
      }
      return pts;
    }
    function moveEdge(svg, edgeIdx, dur, alive) {
      return new Promise(function (resolve) {
        var tok = $(".loop-token", svg), edge = $('[data-edge="' + edgeIdx + '"]', svg);
        if (!tok || !edge || reduced()) { resolve(); return; }
        var pts = parsePathPts(edge.getAttribute("d"));
        if (pts.length < 2) { resolve(); return; }
        var segs = [], total = 0;
        for (var i = 0; i < pts.length - 1; i++) {
          var len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
          segs.push({ a: pts[i], b: pts[i + 1], len: len });
          total += len;
        }
        tok.classList.add("is-on");
        var start = null;
        requestAnimationFrame(function frame(t) {
          if (!alive()) { tok.classList.remove("is-on"); resolve(); return; }
          if (start === null) start = t;
          var u = Math.min(1, (t - start) / dur);
          var ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          var dist = ease * total, acc = 0, pos = pts[pts.length - 1];
          for (var j = 0; j < segs.length; j++) {
            if (acc + segs[j].len >= dist) {
              var k = segs[j].len ? (dist - acc) / segs[j].len : 0;
              pos = [segs[j].a[0] + (segs[j].b[0] - segs[j].a[0]) * k, segs[j].a[1] + (segs[j].b[1] - segs[j].a[1]) * k];
              break;
            }
            acc += segs[j].len;
          }
          attr(tok, "cx", pos[0].toFixed(1));
          attr(tok, "cy", pos[1].toFixed(1));
          if (u < 1) requestAnimationFrame(frame);
          else { tok.classList.remove("is-on"); resolve(); }
        });
      });
    }
    function runLoop() {
      if (reduced()) { activate(1); return; }
      var my = ++runId, alive = function () { return my === runId && !paused; };
      playing = true; paused = false;
      if (playBtn) playBtn.textContent = "Pause";
      var chain = Promise.resolve();
      [1, 2, 3, 4, 5].forEach(function (step) {
        chain = chain.then(function () {
          if (!alive()) return;
          activate(step);
          return wait(900);
        }).then(function () {
          if (!alive()) return;
          return moveEdge(window.innerWidth <= 640 ? $(".loop-tall", loop) : $(".loop-wide", loop), step, 600, alive);
        });
      });
      chain.then(function () {
        if (my !== runId) return;
        playing = false; activate(null);
        if (playBtn) playBtn.textContent = "Replay";
      });
    }
    chips.forEach(function (c) {
      on(c, "click", function () {
        runId++; playing = false; paused = false;
        if (playBtn) playBtn.textContent = "Play";
        activate(c.getAttribute("data-step"));
      });
    });
    $$(".keyed-notes li", loop).forEach(function (li) {
      on(li, "mouseenter", function () { if (!playing) activate(li.getAttribute("data-step")); });
      on(li, "mouseleave", function () { if (!playing) activate(null); });
    });
    on(playBtn, "click", function () {
      if (playing) { runId++; playing = false; paused = true; activate(null); playBtn.textContent = "Play"; } else runLoop();
    });
    if (!reduced()) onView40($(".loop-figure", loop), runLoop);
  })();

  /* ---------- V-L6: timeline playhead + hook-time bars ---------- */
  (function initTimeline() {
    var fig = $("#tl-fig"), btn = $("#tl-replay"), runId = 0;
    if (!fig) return;
    var cells = $$(".tl-track li", fig);
    function play() {
      if (reduced()) return;
      var my = ++runId, i = 0;
      (function step() {
        if (my !== runId) return;
        cells.forEach(function (c) { c.classList.remove("is-playhead"); });
        if (i < cells.length) { cells[i++].classList.add("is-playhead"); setTimeout(step, 260); }
      })();
    }
    on(btn, "click", play);
    if (!reduced()) onView40(fig, play);
  })();

  (function initHookBars() {
    var fig = $("#speed-proof"), box = $("#lat-bars"), btn = $("#sp-replay");
    if (!fig || !box) return;
    var fills = $$(".lat-fill", box);
    if (!reduced()) box.classList.add("is-armed");
    function play() {
      if (reduced()) { swap(box, "is-armed", "is-played"); return; }
      swap(box, "is-played", "is-armed");
      fills.forEach(function (f, i) { f.style.transitionDelay = (i * 70) + "ms"; });
      void box.offsetWidth;
      swap(box, "is-armed", "is-played");
    }
    on(btn, "click", play);
    onView40(fig, play);
  })();

  /* ---------- V-L4: A-401 dual drift-accuracy SVG grids ---------- */
  (function initDriftGrid() {
    var fig = $("#drift-proof"), svg = $("#drift-svg"), gH = $("#drift-grid-harmless"), gR = $("#drift-grid-real");
    var subH = $("#dg-sub-harmless"), subR = $("#dg-sub-real"), alarmsEl = $("#dp-alarms"), caughtEl = $("#dp-caught");
    var segBtns = $$(".seg button", fig), replayBtn = $("#dp-replay");
    if (!fig || !svg || !gH || !gR) return;
    var seed = 11, alarmSet = {}, missedSet = {};
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    while (Object.keys(alarmSet).length < 52) alarmSet[Math.floor(rnd() * 420)] = true;
    while (Object.keys(missedSet).length < 4) missedSet[Math.floor(rnd() * 217)] = true;

    function fillGrid(g, cols, rows, cellFn) {
      g.textContent = "";
      for (var c = 0; c < cols; c++) {
        var col = mk("g", { class: "dg-col" });
        col.style.transitionDelay = (c * 12) + "ms";
        for (var r = 0; r < rows; r++) cellFn(col, c, r, c * 12, r * 12);
        g.appendChild(col);
      }
    }
    function build(version) {
      var isOld = version === "old", maxR = isOld ? 217 : 226;
      fillGrid(gH, 21, 20, function (col, c, r, x, y) {
        var hit = isOld && alarmSet[c * 20 + r];
        col.appendChild(mk("rect", { class: hit ? "dg-alarm" : "dg-harmless", x: x + 0.5, y: y + 0.5, width: 9, height: 9 }));
        if (hit) col.appendChild(mk("path", { class: "dg-alarm-slash", d: "M" + (x + 2.5) + " " + (y + 7.5) + "l5-5" }));
      });
      fillGrid(gR, 16, 15, function (col, c, r, x, y) {
        var idx = r * 16 + c;
        if (idx >= maxR) return;
        if (isOld && missedSet[idx]) {
          col.appendChild(mk("rect", { class: "dg-missed-box", x: x + 0.5, y: y + 0.5, width: 9, height: 9 }));
          col.appendChild(mk("path", { class: "dg-missed-x", d: "M" + (x + 2.5) + " " + (y + 2.5) + "l5 5M" + (x + 7.5) + " " + (y + 2.5) + "l-5 5" }));
        } else col.appendChild(mk("rect", { class: "dg-caught", x: x + 0.5, y: y + 0.5, width: 9, height: 9 }));
      });
    }
    function playCols() {
      if (reduced()) { swap(svg, "is-armed", "is-filled"); return; }
      swap(svg, "is-filled", "is-armed");
      void svg.getBoundingClientRect();
      swap(svg, "is-armed", "is-filled");
    }
    function setVersion(version, animate) {
      attr(fig, "data-version", version);
      segBtns.forEach(function (b) { attr(b, "aria-pressed", b.getAttribute("data-v") === version ? "true" : "false"); });
      var isOld = version === "old";
      alarmsEl.textContent = isOld ? "52" : "0";
      caughtEl.textContent = isOld ? "213 of 217" : "226 of 226";
      subH.textContent = isOld ? "0.4.0: 52 false alarms" : "0.5.0: 0 false alarms";
      subR.textContent = isOld ? "0.4.0: 213 caught, 4 missed" : "0.5.0: 226 caught, 0 missed";
      build(version);
      if (animate) playCols(); else swap(svg, "is-armed", "is-filled");
    }
    segBtns.forEach(function (b) { on(b, "click", function () { setVersion(b.getAttribute("data-v"), true); }); });
    on(replayBtn, "click", playCols);
    setVersion("new", false);
    if (!reduced()) { swap(svg, "is-filled", "is-armed"); onView40(fig, playCols); }
  })();

  /* ---------- A-301 lab 1: judge an edit ---------- */
  (function initDrift() {
    var code = $("#drift-code"), verdict = $("#drift-verdict"), term = $("#drift-term"), range = $("#drift-range");
    if (!code || !verdict || !term) return;
    var K = function (t) { return '<span class="k">' + t + "</span>"; };
    var S = function (t) { return '<span class="s">' + t + "</span>"; };
    var base = [
      [20, K("def") + ' <span class="f">submit_order</span>(connection, request_key, sku, quantity):'],
      [21, "    " + K("if not") + " isinstance(request_key, str) " + K("or not") + " request_key.strip():"],
      [22, "        " + K("raise") + " ValueError(" + S('"request_key must be a non-empty string"') + ")"],
      [25, "    " + K("if") + " type(quantity) " + K("is not") + " int " + K("or") + ' quantity &lt;= <span class="n">0</span>:'],
      [26, "        " + K("raise") + " ValueError(" + S('"quantity must be a positive integer"') + ")"],
      [27, "    " + K("with") + " connection:"]
    ];
    var P = DOC + "runtime/submit-order.md", O = "order_service.py", FID = " [FLOW-001] ", RV = "review: modified " + O;
    var stale = function (t) { return '<span class="t-stale">STALE</span> ' + t; };
    var revLine = function () { return '<span class="t-review">REVIEW</span> ' + P + FID + RV; };
    function moved(to) {
      return [
        '<span class="t-dim">evidence-moved</span> ' + O + "#L20-L38 (submit_order) -&gt; #" + to + "; " + RV,
        '<span class="t-ok">FIXED</span> ' + P + ": " + O + "#L20-L38 -&gt; #" + to,
        revLine()
      ];
    }
    var edits = {
      reset: { lines: base, cited: "cited: L20–L38", state: "fresh", word: "Fresh", why: "The page matches its baseline.", out: ["6 fresh, 0 stale, 0 review, 0 unsynced."] },
      comment: {
        lines: base.slice(0, 3).concat([[25, '    <span class="c"># quantity must be a whole number</span>', "is-new"]], base.slice(3).map(function (l) { return [l[0] + 1, l[1]]; })),
        cited: "cited: L20–L39", state: "review", word: "Moved → Review",
        why: "Comments ignore the AST fingerprint, but line numbers shifted. Status flags STALE evidence-moved; fix-anchors rewrites #L20-L38 to #L20-L39, leaving REVIEW (modified order_service.py).",
        out: moved("L20-L39")
      },
      inline: {
        lines: base.slice(0, 5).concat([[27, "    " + K("with") + ' connection:  <span class="c"># one transaction</span>', "is-new"]]),
        cited: "cited: L20–L38", state: "review", word: "Review",
        why: "A trailing comment does not alter the AST fingerprint, so the citation stays intact; the modified file marks the page for review.",
        out: [revLine()]
      },
      move: {
        lines: [[20, '<span class="c">"""Order service."""</span>', "is-new"], [21, "", "is-new"], [22, "", "is-new"]].concat(base.map(function (l) { return [l[0] + 3, l[1]]; })),
        cited: "cited: L23–L41", state: "review", word: "Moved → Review",
        why: "Same AST fingerprint at new lines. Status flags STALE evidence-moved; fix-anchors rewrites #L20-L38 to #L23-L41, leaving REVIEW (modified order_service.py).",
        out: moved("L23-L41")
      },
      rule: {
        lines: base.slice(0, 3).concat([[25, "    " + K("if") + " type(quantity) " + K("is not") + " int " + K("or not") + ' <span class="n">1</span> &lt;= quantity &lt;= <span class="n">100</span>:', "is-hit"]], base.slice(4)),
        cited: "cited: L20–L38", state: "stale", word: "Stale",
        why: "The rule changed. The page that describes it needs a look before the commit.",
        out: [stale(P + FID + "evidence-changed " + O + "#L20-L38 (submit_order); " + RV)]
      },
      rename: {
        lines: [[20, K("def") + ' <span class="f">place_order</span>(connection, request_key, sku, quantity):', "is-hit"]].concat(base.slice(1)),
        cited: "cited: L20–L38", state: "stale", word: "Stale",
        why: "The cited function is gone. The checker suggests where it went.",
        out: [stale(P + FID + "symbol-removed " + O + "#L20-L38 (submit_order) now `place_order`?; " + RV)]
      }
    };
    var buttons = $$(".lab-act");
    function show(name, animate) {
      var edit = edits[name];
      if (!edit) return;
      code.innerHTML = edit.lines.map(function (l) { return '<span class="l' + (l[2] ? " " + l[2] : "") + '" data-n="' + l[0] + '">' + l[1] + "</span>"; }).join("\n");
      range.textContent = edit.cited;
      attr(verdict, "data-state", edit.state);
      $(".verdict-word", verdict).textContent = edit.word;
      $(".verdict-why", verdict).textContent = edit.why;
      term.innerHTML = edit.out.join("\n");
      buttons.forEach(function (b) { if (b.getAttribute("data-edit") !== "reset") attr(b, "aria-pressed", b.getAttribute("data-edit") === name ? "true" : "false"); });
      if (animate && !reduced()) { verdict.classList.remove("is-stamped"); void verdict.offsetWidth; verdict.classList.add("is-stamped"); }
    }
    buttons.forEach(function (b) { on(b, "click", function () { show(b.getAttribute("data-edit"), true); }); });
    show("reset", false);
  })();

  /* ---------- A-301 lab 2: query (released v0.6.0 byte counts & outputs) ---------- */
  (function initQuery() {
    var term = $("#query-term"), box = $("#query-bytes"), note = $("#query-note");
    if (!term || !box) return;
    var ALL = 22854, ADR2 = DOC + "decisions/ADR-002.md", DIST = DOC + "distribution.md";
    var data = {
      adr: {
        cmd: "docanchor.py query why json map instead of frontmatter",
        out: [
          ADR2 + ":12-22  Choice implemented  (510 B)",
          "    Store metadata in one `map.json` file beside the handbook.",
          ADR2 + ":24-30  Consequences  (386 B)",
          "    without editing them. Frontmatter could not do that.",
          DIST + ":17-30  Generation rules  (901 B)",
          "    | Claude-only sentences, such as the session map | Same workflow | Reworded for hosts without plugin hooks |",
          DIST + ":32-42  Enforcement and release  (776 B)",
          "    `contextFile` block, pre-commit hooks, or CI instead. See the [freshness runtime](runtime.md).",
          DOC + "decisions/ADR-001.md:14-30  Choice implemented  (982 B)",
          "    The portable Agent Skill instead uses a small router and one selected workflow.",
          "+14 more; raise --limit or add words."
        ],
        sections: 896, page: 1635,
        note: "Top two sections answer it: 896 bytes, under 4% of the 22,854 B handbook."
      },
      file: {
        cmd: "docanchor.py query --file plugins/docanchor/hooks/hooks.json",
        out: [DOC + "README.md:11-38  Context and main units  (1853 B)  [flowchart]",
              "Covered without a citation: " + DOC + "runtime.md, " + DOC + "decisions/ADR-003.md"],
        sections: 1853, page: 3762,
        note: "One section cites the file (1,853 B). Two more pages cover it without a link."
      },
      outline: {
        cmd: "docanchor.py query --page ARCH-DIST",
        out: [DIST + ":1-15  How does one source become a plugin and a portable skill?  (654 B)  [flowchart]",
              "  " + DIST + ":17-30  Generation rules  (901 B)",
              "  " + DIST + ":32-42  Enforcement and release  (776 B)"],
        sections: 654, page: 2336,
        note: "The outline costs a few lines. Then read the diagram section first: 654 bytes."
      }
    };
    var chips = $$("[data-query]"), run = 0;
    function bars(d) {
      [["sections", d.sections], ["page", d.page], ["all", ALL]].forEach(function (pair) {
        $('[data-bar="' + pair[0] + '"]', box).style.setProperty("--p", Math.max(2, pair[1] / ALL * 100).toFixed(2));
        $('[data-v="' + pair[0] + '"]', box).textContent = fmt(pair[1]) + " B";
      });
      note.textContent = d.note;
    }
    function show(name, animate) {
      var d = data[name], mine = ++run;
      if (!d) return;
      chips.forEach(function (c) { attr(c, "aria-pressed", c.getAttribute("data-query") === name ? "true" : "false"); });
      term.textContent = "";
      var cmd = el("span", "t-cmd");
      term.appendChild(doc.createTextNode("$ ")); term.appendChild(cmd);
      function finish() { if (mine !== run) return; cmd.textContent = d.cmd; term.appendChild(doc.createTextNode("\n" + d.out.join("\n"))); bars(d); }
      if (!animate || reduced()) { finish(); return; }
      var i = 0;
      (function type() {
        if (mine !== run) return;
        cmd.textContent = d.cmd.slice(0, i);
        if (i >= d.cmd.length) { setTimeout(finish, 140); return; }
        i += 2; setTimeout(type, 14);
      })();
    }
    chips.forEach(function (c) { on(c, "click", function () { show(c.getAttribute("data-query"), true); }); });
    show("adr", false);
    on($("[data-tabs].lab"), "tabchange", function (e) { if (e.detail === "lab-query") show("adr", true); });
  })();

  /* ---------- A-301 lab 3: quiz ---------- */
  (function initQuiz() {
    var body = $("#quiz-body");
    if (!body) return;
    var EX = D.EX || "https://github.com/docanchor/docanchor/blob/main/examples/order-service/";
    var FLOW = EX + DOC + "runtime/submit-order.md", DATA = EX + DOC + "data.md", ADR = EX + DOC + "decisions/ADR-001.md", SRC = EX + "order_service.py";
    var QUIZ = [
      { q: "A caller submits request key <code>request-1</code> twice, both times with SKU <code>BOOK</code> and quantity 2. What does the second call return?",
        choices: ["A new order ID", "The same order ID as the first call", "It raises <code>RequestConflict</code>", "It raises <code>ValueError</code>"], answer: 1,
        right: "The insert uses <code>ON CONFLICT(request_key) DO NOTHING</code>, then reads the row for that key. The stored SKU and quantity match, so the function returns the existing ID.",
        gap: "The unique request key and the conflict clause stop a second row. The read returns the first order's ID because the data matches.",
        cite: [["runtime/submit-order.md, rule 5", FLOW], ["order_service.py L28–38", SRC + "#L28-L38"]] },
      { q: "Same key <code>request-1</code>, same SKU, but quantity 3. What happens?",
        choices: ["A second order is stored", "The first order changes to quantity 3", "It raises <code>RequestConflict</code>, and the transaction rolls back", "It returns the first order ID and ignores the new quantity"], answer: 2,
        right: "The read finds the stored row, and its SKU and quantity differ from the request. The function raises <code>RequestConflict</code> inside the connection context, so the transaction rolls back.",
        gap: "Reusing a key with different data is a conflict. ADR-001 rejects reuse rather than silently accepting it.",
        cite: [["runtime/submit-order.md, rule 4", FLOW], ["ADR-001", ADR], ["order_service.py L36–37", SRC + "#L36-L37"]] },
      { q: "What does <code>submit_order(db, \"request-2\", \"BOOK\", True)</code> do?",
        choices: ["Stores quantity 1, because <code>True == 1</code> in Python", "It raises <code>ValueError</code>", "SQLite rejects it with its CHECK constraint", "It raises <code>RequestConflict</code>"], answer: 1,
        right: "The check is <code>type(quantity) is not int</code>, and the type of <code>True</code> is <code>bool</code>. Validation raises <code>ValueError</code> before any write.",
        gap: "<code>True == 1</code> in Python, but <code>type(quantity) is not int</code> rejects <code>bool</code> before SQLite ever sees it.",
        cite: [["runtime/submit-order.md, rule 3", FLOW], ["data.md, Quantity", DATA], ["order_service.py L25–26", SRC + "#L25-L26"]] }
    ];
    var i = 0, score = 0;
    function render() {
      var item = QUIZ[i];
      body.innerHTML = '<p class="q-count">Question ' + (i + 1) + " of " + QUIZ.length + '</p><p class="q">' + item.q + '</p>' +
        '<ul class="choices" role="list">' + item.choices.map(function (c, k) {
          return '<li><button type="button" class="choice" data-k="' + k + '"><span class="choice-key" aria-hidden="true">' +
            "ABCD"[k] + '</span><span><span class="vh">' + "ABCD"[k] + ". </span>" + c + "</span></button></li>";
        }).join("") + '</ul><div class="grade-slot" aria-live="polite"></div>';
      $$(".choice", body).forEach(function (b) { b.addEventListener("click", function () { grade(+b.getAttribute("data-k")); }); });
    }
    function grade(k) {
      var item = QUIZ[i], ok = k === item.answer;
      if (ok) score++;
      $$(".choice", body).forEach(function (b) {
        var bk = +b.getAttribute("data-k");
        b.disabled = true;
        if (bk === item.answer) b.classList.add("is-right"); else if (bk === k) b.classList.add("is-wrong");
      });
      var last = i === QUIZ.length - 1;
      $(".grade-slot", body).innerHTML = '<div class="grade' + (ok ? "" : " is-wrong") + '"><p><span class="grade-mark">' + (ok ? "Correct" : "Gap") + "</span>" +
        (ok ? item.right : "The answer is " + "ABCD"[item.answer] + ". " + item.gap) + '</p><p class="cite">Evidence: ' +
        item.cite.map(function (c) { return '<a href="' + c[1] + '">' + c[0] + "</a>"; }).join(" · ") + "</p></div>" +
        '<button type="button" class="btn" id="quiz-next">' + (last ? "See score" : "Next question") + "</button>";
      var next = $("#quiz-next");
      next.addEventListener("click", function () { if (last) done(); else { i++; render(); var c = $(".choice", body); if (c) c.focus({ preventScroll: true }); } });
      next.focus({ preventScroll: true });
    }
    function done() {
      body.innerHTML = '<p class="q-count">Score</p><p class="q">' + score + " of " + QUIZ.length + ". " +
        (score === QUIZ.length ? "Well traced." : "Worth another look.") + '</p><div class="grade"><p>Pages to reread: <a href="' + FLOW +
        '">runtime/submit-order.md</a> and <a href="' + DATA + '">data.md</a>.</p><p class="cite">The real quiz asks five questions, one at a time, and grades each against evidence in your repository.</p></div>' +
        '<button type="button" class="btn btn-ghost" id="quiz-again">Start again</button>';
      $("#quiz-again").addEventListener("click", function () { i = 0; score = 0; render(); var c = $(".choice", body); if (c) c.focus({ preventScroll: true }); });
    }
    render();
  })();

  /* ---------- GUIDE VISUALS (V-G1..V-G6 + 0.6.0 brief-first) ---------- */
  (function initGuideStaggers() {
    [["vg1-fig", ".g-tree-row"], ["vg6-fig", ".qz-bar"]].forEach(function (pair) {
      var fig = $("#" + pair[0]);
      if (!fig) return;
      var items = $$(pair[1], fig), btn = $('[data-replay-for="' + pair[0] + '"]');
      if (!reduced()) fig.classList.add("is-armed");
      function play() {
        if (reduced()) { swap(fig, "is-armed", "is-played"); return; }
        swap(fig, "is-played", "is-armed");
        items.forEach(function (it, i) { it.style.transitionDelay = (i * 70) + "ms"; });
        void fig.offsetWidth;
        swap(fig, "is-armed", "is-played");
      }
      on(btn, "click", play);
      onView40(fig, play);
    });
  })();

  /* V-G2: page states diagram linked to table + 2.4s token walk */
  (function initStatesFig() {
    var fig = $("#vg2-fig"), tbl = $("#states-table"), tok = $("#vg2-token");
    if (!fig || !tbl || !tok) return;
    var nodes = $$(".st-node", fig), rows = $$("tr[data-state]", tbl), btn = $('[data-replay-for="vg2-fig"]'), runId = 0;
    function lit(st) {
      nodes.forEach(function (n) { n.classList.toggle("is-lit", st && n.getAttribute("data-state") === st); });
      rows.forEach(function (r) { r.classList.toggle("is-lit", st && r.getAttribute("data-state") === st); });
    }
    nodes.concat(rows).forEach(function (n) {
      var st = n.getAttribute("data-state");
      on(n, "mouseenter", function () { lit(st); });
      on(n, "mouseleave", function () { lit(null); });
      on(n, "click", function () { lit(st); });
    });
    function walk() {
      if (reduced()) { tok.classList.remove("is-on"); lit("fresh"); return; }
      var my = ++runId;
      lit("fresh");
      moveTok(tok, [[310, 123], [471, 72], [681, 56], [472, 101], [310, 123]], 600,
        function () { return my === runId; },
        function (seg) { if (seg === 1) lit("stale"); if (seg === 3) lit("fresh"); });
      setTimeout(function () { if (my === runId) lit(null); }, 2450);
    }
    on(btn, "click", walk);
    if (!reduced()) onView40(fig, walk);
  })();

  /* V-G3: "What counts as a change" decision flow */
  (function initDecisionFlow() {
    var fig = $("#vg3-fig"), live = $("#vg3-live");
    if (!fig || !live) return;
    var btns = $$("[data-df]", fig), replay = $('[data-replay-for="vg3-fig"]'), current = "change", runId = 0;
    var HEAD_N = ["in", "1", "wf"], HEAD_E = ["in-1", "1-wf"];
    var L_N = HEAD_N.concat(["2", "3", "4", "5"]), L_E = HEAD_E.concat(["wf-2", "2-3", "3-4", "4-5"]);
    var paths = {
      comment: { state: "review", nodes: L_N.concat(["mov"]), edges: L_E.concat(["5-mov"]),
        text: "Comment inside cited lines: Edit → 1. Cited (Yes) → Whole-file? (#L) → 2–4 pass → 5. Range grew → STALE evidence-moved (#L20-L38 → #L20-L39) → link rewritten → REVIEW." },
      trailing: { state: "review", nodes: L_N.concat(["fr"]), edges: L_E.concat(["5-fr"]),
        text: "Trailing comment on unchanged citation line: Edit → 1. Cited (Yes) → Whole-file? (#L) → 2–5 pass (same lines) → REVIEW (covered file modified)." },
      move: { state: "review", nodes: L_N.concat(["mov"]), edges: L_E.concat(["5-mov"]),
        text: "Move function down 3 lines: Edit → 1. Cited (Yes) → Whole-file? (#L) → 2–4 pass → 5. Moved lines (Yes) → STALE evidence-moved (#L20-L38 → #L23-L41) → link rewritten → REVIEW." },
      change: { state: "stale", nodes: L_N.slice(0, 6).concat(["chg"]), edges: L_E.slice(0, 5).concat(["4-chg"]),
        text: "Change quantity rule: Edit → 1. Cited (Yes) → Whole-file? (#L) → 2–3 pass → 4. Fingerprint changed (Yes) → STALE evidence-changed." },
      rename: { state: "stale", nodes: L_N.slice(0, 5).concat(["ren"]), edges: L_E.slice(0, 4).concat(["3-ren"]),
        text: "Rename submit_order to place_order: Edit → 1. Cited (Yes) → Whole-file? (#L) → 2. File exists (Yes) → 3. Symbol exists (No) → STALE symbol-removed (now `place_order`?)." },
      whole: { state: "stale", nodes: HEAD_N.concat(["outl"]), edges: HEAD_E.concat(["wf-outl"]),
        text: "Whole-file code link (ADR-001): Edit → 1. Cited (Yes) → Whole-file code link (Yes) → Outline check: STALE if a declared name was removed or renamed (or no outline was recorded), REVIEW if every recorded name is still there." }
    };
    function run(name, animate) {
      var p = paths[name], my = ++runId;
      if (!p) return;
      current = name;
      btns.forEach(function (b) { attr(b, "aria-pressed", b.getAttribute("data-df") === name ? "true" : "false"); });
      $$(".df-node, .df-edge", fig).forEach(function (n) { n.classList.remove("is-lit", "is-lit-stale", "is-lit-review"); });
      attr(live, "data-state", p.state); live.textContent = p.text;
      var nCls = p.state === "stale" ? "is-lit-stale" : p.state === "review" ? "is-lit-review" : "is-lit";
      var eCls = p.state === "stale" ? "is-lit-stale" : "is-lit";
      if (!animate || reduced()) {
        p.nodes.forEach(function (id) { $("#df-n-" + id, fig).classList.add(nCls); });
        p.edges.forEach(function (id) { $("#df-e-" + id, fig).classList.add(eCls); });
        return;
      }
      $("#df-n-" + p.nodes[0], fig).classList.add(nCls);
      var i = 0;
      (function next() {
        if (my !== runId || i >= p.edges.length) return;
        $("#df-e-" + p.edges[i], fig).classList.add(eCls);
        $("#df-n-" + p.nodes[i + 1], fig).classList.add(nCls);
        i++; setTimeout(next, 140);
      })();
    }
    btns.forEach(function (b) { on(b, "click", function () { run(b.getAttribute("data-df"), true); }); });
    on(replay, "click", function () { run(current, true); });
    run("change", false);
    if (!reduced()) onView40(fig, function () { run("change", true); });
  })();

  /* V-G4: Hooks swimlane + autoUpdate selector */
  (function initSwimlane() {
    var fig = $("#vg4-fig"), tbl = $("#autoupdate-table");
    if (!fig || !tbl) return;
    var btns = $$("[data-mode]", fig), rows = $$("tr[data-mode]", tbl), replay = $('[data-replay-for="vg4-fig"]');
    var cStart = $("#sw-start rect"), cRead = $("#sw-read rect"), cStop = $("#sw-stop rect"), cCommit = $("#sw-commit rect"), cBash = $("#sw-bash rect");
    var modeMap = {
      off:    { lit: [cStart, cRead], hold: [], dim: [cStop, cCommit, cBash] },
      remind: { lit: [cStart, cRead, cStop], hold: [], dim: [cCommit, cBash] },
      commit: { lit: [cStart, cRead, cStop], hold: [cCommit], dim: [cBash] },
      auto:   { lit: [cStart, cRead], hold: [cStop, cCommit], dim: [cBash] }
    };
    var cur = "commit";
    function setMode(mode) {
      var m = modeMap[mode];
      if (!m) return;
      cur = mode;
      btns.forEach(function (b) { attr(b, "aria-pressed", b.getAttribute("data-mode") === mode ? "true" : "false"); });
      rows.forEach(function (r) { r.classList.toggle("is-lit", r.getAttribute("data-mode") === mode); });
      [cStart, cRead, cStop, cCommit, cBash].forEach(function (c) { c.classList.remove("is-lit", "is-hold", "is-dim"); });
      m.lit.forEach(function (c) { c.classList.add("is-lit"); });
      m.hold.forEach(function (c) { c.classList.add("is-hold"); });
      m.dim.forEach(function (c) { c.classList.add("is-dim"); });
    }
    btns.forEach(function (b) { on(b, "click", function () { setMode(b.getAttribute("data-mode")); }); });
    on(replay, "click", function () {
      var order = ["off", "remind", "auto", "commit"], idx = 0;
      if (reduced()) { setMode("commit"); return; }
      (function step() { setMode(order[idx++]); if (idx < order.length) setTimeout(step, 420); })();
    });
    setMode("commit");
    onView40(fig, function () { setMode(cur); });
  })();

  /* 0.6.0 brief-first update flow + V-G5 commit-gate pipeline */
  (function initBriefAndPipe() {
    var bf = $("#vg-brief-fig");
    if (bf) {
      var bfBtn = $('[data-replay-for="vg-brief-fig"]'), bfNodes = $$(".df-node", bf), bfEdges = $$(".df-edge", bf), bfRun = 0;
      function playBf() {
        if (reduced()) { bfNodes.forEach(function (n) { n.classList.add("is-lit"); }); return; }
        var my = ++bfRun, i = 0;
        bfNodes.forEach(function (n) { n.classList.remove("is-lit"); });
        bfEdges.forEach(function (e) { e.classList.remove("is-lit"); });
        (function step() {
          if (my !== bfRun || i >= bfNodes.length) return;
          bfNodes[i].classList.add("is-lit");
          if (i > 0 && bfEdges[i - 1]) bfEdges[i - 1].classList.add("is-lit");
          i++; setTimeout(step, 420);
        })();
      }
      on(bfBtn, "click", playBf);
      if (reduced()) playBf(); else onView40(bf, playBf);
    }

    var pf = $("#vg5-fig"), pTok = $("#vg5-token");
    if (pf && pTok) {
      var pBtn = $('[data-replay-for="vg5-fig"]'), pRun = 0;
      function playPipe() {
        if (reduced()) { pTok.classList.remove("is-on"); return; }
        var my = ++pRun;
        moveTok(pTok, [[64, 77], [232, 77], [440, 77], [643, 77], [778, 77]], 400, function () { return my === pRun; });
      }
      on(pBtn, "click", playPipe);
      if (!reduced()) onView40(pf, playPipe);
    }
  })();
})();
