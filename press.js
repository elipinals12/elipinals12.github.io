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

  function env(g, t, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }

  // deep = press (low thock), else release (bright tick)
  function sound(deep) {
    var c = ac();
    if (!c) return;
    var t = c.currentTime + 0.002;
    var j = 1 + (Math.random() - 0.5) * 0.06; // tiny pitch jitter so repeats don't sound canned

    // body: pitched thump that drops
    var o = c.createOscillator(), og = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime((deep ? 210 : 360) * j, t);
    o.frequency.exponentialRampToValueAtTime((deep ? 62 : 140) * j, t + 0.06);
    env(og, t, deep ? 0.85 : 0.3, deep ? 0.11 : 0.05);
    o.connect(og); og.connect(out);
    o.start(t); o.stop(t + 0.14);

    // snap: filtered noise transient
    var n = noise(c), bp = c.createBiquadFilter(), ng = c.createGain();
    bp.type = "bandpass";
    bp.frequency.value = (deep ? 2400 : 4600) * j;
    bp.Q.value = deep ? 1.1 : 2.2;
    env(ng, t, deep ? 0.9 : 0.55, deep ? 0.04 : 0.025);
    n.connect(bp); bp.connect(ng); ng.connect(out);
    n.start(t, Math.random() * 0.03); n.stop(t + 0.06);

    // plastic ring
    var r = c.createOscillator(), rg = c.createGain();
    r.type = "triangle";
    r.frequency.value = (deep ? 1180 : 2050) * j;
    env(rg, t, deep ? 0.14 : 0.08, deep ? 0.045 : 0.03);
    r.connect(rg); rg.connect(out);
    r.start(t); r.stop(t + 0.06);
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
    sound(true);
  }, true);
  document.addEventListener("pointerup", function (e) {
    if (!downEl) return;
    if (find(e) === downEl) { sound(false); played = true; }
    downEl = null;
  }, true);
  document.addEventListener("pointercancel", function () { downEl = null; }, true);
  document.addEventListener("touchstart", function () {}, { passive: true }); // iOS: enable :active

  document.addEventListener("click", function (e) {
    var el = find(e);
    if (!el) return;
    if (!played) { // touch tap / keyboard
      sound(true);
      setTimeout(function () { sound(false); }, 75);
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
