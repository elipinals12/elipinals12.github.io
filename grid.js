// masonry grid in reading order: HTML order = left-to-right, top-to-bottom.
// each tile goes into the currently shortest column. without JS, style.css's column layout still works.
(function () {
  var grid = document.querySelector(".images");
  if (!grid) return;
  var tiles = Array.prototype.slice.call(grid.children);
  var cols = 0;

  function colCount() {
    var w = window.innerWidth;
    return w <= 400 ? 1 : w <= 800 ? 2 : w <= 1000 ? 3 : 4;
  }

  function ratio(tile) {
    var img = tile.querySelector("img");
    return img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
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
      heights[k] += ratio(t) + 0.05; // + ~padding
    });
    grid.innerHTML = "";
    colEls.forEach(function (c) { grid.appendChild(c); });
    grid.classList.add("masonry");
  }

  layout(true);
  // re-pack once each image knows its real size
  tiles.forEach(function (t) {
    var img = t.querySelector("img");
    if (img && !img.complete) img.addEventListener("load", function () { layout(true); });
  });
  window.addEventListener("resize", function () { layout(false); });
})();
