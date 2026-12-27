/* Docanchor site. No dependencies. Verdicts and numbers come from recorded.js, which tools/record.py writes. */
(function () {
  "use strict";
  var D = window.DOCANCHOR, doc = document, root = doc.documentElement;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.from((c || doc).querySelectorAll(s)); }
  function fmt(n) { return n.toLocaleString("en-US"); }
  function el(tag, text, cls) { var e = doc.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)"), calm = false;
  try { calm = localStorage.getItem("docanchor-motion") === "off"; } catch (e) { /* Storage can be off. */ }
  var still = { get matches() { return calm || reduce.matches; } };
  var colors = {};
  function readColors() {
    var css = getComputedStyle(root);
    ["land", "paper", "shoal", "sea", "ink", "mag", "ok", "muted", "rule"].forEach(function (k) { colors[k] = css.getPropertyValue("--" + k).trim(); });
  }
  readColors();

  /* theme */
  var redraw = [];
  function recolor() { readColors(); redraw.forEach(function (f) { f(); }); }
  var theme = $("#theme");
  if (theme) theme.addEventListener("click", function () {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("docanchor-theme", root.dataset.theme); } catch (e) { /* Storage can be off. */ }
    recolor();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);

  /* copy buttons */
  $$(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = $("pre", b.parentNode).textContent;
      function say(t) { b.textContent = t; setTimeout(function () { b.textContent = "Copy"; }, 1600); }
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say("Copied"); }, function () { say("Select it"); });
      else say("Select it");
    });
  });
  if (!D || !$("#hero")) return;

  /* Runs frame(time) only while the element is on screen. Returns a function that draws once. */
  function animate(target, frame) {
    var on = false, id = 0;
    function loop(t) { id = 0; if (!on) return; frame(t); if (!still.matches) id = requestAnimationFrame(loop); }
    function wake() { if (!id) id = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; if (on) wake(); }, { rootMargin: "80px" }).observe(target);
    reduce.addEventListener("change", wake);
    redraw.push(wake);
    window.addEventListener("resize", wake);
    return wake;
  }
  function fit(canvas) {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var g = canvas.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
    return { g: g, w: r.width, h: r.height, left: r.left, top: r.top };
  }

  /* One button stops everything that moves by itself. */
  var motion = $("#motion");
  function showMotion() {
    root.classList.toggle("calm", calm);
    motion.setAttribute("aria-pressed", String(calm));
    $("#play").hidden = calm || reduce.matches;
  }
  motion.hidden = reduce.matches;
  motion.addEventListener("click", function () {
    calm = !calm; touched = true;
    try { localStorage.setItem("docanchor-motion", calm ? "off" : "on"); } catch (e) { /* Storage can be off. */ }
    showMotion(); setPlaying(!calm); redraw.forEach(function (f) { f(); });
  });
  showMotion();

  /* ---------- hero: a page chained to code ---------- */
  var hero = $("#hero"), code = $("#code"), grip = $("#grip"), langs = D.languages, lang = "TypeScript", edit = "";
  var select = $("#lang"); select.textContent = "";
  Object.keys(langs).forEach(function (name) { var o = el("option", name); o.selected = name === lang; select.append(o); });
  var rows = [], lineH = 24;
  $$(".ln", code).forEach(function (n) { n.remove(); });
  function range(link) { return link.match(/\d+/g).map(Number); }
  function same(a, b) {  /* longest common lines, so that kept lines can glide to their new place */
    var n = a.length, m = b.length, t = [], i, j;
    for (i = n; i >= 0; i--) { t[i] = []; for (j = m; j >= 0; j--) t[i][j] = i === n || j === m ? 0 : a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]); }
    var pairs = {}; i = j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) pairs[j++] = i++; else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return pairs;
  }
  function paintCode(text, link, stale) {
    var before = rows.map(function (r) { return r.text; }), now = text.split("\n"), pairs = same(before, now), old = rows;
    var tops = old.map(function (r) { return r.node.offsetTop; });
    var base = langs[lang].code.split("\n");
    rows = now.map(function (line, i) {
      var kept = pairs[i] != null ? old[pairs[i]] : null, node = kept ? kept.node : el("div", null, "ln");
      if (!kept) { node.append(el("i"), el("span", line || " ")); }
      node.firstChild.textContent = i + 1;
      node.classList.toggle("new", edit !== "" && (line ? base.indexOf(line) < 0 : !kept && now.length > base.length));
      node.classList.toggle("hot", stale && base.indexOf(line) < 0);
      return { text: line, node: node, from: kept ? tops[pairs[i]] : null };
    });
    old.forEach(function (r) { if (!rows.some(function (n) { return n.node === r.node; })) r.node.remove(); });
    rows.forEach(function (r) { code.append(r.node); });
    lineH = rows[0].node.offsetHeight;
    if (!still.matches) rows.forEach(function (r) {
      var d = r.from == null ? 0 : r.from - r.node.offsetTop;
      r.node.style.transition = "none"; r.node.style.transform = d ? "translateY(" + d + "px)" : ""; r.node.style.opacity = r.from == null && old.length ? 0 : 1;
    });
    void code.offsetHeight;
    rows.forEach(function (r) { r.node.style.transition = r.node.style.transform = r.node.style.opacity = ""; });
    var at = range(link);
    grip.style.top = rows[at[0] - 1].node.offsetTop + "px";
    grip.style.height = (at[1] - at[0] + 1) * lineH + "px";
  }
  var WORDS = {
    move: ["Link repaired", "is-moved", "The function moved. The link follows it.", "Docanchor rewrote the line numbers in the page. No model was used."],
    comment: ["Link repaired", "is-moved", "Only a comment was added.", "The rule is the same, so the page is not flagged. The link now covers the extra line."],
    neighbor: ["Quick look", "is-review", "Another function changed, not the one that the page describes.", "The page is not stale. It is only marked for a quick look."],
    rule: ["Stale", "is-stale", "The page still says five times. The code now says ten.", "Docanchor flags the page. Your agent can fix it before the commit."],
    rename: ["Stale", "is-stale", "The function that the page cites is gone.", "Docanchor flags the page."]
  };
  function setHero(next, quiet) {
    edit = next;
    var L = langs[lang], E = L.edits[edit], W = WORDS[edit], link = E ? E.link : "#L" + L.lines[0] + "-L" + L.lines[1];
    ["is-moved", "is-review", "is-stale"].forEach(function (c) { hero.classList.toggle(c, !!W && W[1] === c); });
    $("#file").textContent = $("#cite-file").textContent = L.file;
    var lines = $("#cite-lines"), changed = lines.textContent !== link;
    lines.textContent = link;
    lines.classList.remove("flash");
    if (changed && !quiet) { void lines.offsetWidth; lines.classList.add("flash"); }
    $("#tag").textContent = W ? W[0] : "Fresh";
    paintCode(E ? E.code : L.code, link, !!W && W[1] === "is-stale");
    $$("#edits button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.edit === edit)); });
    if (quiet) { wakeSea(); return; }
    var v = $("#verdict"), p = el("p");
    v.textContent = "";
    if (E) {
      var suggests = E.status.join(" ").indexOf("now `") >= 0;
      p.append(el("b", W[2]), " " + (suggests ? W[3].replace(/\.$/, ", and suggests the new name.") : W[3])); v.append(p);
      var out = E.repair.concat(E.status).filter(function (x) { return /^(FIXED|STALE|REVIEW) /.test(x); })[0];
      v.append(el("code", out));
    } else { p.append(el("b", "The page matches the code."), " The chain holds the page to lines " + range(link).join(" to ") + ". Pick an edit."); v.append(p); }
    wakeSea();
  }
  $$("#edits button").forEach(function (b) { b.addEventListener("click", function () { touch(); setHero(edit === b.dataset.edit ? "" : b.dataset.edit); }); });
  select.addEventListener("change", function () { touch(); lang = select.value; rows.forEach(function (r) { r.node.remove(); }); rows = []; setHero(edit); });

  var sea = $("#sea"), page = $("#float"), water = $(".water"), chain = null, last = 0, touched = false;
  /* The first two edits run by themselves, and a screen reader does not announce them. */
  function touch() { touched = true; $("#verdict").setAttribute("aria-live", "polite"); }
  function wave(x, t, k) { return Math.sin(x * .011 + t * .0011 + k) * 5 + Math.sin(x * .023 - t * .0008 + k * 2) * 3; }
  function drawSea(t) {
    if (still.matches) t = 900;
    var bob = still.matches ? 0 : Math.sin(t * .0011) * 5, tilt = hero.classList.contains("is-stale") ? 3.2 : 0;
    page.style.transform = "translateY(" + bob.toFixed(2) + "px) rotate(" + (tilt + (still.matches ? 0 : Math.sin(t * .0008) * .9)).toFixed(2) + "deg)";
    var c = fit(sea), g = c.g, top = water.getBoundingClientRect().top - c.top + 14, x;
    [[colors.shoal, -13, 0], [colors.sea, 0, 1.7]].forEach(function (layer) {
      g.fillStyle = layer[0]; g.beginPath(); g.moveTo(0, c.h);
      for (x = 0; x <= c.w + 8; x += 8) g.lineTo(x, top + layer[1] + wave(x, t, layer[2]));
      g.lineTo(c.w, c.h); g.fill();
    });
    g.strokeStyle = colors.ink; g.globalAlpha = .13; g.lineWidth = 1;  /* depth lines, as on a chart */
    for (var k = 1; k < 7; k++) {
      g.beginPath();
      for (x = 0; x <= c.w + 16; x += 16) { var y = top + k * k * 9 + 36 + Math.sin(x * .004 + k * .9) * (8 + k * 5); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1;
    var a = $("#cite").getBoundingClientRect(), b = grip.getBoundingClientRect(), box = code.getBoundingClientRect();
    var narrow = c.w < 1000;
    var A = { x: a.left - c.left + (narrow ? a.width * .8 : 6), y: a.bottom - c.top + 14 };
    var B = { x: box.left - c.left + (narrow ? box.width * .86 : -24), y: narrow ? box.top - c.top - 46 : Math.min(box.bottom, b.top + b.height / 2) - c.top };
    rope(g, A, B, t, narrow);
  }
  function rope(g, A, B, t, narrow) {
    var n = 22, i, j, span = Math.hypot(B.x - A.x, B.y - A.y), tight = hero.classList.contains("is-stale"), seg = span * (tight ? 1.01 : narrow ? 1.08 : 1.2) / (n - 1);
    if (!chain) { chain = []; for (i = 0; i < n; i++) { x0 = A.x + (B.x - A.x) * i / (n - 1); var y0 = A.y + (B.y - A.y) * i / (n - 1); chain.push({ x: x0, y: y0, px: x0, py: y0 }); } }
    var x0, steps = still.matches ? 160 : Math.min(3, Math.max(1, Math.round((t - last) / 16))); last = t;
    while (steps--) {
      for (i = 1; i < n - 1; i++) {
        var p = chain[i], vx = (p.x - p.px) * .93, vy = (p.y - p.py) * .93;
        p.px = p.x; p.py = p.y; p.x += vx + (narrow ? 0 : -.1) + (still.matches ? 0 : Math.sin(t * .001 + i * .5) * .035); p.y += vy + .32;
      }
      for (j = 0; j < 14; j++) {
        chain[0].x = A.x; chain[0].y = A.y; chain[n - 1].x = B.x; chain[n - 1].y = B.y;
        for (i = 0; i < n - 1; i++) {
          var q = chain[i], r = chain[i + 1], dx = r.x - q.x, dy = r.y - q.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d / 2;
          q.x += dx * f; q.y += dy * f; r.x -= dx * f; r.y -= dy * f;
        }
      }
    }
    chain[0].x = A.x; chain[0].y = A.y; chain[n - 1].x = B.x; chain[n - 1].y = B.y;
    function path() {
      g.beginPath(); g.moveTo(A.x, A.y);
      for (i = 1; i < n - 1; i++) g.quadraticCurveTo(chain[i].x, chain[i].y, (chain[i].x + chain[i + 1].x) / 2, (chain[i].y + chain[i + 1].y) / 2);
      g.lineTo(B.x, B.y);
    }
    var color = tight ? colors.mag : colors.ink;
    g.strokeStyle = color; g.lineCap = "round";
    path(); g.lineWidth = 7; g.setLineDash([9, 9]); g.stroke();
    path(); g.lineWidth = 2.5; g.setLineDash([]); g.stroke();
    var e = chain[n - 3], turn = narrow ? 0 : Math.atan2(B.y - e.y, B.x - e.x) - Math.PI / 2;  /* the anchor */
    g.save(); g.translate(B.x, B.y); g.rotate(turn); g.scale(.62, .62); g.lineWidth = 7; g.lineJoin = "round"; g.beginPath();
    g.moveTo(5.5, 0); g.arc(0, 0, 5.5, 0, 7); g.moveTo(0, 6); g.lineTo(0, 42); g.moveTo(-11, 14); g.lineTo(11, 14);
    g.moveTo(-20, 25); g.quadraticCurveTo(-18, 41, 0, 42); g.quadraticCurveTo(18, 41, 20, 25); g.stroke(); g.restore();
  }
  var wakeSea = animate(hero, drawSea);
  setHero("", true);
  if (doc.fonts) doc.fonts.ready.then(function () { setHero(edit, true); });
  /* Shows two edits by itself, until the visitor picks one. */
  if (!still.matches) [["move", 2600], ["rule", 7200]].forEach(function (s) { setTimeout(function () { if (!touched && !calm) setHero(s[0]); }, s[1]); });

  /* ---------- proof: a year passes ---------- */
  var H = D.history, all = Object.assign({ repository: "All 27 repositories", language: "" }, H.total), repo = all, mode = "plain", began = null;
  var NAMES = { "c++": "C++", "c#": "C#", c: "C", php: "PHP", typescript: "TypeScript", javascript: "JavaScript" };
  function language(r) { return NAMES[r.language] || r.language.charAt(0).toUpperCase() + r.language.slice(1); }
  var list = $("#repos");
  [all].concat(H.rows).forEach(function (r) {
    var b = el("button"), bar = el("span", null, "bar"), i = el("i"), share = r.unchangedLinkWrong / r.unchanged;
    b.type = "button"; b.append(el("b", r.repository), el("span", Math.round(share * 100) + "%"), bar); bar.append(i); i.style.width = share * 100 + "%";
    b.title = language(r);
    b.addEventListener("click", function () { repo = r; run(); });
    b.repo = r; list.append(b);
  });
  $$("#mode button").forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.mode; run(); }); });
  var dots = $("#dots"), COLS = 30, ROWS = 16, TOTAL = COLS * ROWS, field = [];
  (function () {  /* a fixed shuffle, so the picture is the same on each visit */
    var order = [], seed = 7, i;
    for (i = 0; i < TOTAL; i++) order.push(i);
    for (i = TOTAL - 1; i > 0; i--) { seed = seed * 16807 % 2147483647; var j = seed % (i + 1), x = order[i]; order[i] = order[j]; order[j] = x; }
    for (i = 0; i < TOTAL; i++) { seed = seed * 16807 % 2147483647; field[order[i]] = { rank: i, a: seed / 2147483647 }; }
  })();
  function groups() {
    var ch = repo.changed + repo.gone, wrong = repo.unchangedLinkWrong, n = repo.functions;
    var c = Math.round(ch / n * TOTAL), w = Math.round(wrong / n * TOTAL);
    return { changed: c, wrong: w };
  }
  function run() {
    began = null;
    $$("#mode button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === mode)); });
    $$("button", list).forEach(function (b) { b.setAttribute("aria-pressed", String(b.repo === repo)); });
    var cap = $("#cap"), k = function (c, t) { var s = el("span", t, "key"); s.style.setProperty("--c", c); cap.append(s); };
    cap.textContent = "";
    var anchor = mode === "anchor";
    k("var(--ok)", anchor ? "Points at the right lines" : "Still points at the right lines");
    k("var(--mag)", anchor ? "Changed: the page is flagged" : "Points at the wrong lines");
    if (!anchor) k("var(--muted)", "Changed, and nobody is told");
    var right = repo.unchanged - repo.unchangedLinkWrong;
    $("#story").textContent = anchor
      ? "Docanchor kept or repaired " + fmt(repo.placed) + " of " + fmt(repo.unchanged) + " citations of unchanged functions, and flagged " + fmt(repo.detected) + " of " + fmt(repo.changed) + " changed ones."
      : repo.repository + ": of " + fmt(repo.unchanged) + " functions that nobody changed, " + fmt(right) + " plain links still point at the right lines. Code above them moved the rest.";
    wakeDots();
  }
  function drawDots(t) {
    if (began === null) began = t;
    var k = still.matches ? 1 : Math.min(1, (t - began) / 3400), c = fit(dots), g = c.g, G = groups(), padX = c.w * .06, padT = c.h * .15, padB = c.h * .12;
    var sx = (c.w - padX * 2) / (COLS - 1), sy = (c.h - padT - padB) / (ROWS - 1), size = Math.min(sx, sy) * .3, anchor = mode === "anchor";
    var months = ["Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026", "Dec 2026"];
    g.font = "640 15px Archivo, sans-serif"; g.fillStyle = colors.ink; g.textBaseline = "middle";
    g.fillText(months[Math.min(4, Math.floor(k * 4.01))], padX - size, padT * .45);
    g.globalAlpha = .25; g.fillRect(padX + 90, padT * .45 - 1, c.w - padX * 2 - 90, 2); g.globalAlpha = 1; g.fillRect(padX + 90, padT * .45 - 1, (c.w - padX * 2 - 90) * k, 2);
    field.forEach(function (d, i) {
      var x = padX + (i % COLS) * sx, y = padT + Math.floor(i / COLS) * sy, when = .08 + d.a * .72, p = Math.max(0, Math.min(1, (k - when) / .2)), kind = d.rank < G.changed ? "changed" : d.rank < G.changed + G.wrong ? "wrong" : "right";
      p = 1 - Math.pow(1 - p, 3);
      g.fillStyle = colors.ok; g.globalAlpha = 1;
      if (kind === "wrong" && !anchor) {
        var dx = (d.a - .3) * sx * 1.1 * p, dy = (.35 + d.a * .5) * sy * p, sway = still.matches ? 0 : Math.sin(t * .0016 + i) * 1.6 * p;
        if (p > 0) { g.globalAlpha = .28; g.beginPath(); g.arc(x, y, size * .5, 0, 7); g.fillStyle = colors.ink; g.fill(); g.globalAlpha = 1; g.fillStyle = colors.mag; }
        x += dx + sway; y += dy;
      } else if (kind === "wrong") {  /* moved, then pulled back by its anchor */
        var out = Math.sin(Math.min(1, Math.max(0, (k - when) / .16)) * Math.PI);
        if (out > .02) { g.strokeStyle = colors.ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + out * sx * .7, y + out * sy * .8); g.stroke(); x += out * sx * .7; y += out * sy * .8; }
      } else if (kind === "changed" && p > 0) {
        if (anchor) { g.fillStyle = colors.mag; g.beginPath(); g.moveTo(x - size, y + size * 1.5); g.lineTo(x - size, y - size * 1.4 * p); g.lineTo(x + size * 1.7, y - size * .4 * p); g.lineTo(x - size + 1.5, y + size * .5); g.lineTo(x - size + 1.5, y + size * 1.5); g.fill(); return; }
        g.fillStyle = colors.muted; g.globalAlpha = 1 - p * .45;
      }
      g.beginPath(); g.arc(x, y, size, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
  }
  var wakeDots = animate(dots, drawDots);
  new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { began = null; o.disconnect(); } }, { threshold: .4 }).observe(dots);
  run();

  /* ---------- one session ---------- */
  var NS = "http://www.w3.org/2000/svg", map = $("#map");
  function svg(tag, attrs, parent) { var e = doc.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); parent.append(e); return e; }
  var NODES = {
    agent: [20, 30, "Coding agent", "Claude Code"], hooks: [330, 30, "Hooks", "four events"], git: [640, 30, "Git", "commits"],
    code: [20, 185, "Your code", "the source of truth"], check: [330, 185, "Checker", "local, no model"], docs: [640, 185, "Handbook", "Markdown pages"],
    update: [20, 340, "Background task", "your agent's model"], state: [640, 340, "Baseline", "fingerprints"]
  };
  var EDGES = {
    "agent-hooks": "M220 68H330", "hooks-check": "M430 106V185", "check-docs": "M530 223H640", "check-state": "M500 261C520 340 560 378 640 378", "code-check": "M220 223H330",
    "agent-code": "M120 106V185", "hooks-git": "M530 68H640", "update-docs": "M220 362C420 340 600 320 700 261", "update-state": "M220 390H640", "agent-update": "M20 90C-14 170-14 300 20 370", "docs-git": "M740 185V106"
  };
  var edges = {}, nodes = {};
  Object.keys(EDGES).forEach(function (k) { edges[k] = svg("path", { d: EDGES[k], "class": "edge" }, map); });
  Object.keys(NODES).forEach(function (k) {
    var n = NODES[k], g = svg("g", { "class": "node" }, map);
    svg("rect", { x: n[0], y: n[1], width: 200, height: 76, rx: 5 }, g);
    svg("text", { x: n[0] + 100, y: n[1] + 34 }, g).textContent = n[2];
    svg("text", { x: n[0] + 100, y: n[1] + 56, "class": "sub" }, g).textContent = n[3];
    nodes[k] = g;
  });
  var packet = svg("circle", { r: 8, "class": "packet" }, map);
  /* Each leg is an edge, and -1 when it is walked backwards. */
  var S = D.session, STEPS = [
    { legs: [["check-docs", -1], ["hooks-check", -1], ["agent-hooks", -1]], on: ["docs", "check", "hooks", "agent"], from: "The agent reads", text: S.start },
    { legs: [["agent-code", 1], ["agent-hooks", 1], ["agent-hooks", -1]], on: ["agent", "code", "hooks"], from: "The agent reads", text: S.open },
    { legs: [["code-check", 1], ["check-state", 1], ["check-state", -1], ["check-docs", 1]], on: ["code", "check", "state", "docs"], from: "You see", text: S.moved },
    { legs: [["code-check", 1], ["check-state", 1], ["check-state", -1], ["hooks-check", -1], ["agent-hooks", -1]], on: ["code", "check", "state", "hooks", "agent"], warn: ["docs"], from: "You see", text: S.changed },
    { legs: [["agent-hooks", 1], ["hooks-git", 1], ["hooks-git", -1], ["agent-hooks", -1]], stop: ["hooks-git"], on: ["agent", "hooks"], warn: ["docs"], from: "The agent reads", text: S.commit },
    { legs: [["agent-update", 1], ["update-docs", 1], ["update-state", 1], ["docs-git", 1]], on: ["agent", "update", "docs", "state", "git"], from: "The background task reads", text: S.brief }
  ];
  var step = 0, stepAt = null, playing = !still.matches, frozen = false, LEN = 7000, tabs = $$("#steps button");
  function setStep(i, focus) {
    step = i; stepAt = null;
    var s = STEPS[i];
    tabs.forEach(function (b, j) { b.setAttribute("aria-selected", String(i === j)); b.tabIndex = i === j ? 0 : -1; b.style.setProperty("--k", playing ? 0 : 1); });
    if (focus) tabs[i].focus();
    Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("on", s.on.indexOf(k) >= 0); nodes[k].classList.toggle("warn", (s.warn || []).indexOf(k) >= 0); });
    Object.keys(edges).forEach(function (k) { var used = s.legs.some(function (l) { return l[0] === k; }); edges[k].setAttribute("class", "edge" + (used ? " on" : "") + ((s.stop || []).indexOf(k) >= 0 ? " stop" : "")); });
    $("#says-panel").setAttribute("aria-labelledby", tabs[i].id);
    $("#says-from").textContent = s.from + " (recorded output, order example)";
    var box = $("#says"); box.textContent = s.text; box.scrollTop = 0;
    wakeMap();
  }
  function drawMap(t) {
    if (stepAt === null) stepAt = t;
    if (frozen) { packet.style.display = "none"; return; }
    var s = STEPS[step], passed = t - stepAt, leg = Math.min(850, 5200 / s.legs.length), k = (playing ? passed % (leg * s.legs.length + 900) : passed) / leg, i = Math.floor(k);
    packet.style.display = still.matches || i >= s.legs.length ? "none" : "";
    if (i < s.legs.length && !still.matches) {
      var path = edges[s.legs[i][0]], f = k - i, long = path.getTotalLength();
      f = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      var p = path.getPointAtLength(long * (s.legs[i][1] > 0 ? f : 1 - f)); packet.setAttribute("cx", p.x); packet.setAttribute("cy", p.y);
    }
    if (playing) { tabs[step].style.setProperty("--k", Math.min(1, passed / LEN)); if (passed > LEN) setStep((step + 1) % STEPS.length); }
  }
  var wakeMap = animate(map, drawMap), play = $("#play");
  function setPlaying(v) { playing = v; frozen = !v; play.textContent = v ? "Pause" : "Play"; tabs[step].style.setProperty("--k", v ? 0 : 1); stepAt = null; }
  play.addEventListener("click", function () { setPlaying(!playing); });
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { setPlaying(false); frozen = false; setStep(i); });
    b.addEventListener("focus", function () { if (playing && b.matches(":focus-visible")) setPlaying(false); });
    b.addEventListener("keydown", function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); setPlaying(false); frozen = false; setStep((i + d + tabs.length) % tabs.length, true); }
    });
  });
  setPlaying(playing); setStep(0);

  /* ---------- diagram evidence ---------- */
  $$("#tie button").forEach(function (b) {
    b.addEventListener("click", function () {
      var kind = b.dataset.tie, line = kind ? D.orders.edits[kind].status.filter(function (x) { return x.indexOf("[CONTEXT]") > 0; })[0] : "", hit = (line.match(/diagram: (\w+)/) || [])[1];
      $$("#tie button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b && !!kind)); });
      $$("#diagrams .node").forEach(function (n) { n.classList.toggle("warn", n.dataset.id === hit); });
      $$("#mer .ev").forEach(function (n) { n.classList.toggle("hit", n.dataset.id === hit); });
      $("#tie-says").textContent = line || "Both boxes match their code. Change something.";
    });
  });

  /* ---------- wiki pictures ---------- */
  $$("#shot-pick button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#shot-pick button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      $$("#shots img").forEach(function (img, i) { img.classList.toggle("on", i === +b.dataset.shot); });
    });
  });
})();
