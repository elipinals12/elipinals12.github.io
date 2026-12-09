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
    setTimeout(function () { window.location.href = href; }, 170);
  });

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    var p = document.querySelectorAll(".pressed");
    for (var i = 0; i < p.length; i++) p[i].classList.remove("pressed");
  });
})();
