// COOL MAZE - NOT MY DESIGN AT ALL, JUST ADDING (hecka) FEATURES

var ver, hor;
var tcols, trows;
var wid = 40;
var grid = [];
var current;
var stack = [];
var mx = [];
var my = [];
var x, y;
var mecells = [];

// Timer variables
var timerStart = 0;
var timerElapsed = 0;
var timerRunning = false;
var mazeGenerated = false;
var solved = false;
var timerStarted = false;
var lead = true;

var timerEl, statusEl, wrapEl, cnv;
var lastShown = "";

const lb = Leaderboard({
    sheet: "mazein", title: "Maze", order: "asc",
    cols: [{ label: "time", value: r => Leaderboard.time(r[1], 3) }],
});

const MSG_START = "Go! Drag from green start (top left) to green exit (bottom right), don't touch walls \u00b7 L: leaderboard";

function setup() {
    timerEl = document.getElementById('timer');
    statusEl = document.getElementById('status');
    wrapEl = document.getElementById('wrap');

    pixelDensity(1);
    // canvas stays 600x600 inside, css scales it to fit (p5 maps mouse/touch coords back)
    cnv = createCanvas(600, 600);
    cnv.parent(wrapEl);
    fitCanvas();

    tcols = floor(width / wid);
    trows = floor(height / wid);

    for (j = 0; j < trows; j++) {
        for (i = 0; i < tcols; i++) {
            var cell = new Cell(i, j);
            append(grid, cell);
        }
    }

    current = grid[0];
    background(35, 5, 255);

    document.getElementById('restartBtn').onclick = function () { resetMarker(); this.blur(); };
    document.getElementById('newBtn').onclick = function () { location.reload(); };
}

function fitCanvas() {
    var s = Math.max(100, Math.min(wrapEl.clientWidth, wrapEl.clientHeight, 600));
    cnv.elt.style.width = s + 'px';
    cnv.elt.style.height = s + 'px';
}

function windowResized() {
    fitCanvas();
}

function formatTime(ms) {
    ms = Math.max(0, Math.floor(ms));
    var mins = Math.floor(ms / 60000);
    var secs = Math.floor((ms % 60000) / 1000);
    var millis = ms % 1000;
    return String(mins).padStart(2, '0') + ':' +
        String(secs).padStart(2, '0') + '.' +
        String(millis).padStart(3, '0');
}

function updateTimer() {
    if (timerRunning) {
        timerElapsed = performance.now() - timerStart;
    }
    var t = formatTime(timerElapsed);
    if (t !== lastShown) {
        timerEl.textContent = t;
        lastShown = t;
    }
}

function setStatus(s) {
    if (statusEl.textContent !== s) statusEl.textContent = s;
}

function isOnStartGreen() {
    // Start line: top-left green line from (0,0) to (wid,0)
    return mouseY >= 0 && mouseY <= 10 && mouseX >= 0 && mouseX <= wid;
}

function isOnEndGreen() {
    // End line: bottom-right green line from (width-wid, height) to (width, height)
    return mouseY >= height - 10 && mouseX >= width - wid && mouseX <= width;
}

function draw() {
    strokeCap(SQUARE);
    strokeWeight(1);

    wikiSteps();

    // Clear with R key
    if (keyIsPressed && (key == 'r' || key == 'R') && !lb.busy) {
        resetMarker();
    }

    // Entrance and exit (green)
    stroke(0, 255, 0);
    strokeWeight(5);
    line(0, 0, wid, 0);
    line(width - wid, height, width, height);

    // Big walls (black)
    stroke(0);
    strokeWeight(15);
    line(wid, 0, width, 0);
    line(width, 0, width, height);
    line(width - wid, height, 0, height);
    line(0, 0, 0, height);

    // Timer and game logic (only after maze is generated)
    if (mazeGenerated && !solved && !lb.busy) {
        // Check for start
        if (!timerStarted && isOnStartGreen()) {
            timerStarted = true;
            timerRunning = true;
            timerStart = performance.now();
            timerElapsed = 0;
            timerEl.classList.remove('idle');
            setStatus('Go! Reach the green exit (bottom right)!');
        }

        // Check for finish
        if (timerStarted && isOnEndGreen()) {
            solved = true;
            timerRunning = false;
            timerElapsed = performance.now() - timerStart;
            timerEl.classList.add('flash');
            setStatus('\ud83c\udf89 SOLVED! R to restart');
            if (lead) {
                lead = false;
                lb.submit(Math.floor(timerElapsed) / 1000);
            }
        }

        // Check for wall hit (black pixels)
        if (timerStarted && !solved) {
            let colAr = get(mouseX, mouseY);
            if (colAr[1] < 30 && colAr[2] < 215) {
                resetMarker();
            }
        }
    }

    // Draw path (only after timer started)
    if (timerStarted && !solved) {
        append(mx, mouseX);
        append(my, mouseY);
    }

    noStroke();
    fill(255, 0, 0);
    for (var k = 0; k < mx.length; k++) {
        ellipse(mx[k], my[k], 6, 6);
    }

    updateTimer();
}

function resetMarker() {
    mx = [];
    my = [];
    solved = false;
    lead = true;
    timerRunning = false;
    timerStarted = false;
    timerElapsed = 0;
    timerEl.classList.remove('flash');
    timerEl.classList.add('idle');
    setStatus(mazeGenerated ? MSG_START : 'wait for the maze to build, then guide your cursor from green start to green exit');
}

// called by maker.js when the maze finishes generating
function onMazeReady() {
    setStatus(MSG_START);
}
