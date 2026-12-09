// ===== intro: title starts huge + centered alone, then glides to its spot; buttons rise in =====
(function () {
  var root = document.documentElement;
  if (!root.classList.contains("intro")) return;

  // animate the link wrapper, not the h1: Firefox drops background-clip:text on a transformed element
  var title = document.querySelector(".title-link");
  var cards = document.querySelectorAll(".card");
  var corners = document.querySelectorAll(".corner");
  var started = false;
  var active = true; // intro running → a click skips it
  var introAnims = [];

  function skip() {
    started = true;
    active = false;
    root.classList.remove("intro");
    introAnims.forEach(function (a) { a.finish(); });
  }
  // capture on window so the click never reaches the page-leave handler / links
  window.addEventListener("click", function (e) {
    if (!active) return;
    e.preventDefault();
    e.stopPropagation();
    skip();
  }, true);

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

    // 0–0.33s fade/grow in big · short hold · 0.46–1.3s glide up + shrink
    introAnims.push(title.animate(
      [
        { transform: big + " scale(0.88)", opacity: 0, offset: 0, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        { transform: big, opacity: 1, offset: 0.25 },
        { transform: big, opacity: 1, offset: 0.35, easing: "cubic-bezier(0.76, 0, 0.24, 1)" },
        { transform: "none", opacity: 1, offset: 1 }
      ],
      { duration: 1300, fill: "backwards" }
    ));

    for (var i = 0; i < cards.length; i++) {
      introAnims.push(cards[i].animate(
        [
          { opacity: 0, transform: "translateY(40px) scale(0.96)" },
          { opacity: 1, transform: "none" }
        ],
        { duration: 700, delay: 1050 + i * 90, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }
      ));
    }
    for (var k = 0; k < corners.length; k++) {
      introAnims.push(corners[k].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 1350, fill: "backwards" }));
    }
    Promise.all(introAnims.map(function (a) { return a.finished; })).then(function () { active = false; }, function () { active = false; });
  }

  // wait for title font so measurements are right, but never hang
  var go = function () { requestAnimationFrame(play); };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    setTimeout(go, 800);
  } else {
    go();
  }
  setTimeout(function () { root.classList.remove("intro"); active = false; }, 3000); // never leave page hidden
})();

// ===== leave: the page is one face of a cube; it turns to show the destination (live iframe) on the next face =====
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.documentElement.animate) return;

  var busy = false;
  var pending = null; // href we're animating toward → click skips straight there
  var anims = [];
  var frames = {}; // href → { wrap, iframe, loaded }
  var moved = []; // home nodes moved onto the cube face

  // persistent hidden stage: iframes live here from the start so they're never re-parented (that reloads them)
  var stage = document.createElement("div");
  stage.className = "stage";
  stage.setAttribute("aria-hidden", "true");
  var cube = document.createElement("div");
  cube.className = "cube";
  var front = document.createElement("div");
  front.className = "face front";
  cube.appendChild(front);
  stage.appendChild(cube);
  document.body.appendChild(stage);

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
    wrap.className = "face preview";
    var f = document.createElement("iframe");
    f.tabIndex = -1;
    f.setAttribute("scrolling", "no");
    var entry = { wrap: wrap, iframe: f, loaded: false };
    f.addEventListener("load", function () { entry.loaded = true; });
    f.src = href;
    wrap.appendChild(f);
    cube.appendChild(wrap);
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
    pending = null;
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
    for (var k in frames) frames[k].wrap.classList.remove("show");
    // put the home page back where it was
    for (var i = moved.length - 1; i >= 0; i--) document.body.insertBefore(moved[i], document.body.firstChild);
    moved = [];
    stage.classList.remove("show");
    document.querySelectorAll(".pressed").forEach(function (el) { el.classList.remove("pressed"); });
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) reset();
  });

  function turn(card, entry) {
    var D = 780;
    var vw = window.innerWidth, vh = window.innerHeight;
    var r = card.getBoundingClientRect();
    card.classList.add("pressed");

    // which way the cube turns: toward the side the button sits on (centered → from below)
    var nx = (r.left + r.width / 2) / vw - 0.5, ny = (r.top + r.height / 2) / vh - 0.5;
    var horiz = Math.abs(nx) > 0.12 && Math.abs(nx) >= Math.abs(ny);
    var sign = horiz ? (nx > 0 ? 1 : -1) : (ny < -0.12 ? -1 : 1);
    var depth = (horiz ? vw : vh) / 2;
    var axis = horiz ? "rotateY" : "rotateX";
    // right: next face sits on the right (rotateY 90), cube turns -90. below: face rotateX -90, cube turns +90
    var faceRot = horiz ? 90 * sign : -90 * sign;
    var cubeRot = -faceRot;

    // move the home page onto the cube's front face (snapshot of its live state)
    front.style.backgroundImage = getComputedStyle(document.body).backgroundImage;
    document.querySelectorAll(".home, .corner, .unlisted").forEach(function (el) {
      moved.push(el);
      front.appendChild(el);
    });
    front.style.transform = "translateZ(" + depth + "px)";
    entry.wrap.style.transform = axis + "(" + faceRot + "deg) translateZ(" + depth + "px)";
    entry.wrap.classList.add("show");
    stage.classList.add("show");

    // camera: pull back mid-turn so you see the cube's edge swing through, then settle onto the new face
    var pull = Math.min(vw, vh) * 0.55;
    var at = function (rot, z) { return "translateZ(" + (-depth - z) + "px) " + axis + "(" + rot + "deg)"; };
    anim(cube, [
      { transform: at(0, 0), easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
      { transform: at(cubeRot * 0.18, pull * 0.6), offset: 0.28, easing: "linear" },
      { transform: at(cubeRot * 0.75, pull), offset: 0.7, easing: "cubic-bezier(0.25, 1, 0.5, 1)" },
      { transform: at(cubeRot, 0) }
    ], { duration: D });

    // light: old face dims as it turns away, new face brightens as it turns in
    anim(front, [{ filter: "brightness(1)" }, { filter: "brightness(0.25)" }], { duration: D, easing: "ease-in" });
    anim(entry.wrap, [{ filter: "brightness(0.2)" }, { filter: "brightness(1)" }], { duration: D, easing: "ease-out" });
    return D;
  }

  function fadeOut() {
    anim(document.querySelector(".home"), [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out" });
    return 300;
  }

  document.addEventListener("click", function (e) {
    if (busy) {
      e.preventDefault();
      if (pending) window.location.href = pending;
      return;
    }
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    // let new-tab / modified clicks behave normally
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    if (a.classList.contains("title-link")) return;

    e.preventDefault();
    busy = true;
    document.getAnimations && document.getAnimations().forEach(function (x) { x.finish(); }); // end intro if mid-way
    document.documentElement.classList.remove("intro");

    var href = pending = a.href;
    var go = function (ms) { setTimeout(function () { window.location.href = href; }, ms); };

    if (!a.classList.contains("card")) return go(fadeOut());

    // let the press land, and give the preview a moment to load if it was just created
    var entry = prepare(a);
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      go(turn(a, entry));
    };
    var minWait = 90;
    var t0 = Date.now();
    var ready = function () { setTimeout(start, Math.max(0, minWait - (Date.now() - t0))); };
    if (entry.loaded) ready();
    else {
      entry.iframe.addEventListener("load", ready);
      setTimeout(start, 350);
    }
  });
})();
