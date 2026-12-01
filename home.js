// ===== intro: title starts huge + centered alone, then glides to its spot; buttons rise in =====
(function () {
  var root = document.documentElement;
  if (!root.classList.contains("intro")) return;

  // animate the link wrapper, not the h1: Firefox drops background-clip:text on a transformed element
  var title = document.querySelector(".title-link");
  var cards = document.querySelectorAll(".card");
  var corners = document.querySelectorAll(".corner");
  var started = false;

  function play() {
    if (started) return;
    started = true;

    // final layout is already in place (intro only hides via opacity) → measure it
    var r = title.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var scale = Math.max(1, Math.min((vw * 0.9) / r.width, (vh * 0.55) / r.height));
    var dx = vw / 2 - (r.left + r.width / 2);
    var dy = vh / 2 - (r.top + r.height / 2);
    var big = "translate(" + dx + "px," + dy + "px) scale(" + scale + ")";

    root.classList.remove("intro");

    // 0–0.56s fade/grow in big · hold · 1.0–2.0s glide up + shrink
    title.animate(
      [
        { transform: big + " scale(0.88)", opacity: 0, offset: 0, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        { transform: big, opacity: 1, offset: 0.28 },
        { transform: big, opacity: 1, offset: 0.5, easing: "cubic-bezier(0.76, 0, 0.24, 1)" },
        { transform: "none", opacity: 1, offset: 1 }
      ],
      { duration: 2000, fill: "backwards" }
    );

    for (var i = 0; i < cards.length; i++) {
      cards[i].animate(
        [
          { opacity: 0, transform: "translateY(40px) scale(0.96)" },
          { opacity: 1, transform: "none" }
        ],
        { duration: 700, delay: 1650 + i * 110, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }
      );
    }
    for (var k = 0; k < corners.length; k++) {
      corners[k].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 2100, fill: "backwards" });
    }
  }

  // wait for title font so measurements are right, but never hang
  var go = function () { requestAnimationFrame(play); };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    setTimeout(go, 800);
  } else {
    go();
  }
  setTimeout(function () { root.classList.remove("intro"); }, 3000); // never leave page hidden
})();

// ===== leave: a tiny live render of the destination page rises from the button, then zooms to fullscreen =====
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.documentElement.animate) return;

  var busy = false;
  var anims = [];
  var frames = {}; // href → { wrap, iframe, loaded }
  var EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

  function anim(el, kf, opts) {
    opts.fill = "both";
    var a = el.animate(kf, opts);
    anims.push(a);
    return a;
  }

  // full-viewport iframe of the subpage, hidden until used (built on hover/press/focus so it's ready)
  function prepare(card) {
    var href = card.href;
    if (frames[href]) return frames[href];
    var wrap = document.createElement("div");
    wrap.className = "preview";
    wrap.setAttribute("aria-hidden", "true");
    var f = document.createElement("iframe");
    f.tabIndex = -1;
    f.setAttribute("scrolling", "no");
    var entry = { wrap: wrap, iframe: f, loaded: false };
    f.addEventListener("load", function () { entry.loaded = true; });
    f.src = href;
    wrap.appendChild(f);
    document.body.appendChild(wrap);
    frames[href] = entry;
    return entry;
  }

  ["pointerenter", "pointerdown", "focusin", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var c = e.target.closest && e.target.closest(".card");
      if (c) prepare(c);
    }, { passive: true, capture: true });
  });

  function reset() {
    busy = false;
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
    for (var k in frames) frames[k].wrap.classList.remove("show");
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) reset();
  });

  function zoomInto(card, entry) {
    var r = card.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var wrap = entry.wrap;
    wrap.style.width = vw + "px";
    wrap.style.height = vh + "px";
    wrap.classList.add("show");

    // thumbnail: page-shaped, centered on the button, a bit taller than it
    var s = Math.min((r.width * 0.75) / vw, (r.height * 2.6) / vh);
    var x = r.left + r.width / 2 - (vw * s) / 2;
    var y = r.top + r.height / 2 - (vh * s) / 2;
    var small = "translate(" + x + "px," + y + "px) scale(" + s + ")";
    var rad = 14 / s + "px"; // ~14px on screen at thumbnail size

    anim(wrap, [
      { transform: small + " translateY(" + 24 / s + "px)", opacity: 0, borderRadius: rad, offset: 0, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      { transform: small, opacity: 1, borderRadius: rad, offset: 0.3 },
      { transform: small, opacity: 1, borderRadius: rad, offset: 0.4, easing: EASE },
      { transform: "translate(0px,0px) scale(1)", opacity: 1, borderRadius: "0px", offset: 1 }
    ], { duration: 1300 });

    // everything else settles back quietly
    var soft = { duration: 500, easing: "ease-out" };
    anim(card, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.97)" }], soft);
    document.querySelectorAll(".card, .title-link, .corner").forEach(function (el) {
      if (el !== card) anim(el, [{ opacity: 1, transform: "none" }, { opacity: 0.25, transform: "scale(0.97)" }], soft);
    });
    return 1300;
  }

  function fadeOut() {
    anim(document.querySelector(".home"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out" });
    return 300;
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || busy) return;
    // let new-tab / modified clicks behave normally
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    if (a.classList.contains("title-link")) return;

    e.preventDefault();
    busy = true;
    document.getAnimations && document.getAnimations().forEach(function (x) { x.finish(); }); // end intro if mid-way
    document.documentElement.classList.remove("intro");

    var href = a.href;
    var go = function (ms) { setTimeout(function () { window.location.href = href; }, ms); };

    if (!a.classList.contains("card")) return go(fadeOut());

    // give the preview a moment to load if it was just created (cap so clicks never feel stuck)
    var entry = prepare(a);
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      go(zoomInto(a, entry));
    };
    if (entry.loaded) start();
    else {
      entry.iframe.addEventListener("load", start);
      setTimeout(start, 600);
    }
  });
})();
