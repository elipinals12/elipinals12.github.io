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
// games = left face, tools = top face, arts = right face. coming back (any way) plays the same turn in reverse.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !root.animate) return void root.classList.remove("cube-back");

  var KEY = "atlib-cube";
  var DIRS = ["left", "up", "right"];
  var D = 620;
  var busy = false;
  var pending = null; // href we're animating toward → click skips straight there
  var frames = {}; // href → { wrap, iframe, shade, loaded }
  var moved = []; // home nodes moved onto the cube face
  var cur = null; // anims of the last turn

  // persistent hidden stage: iframes live here from the start so they're never re-parented (that reloads them)
  var stage = document.createElement("div");
  stage.className = "stage";
  stage.setAttribute("aria-hidden", "true");
  var cube = document.createElement("div");
  cube.className = "cube";
  var front = document.createElement("div");
  front.className = "face front";
  var frontShade = document.createElement("div");
  frontShade.className = "shade";
  front.appendChild(frontShade);
  cube.appendChild(front);
  stage.appendChild(cube);
  document.body.appendChild(stage);

  function prepare(href) {
    if (frames[href]) return frames[href];
    var wrap = document.createElement("div");
    wrap.className = "face preview";
    var f = document.createElement("iframe");
    f.tabIndex = -1;
    var shade = document.createElement("div");
    shade.className = "shade";
    // instant stand-in for the page's full-screen title, under the iframe until it paints (no empty face)
    var stand = document.createElement("div");
    stand.className = "face-title";
    var name = (href.match(/\/(games|tools|arts)\//) || [])[1] || "";
    stand.innerHTML = '<span class="t-' + name + '">' + name + "</span>";
    wrap.appendChild(stand);
    var entry = { wrap: wrap, iframe: f, shade: shade, stand: stand, loaded: false };
    f.addEventListener("load", function () { entry.loaded = true; });
    f.src = href.split("#")[0] + "#cubeface"; // page holds its full-screen title (see sub.js)
    wrap.appendChild(f);
    wrap.appendChild(shade);
    fitStand(stand);
    cube.appendChild(wrap);
    frames[href] = entry;
    return entry;
  }

  // same maths as sub.js big(): title at its resting size, scaled to fill 90% width / 60% height, centred
  function fitStand(stand) {
    var t = stand.firstChild;
    t.style.transform = "none";
    var w = t.offsetWidth, h = t.offsetHeight;
    if (!w) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    var sc = Math.max(1, Math.min((vw * 0.9) / w, (vh * 0.6) / h));
    t.style.transform = "translate(-50%, -50%) scale(" + sc + ")";
  }

  // run fn once the iframe has painted, or after `cap` ms regardless
  function whenReady(entry, cap, fn) {
    var done = false;
    var go = function () { if (!done) { done = true; fn(); } };
    if (entry.loaded) return void go();
    entry.iframe.addEventListener("load", function () { requestAnimationFrame(function () { requestAnimationFrame(go); }); });
    setTimeout(go, cap);
  }

  var cards = document.querySelectorAll(".card");
  function preloadAll() { for (var i = 0; i < cards.length; i++) prepare(cards[i].href); }
  // desktop: load all three faces once the page is idle, so a click turns instantly
  if (window.matchMedia && matchMedia("(hover: hover)").matches) {
    window.addEventListener("load", function () { setTimeout(preloadAll, 1600); });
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
    if (cur) cur.forEach(function (a) { a.cancel(); });
    cur = null;
    for (var k in frames) frames[k].wrap.classList.remove("show");
    for (var i = moved.length - 1; i >= 0; i--) document.body.insertBefore(moved[i], document.body.firstChild);
    moved = [];
    stage.classList.remove("show");
    document.querySelectorAll(".pressed").forEach(function (el) { el.classList.remove("pressed"); });
  }

  // set up the cube for a turn toward `dir`; returns its animations, paused at the start
  function build(entry, dir) {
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
        front.insertBefore(el, frontShade);
      });
    }
    front.style.transform = "translateZ(" + depth + "px)";
    entry.wrap.style.backgroundImage = front.style.backgroundImage;
    entry.wrap.style.transform = axis + "(" + faceRot + "deg) translateZ(" + depth + "px)";
    entry.wrap.classList.add("show");
    stage.classList.add("show");

    // one smooth S-curve; the camera pulls back through the middle (velocity matches at the join)
    // perspective lives in the transform (Safari loses a parent's perspective here)
    var pull = Math.min(vw, vh) * 0.45;
    var at = function (rot, z) { return "perspective(1100px) translateZ(" + (-depth - z) + "px) " + axis + "(" + rot + "deg)"; };
    var list = [];
    var add = function (el, kf) {
      var a = el.animate(kf, { duration: D, fill: "both" });
      a.pause();
      list.push(a);
    };
    add(cube, [
      { transform: at(0, 0), easing: "cubic-bezier(0.45, 0, 0.75, 0.5)" },
      { transform: at(cubeRot / 2, pull), easing: "cubic-bezier(0.25, 0.5, 0.55, 1)" },
      { transform: at(cubeRot, 0) }
    ]);
    // light: overlay opacity, not filter (filter flattens 3D in Safari)
    add(frontShade, [{ opacity: 0, easing: "ease-in" }, { opacity: 0.7 }]);
    add(entry.shade, [{ opacity: 0.7, easing: "ease-out" }, { opacity: 0 }]);
    cur = list;
    return list;
  }

  // play a built turn backwards from its end
  function rewind(list) {
    list.forEach(function (a) {
      a.pause();
      a.currentTime = D;
      a.playbackRate = -1;
      a.play();
    });
    list[0].finished.then(reset, function () {});
  }

  // back via bfcache: the cube is still turned toward the subpage → turn it back
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    if (cur && moved.length) { busy = true; pending = null; rewind(cur); }
    else reset();
  });

  // fresh load coming back from the subpage we turned to (<head> set .cube-back and hid the page)
  (function () {
    if (!root.classList.contains("cube-back")) return;
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!saved || DIRS.indexOf(saved.dir) < 0) return void root.classList.remove("cube-back");
    busy = true;
    var entry = prepare(saved.href);
    whenReady(entry, 120, function () {
      var list = build(entry, saved.dir);
      list.forEach(function (a) { a.currentTime = D; });
      root.classList.remove("cube-back");
      var cover = document.getElementById("cube-cover");
      if (cover) requestAnimationFrame(function () { cover.remove(); });
      requestAnimationFrame(function () { rewind(list); });
    });
    setTimeout(function () {
      root.classList.remove("cube-back");
      var cover = document.getElementById("cube-cover");
      if (cover) cover.remove();
    }, 1500); // never leave the page hidden
  })();

  function fadeOut() {
    document.querySelector(".home").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: "ease-out", fill: "both" });
    return 250;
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
    root.classList.remove("intro");

    var href = pending = a.href;
    var go = function (ms) { setTimeout(function () { window.location.href = href; }, ms); };

    if (!a.classList.contains("card")) return go(fadeOut());

    var dir = DIRS[Array.prototype.indexOf.call(cards, a)] || "up";
    try { sessionStorage.setItem(KEY, JSON.stringify({ href: href, dir: dir })); } catch (err) {}

    var entry = prepare(href);
    whenReady(entry, 120, function () {
      a.classList.add("pressed");
      build(entry, dir).forEach(function (x) { x.play(); });
      go(D);
    });
  });
})();
