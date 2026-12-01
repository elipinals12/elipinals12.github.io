# ATLIB

# 👉 How to use it

## Easiest: just open **[atlib.boo](https://atlib.boo)** in any web browser. Done. Nothing to install.

## Run it on your own computer

1. Click the green **Code** button at the top of this page → **Download ZIP**.
2. Unzip it (double-click the downloaded file).
3. Open the unzipped folder in a terminal and type:
   ```
   python3 -m http.server
   ```
4. Open **http://localhost:8000** in your browser.

> Why not just double-click `index.html`? It opens, but some games/art can't load their images or sounds that way. Step 3 fixes that.

---

A collection of small web projects I've built since 2019: games, tools, and generative art. Plain HTML/CSS/JS (mostly [p5.js](https://p5js.org)), no build step, hosted on GitHub Pages.

## Structure

```
index.html, home.css, home.js   homepage: animated intro, 3 section buttons, zoom-into-page transition
style.css                       shared styles for every other page
ref/                            thumbnails + icons used by the section grids
CNAME                           custom domain (atlib.boo)

games/      eatdots · snowman · 15numpuz (online leaderboards via Google Sheets)
            18puz · clicker · imgpuz · isolation · klotski · maze · PONG · Whack-o-mole Thing
tools/      clock · coinflip · coin flipper · counter · imgen · piano · qr · randimg
            splitsmart · tth (countdown) · tts · workout
art/        claudecode01122026 (WebGL feedback kaleidoscope) · 10print · ai_tests · banana · bars
            Black Circle White Circle · box drawer · ccfinal · fractal · mosaic · tree
unlisted/   hidden extras, not linked from the main menu (bottom-left corner of homepage)
admin/      private password-protected page (encrypted vault)

piano/ workout/                 short-URL redirects/pages (atlib.boo/piano, atlib.boo/workout)
realconsulting/                 joke page
```

Each project is a self-contained folder with its own `index.html`. The section pages (`games/`, `tools/`, `art/`) are image grids, and each thumbnail comes from `ref/`.

## Adding a project

1. Make `<section>/<name>/index.html`.
2. Add a thumbnail to `ref/`.
3. Add a link in `<section>/index.html`:
   ```html
   <a href="<name>/index.html"><img src="../ref/<name>.png"></a>
   ```
4. Push to `master`. GitHub Pages deploys it.
