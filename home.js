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

// ===== leave + return: the page is one face of a cube; it turns to show the destination (live iframe) on a side face.
// games = left face, tools = top face, arts = right face. coming back (back button, back arrow, subpage title) turns it back.
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.documentElement.animate) return;

  var KEY = "atlib-cube";
  var DIRS = ["left", "up", "right"];
  var D = 780;
  var busy = false;
  var pending = null; // href we're animating toward → click skips straight there
  var anims = [];
  var frames = {}; // href → { wrap, iframe, loaded }
  var moved = []; // home nodes moved onto the cube face
  var last = null; // { entry, dir } of the last turn (for bfcache back)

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
  function prepare(href) {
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
      if (c) prepare(c.href);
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

  // set up the cube for a turn toward `dir` and animate it (back = play the same turn in reverse)
  function spin(entry, dir, back) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var horiz = dir !== "up";
    var depth = (horiz ? vw : vh) / 2;
    var axis = horiz ? "rotateY" : "rotateX";
    // side face sits at ±90° (left = -90Y, right = +90Y, top = +90X); cube turns the opposite way to face it
    var faceRot = dir === "left" ? -90 : 90;
    var cubeRot = -faceRot;

    if (!moved.length) {
      front.style.backgroundImage = getComputedStyle(document.body).backgroundImage;
      document.querySelectorAll(".home, .corner, .unlisted").forEach(function (el) {
        moved.push(el);
        front.appendChild(el);
      });
    }
    front.style.transform = "translateZ(" + depth + "px)";
    entry.wrap.style.backgroundImage = front.style.backgroundImage;
    entry.wrap.style.transform = axis + "(" + faceRot + "deg) translateZ(" + depth + "px)";
    entry.wrap.classList.add("show");
    stage.classList.add("show");
    last = { entry: entry, dir: dir };

    // camera: pull back mid-turn so you see the cube's edge swing through, then settle onto the new face
    var pull = Math.min(vw, vh) * 0.55;
    var at = function (rot, z) { return "translateZ(" + (-depth - z) + "px) " + axis + "(" + rot + "deg)"; };
    var o = { duration: D, direction: back ? "reverse" : "normal" };
    var list = [
      anim(cube, [
        { transform: at(0, 0), easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
        { transform: at(cubeRot * 0.18, pull * 0.6), offset: 0.28, easing: "linear" },
        { transform: at(cubeRot * 0.75, pull), offset: 0.7, easing: "cubic-bezier(0.25, 1, 0.5, 1)" },
        { transform: at(cubeRot, 0) }
      ], Object.assign({}, o)),
      // light: old face dims as it turns away, new face brightens as it turns in
      anim(front, [{ filter: "brightness(1)", easing: "ease-in" }, { filter: "brightness(0.25)" }], Object.assign({}, o)),
      anim(entry.wrap, [{ filter: "brightness(0.2)", easing: "ease-out" }, { filter: "brightness(1)" }], Object.assign({}, o))
    ];
    return list;
  }

  function turnBack(entry, dir, waitLoad) {
    busy = true;
    var old = anims;
    anims = [];
    var list = spin(entry, dir, true);
    old.forEach(function (a) { a.cancel(); });
    var done = function () { reset(); };
    var go = function () {
      list.forEach(function (a) { a.play(); });
      list[0].finished.then(done, function () {});
    };
    if (waitLoad && !entry.loaded) {
      list.forEach(function (a) { a.pause(); }); // hold on the subpage face until its iframe is drawn
      var started = false;
      var once = function () { if (!started) { started = true; go(); } };
      entry.iframe.addEventListener("load", function () { requestAnimationFrame(once); });
      setTimeout(once, 600);
    } else go();
  }

  // back via bfcache: the cube is still turned toward the subpage → turn it back
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    if (last && moved.length) turnBack(last.entry, last.dir, false);
    else reset();
  });

  // fresh load coming back from the subpage we left to → start turned toward it, then turn back
  (function () {
    var saved;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!saved || !saved.href || DIRS.indexOf(saved.dir) < 0) return;
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var back = nav ? nav.type === "back_forward" : performance.navigation && performance.navigation.type === 2;
    var norm = function (u) { try { return new URL(u, location.href).href.replace(/index\.html$/, ""); } catch (e) { return ""; } };
    var fromIt = !!document.referrer && norm(document.referrer) === norm(saved.href);
    if (!back && !fromIt) return;
    document.documentElement.classList.remove("intro");
    turnBack(prepare(saved.href), saved.dir, true);
  })();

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

    var dir = DIRS[Array.prototype.indexOf.call(document.querySelectorAll(".card"), a)] || "up";
    try { sessionStorage.setItem(KEY, JSON.stringify({ href: href, dir: dir })); } catch (err) {}

    // let the press land, and give the preview a moment to load if it was just created
    var entry = prepare(href);
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      a.classList.add("pressed");
      spin(entry, dir, false);
      go(D);
    };
    var t0 = Date.now();
    var ready = function () { setTimeout(start, Math.max(0, 90 - (Date.now() - t0))); };
    if (entry.loaded) ready();
    else {
      entry.iframe.addEventListener("load", ready);
      setTimeout(start, 350);
    }
  });
})();
