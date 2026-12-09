// masonry grid in reading order: HTML order = left-to-right, top-to-bottom.
// each tile goes into the currently shortest column. without JS, style.css's column layout still works.
// image shapes are remembered (localStorage) so the first layout is already final: no re-pack jump as images load.
(function () {
  var grid = document.querySelector(".images");
  if (!grid) return;
  var tiles = Array.prototype.slice.call(grid.children);
  var cols = 0;
  var KEY = "atlib-ratios";
  var known = {};
  try { known = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}

  function colCount() {
    var w = window.innerWidth;
    return w <= 400 ? 1 : w <= 800 ? 2 : w <= 1000 ? 3 : 4;
  }

  function ratio(tile) {
    var img = tile.querySelector("img");
    if (!img) return 1;
    if (img.naturalWidth) return img.naturalHeight / img.naturalWidth;
    return known[img.getAttribute("src")] || 1;
  }

  function layout(force) {
    var n = colCount();
    if (n === cols && !force) return;
    cols = n;
    var heights = [], colEls = [];
    for (var i = 0; i < n; i++) {
      var c = document.createElement("div");
      c.className = "images-col";
      colEls.push(c);
      heights.push(0);
    }
    tiles.forEach(function (t) {
      var k = heights.indexOf(Math.min.apply(null, heights));
      colEls[k].appendChild(t);
      t._r = ratio(t);
      heights[k] += t._r + 0.05; // + ~padding
    });
    grid.innerHTML = "";
    colEls.forEach(function (c) { grid.appendChild(c); });
    grid.classList.add("masonry");
  }

  layout(true);
  // re-pack only if an image turns out a different shape than the layout assumed
  var pend = null;
  tiles.forEach(function (t) {
    var img = t.querySelector("img");
    if (!img || img.complete) return;
    img.addEventListener("load", function () {
      var r = img.naturalHeight / img.naturalWidth;
      known[img.getAttribute("src")] = r;
      if (Math.abs(r - t._r) > 0.01) {
        clearTimeout(pend);
        pend = setTimeout(function () { layout(true); }, 30);
      }
    });
  });
  window.addEventListener("load", function () {
    tiles.forEach(function (t) {
      var img = t.querySelector("img");
      if (img && img.naturalWidth) known[img.getAttribute("src")] = img.naturalHeight / img.naturalWidth;
    });
    try { localStorage.setItem(KEY, JSON.stringify(known)); } catch (e) {}
  });
  window.addEventListener("resize", function () { layout(false); });
})();
