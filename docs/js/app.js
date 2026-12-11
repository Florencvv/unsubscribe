/* unsubscribe: the receipt. No frameworks, no trackers, no cookies. */
(function () {
  "use strict";

  var REPO_URL = "github.com/Florencvv/unsubscribe";
  var SITE_URL = "florencvv.github.io/unsubscribe";
  var DATA_URLS = ["data/tools.json", "data/sample.json", "../data/tools.json", "../data/sample.json"];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (id) { return document.getElementById(id); };
  var state = { data: null, lines: [], byId: {}, profile: null, detected: null, maxInt: 3, lastTotal: null, busy: false, mode: "max" };
  var flags = parseHash();

  /* ---------------- helpers ---------------- */
  function parseHash() {
    var out = {};
    (location.hash || "").replace(/^#/, "").split("&").forEach(function (kv) {
      if (!kv) return;
      var p = kv.split("=");
      out[decodeURIComponent(p[0])] = p.length > 1 ? decodeURIComponent(p[1]) : "1";
    });
    return out;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(v) { return "$" + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function moneyYear(v) { return "$" + Math.floor(v + 1e-6).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); } /* yearly: never round up */
  function moneyRound(v) { return "$" + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduceMotion ? 0 : ms); }); }
  function rnd(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h) || 1; }

  /* plan helpers: every line can show its basic plan or its top (Max) plan */
  function hasTop(p) { return p.usd_month_top != null && (p.usd_month_top !== p.usd_month || (p.plan_top || p.plan) !== p.plan); }
  function priceOf(line, top) { var t = top == null ? line.top : top; return t && line.paid.usd_month_top != null ? line.paid.usd_month_top : line.paid.usd_month; }
  function planOf(line, top) { var t = top == null ? line.top : top; return t && line.paid.plan_top ? line.paid.plan_top : (line.paid.plan || ""); }

  var ICON = {
    x: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    copy: '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="4.5" y="4.5" width="8" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.5 2.6V2.5a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 2.5V8A1.5 1.5 0 0 0 3 9.5h.1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    out: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2.5h6.5V9M11.2 2.8 3 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    swap: '<svg class="pc-swap" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1.8v8.4M1.6 3.7l1.9-1.9 1.9 1.9M8.5 10.2V1.8M10.4 8.3l-1.9 1.9-1.9-1.9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg class="alt-arrow" viewBox="0 0 30 18" aria-hidden="true"><path d="M2 10.5c6-1.6 12 .6 23-1.4"/><path d="M19.5 4.2c2.4 1.6 4.3 3.3 6 5-2 1.3-3.8 3-5.2 4.8"/></svg>'
  };

  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg || "Copied"); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) && done(); });
    } else if (legacyCopy(text)) { done(); }
  }
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (!ok) toast("Copy failed: select the text by hand");
    return ok;
  }

  /* ---------------- data ---------------- */
  function loadData() {
    var i = 0;
    function next() {
      if (i >= DATA_URLS.length) return Promise.reject(new Error("no data"));
      var url = DATA_URLS[i++];
      return fetch(url, { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (d) {
        if (!d || !d.paid || !d.free) throw new Error("bad data");
        return d;
      }).catch(next);
    }
    return next();
  }

  function altsFor(paid) {
    var list = state.data.free.filter(function (f) { return (f.replaces || []).indexOf(paid.id) !== -1; });
    var scored = list.map(function (f) { return { tool: f, fit: window.UnsubGPU.fit(f, state.profile) }; });
    scored.sort(function (a, b) {
      if (a.fit.ok !== b.fit.ok) return a.fit.ok ? -1 : 1;
      if ((b.tool.how_close || 0) !== (a.tool.how_close || 0)) return (b.tool.how_close || 0) - (a.tool.how_close || 0);
      return (a.tool.min_vram_gb || 0) - (b.tool.min_vram_gb || 0);
    });
    return scored;
  }

  /* ---------------- receipt lines ---------------- */
  function strikeSVG(seed) {
    var r = rnd(seed);
    var y0 = 7.5 + r() * 3, y1 = 6 + r() * 4, y2 = 6 + r() * 4, y3 = 6 + r() * 3.5;
    var d1 = "M1 " + y0.toFixed(1) + " C 60 " + y1.toFixed(1) + ", 130 " + y2.toFixed(1) + ", 199 " + y3.toFixed(1);
    var d2 = "M14 " + (y0 + 2.2).toFixed(1) + " C 70 " + (y1 + 1.4).toFixed(1) + ", 140 " + (y2 + 2).toFixed(1) + ", 192 " + (y3 + 1.2).toFixed(1);
    return '<svg class="strike" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true"><path class="s1" d="' + d1 + '"/><path class="s2" d="' + d2 + '"/></svg>';
  }

  function meterHTML(n) {
    var bars = "";
    for (var i = 1; i <= 10; i++) bars += '<i class="' + (i <= n ? "on" : "") + '"></i>';
    return '<span class="meter" role="img" aria-label="How close: ' + n + ' out of 10"><span class="meter-bars" aria-hidden="true">' + bars + "</span><span aria-hidden=\"true\">" + n + "/10</span></span>";
  }

  function altHTML(line) {
    var alts = altsFor(line.paid);
    if (!alts.length) return '<p class="alt-note">No free alternative listed yet. <a href="https://' + REPO_URL + '/blob/main/CONTRIBUTING.md">Add one</a>.</p>';
    var top = alts[0], t = top.tool;
    var unfitBest = !top.fit.ok;
    var html = "";
    html += '<p class="alt-hand">' + ICON.arrow + '<span class="alt-name">' + esc(t.name) + '</span><span class="alt-free">free</span></p>';
    html += '<p class="alt-meta"><span class="tag' + (top.fit.ok ? "" : " warn") + '">' + esc(top.fit.tag) + "</span>" + meterHTML(t.how_close || 0) + "</p>";
    if (t.note) html += '<p class="alt-note clamp">' + esc(t.note) + "</p>";
    if (unfitBest) html += '<p class="alt-note">Nothing here fits your computer yet. It still works on a bigger machine or a rented GPU.</p>';
    var pid = "inst-" + esc(line.paid.id);
    html += '<div class="alt-btns">' +
      '<button type="button" class="btn-mini" data-toggle-inst="' + pid + '" aria-expanded="false" aria-controls="' + pid + '">' + ICON.copy + "install</button>" +
      '<a class="btn-mini ghost" href="https://github.com/' + esc(t.repo) + '" target="_blank" rel="noopener" aria-label="' + esc(t.name) + ' on GitHub, ' + esc(t.license || "") + ' license (opens in a new tab)">' + ICON.out + "repo &middot; " + esc(t.license || "open source") + "</a>" +
      "</div>";
    html += installPanel(t, pid);
    if (alts.length > 1) {
      html += '<details class="alt-more"><summary>' + (alts.length - 1) + " more option" + (alts.length > 2 ? "s" : "") + "</summary><ul>";
      alts.slice(1).forEach(function (a) {
        html += '<li><span class="m-name">' + esc(a.tool.name) + '</span><span class="m-meta"><span class="tag' + (a.fit.ok ? "" : " warn") + '">' + esc(a.fit.tag) + "</span>" + meterHTML(a.tool.how_close || 0) + "</span>" +
          '<span class="m-btns"><button type="button" class="btn-mini" data-install="' + esc(a.tool.id) + '" aria-label="Copy install command for ' + esc(a.tool.name) + '">' + ICON.copy + '</button><a class="btn-mini ghost" href="https://github.com/' + esc(a.tool.repo) + '" target="_blank" rel="noopener" aria-label="' + esc(a.tool.name) + ' on GitHub (opens in a new tab)">' + ICON.out + "</a></span></li>";
      });
      html += "</ul></details>";
    }
    return html;
  }

  function installPanel(t, pid) {
    var steps = String(t.install || "").split(/\s{2,}\|\s{2,}/).map(function (x) { return x.trim(); }).filter(Boolean);
    var src = String(t.install_source || "");
    var host = src.replace(/^https?:\/\//, "").replace(/\/$/, "");
    var h = '<div class="inst" id="' + pid + '" hidden><ol>';
    steps.forEach(function (st) {
      var m = /^([A-Za-z][\w\/ .+-]{0,24}):\s+(.*)$/.exec(st);
      var label = m && !/^https?$/i.test(m[1]) ? m[1] : "";
      var body = label ? m[2] : st;
      h += "<li>" + (label ? '<span class="inst-l">' + esc(label) + "</span>" : "") + '<code>' + esc(body) + '</code><button type="button" class="inst-copy" data-copy="' + esc(body) + '" aria-label="Copy: ' + esc(body) + '">' + ICON.copy + "</button></li>";
    });
    h += "</ol>";
    if (t.note) h += '<p class="inst-note">' + esc(t.note) + "</p>";
    if (src) h += '<p class="inst-src">Copied from the project&rsquo;s own docs: <a href="' + esc(src) + '" target="_blank" rel="noopener">' + esc(host.length > 48 ? host.slice(0, 46) + "\u2026" : host) + "</a>. Read it before you run anything.</p>";
    return h + "</div>";
  }

  function catTitle(id) {
    var c = (state.data.categories || []).filter(function (x) { return x.id === id; })[0];
    return c ? c.title : id;
  }

  function renderLines() {
    var ol = $("r-lines");
    ol.innerHTML = "";
    state.lines.forEach(function (line, i) {
      var p = line.paid;
      var li = document.createElement("li");
      li.className = "line";
      li.dataset.id = p.id;
      var cid = "chk-" + p.id;
      li.innerHTML =
        '<div class="line-row">' +
          '<label class="line-check" for="' + cid + '"><input type="checkbox" id="' + cid + '" checked aria-describedby="sub-' + esc(p.id) + '"><span class="box" aria-hidden="true"></span><span class="line-name">' + esc(p.name) + "</span></label>" +
          '<span class="line-dots" aria-hidden="true"></span>' +
          '<span class="line-price">' + money(priceOf(line)) + "</span>" +
          strikeSVG(hash(p.id) + i) +
        "</div>" +
        '<div class="line-sub"><span class="sub-l" id="sub-' + esc(p.id) + '"><span class="sub-cat">' + esc(catTitle(p.category)) + "</span>" + planChip(line) + "</span>" +
          '<button type="button" class="line-cancel" aria-label="Cancel ' + esc(p.name) + '">' + ICON.x + "cancel</button>" +
          '<button type="button" class="undo" aria-label="Undo cancel ' + esc(p.name) + '">undo</button>' +
        "</div>" +
        '<div class="alt" aria-live="polite"><div class="alt-in"><div class="alt-card"></div></div></div>';
      line.el = li;
      ol.appendChild(li);
    });
  }

  function planChip(line) {
    if (!hasTop(line.paid)) return '<span class="plan-chip fixed">' + esc(planOf(line)) + "</span>";
    return '<button type="button" class="plan-chip" data-plan aria-label="' + esc(planLabel(line)) + '"><span class="pc-name">' + esc(planOf(line)) + "</span>" + ICON.swap + "</button>";
  }
  function planLabel(line) {
    return line.paid.name + " plan: " + planOf(line) + ", " + money(priceOf(line)) + " a month. Switch to " + planOf(line, !line.top) + ", " + money(priceOf(line, !line.top));
  }
  function syncPlan(line, animate) {
    var li = line.el;
    var pr = li.querySelector(".line-price");
    pr.textContent = money(priceOf(line));
    li.classList.toggle("is-top", !!line.top && hasTop(line.paid));
    var chip = li.querySelector("button.plan-chip");
    if (chip) {
      chip.querySelector(".pc-name").textContent = planOf(line);
      chip.setAttribute("aria-label", planLabel(line));
    }
    if (animate && !reduceMotion) { pr.classList.remove("bump"); void pr.offsetWidth; pr.classList.add("bump"); }
  }
  function syncMode() {
    var tops = 0, n = 0;
    state.lines.forEach(function (l) { if (hasTop(l.paid)) { n++; if (l.top) tops++; } });
    state.mode = tops === n ? "max" : tops === 0 ? "basic" : "mixed";
    var sw = $("plan-switch");
    sw.dataset.mode = state.mode;
    sw.querySelectorAll(".ps-opt").forEach(function (b) {
      var on = b.dataset.mode === state.mode;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on || (state.mode === "mixed" && b.dataset.mode === "max") ? 0 : -1;
    });
    $("r-sub").textContent = "MONTHLY \u00b7 " + (state.mode === "max" ? "TOP PLANS" : state.mode === "basic" ? "BASIC PLANS" : "YOUR PLANS");
  }
  function setMode(mode) {
    var top = mode === "max";
    state.lines.forEach(function (l) { if (l.top !== top) { l.top = top; syncPlan(l, true); } });
    syncMode();
    if (state.lines.some(function (l) { return l.paying && l.cancelled; })) state.lines.forEach(function (l) { if (l.paying && l.cancelled) syncLine(l); });
    renderFit();
    update(true);
  }

  function syncLine(line) {
    var li = line.el;
    li.classList.toggle("is-off", !line.paying);
    li.classList.toggle("is-cancelled", line.paying && line.cancelled);
    li.querySelector("input").checked = line.paying;
    var card = li.querySelector(".alt-card");
    if (line.paying && line.cancelled) {
      card.innerHTML = altHTML(line);
      var alts = altsFor(line.paid);
      li.classList.toggle("unfit", alts.length > 0 && !alts[0].fit.ok);
    } else {
      // keep content during the fold-up so it doesn't jump, clear later
      setTimeout(function () { if (!(line.paying && line.cancelled)) card.innerHTML = ""; }, 320);
    }
  }

  /* ---------------- totals + roller ---------------- */
  function totals() {
    var t = 0, keep = 0, paying = 0, cancelled = 0, open = 0;
    state.lines.forEach(function (l) {
      if (!l.paying) return;
      paying++;
      var v = priceOf(l);
      if (l.cancelled) { cancelled++; keep += v; }
      else { open++; t += v; }
    });
    keep = Math.round(keep * 100) / 100;
    return { total: Math.round(t * 100) / 100, keep: keep, keepYear: keep * 12, paying: paying, cancelled: cancelled, open: open, full: Math.round((t + keep) * 100) / 100 };
  }

  function buildRoller() {
    var max = state.data.paid.reduce(function (s, p) { return s + Math.max(p.usd_month, p.usd_month_top || 0); }, 0);
    state.maxInt = Math.max(1, Math.floor(max).toString().length);
    var r = $("roller");
    r.classList.toggle("wide", state.maxInt >= 4);
    var html = '<span class="cur">$</span>';
    var strip = "";
    for (var d = 0; d <= 9; d++) strip += "<span>" + d + "</span>";
    for (var i = 0; i < state.maxInt; i++) {
      if (i > 0 && (state.maxInt - i) % 3 === 0) html += '<span class="sep" data-after="' + (i - 1) + '">,</span>';
      html += '<span class="col int"><span class="strip">' + strip + "</span></span>";
    }
    html += '<span class="dot">.</span>';
    html += '<span class="col dec"><span class="strip">' + strip + '</span></span><span class="col dec"><span class="strip">' + strip + "</span></span>";
    r.innerHTML = html;
    measureDigit();
  }
  function measureDigit() {
    var r = $("roller");
    var probe = document.createElement("span");
    probe.textContent = "0";
    probe.style.cssText = "position:absolute;visibility:hidden;font:inherit;font-variant-numeric:tabular-nums";
    r.appendChild(probe);
    var fs = parseFloat(getComputedStyle(r).fontSize) || 60;
    var w = probe.getBoundingClientRect().width / fs;
    r.removeChild(probe);
    if (w > 0.3 && w < 1) r.style.setProperty("--digit-w", (w + 0.005).toFixed(3) + "em");
  }
  function setRoller(value, animate) {
    var cols = $("roller").querySelectorAll(".col");
    var parts = value.toFixed(2).split(".");
    var ints = parts[0], decs = parts[1];
    var padded = new Array(state.maxInt - ints.length + 1).join(" ") + ints;
    var digits = (padded + decs).split("");
    var n = cols.length;
    cols.forEach(function (col, i) {
      var ch = digits[i];
      var strip = col.firstChild;
      var delay = animate && !reduceMotion ? (n - 1 - i) * 55 : 0;
      strip.style.transitionDelay = delay + "ms";
      col.style.transitionDelay = (delay + 200) + "ms";
      if (!animate) { strip.style.transition = "none"; col.style.transition = "none"; }
      col.classList.toggle("lead", ch === " ");
      strip.style.setProperty("--d", ch === " " ? 0 : ch);
      if (!animate) { strip.getBoundingClientRect(); strip.style.transition = ""; col.style.transition = ""; }
    });
    $("roller").querySelectorAll(".sep").forEach(function (sep) {
      var before = cols[Number(sep.dataset.after)];
      sep.style.transitionDelay = before.style.transitionDelay;
      if (!animate) { sep.style.transition = "none"; }
      sep.classList.toggle("lead", before.classList.contains("lead"));
      if (!animate) { sep.getBoundingClientRect(); sep.style.transition = ""; }
    });
    $("total-sr").textContent = money(value) + " per month";
  }

  var keepAnim = null;
  function setKeep(v, animate) {
    var el = $("keep-num");
    var from = setKeep.cur || 0;
    setKeep.cur = v;
    cancelAnimationFrame(keepAnim);
    if (!animate || reduceMotion) { el.textContent = moneyYear(v); return; }
    var t0 = performance.now(), dur = 900;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = moneyYear(from + (v - from) * e);
      if (k < 1) keepAnim = requestAnimationFrame(step);
    })(t0);
  }

  function renderHero(s) {
    var all = state.lines.reduce(function (a, l) { return a + (l.paying ? priceOf(l) : 0); }, 0);
    $("hero-was").textContent = moneyRound(all) + "/mo";
    $("hero-year").textContent = moneyYear(all * 12);
  }

  function update(animate, opts) {
    opts = opts || {};
    var s = totals();
    renderHero(s);
    $("sum-items").textContent = s.paying;
    $("sum-sub").textContent = money(s.total);
    var dataEl = $("sum-data");
    dataEl.textContent = s.paying === 0 ? "NONE" : s.open === 0 ? "NONE" : s.cancelled ? "LESS OF IT" : "ALL OF IT";
    dataEl.classList.toggle("good", s.paying > 0 && s.open === 0);
    setRoller(s.total, animate);
    setKeep(s.keepYear, animate);
    $("r-keep").classList.toggle("on", s.keepYear > 0);

    var btn = $("btn-all");
    var sub = $("btn-all-sub");
    if (s.paying === 0) { btn.disabled = true; sub.textContent = "tick at least one subscription"; }
    else { btn.disabled = false; sub.textContent = money(s.total) + " a month, down to $0.00"; }

    var zero = s.paying > 0 && s.open === 0;
    var wasZero = state.lastTotal === 0 && state.wasStamped;
    if (zero && !wasZero) {
      state.wasStamped = true;
      var delay = animate ? (opts.stampDelay != null ? opts.stampDelay : 900 + 55 * 4) : 0;
      showDone(animate, delay);
    } else if (!zero && state.wasStamped) {
      state.wasStamped = false;
      hideDone();
    }
    state.lastTotal = s.total;

    if (animate) {
      clearTimeout(update._live);
      update._live = setTimeout(function () {
        $("live").textContent = "Total " + money(s.total) + " a month." + (s.keepYear ? " You keep " + moneyYear(s.keepYear) + " a year." : "");
      }, 400);
    }
  }

  function showDone(animate, delay) {
    var stamp = $("stamp");
    setTimeout(function () {
      if (!state.wasStamped) return;
      $("btn-all").hidden = true;
      $("r-after").hidden = false;
      $("r-total").classList.add("stamped");
      stamp.classList.remove("on", "instant");
      void stamp.offsetWidth;
      if (!animate || reduceMotion) stamp.classList.add("on", "instant");
      else {
        stamp.classList.add("on");
        setTimeout(function () {
          var w = $("receipt-wrap");
          w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake");
          if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
        }, 175);
      }
    }, reduceMotion ? 0 : delay);
  }
  function hideDone() {
    $("stamp").classList.remove("on", "instant");
    $("r-total").classList.remove("stamped");
    $("btn-all").hidden = false;
    $("r-after").hidden = true;
  }

  /* keep the TOTAL still on screen while lines above it grow */
  function holdAnchor(el, ms) {
    var r0 = el.getBoundingClientRect();
    if (r0.top > window.innerHeight || r0.bottom < 0) return;
    var root = document.documentElement;
    root.style.overflowAnchor = "none";
    var top0 = r0.top, t0 = performance.now();
    (function step(now) {
      var dy = el.getBoundingClientRect().top - top0;
      if (Math.abs(dy) > 0.5) window.scrollBy(0, dy);
      if (now - t0 < ms) requestAnimationFrame(step);
      else root.style.overflowAnchor = "";
    })(t0);
  }

  /* ---------------- actions ---------------- */
  function cancelLine(line, animate) {
    if (!line.paying || line.cancelled) return;
    line.cancelled = true;
    syncLine(line);
    update(animate);
  }

  function cancelAll() {
    if (state.busy) return;
    var todo = state.lines.filter(function (l) { return l.paying && !l.cancelled; });
    if (!todo.length) return;
    state.busy = true;
    var stagger = reduceMotion ? 0 : Math.max(55, Math.min(110, 1100 / todo.length));
    var seqMs = stagger * (todo.length - 1) + 300;
    holdAnchor($("r-total"), seqMs + 1400);
    todo.forEach(function (l, i) {
      setTimeout(function () { l.cancelled = true; syncLine(l); }, i * stagger);
    });
    // roll the total once every line is struck, then the stamp
    setTimeout(function () {
      update(true, { stampDelay: 900 + 55 * 4 });
      state.busy = false;
    }, reduceMotion ? 0 : seqMs - 60);
  }

  function resetAll() {
    state.lines.forEach(function (l) { l.cancelled = false; l.paying = true; syncLine(l); });
    update(true);
    var w = $("receipt-wrap");
    w.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    $("receipt").focus({ preventScroll: true });
  }

  function postText() {
    var s = totals();
    var some = s.cancelled > 0 && s.open > 0;
    var amount = some ? s.keep : s.full;
    var head = some ? "cancelled " + s.cancelled + " AI subscription" + (s.cancelled === 1 ? "" : "s") : "cancelled every AI subscription";
    return head + "\n" + moneyRound(amount) + "/mo -> $0\n" + REPO_URL;
  }

  function openCard() {
    var canvas = window.UnsubCard.render(cardModel());
    var url = canvas.toDataURL("image/png");
    $("modal-img").src = url;
    var save = $("modal-save");
    save.href = url;
    var shareBtn = $("modal-share");
    shareBtn.hidden = true;
    if (canvas.toBlob && navigator.canShare) {
      canvas.toBlob(function (blob) {
        try {
          var file = new File([blob], "my-ai-bill-0.png", { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            shareBtn.hidden = false;
            shareBtn.onclick = function () {
              navigator.share({ files: [file], text: postText() }).catch(function () {});
            };
          }
        } catch (e) {}
      }, "image/png");
    }
    var m = $("modal");
    m.hidden = false;
    openCard.prevFocus = document.activeElement;
    save.focus();
    return url;
  }
  function closeCard() {
    $("modal").hidden = true;
    if (openCard.prevFocus) openCard.prevFocus.focus();
  }

  function cardModel() {
    var s = totals();
    return {
      lines: state.lines.filter(function (l) { return l.paying; }).map(function (l) {
        var alts = altsFor(l.paid);
        return { name: l.paid.name, price: priceOf(l), cancelled: l.cancelled, alt: alts.length ? alts[0].tool.name : "" };
      }).sort(function (a, b) { return b.price - a.price; }),
      total: s.total, full: s.full, keepYear: s.keepYear, zero: s.paying > 0 && s.open === 0,
      url: REPO_URL, date: $("r-date").textContent, sample: !!state.data._sample, sub: $("r-sub").textContent
    };
  }

  /* ---------------- GPU panel ---------------- */
  function profileLabel(p) {
    if (!p) return "";
    if (p.kind === "cpu") return "CPU only";
    if (p.kind === "apple") return "Mac · " + (p.gb >= 36 ? "32 GB+" : p.gb + " GB");
    return (p.gb >= 24 ? p.gb + " GB" : p.gb + " GB") + " graphics card";
  }
  function setProfile(p, source) {
    state.profile = p;
    document.querySelectorAll(".chip").forEach(function (c) {
      var on = !!p && c.dataset.kind === p.kind && (p.kind === "cpu" || nearestChip(p) === Number(c.dataset.gb));
      c.setAttribute("aria-checked", on ? "true" : "false");
      c.tabIndex = on ? 0 : -1;
    });
    if (!document.querySelector('.chip[aria-checked="true"]')) { var first = document.querySelector(".chip"); if (first) first.tabIndex = 0; }
    // re-render visible alternatives
    state.lines.forEach(function (l) { if (l.paying && l.cancelled) syncLine(l); });
    renderFit();
    renderHint();
    if (source === "pick") $("gpu-detected").innerHTML = "Matched to <b>" + esc(profileLabel(p)) + "</b>. You can change it any time.";
  }
  function nearestChip(p) {
    var opts = p.kind === "apple" ? [8, 16, 24, 36] : [8, 12, 16, 24];
    var best = opts[0];
    opts.forEach(function (o) { if (p.gb >= o) best = o; });
    return best;
  }
  function renderFit() {
    var el = $("gpu-fit");
    if (!state.profile || !state.data) { el.textContent = ""; return; }
    var fitN = 0, total = 0, usd = 0;
    state.lines.forEach(function (l) {
      var a = altsFor(l.paid);
      if (!a.length) return;
      total++;
      if (a[0].fit.ok) { fitN++; usd += priceOf(l); }
    });
    el.innerHTML = "Your computer can replace <b class=\"fit-usd\">" + moneyRound(usd) + "/mo</b> of AI subscriptions: <b>" + fitN + " of " + total + "</b> on this bill.";
  }
  function renderHint() {
    var h = $("r-hint");
    if (!state.profile) {
      h.innerHTML = 'Tick what you pay for. Tap <b>cancel</b> on a line, or cancel everything below. <button type="button" class="hw-link" data-goto-gpu>Match to my computer</button>';
    } else {
      h.innerHTML = 'Tick what you pay for, then tap <b>cancel</b>. Free picks matched to <button type="button" class="hw-link" data-goto-gpu>' + esc(profileLabel(state.profile)) + "</button>";
    }
  }
  function runDetect() {
    var d = window.UnsubGPU.detect();
    state.detected = d;
    var el = $("gpu-detected");
    if (d.profile) {
      var what = d.profile.kind === "cpu" ? "built-in graphics, so we matched <b>CPU-friendly</b> tools"
        : d.profile.kind === "apple" ? (d.profile.guess ? "an <b>" + esc(d.name) + "</b>. Pick your memory below for a better match" : "an <b>" + esc(d.name) + "</b>")
        : "about <b>" + d.profile.gb + " GB</b> of graphics memory";
      el.innerHTML = "Looks like " + what + "." + (d.raw ? '<span class="gpu-name">' + esc(d.name) + "</span>" : "");
      setProfile(d.profile, "detect");
    } else {
      el.innerHTML = (d.note === "software" || d.note === "unreadable"
        ? "Your browser keeps the graphics card name private. Pick yours below."
        : "We couldn&rsquo;t recognise <b>" + esc(d.name) + "</b>. Pick the closest match below.");
      setProfile(null);
    }
  }

  /* ---------------- barcode ---------------- */
  function barcode() {
    var svg = $("barcode");
    var r = rnd(hash(REPO_URL));
    var x = 0, out = "";
    while (x < 296) {
      var w = 1 + Math.floor(r() * 3.2);
      out += '<rect x="' + x + '" y="0" width="' + w + '" height="54"/>';
      x += w + 1 + Math.floor(r() * 3);
    }
    svg.innerHTML = out;
  }

  /* ---------------- wire up ---------------- */
  function bind() {
    $("r-lines").addEventListener("change", function (e) {
      var li = e.target.closest(".line");
      if (!li || e.target.type !== "checkbox") return;
      var line = state.byId[li.dataset.id];
      line.paying = e.target.checked;
      if (!line.paying) line.cancelled = false;
      syncLine(line);
      update(true);
    });
    $("r-lines").addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var li = b.closest(".line");
      var line = li && state.byId[li.dataset.id];
      if (b.hasAttribute("data-plan") && line) { line.top = !line.top; syncPlan(line, true); syncMode(); if (line.paying && line.cancelled) syncLine(line); renderFit(); update(true); return; }
      if (b.classList.contains("line-cancel") && line) { cancelLine(line, true); var u = li.querySelector(".undo"); setTimeout(function () { u.focus({ preventScroll: true }); }, 20); }
      else if (b.classList.contains("undo") && line) { line.cancelled = false; syncLine(line); update(true); li.querySelector(".line-cancel").focus({ preventScroll: true }); }
      else if (b.dataset.toggleInst) {
        var panel = document.getElementById(b.dataset.toggleInst);
        var open = panel.hidden;
        panel.hidden = !open;
        b.setAttribute("aria-expanded", open ? "true" : "false");
      }
      else if (b.dataset.copy != null) { copyText(b.dataset.copy, "Copied. Check the source before running it"); }
      else if (b.dataset.install) {
        var tool = state.data.free.filter(function (f) { return f.id === b.dataset.install; })[0];
        if (tool) copyText(tool.install, "Install steps copied. Source: " + (tool.install_source || "project docs"));
      }
    });
    document.addEventListener("click", function (e) {
      var g = e.target.closest("[data-goto-gpu]");
      if (g) {
        var gpu = $("gpu");
        gpu.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        gpu.classList.remove("flash"); void gpu.offsetWidth; gpu.classList.add("flash");
        var c = gpu.querySelector('.chip[tabindex="0"]'); if (c) c.focus({ preventScroll: true });
      }
      var ct = e.target.closest("[data-copy-target]");
      if (ct) copyText($(ct.dataset.copyTarget).textContent.trim(), "Prompt copied. Paste it into your AI");
      if (e.target.closest("[data-close]")) closeCard();
    });
    var opts = Array.prototype.slice.call(document.querySelectorAll(".ps-opt"));
    opts.forEach(function (b, i) {
      b.addEventListener("click", function () { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); });
      b.addEventListener("keydown", function (e) {
        var k = e.key;
        if (k === "ArrowRight" || k === "ArrowLeft" || k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); var o = opts[1 - i]; o.focus(); o.click(); }
      });
    });
    $("btn-all").addEventListener("click", cancelAll);
    $("btn-reset").addEventListener("click", resetAll);
    $("btn-post").addEventListener("click", function () { copyText(postText(), "Post text copied"); });
    $("btn-card").addEventListener("click", function () {
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(openCard);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !$("modal").hidden) closeCard();
      if (e.key === "Tab" && !$("modal").hidden) { // simple focus trap
        var f = $("modal").querySelectorAll("a[href], button:not([hidden])");
        f = Array.prototype.filter.call(f, function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // chips: radio group with arrow keys
    var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
    chips.forEach(function (c, i) {
      c.addEventListener("click", function () { setProfile({ kind: c.dataset.kind, gb: Number(c.dataset.gb), guess: false }, "pick"); });
      c.addEventListener("keydown", function (e) {
        var k = e.key, j = -1;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % chips.length;
        if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + chips.length) % chips.length;
        if (j >= 0) { e.preventDefault(); chips[j].focus(); chips[j].click(); }
      });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureDigit);
  }

  function start(data) {
    state.data = data;
    var startTop = flags.plan !== "basic";
    state.lines = data.paid.map(function (p) { return { paid: p, paying: true, cancelled: false, top: startTop }; });
    state.lines.forEach(function (l) { state.byId[l.paid.id] = l; });
    $("fact-paid").textContent = data.paid.length;
    $("fact-free").textContent = data.free.length;
    $("r-checked").textContent = "Prices checked " + (data.updated || "") + ", official pages";
    $("r-sample").hidden = !data._sample;
    var d = new Date();
    $("r-date").textContent = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    $("r-no").textContent = String(1000 + Math.floor(Math.random() * 9000));
    buildRoller();
    renderLines();
    state.lines.forEach(function (l) { syncPlan(l, false); });
    syncMode();
    barcode();
    bind();

    // hardware: URL override (#hw=gpu-12, apple-16, cpu) for testing, else auto-detect
    if (flags.hw) {
      var m = /^(gpu|apple|cpu)-?(\d+)?$/.exec(flags.hw);
      if (m) setProfile({ kind: m[1], gb: Number(m[2] || 0), guess: false }, "pick");
      else runDetect();
    } else runDetect();

    update(false);
    if (flags.state === "zero" || flags.card) {
      $("receipt").classList.add("no-anim");
      state.lines.forEach(function (l) { l.cancelled = true; syncLine(l); });
      update(false);
    }
    if (flags.card) {
      document.body.classList.add("card-only");
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(openCard, 60); });
    }
  }

  loadData().then(start).catch(function () {
    $("r-lines").innerHTML = '<li class="r-loading">Couldn&rsquo;t load the price list. Serve this folder over http (for example <code>python -m http.server -d docs</code>).</li>';
  });
})();
