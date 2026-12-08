// imgpuz: image sliding puzzle. Plain canvas + DOM layout (CSS handles sizing).
(() => {
  const IMAGES = ["realtree.jpg", "mc.png", "aiwinner.jpg", "adam.jpg", "randomawesome.jpg"].map(n => "ref/" + n);
  const MAX_SRC = 2048; // square crop is downscaled to at most this for fast drawing

  const $ = id => document.getElementById(id);
  const canvas = $("board"), ctx = canvas.getContext("2d");
  const wrap = $("boardWrap"), timerEl = $("timer"), solvedEl = $("solved"), gridInput = $("gridInput");
  const fileInput = $("file");

  let src = null;        // square offscreen canvas of current image
  let srcUrl = null;     // url of current image (for gallery highlight)
  let customUrl = null;  // object url of uploaded image
  let N = 4, pos = [], blank = 0;
  let solved = false, running = false, t0 = 0, elapsed = 0;
  const failed = new Set();

  // sheet row: name, seconds, grid size. board shows the current grid size only
  const lb = Leaderboard({
    sheet: "imgpuzin", title: "Image Puzzle", order: "asc",
    filter: r => +r[2] === N,
    cols: [{ label: "size", value: r => r[2] + "\u00d7" + r[2] }, { label: "time", value: r => Leaderboard.time(r[1]) }],
  });

  // ---------- images ----------
  function loadImg(url) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = url;
    });
  }

  function squareCrop(im) {
    const w = im.naturalWidth, h = im.naturalHeight, cs = Math.min(w, h);
    const s = Math.min(cs, MAX_SRC);
    const c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im, (w - cs) / 2, (h - cs) / 2, cs, cs, 0, 0, s, s);
    return c;
  }

  async function pick(url) {
    try {
      const im = await loadImg(url);
      src = squareCrop(im);
      srcUrl = url;
    } catch {
      alert("error loading the image. please try a different format (jpg, png, gif, webp).");
      return;
    }
    $("splash").hidden = true;
    $("game").hidden = false;
    renderGalleries();
    layout();
    newPuzzle();
  }

  // ---------- gallery ----------
  function thumb(url, tag) {
    const b = document.createElement("button");
    b.className = "thumb" + (url === srcUrl ? " sel" : "");
    b.title = tag || url.split("/").pop();
    const im = document.createElement("img");
    im.src = url;
    im.alt = b.title;
    im.loading = "lazy";
    im.onerror = () => { failed.add(url); b.remove(); };
    b.appendChild(im);
    if (tag) {
      const t = document.createElement("span");
      t.className = "tag";
      t.textContent = tag;
      b.appendChild(t);
    }
    b.addEventListener("click", () => { if (url !== srcUrl) pick(url); else newPuzzle(); });
    return b;
  }

  function renderGalleries() {
    for (const el of [$("splashThumbs"), $("gameThumbs")]) {
      el.replaceChildren();
      for (const u of IMAGES) if (!failed.has(u)) el.appendChild(thumb(u));
      if (customUrl) el.appendChild(thumb(customUrl, "custom"));
    }
  }

  // ---------- puzzle state ----------
  function newPuzzle() {
    const M = N * N - 1; // tile ids 0..M-1, M = blank
    const a = Array.from({ length: M }, (_, i) => i);
    do {
      for (let i = M - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [a[i], a[j]] = [a[j], a[i]];
      }
      // blank stays bottom-right -> solvable iff permutation is even
      if (permParity(a)) [a[0], a[1]] = [a[1], a[0]];
    } while (a.every((v, i) => v === i));
    pos = [...a, M];
    blank = M;
    solved = running = false;
    elapsed = 0;
    updateStatus();
    draw();
  }

  function permParity(a) {
    const seen = new Uint8Array(a.length);
    let cycles = 0;
    for (let i = 0; i < a.length; i++) {
      if (seen[i]) continue;
      cycles++;
      for (let j = i; !seen[j]; j = a[j]) seen[j] = 1;
    }
    return (a.length - cycles) & 1;
  }

  // slide tile(s) at cell c toward the blank if they share a row/col
  function tap(c) {
    if (solved || c === blank || c < 0 || c >= N * N) return;
    const r = (c / N) | 0, q = c % N, br = (blank / N) | 0, bq = blank % N;
    let step;
    if (r === br) step = q > bq ? 1 : -1;
    else if (q === bq) step = r > br ? N : -N;
    else return;
    if (!running) { running = true; t0 = performance.now(); tick(); }
    const M = N * N - 1;
    while (blank !== c) {
      const next = blank + step;
      pos[blank] = pos[next];
      blank = next;
    }
    pos[blank] = M;
    if (pos.every((v, i) => v === i)) {
      solved = true;
      running = false;
      elapsed = performance.now() - t0;
      setTimeout(() => lb.submit(Math.floor(elapsed) / 1000, N), 600);
    }
    updateStatus();
    draw();
  }

  // ---------- timer / status ----------
  function fmt(ms) {
    const m = Math.floor(ms / 60000), s = ((ms % 60000) / 1000).toFixed(2);
    return `${m}:${s.padStart(5, "0")}`;
  }
  function tick() {
    if (!running) return;
    timerEl.textContent = fmt(performance.now() - t0);
    requestAnimationFrame(tick);
  }
  function updateStatus() {
    timerEl.textContent = fmt(running ? performance.now() - t0 : elapsed);
    timerEl.className = solved ? "done" : running ? "running" : "";
    solvedEl.hidden = !solved;
    gridInput.value = N;
  }

  // ---------- drawing ----------
  function layout() {
    if ($("game").hidden) return;
    const dpr = window.devicePixelRatio || 1;
    const s = Math.max(60, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)) - 6); // minus border
    canvas.style.width = canvas.style.height = s + "px";
    const px = Math.round(s * dpr);
    if (canvas.width !== px) { canvas.width = canvas.height = px; }
    draw();
  }

  function draw() {
    if (!src || !pos.length) return;
    const W = canvas.width, S = src.width, M = N * N - 1;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, W);
    if (solved) { ctx.drawImage(src, 0, 0, S, S, 0, 0, W, W); return; }
    const e = k => Math.round(k * W / N), se = k => k * S / N;
    for (let c = 0; c < pos.length; c++) {
      const t = pos[c];
      if (t === M) continue;
      const r = (c / N) | 0, q = c % N, tr = (t / N) | 0, tq = t % N;
      const x = e(q), y = e(r);
      ctx.drawImage(src, se(tq), se(tr), S / N, S / N, x, y, e(q + 1) - x, e(r + 1) - y);
    }
    // thin seams between tiles when they're big enough to read
    const dpr = window.devicePixelRatio || 1;
    if (W / N >= 20 * dpr) {
      ctx.fillStyle = "rgba(0,0,0,.55)";
      const lw = Math.max(1, Math.round(dpr));
      for (let k = 1; k < N; k++) {
        const p = e(k) - (lw >> 1);
        ctx.fillRect(p, 0, lw, W);
        ctx.fillRect(0, p, W, lw);
      }
    }
  }

  // ---------- input ----------
  canvas.addEventListener("pointerdown", ev => {
    ev.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const w = canvas.clientWidth;
    const x = ev.clientX - rect.left - canvas.clientLeft, y = ev.clientY - rect.top - canvas.clientTop;
    if (x < 0 || y < 0 || x >= w || y >= w) return;
    tap(Math.floor(y / w * N) * N + Math.floor(x / w * N));
  });

  document.addEventListener("keydown", ev => {
    if ($("game").hidden || lb.busy || ev.target === gridInput || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const r = (blank / N) | 0, q = blank % N;
    const k = ev.key.toLowerCase();
    let c = -1;
    if ((k === "arrowup" || k === "w") && r < N - 1) c = blank + N;
    else if ((k === "arrowdown" || k === "s") && r > 0) c = blank - N;
    else if ((k === "arrowleft" || k === "a") && q < N - 1) c = blank + 1;
    else if ((k === "arrowright" || k === "d") && q > 0) c = blank - 1;
    else if (k === "r") { newPuzzle(); return; }
    else if (!k.startsWith("arrow")) return;
    ev.preventDefault();
    if (c >= 0) tap(c);
  });

  function setGrid(v) {
    v = Math.max(2, Math.min(100, Math.round(v) || N));
    if (v !== N) { N = v; newPuzzle(); }
    gridInput.value = N;
  }
  gridInput.addEventListener("change", () => setGrid(parseInt(gridInput.value, 10)));
  gridInput.addEventListener("keydown", ev => { if (ev.key === "Enter") gridInput.blur(); });
  $("minus").addEventListener("click", () => setGrid(N - 1));
  $("plus").addEventListener("click", () => setGrid(N + 1));
  $("shuffle").addEventListener("click", newPuzzle);

  document.querySelectorAll(".upload").forEach(b => b.addEventListener("click", () => fileInput.click()));
  fileInput.addEventListener("change", () => {
    const f = fileInput.files[0];
    fileInput.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) { alert("please upload an image file (jpg, png, gif, webp)."); return; }
    if (customUrl) URL.revokeObjectURL(customUrl);
    customUrl = URL.createObjectURL(f);
    pick(customUrl);
  });

  if ("ResizeObserver" in window) new ResizeObserver(layout).observe(wrap);
  window.addEventListener("resize", layout);
  // dpr changes (zoom / moving between monitors)
  (function watchDpr() {
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    if (mq.addEventListener) mq.addEventListener("change", () => { layout(); watchDpr(); }, { once: true });
  })();

  renderGalleries();
})();
