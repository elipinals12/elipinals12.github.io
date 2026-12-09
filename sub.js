// gallery title: arrives as a full-screen title and shrinks to the top (grid rises in);
// leaving back toward home it does the reverse (grid folds away, title grows to full screen) before the cube turns.
// "#cubeface" = we're the cube's side face on home: just hold the full-screen title.
// runs right after the title is parsed, so the first paint is already correct.
(function () {
  var root = document.documentElement;
  var link = document.querySelector(".mainlinks");
  if (!link || !root.animate) return;
  var rest = [];
  function others() {
    if (!rest.length) rest = Array.prototype.slice.call(document.querySelectorAll(".images, .back-btn"));
    return rest;
  }

  // transform that puts the title big + centered (measured from its resting spot)
  function big() {
    var prev = link.style.transform;
    link.style.transform = "none";
    var r = link.getBoundingClientRect();
    link.style.transform = prev;
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.max(1, Math.min((vw * 0.9) / r.width, (vh * 0.6) / r.height));
    var dx = vw / 2 - (r.left + r.width / 2);
    var dy = vh / 2 - (r.top + r.height / 2);
    return "translate(" + dx + "px," + dy + "px) scale(" + s + ")";
  }

  if (root.classList.contains("sub-face")) {
    link.style.transform = big();
    window.addEventListener("resize", function () { link.style.transform = big(); });
    return;
  }

  var ease = "cubic-bezier(0.65, 0, 0.25, 1)";
  if (root.classList.contains("sub-intro")) {
    link.style.transform = big(); // first paint = full-screen title (matches the cube face we came from)
    var play = function () {
      link.style.transform = "";
      link.animate([{ transform: big() }, { transform: "none" }], { duration: 520, delay: 110, easing: ease, fill: "backwards" });
      root.classList.remove("sub-intro");
      others().forEach(function (el, i) {
        el.animate([{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }],
          { duration: 420, delay: 360 + i * 60, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
      });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { requestAnimationFrame(play); });
    else requestAnimationFrame(play);
  }

  // leaving toward home: fold the grid away, grow the title to full screen, then go
  var leaving = false;
  function wrapUp(then) {
    if (leaving) return;
    leaving = true;
    window.scrollTo(0, 0);
    others().forEach(function (el) {
      el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(36px)" }],
        { duration: 220, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
    });
    link.animate([{ transform: "none" }, { transform: big() }], { duration: 380, delay: 60, easing: ease, fill: "forwards" });
    setTimeout(then, 450);
  }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  link.addEventListener("click", function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var href = link.href;
    wrapUp(function () { window.location.href = href; });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".back-btn");
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    wrapUp(function () { history.back(); });
  }, true);
  // back via bfcache after wrapping up → undo it
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted || !leaving) return;
    leaving = false;
    [link].concat(others()).forEach(function (el) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
    });
  });
})();
