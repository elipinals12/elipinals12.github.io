// shared button press: synthesized mechanical click (down = thock, up = tick) + deep-press class.
// used on home (.card) and gallery pages (.images a).
(function () {
  var SEL = ".card, .images a";
  var ctx, out, noiseBuf;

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

    // gallery tiles: hold navigation a beat so the press + click land
    if (!el.matches(".images a")) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (el.target && el.target !== "_self") return;
    e.preventDefault();
    var href = el.href;
    if (warping) return void (window.location.href = href);
    if (!canMorph) return void setTimeout(function () { window.location.href = href; }, 170);
    warping = true;
    var entry = preload(href);
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      setTimeout(function () { window.location.href = href; }, morph(el, entry));
    };
    if (entry.loaded) setTimeout(start, 60);
    else {
      entry.iframe.addEventListener("load", start);
      setTimeout(start, 320);
    }
  });

  // ===== gallery tiles: the tile spins around in 3D while growing; its back side is the live page,
  // arriving through a psychedelic colour sweep. pages are preloaded in hidden iframes on hover/press =====
  var canMorph = !!document.querySelector(".images") && !!document.documentElement.animate &&
    !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var warping = false;
  var pre = {}, preOrder = [], warpAnims = [], hidden = [];

  function preload(href) {
    if (pre[href]) return pre[href];
    var wrap = document.createElement("div");
    wrap.className = "tile-warp";
    wrap.setAttribute("aria-hidden", "true");
    var f = document.createElement("iframe");
    f.tabIndex = -1;
    f.setAttribute("scrolling", "no");
    var entry = { wrap: wrap, iframe: f, loaded: false };
    f.addEventListener("load", function () { entry.loaded = true; });
    f.src = href;
    wrap.appendChild(f);
    document.body.appendChild(wrap);
    pre[href] = entry;
    preOrder.push(href);
    while (preOrder.length > 2 && !warping) { // keep at most 2 hidden pages running
      var old = preOrder.shift();
      pre[old].wrap.remove();
      delete pre[old];
    }
    return entry;
  }

  if (canMorph) {
    var dwell = null;
    document.addEventListener("pointerover", function (e) {
      var el = find(e);
      if (!el || !el.matches(".images a")) return;
      clearTimeout(dwell);
      dwell = setTimeout(function () { preload(el.href); }, 120);
    }, true);
    document.addEventListener("pointerout", function () { clearTimeout(dwell); }, true);
    ["pointerdown", "touchstart", "focusin"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var el = find(e);
        if (el && el.matches(".images a")) preload(el.href);
      }, { capture: true, passive: true });
    });
  }

  function wa(el, kf, opts) {
    opts.fill = "both";
    var a = el.animate(kf, opts);
    warpAnims.push(a);
    return a;
  }

  function morph(el, entry) {
    var D = 620, split = 0.42;
    var vw = window.innerWidth, vh = window.innerHeight;
    var img = el.querySelector("img") || el;
    var r = img.getBoundingClientRect();
    var rad = parseFloat(getComputedStyle(img).borderTopLeftRadius) || 20;
    // halfway rect between the tile and the full screen: tile spins edge-on here, page spins in from here
    var k = 0.45;
    var m = { l: r.left * (1 - k), t: r.top * (1 - k), w: r.width + (vw - r.width) * k, h: r.height + (vh - r.height) * k };
    var P = "perspective(900px) ";

    // 1) copy of the tile lifts off, grows, spins to edge-on, colours melting
    var ghost = document.createElement("img");
    ghost.className = "tile-ghost";
    ghost.src = img.currentSrc || img.src;
    document.body.appendChild(ghost);
    hidden.push(ghost);
    el.style.visibility = "hidden";
    wa(ghost, [
      { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: rad + "px",
        transform: P + "rotateY(0deg) rotateZ(0deg)", filter: "hue-rotate(0deg) saturate(1) brightness(1)" },
      { left: m.l + "px", top: m.t + "px", width: m.w + "px", height: m.h + "px", borderRadius: rad * 2 + "px",
        transform: P + "rotateY(90deg) rotateZ(-4deg)", filter: "hue-rotate(160deg) saturate(3) brightness(1.5)" }
    ], { duration: D * split, easing: "cubic-bezier(0.55, 0, 0.9, 0.45)" });

    // 2) live page is the tile's back side: spins in from edge-on while its window opens to the full screen
    var wrap = entry.wrap;
    wrap.classList.add("show");
    wrap.style.transformOrigin = (m.l + m.w / 2) + "px " + (m.t + m.h / 2) + "px";
    var clip = function (l, t, w, h, rr) {
      return "inset(" + t + "px " + (vw - l - w) + "px " + (vh - t - h) + "px " + l + "px round " + rr + "px)";
    };
    wa(wrap, [
      { clipPath: clip(m.l, m.t, m.w, m.h, rad * 2), transform: P + "rotateY(-90deg) rotateZ(4deg)",
        filter: "hue-rotate(-200deg) saturate(3.5) brightness(1.6) blur(3px)" },
      { clipPath: clip(0, 0, vw, vh, 0), transform: P + "rotateY(0deg) rotateZ(0deg)",
        filter: "hue-rotate(0deg) saturate(1) brightness(1) blur(0px)" }
    ], { duration: D * (1 - split), delay: D * split, easing: "cubic-bezier(0.15, 0.6, 0.2, 1)" });

    // 3) gallery behind sinks away into the colours
    var behind = document.querySelectorAll("body > *:not(.tile-warp):not(.tile-ghost):not(script):not(style)");
    for (var i = 0; i < behind.length; i++) {
      wa(behind[i], [
        { transform: "scale(1)", filter: "blur(0px) hue-rotate(0deg) brightness(1)" },
        { transform: "scale(0.9)", filter: "blur(8px) hue-rotate(120deg) brightness(0.45)" }
      ], { duration: D, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    }
    return D;
  }

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    var p = document.querySelectorAll(".pressed");
    for (var i = 0; i < p.length; i++) p[i].classList.remove("pressed");
    warping = false;
    warpAnims.forEach(function (a) { a.cancel(); });
    warpAnims = [];
    hidden.forEach(function (g) { g.remove(); });
    hidden = [];
    for (var h in pre) pre[h].wrap.classList.remove("show");
    document.querySelectorAll(".images a").forEach(function (a) { a.style.visibility = ""; });
  });
})();
