/* Docanchor site. Vanilla JS, no dependencies. Every feature degrades to static content. */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  var REPO = "https://github.com/docanchor/docanchor/blob/main/";
  var EX = REPO + "examples/order-service/";
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(reduceMQ && reduceMQ.matches); }
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduced() ? 0 : ms); }); }
  function fmt(n) { return n.toLocaleString("en-US"); }

  var css = getComputedStyle(root);
  function token(name, fallback) { var v = parseFloat(css.getPropertyValue(name)); return isNaN(v) ? fallback : v; }
  var D1 = token("--d-1", 140), D2 = token("--d-2", 260), D3 = token("--d-3", 520), STAGGER = token("--stagger", 70);

  function tween(ms, step, alive) {
    var start = null;
    if (reduced() || ms <= 0) { step(1); return; }
    requestAnimationFrame(function frame(t) {
      if (alive && !alive()) return;
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / ms);
      step(1 - Math.pow(1 - k, 3));
      if (k < 1) requestAnimationFrame(frame);
    });
  }

  /* One shared IntersectionObserver for all scroll reveals and one-shot 40%-in-view visuals. */
  var sharedIO = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    var ready = [];
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var need40 = el.__need40;
      var tall = e.boundingClientRect.height > window.innerHeight * 0.85;
      if (need40 && e.intersectionRatio < 0.39 && !tall) return;
      sharedIO.unobserve(el);
      ready.push(el);
    });
    ready.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; }).forEach(function (el, k) {
      var fns = el.__seen || [];
      el.__seen = null;
      fns.forEach(function (fn) { fn(el, k); });
    });
  }, { threshold: [0, 0.1, 0.4] }) : null;

  function observeOnce(el, fn, at40) {
    if (!sharedIO) { fn(el, 0); return; }
    if (at40) el.__need40 = true;
    (el.__seen = el.__seen || []).push(fn);
    sharedIO.observe(el);
  }
  function onView40(el, fn) { observeOnce(el, fn, true); }
  var motionOK = !reduced() && !!sharedIO;
  var vh = window.innerHeight;
  function belowFold(el) { return el.getBoundingClientRect().top >= vh; }

  /* ---------- theme ---------- */
  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch (e) { return null; }
    return null;
  }
  var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t === "light" || t === "dark") return t;
    return darkMQ && darkMQ.matches ? "dark" : "light";
  }
  function syncThemeUI() {
    var btn = $("#theme-toggle");
    var t = currentTheme();
    if (btn) {
      var next = t === "dark" ? "paper" : "blueprint";
      $(".theme-label", btn).textContent = t === "dark" ? "Paper" : "Blueprint";
      btn.setAttribute("aria-label", "Switch to " + next + " theme (" + (t === "dark" ? "light" : "dark") + ")");
    }
    var color = getComputedStyle(root).getPropertyValue("--paper").trim();
    if (root.hasAttribute("data-theme")) $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", color); });
  }
  (function initTheme() {
    var btn = $("#theme-toggle");
    if (!btn) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      function apply() { root.setAttribute("data-theme", next); store("docanchor-theme", next); syncThemeUI(); }
      if (reduced() || !doc.startViewTransition) { apply(); return; }
      var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty("--vt-x", x.toFixed(0) + "px");
      root.style.setProperty("--vt-y", y.toFixed(0) + "px");
      root.style.setProperty("--vt-r", Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + "px");
      doc.startViewTransition(apply);
    });
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", syncThemeUI);
    syncThemeUI();
  })();

  /* ---------- mobile sheets drawer (D5) ---------- */
  (function initDrawer() {
    var btn = $("#sheets-toggle"), drawer = $("#sheet-drawer");
    if (!btn || !drawer) return;
    function setOpen(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      drawer.hidden = !open;
    }
    btn.addEventListener("click", function () { setOpen(drawer.hidden); });
    $$("a", drawer).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !drawer.hidden) { setOpen(false); btn.focus(); }
    });
    doc.addEventListener("click", function (e) {
      if (!drawer.hidden && !drawer.contains(e.target) && e.target !== btn) setOpen(false);
    });
  })();

  /* ---------- active sheet & guide section on scroll (passive, zero idle rAF) ---------- */
  (function initScrollSpy() {
    var sheetLinks = $$(".sheet-nav a, .sheet-drawer ol a"), sheets = $$("main .sheet");
    var guideLinks = $$(".guide-nav a"), guideArts = $$(".guide .g");
    if (!sheets.length && !guideArts.length) return;
    var ticking = false;
    function mark(items, links, attr, val, cls) {
      if (!items.length || !links.length) return;
      var y = window.innerHeight * 0.3, cur = items[0].id;
      for (var i = 0; i < items.length; i++) if (items[i].getBoundingClientRect().top <= y) cur = items[i].id;
      links.forEach(function (a) {
        var hit = a.getAttribute("href") === "#" + cur;
        if (cls) a.classList.toggle(cls, hit);
        if (hit) a.setAttribute(attr, val); else a.removeAttribute(attr);
      });
    }
    function update() {
      ticking = false;
      mark(sheets, sheetLinks, "aria-current", "location");
      mark(guideArts, guideLinks, "aria-current", "true", "is-current");
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ---------- single ARIA tabs implementation (D12) ---------- */
  $$("[data-tabs]").forEach(function (wrap) {
    var list = $('[role="tablist"]', wrap), tabs = $$('[role="tab"]', wrap);
    if (!tabs.length) return;
    if (list) list.hidden = false;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      wrap.dispatchEvent(new CustomEvent("tabchange", { detail: tab.getAttribute("aria-controls") }));
    }
    tabs.forEach(function (t, n) {
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("keydown", function (e) {
        var k = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        select(tabs[(k + tabs.length) % tabs.length], true);
      });
    });
    select(tabs[0], false);
  });

  /* ---------- scroll reveals and counters (below fold only) ---------- */
  function countUp(el) {
    var node = el.firstChild, text = node && node.nodeType === 3 ? node.nodeValue : "";
    var m = /^(\D*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/.exec(text);
    if (!m) return;
    var target = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length;
    function show(k) {
      var v = (target * k).toFixed(dec);
      node.nodeValue = m[1] + (m[2].indexOf(",") >= 0 ? Number(v).toLocaleString("en-US", { minimumFractionDigits: dec }) : v) + m[3];
    }
    show(0);
    tween(D3 + D2, function (k) { if (k < 1) show(k); else node.nodeValue = text; });
  }
  (function initReveal() {
    if (!motionOK) return;
    var blocks = [];
    $$("main .frame").forEach(function (f) {
      Array.prototype.forEach.call(f.children, function (c) { blocks.push(c); });
    });
    var below = blocks.map(belowFold);
    blocks.forEach(function (b, n) {
      if (!below[n]) return;
      b.classList.add("rv");
      $$("[data-stagger]", b).forEach(function (g) {
        Array.prototype.forEach.call(g.children, function (k, i) { k.style.setProperty("--i", Math.min(i, 9)); });
      });
      observeOnce(b, function (el, k) {
        k = Math.min(k, 4);
        el.style.setProperty("--d", k);
        el.classList.add("is-in");
        $$("[data-count]", el).forEach(function (c, i) { setTimeout(function () { countUp(c); }, (k + i) * STAGGER); });
        setTimeout(function () { el.classList.toggle("rv", false); el.classList.toggle("is-in", false); el.style.removeProperty("--d"); }, D3 * 2.5);
      }, false);
    });
    root.classList.add("motion");
  })();

  /* ---------- copy buttons ---------- */
  (function initCopy() {
    function fallbackCopy(text) {
      var ta = doc.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    }
    function copy(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
      }
      return Promise.resolve(fallbackCopy(text));
    }
    $$(".code-block").forEach(function (block) {
      var code = $("code", block);
      if (!code) return;
      var first = code.textContent.split("\n")[0].trim();
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "copy";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy: " + (first.length > 48 ? first.slice(0, 48) + "…" : first));
      var live = doc.createElement("span");
      live.className = "vh";
      live.setAttribute("aria-live", "polite");
      btn.addEventListener("click", function () {
        copy(code.textContent).then(function (ok) {
          btn.textContent = ok ? "Copied" : "Press Ctrl+C";
          live.textContent = ok ? "Copied to clipboard" : "Copy failed; select the text and copy it manually";
          btn.classList.toggle("is-done", ok);
          setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("is-done"); live.textContent = ""; }, 1800);
        });
      });
      block.appendChild(btn);
      block.appendChild(live);
    });
  })();

  window.Docanchor = { $: $, $$: $$, reduced: reduced, wait: wait, tween: tween, fmt: fmt, onView40: onView40, motionOK: motionOK, REPO: REPO, EX: EX, D1: D1, D2: D2, D3: D3, STAGGER: STAGGER };
})();
