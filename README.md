# ATLIB

Live at **[atlib.boo](https://atlib.boo)**.

A collection of small web projects I've built since 2019: games, tools, and generative art. Plain HTML/CSS/JS (mostly [p5.js](https://p5js.org)), no build step, hosted on GitHub Pages.

## Structure

```
index.html, home.css, home.js   homepage: animated intro, 3 section buttons, zoom-into-page transition
style.css                       shared styles for every other page
ref/                            thumbnails + icons used by the section grids
CNAME                           custom domain (atlib.boo)

games/      leaderboard.js = shared Google Sheets leaderboard (L key / trophy button), each game writes to its own "<game>in" sheet tab, backend in leaderboard-backend.gs
            w/ leaderboard: eatdots · snowman · 15numpuz · maze · klotski · imgpuz · penguglide · Whack-o-mole Thing · quadcopsim (3D drone trainer + cop chase + drones to buy, board per mode)
            no leaderboard: 18puz · chess · clicker · isolation · PONG · puddlejumper (learn to fly, has its own README)
tools/      clock · coinflip · coin flipper · counter · imgen · piano · qr · randimg
            splitsmart · tth (countdown) · tts · workout
arts/       claudecode01122026 (WebGL feedback kaleidoscope) · 10print · ai_tests · banana · bars
            Black Circle White Circle · box drawer · ccfinal · fractal · mosaic · tree
unlisted/   hidden extras, not linked from the main menu (bottom-left corner of homepage)
admin/      private password-protected page (encrypted vault)

piano/                          short-URL redirect (atlib.boo/piano)
realconsulting/                 joke page
```

Each project is a self-contained folder with its own `index.html`. The section pages (`games/`, `tools/`, `arts/`) are image grids, and each thumbnail comes from `ref/`.

## Adding a project

1. Make `<section>/<name>/index.html`.
2. Add a thumbnail to `ref/`.
3. Add a link in `<section>/index.html`:
   ```html
   <a href="<name>/index.html"><img src="../ref/<name>.png"></a>
   ```
4. Push to `master`. GitHub Pages deploys it.
