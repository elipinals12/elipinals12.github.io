// shared button press: synthesized mechanical click (down = thock, up = tick) + deep-press class.
// used on home (.card) and gallery pages (.images a).
(function () {
  var SEL = ".card, .images a";
  var ctx, out, noiseBuf;

  // walls of the well each button sinks into (styled in home.css / style.css)
  var sinks = document.querySelectorAll(SEL);
  for (var si = 0; si < sinks.length; si++) {
    ["t", "b", "l", "r"].forEach(function (side) {
      var w = document.createElement("i");
      w.className = "wall " + side;
      w.setAttribute("aria-hidden", "true");
      sinks[si].appendChild(w);
    });
  }

  function ac() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -10;
      out.ratio.value = 4;
      out.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function noise(c) {
    if (!noiseBuf) {
      var n = (c.sampleRate * 0.1) | 0;
      noiseBuf = c.createBuffer(1, n, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource();
    s.buffer = noiseBuf;
    return s;
  }

  function env(g, t, peak, decay, att) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (att || 0.0015));
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }

  function osc(c, t, type, f0, f1, sweep, peak, decay, att) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
    env(g, t, peak, decay, att);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + decay + 0.02);
  }

  function nz(c, t, type, f, q, peak, decay) {
    var n = noise(c), b = c.createBiquadFilter(), g = c.createGain();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    env(g, t, peak, decay);
    n.connect(b); b.connect(g); g.connect(out);
    n.start(t, Math.random() * 0.03); n.stop(t + decay + 0.02);
  }

  // home buttons: hollow wood block. gallery tiles: soft phone-like tock. deep = press, else release
  function sound(el, deep) {
    var c = ac();
    if (!c) return;
    var t = c.currentTime + 0.002;
    var j = 1 + (Math.random() - 0.5) * 0.06; // tiny pitch jitter so repeats don't sound canned
    if (el.classList.contains("card")) {
      nz(c, t, "bandpass", (deep ? 850 : 1250) * j, 14, deep ? 1 : 0.6, deep ? 0.09 : 0.06);
      osc(c, t, "sine", (deep ? 720 : 1050) * j, (deep ? 680 : 1000) * j, 0.05, deep ? 0.45 : 0.25, deep ? 0.08 : 0.05);
    } else {
      osc(c, t, "sine", (deep ? 1100 : 1500) * j, (deep ? 900 : 1300) * j, 0.02, deep ? 0.5 : 0.25, deep ? 0.04 : 0.025, 0.001);
      nz(c, t, "bandpass", 3500, 1.5, 0.15, 0.01);
    }
  }

  function find(e) {
    return e.target && e.target.closest ? e.target.closest(SEL) : null;
  }

  // mouse/pen: sound on down + up like a real switch. touch: wait for the tap (so scrolling stays silent)
  var downEl = null, played = false;
  document.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    var el = find(e);
    if (!el) return;
    if (e.pointerType === "touch") return void ac();
    downEl = el;
    sound(el, true);
  }, true);
  document.addEventListener("pointerup", function (e) {
    if (!downEl) return;
    if (find(e) === downEl) { sound(downEl, false); played = true; }
    downEl = null;
  }, true);
  document.addEventListener("pointercancel", function () { downEl = null; }, true);
  document.addEventListener("touchstart", function () {}, { passive: true }); // iOS: enable :active

  document.addEventListener("click", function (e) {
    var el = find(e);
    if (!el) return;
    if (!played) { // touch tap / keyboard
      sound(el, true);
      setTimeout(function () { sound(el, false); }, 75);
    }
    played = false;
    el.classList.add("pressed");
    setTimeout(function () { el.classList.remove("pressed"); }, 600);

    if (!el.matches(".images a")) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (el.target && el.target !== "_self") return;
    e.preventDefault();
    var href = el.href;
    if (busy) return void (window.location.href = href);
    if (!canMorph) return void setTimeout(function () { window.location.href = href; }, 150);
    busy = true;
    try { sessionStorage.setItem(KEY, JSON.stringify({ page: norm(location.href), href: norm(href) })); } catch (err) {}
    var entry = preload(href);
    whenReady(entry, 250, function () {
      var run = build(el, entry);
      run.list.forEach(function (a) { a.play(); });
      setTimeout(function () { window.location.href = href; }, run.total);
    });
  });

  // ===== gallery tiles: the tile spins away in 3D as it grows; its back side is the live page,
  // which spins in through a colour wash. coming back (any way) plays the same thing in reverse =====
  var KEY = "atlib-tile";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canMorph = !!document.querySelector(".images") && !!document.documentElement.animate && !reduce;
  var busy = false;
  var pre = {}, preOrder = [];
  var cur = null; // { list, ghost, entry, el } of the last morph

  function norm(u) {
    try { return new URL(u, location.href).href.split("#")[0].replace(/index\.html$/, ""); } catch (e) { return ""; }
  }

  function preload(href) {
    if (pre[href]) return pre[href];
    var wrap = document.createElement("div");
    wrap.className = "tile-warp";
    wrap.setAttribute("aria-hidden", "true");
    var f = document.createElement("iframe");
    f.tabIndex = -1;
    f.setAttribute("scrolling", "no");
    // static render, scripts off: a running game in a same-origin iframe shares our main thread and stalls the animation
    f.setAttribute("sandbox", "allow-same-origin");
    var trip = document.createElement("div");
    trip.className = "tile-trip";
    var entry = { wrap: wrap, iframe: f, trip: trip, loaded: false };
    f.addEventListener("load", function () { entry.loaded = true; });
    f.src = href;
    wrap.appendChild(f);
    wrap.appendChild(trip);
    document.body.appendChild(wrap);
    pre[href] = entry;
    preOrder.push(href);
    // only one hidden page running at a time (games are heavy), never the one in use
    while (preOrder.length > 1 && !busy) {
      var old = preOrder.shift();
      pre[old].wrap.remove();
      delete pre[old];
    }
    return entry;
  }

  // run fn once the iframe has painted, or after `cap` ms regardless
  function whenReady(entry, cap, fn) {
    var done = false;
    var go = function () { if (!done) { done = true; fn(); } };
    if (entry.loaded) return void requestAnimationFrame(go);
    entry.iframe.addEventListener("load", function () { requestAnimationFrame(function () { requestAnimationFrame(go); }); });
    setTimeout(go, cap);
  }

  if (canMorph) {
    var dwell = null;
    document.addEventListener("pointerover", function (e) {
      var el = find(e);
      if (!el || !el.matches(".images a") || e.pointerType === "touch") return;
      clearTimeout(dwell);
      dwell = setTimeout(function () { preload(el.href); }, 150);
    }, true);
    document.addEventListener("pointerout", function () { clearTimeout(dwell); }, true);
    ["pointerdown", "touchstart", "focusin"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var el = find(e);
        if (el && el.matches(".images a")) preload(el.href);
      }, { capture: true, passive: true });
    });
  }

  // builds the forward morph, paused at its start. only transform/opacity/clip-path (+ a filter on one small image)
  function build(el, entry) {
    var D = 520, split = 0.42;
    var vw = window.innerWidth, vh = window.innerHeight;
    var img = el.querySelector("img") || el;
    var r = img.getBoundingClientRect();
    var rad = parseFloat(getComputedStyle(img).borderTopLeftRadius) || 20;
    var k = 0.45; // halfway rect: tile spins edge-on here, page spins in from here
    var m = { l: r.left * (1 - k), t: r.top * (1 - k), w: r.width + (vw - r.width) * k, h: r.height + (vh - r.height) * k };
    var P = "perspective(900px) ";
    var list = [];
    var add = function (node, kf, o) { o.fill = "both"; var a = node.animate(kf, o); a.pause(); list.push(a); return a; };

    var ghost = document.createElement("img");
    ghost.className = "tile-ghost";
    ghost.src = img.currentSrc || img.src;
    document.body.appendChild(ghost);
    el.style.visibility = "hidden";

    add(ghost, [
      { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: rad + "px",
        transform: P + "rotateY(0deg)", filter: "hue-rotate(0deg) saturate(1)" },
      { left: m.l + "px", top: m.t + "px", width: m.w + "px", height: m.h + "px", borderRadius: rad * 2 + "px",
        transform: P + "rotateY(90deg)", filter: "hue-rotate(160deg) saturate(2.5)" }
    ], { duration: D * split, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" });

    var wrap = entry.wrap;
    wrap.classList.add("show");
    wrap.style.transformOrigin = (m.l + m.w / 2) + "px " + (m.t + m.h / 2) + "px";
    var clip = function (l, t, w, h, rr) {
      return "inset(" + t + "px " + (vw - l - w) + "px " + (vh - t - h) + "px " + l + "px round " + rr + "px)";
    };
    var o2 = function () { return { duration: D * (1 - split), delay: D * split, easing: "cubic-bezier(0.1, 0.5, 0.25, 1)" }; };
    add(wrap, [
      { clipPath: clip(m.l, m.t, m.w, m.h, rad * 2), transform: P + "rotateY(-90deg)" },
      { clipPath: clip(0, 0, vw, vh, 0), transform: P + "rotateY(0deg)" }
    ], o2());
    add(entry.trip, [{ opacity: 0.85 }, { opacity: 0 }], o2());

    // gallery behind falls back
    var behind = document.querySelectorAll("body > :not(.tile-warp):not(.tile-ghost):not(script):not(style)");
    for (var i = 0; i < behind.length; i++) {
      add(behind[i], [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.92)", opacity: 0.25 }],
        { duration: D, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    }
    cur = { list: list, ghost: ghost, entry: entry, el: el };
    return { list: list, total: D };
  }

  function cleanup() {
    if (!cur) return;
    cur.list.forEach(function (a) { a.cancel(); });
    cur.ghost.remove();
    cur.entry.wrap.classList.remove("show");
    cur.el.style.visibility = "";
    cur = null;
    busy = false;
  }

  // play a built morph backwards from its end
  function rewind(list, startPaused) {
    list.forEach(function (a) {
      a.pause();
      a.currentTime = a.effect.getComputedTiming().endTime;
      a.playbackRate = -1;
    });
    var play = function () {
      list.forEach(function (a) { a.play(); });
      Promise.all(list.map(function (a) { return a.finished; })).then(cleanup, function () {});
    };
    return startPaused ? play : play();
  }

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    var p = document.querySelectorAll(".pressed");
    for (var i = 0; i < p.length; i++) p[i].classList.remove("pressed");
    // back via bfcache: the morph is still at its end → run it backwards
    if (cur) { busy = true; rewind(cur.list); }
  });

  // fresh load coming back from the page we morphed into → start fully morphed, then reverse
  (function () {
    var root = document.documentElement;
    var saved;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    var el = null;
    if (canMorph && saved && saved.page === norm(location.href) && root.classList.contains("tile-back")) {
      var tiles = document.querySelectorAll(".images a");
      for (var i = 0; i < tiles.length; i++) if (norm(tiles[i].href) === saved.href) el = tiles[i];
    }
    if (!el) return void root.classList.remove("tile-back");
    busy = true;
    var entry = preload(el.href);
    whenReady(entry, 700, function () {
      var run = build(el, entry);
      var play = rewind(run.list, true);
      root.classList.remove("tile-back");
      play();
    });
    setTimeout(function () { root.classList.remove("tile-back"); }, 1500); // never leave the page hidden
  })();
})();
