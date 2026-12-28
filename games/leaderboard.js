// shared leaderboard for all the 1-player games
// backend: google sheet. each game writes rows to its own tab "<sheet>" as [name, ...values, timestamp]
// reads that same tab, ranks client-side, shows top 10 in a DOM overlay (works w/ p5, pixi, three, plain html)
//
// const lb = Leaderboard({
//   sheet: 'snowmanin',                 // tab name, also the id sent to the apps script
//   title: 'Snowman',
//   order: 'desc',                      // 'desc' = bigger is better, 'asc' = smaller is better (times)
//   rank: r => +r[1],                   // row -> number to sort by (default value 1)
//   cols: [{ label: 'time', value: r => Leaderboard.time(r[1]) }],  // shown columns (default: raw value 1)
//   filter: r => true,                  // optional, e.g. only this grid size
//   key: true,                         // false = no L key (page w/ several boards wires its own). title can be a function
//   onShow: () => {},                   // optional, e.g. pause the game
// });
// lb.submit(score, ...extra)  -> asks name, sends, shows board. resolves when closed
// lb.toggle() / lb.show() / lb.hide();  lb.busy = true while prompt or board open
// "L" key toggles the board, a trophy button does too (button:false to hide, buttonCss to move it)

(function () {
    const API_KEY = "AIzaSyDiEtTNaLP4xCi30j1xYQS5bNYBwlXwJbA";
    const SHEET_ID = "1SnjG8pGZHTnr_9wv0wJ9IR71MAfAwbNzm7ywd5CO6aM";
    const EXEC = "https://script.google.com/macros/s/AKfycbz9qCkxXs1JQz-hy2mFBxBmsMyNQDzGC8ufKpFSxB93NBaBTTs-uX26HCb0nQKGORNa/exec";
    const NAME_KEY = "atlibLeaderName";

    const css = `
    .lb-wrap{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;
      background:rgba(0,0,0,.55);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;
      padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));-webkit-text-size-adjust:100%}
    .lb-card{background:rgba(20,16,60,.96);border:2px solid #5b4dff;border-radius:14px;width:min(440px,100%);
      max-height:100%;overflow:auto;padding:18px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.5);text-align:center}
    .lb-card h2{margin:0 0 2px;font-size:24px;font-weight:700}
    .lb-sub{font-size:12px;opacity:.6;margin-bottom:12px;min-height:14px}
    .lb-card table{width:100%;border-collapse:collapse;font-size:16px;font-variant-numeric:tabular-nums}
    .lb-card th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;opacity:.6;font-weight:600;padding:0 6px 6px}
    .lb-card td{padding:6px;border-top:1px solid rgba(255,255,255,.08);white-space:nowrap}
    .lb-card td.n{max-width:160px;overflow:hidden;text-overflow:ellipsis;text-align:left}
    .lb-card th.n{text-align:left}
    .lb-card td.r{opacity:.6;width:1%}
    .lb-card tr.me td{background:rgba(255,200,0,.18);color:#ffd84a}
    .lb-card input{font:inherit;font-size:18px;width:100%;padding:10px 12px;border-radius:8px;border:1px solid #777;
      background:#fff;color:#000;margin:6px 0 10px;text-align:center}
    .lb-row{display:flex;gap:8px;justify-content:center;margin-top:12px}
    .lb-card button{font:inherit;font-size:16px;padding:9px 18px;border-radius:8px;border:1px solid #666;
      background:#333;color:#fff;cursor:pointer}
    .lb-card button.go{background:#4a3bff;border-color:#6f63ff}
    .lb-card button:hover{filter:brightness(1.2)}
    .lb-score{font-size:30px;font-weight:700;margin:4px 0 8px;font-variant-numeric:tabular-nums}
    .lb-btn{position:fixed;right:12px;bottom:12px;z-index:2147482000;width:44px;height:44px;border-radius:50%;
      border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.45);font-size:22px;line-height:1;cursor:pointer;
      display:flex;align-items:center;justify-content:center;padding:0;-webkit-tap-highlight-color:transparent}
    .lb-btn:hover{background:rgba(0,0,0,.7)}`;

    function addCss() {
        if (document.getElementById("lb-css")) return;
        const s = document.createElement("style");
        s.id = "lb-css";
        s.textContent = css;
        document.head.appendChild(s);
    }

    function el(tag, cls, txt) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (txt != null) e.textContent = txt;
        return e;
    }

    function cleanName(n) {
        n = String(n || "").replace(/[&?#\n\r\t]/g, "").replace(/^[=+\-@]+/, "").trim().slice(0, 20);
        return n || "anonymous";
    }

    function Leaderboard(cfg) {
        cfg = Object.assign({
            title: "Leaderboard",
            order: "desc",
            rank: r => +r[1],
            cols: [{ label: "score", value: r => r[1] }],
            filter: () => true,
            button: true,
            key: true,
            buttonCss: "",
        }, cfg);

        let rows = [];          // raw rows from the sheet
        let pending = [];       // rows we sent that the sheet may not show yet
        let lastFetch = 0, fetching = null;
        let wrap = null, refreshTimer = null, onClose = null;
        let meRow = null;

        const title = () => typeof cfg.title === "function" ? cfg.title() : cfg.title;
        const lb = { busy: false, isOpen: false };

        function load(force) {
            if (fetching) return fetching;
            if (!force && Date.now() - lastFetch < 5000) return Promise.resolve();
            const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(cfg.sheet)}!A2:Z?key=${API_KEY}&valueRenderOption=UNFORMATTED_VALUE`;
            fetching = fetch(url).then(r => r.json()).then(d => {
                rows = (d.values || []);
                lastFetch = Date.now();
                // drop pending rows once the sheet has them (or they're old)
                pending = pending.filter(p => {
                    const m = rows.find(r => String(r[0]) === p[0] && Math.abs(cfg.rank(r) - cfg.rank(p)) < 1e-6);
                    if (m && meRow === p) meRow = m;
                    return !m && Date.now() - p.t < 30000;
                });
            }).catch(() => { }).finally(() => { fetching = null; });
            return fetching;
        }

        function top() {
            const all = rows.concat(pending).filter(r => r && r[0] !== "" && r[0] != null && isFinite(cfg.rank(r)) && cfg.filter(r));
            all.sort((a, b) => cfg.order === "asc" ? cfg.rank(a) - cfg.rank(b) : cfg.rank(b) - cfg.rank(a));
            return all.slice(0, 10);
        }

        function open(card) {
            close(true);
            addCss();
            wrap = el("div", "lb-wrap");
            wrap.appendChild(card);
            // keep game key handlers (p5, etc) from seeing anything typed in here
            // (key/mouse UPs still pass so games don't think a key/button is stuck down)
            ["keydown", "keypress"].forEach(t => wrap.addEventListener(t, e => {
                e.stopPropagation();
                if (t !== "keydown" || e.repeat) return;
                const typing = e.target && e.target.tagName === "INPUT";
                if (e.key === "Escape" || (lb.isOpen && !typing && (e.key === "l" || e.key === "L"))) close();
            }));
            ["mousedown", "click", "touchstart", "pointerdown", "wheel"]
                .forEach(t => wrap.addEventListener(t, e => e.stopPropagation(), { passive: true }));
            wrap.addEventListener("click", e => { if (e.target === wrap) close(); });
            document.body.appendChild(wrap);
            lb.busy = true;
            if (cfg.onShow) cfg.onShow();
        }

        function close(silent) {
            clearInterval(refreshTimer);
            if (wrap) wrap.remove();
            wrap = null;
            lb.isOpen = false;
            lb.busy = false;
            if (!silent && onClose) { const f = onClose; onClose = null; f(); }
        }

        function renderBoard(card) {
            const tb = card.querySelector("tbody");
            tb.innerHTML = "";
            const t = top();
            const sub = card.querySelector(".lb-sub");
            sub.textContent = fetching && !lastFetch ? "loading\u2026" : (t.length ? "live results" : "no scores yet");
            t.forEach((r, i) => {
                const tr = el("tr", r === meRow ? "me" : "");
                tr.appendChild(el("td", "r", (i + 1) + "."));
                tr.appendChild(el("td", "n", String(r[0])));
                cfg.cols.forEach(c => tr.appendChild(el("td", "", String(c.value(r)))));
                tb.appendChild(tr);
            });
        }

        lb.show = function () {
            const card = el("div", "lb-card");
            card.appendChild(el("h2", "", "\ud83c\udfc6 " + title()));
            card.appendChild(el("div", "lb-sub", "loading\u2026"));
            const table = el("table");
            const hr = el("tr");
            hr.appendChild(el("th", "", ""));
            hr.appendChild(el("th", "n", "name"));
            cfg.cols.forEach(c => hr.appendChild(el("th", "", c.label)));
            const th = el("thead"); th.appendChild(hr);
            table.appendChild(th);
            table.appendChild(el("tbody"));
            card.appendChild(table);
            const row = el("div", "lb-row");
            const x = el("button", "go", "close");
            x.onclick = () => close();
            row.appendChild(x);
            card.appendChild(row);
            open(card);
            lb.isOpen = true;
            renderBoard(card);
            load(true).then(() => wrap && renderBoard(card));
            refreshTimer = setInterval(() => load(true).then(() => wrap && renderBoard(card)), 8000);
            setTimeout(() => x.focus(), 0);
        };

        lb.hide = () => close();
        lb.toggle = () => (lb.isOpen ? lb.hide() : lb.show());

        // ask for a name, send the score, then show the board
        lb.submit = function (...values) {
            return new Promise(res => {
                const card = el("div", "lb-card");
                card.appendChild(el("h2", "", title()));
                const fake = [null].concat(values);
                card.appendChild(el("div", "lb-score", cfg.cols.map(c => c.value(fake)).join("  \u00b7  ")));
                card.appendChild(el("div", "lb-sub", "name for the leaderboard?"));
                const inp = el("input");
                inp.maxLength = 20;
                inp.placeholder = "anonymous";
                inp.autocomplete = "off";
                inp.value = localStorage.getItem(NAME_KEY) || "";
                card.appendChild(inp);
                const row = el("div", "lb-row");
                const skip = el("button", "", "skip");
                const go = el("button", "go", "submit");
                row.appendChild(skip); row.appendChild(go);
                card.appendChild(row);

                const send = () => {
                    const name = cleanName(inp.value);
                    if (inp.value.trim()) localStorage.setItem(NAME_KEY, name);
                    const r = [name].concat(values);
                    r.t = Date.now();
                    pending.push(r);
                    meRow = r;
                    const url = EXEC + "?" + [cfg.sheet, name].concat(values).map(v => encodeURI(String(v))).join("&");
                    fetch(url, { mode: "no-cors" }).catch(() => { });
                    onClose = res;
                    lb.show();
                };
                go.onclick = send;
                skip.onclick = () => { onClose = res; close(); };
                inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); send(); } });
                open(card);
                onClose = res;
                setTimeout(() => { inp.focus(); inp.select(); }, 0);
                load();
            });
        };

        // L key + trophy button
        if (cfg.key) document.addEventListener("keydown", e => {
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target;
            if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
            if (e.key === "l" || e.key === "L") { if (!wrap || lb.isOpen) lb.toggle(); }
        });
        if (cfg.button) {
            const addBtn = () => {
                addCss();
                const b = el("button", "lb-btn", "\ud83c\udfc6");
                b.title = "leaderboard (L)";
                b.setAttribute("aria-label", "leaderboard");
                if (cfg.buttonCss) b.style.cssText = cfg.buttonCss;
                ["mousedown", "mouseup", "touchstart", "touchend", "pointerdown", "pointerup"]
                    .forEach(t => b.addEventListener(t, e => e.stopPropagation(), { passive: true }));
                b.addEventListener("click", e => { e.stopPropagation(); lb.toggle(); b.blur(); });
                document.body.appendChild(b);
            };
            if (document.body) addBtn(); else document.addEventListener("DOMContentLoaded", addBtn);
        }

        load(true);
        return lb;
    }

    // helpers for cols
    Leaderboard.time = function (sec, dp = 2) {
        sec = +sec;
        if (!isFinite(sec)) return "";
        const m = Math.floor(sec / 60);
        const s = (sec - m * 60).toFixed(dp);
        return m + ":" + s.padStart(dp ? dp + 3 : 2, "0");
    };

    window.Leaderboard = Leaderboard;
})();
