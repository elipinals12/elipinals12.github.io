// ATLIB EATDOTS
// a beautiful (from the user side) app
// with pretty messy insides

// todo fix input box disappearing sometimes - I think its solved

var startminsize = 2;
var startmaxsize = 100;
var density = 6;
var playersize = 20;
var fastspeed = 4;
var slowspeed = 1;
var brokevalue = 2.5;


var farout = 400;
var out = 100;
var minsize = startminsize;
var maxsize = startmaxsize;
var prox, touching;
var paused = false;
var lost = false;
var lostsound, munchsound, maxsound;
var mute = false;
var dotcount;
var frozedensity;
var densitydivider;
var dots = [];
var began = false;
var score = 0;
var blinker = 0;
var cheat = false;
var colorcheat = false;

let theyCheated;
var lead = true;
// sheet row: name, score, level -> ranked by score x level
const lb = Leaderboard({
    sheet: "eatdotsin", title: "Eat Dots",
    buttonCss: "top:12px;bottom:auto",
    rank: r => r[1] * r[2],
    cols: [{ label: "full score", value: r => r[1] + "\u00d7" + r[2] + "=" + r[1] * r[2] }],
});

var cnv, cnvx, cnvy;

// one-shot sfx via raw web audio: overlaps cleanly, works in firefox
var sfxCtx, sfxBuf = {}, sfxVol = { munch: .4, lost: .3 };
function sfxInit() {
    try { var pc = getAudioContext(); if (pc.state != "running") pc.resume(); } catch (e) {}
    if (sfxCtx) { if (sfxCtx.state != "running") sfxCtx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    sfxCtx = new AC();
    ["munch", "lost"].forEach(function (n) {
        fetch(n + ".mp3").then(function (r) { return r.arrayBuffer(); })
            .then(function (a) { return new Promise(function (ok, no) { sfxCtx.decodeAudioData(a, ok, no); }); })
            .then(function (b) { sfxBuf[n] = b; }).catch(function () {});
    });
}
function sfx(n) {
    if (mute || !sfxCtx || !sfxBuf[n]) return;
    if (sfxCtx.state != "running") sfxCtx.resume();
    var src = sfxCtx.createBufferSource(), g = sfxCtx.createGain();
    g.gain.value = sfxVol[n];
    src.buffer = sfxBuf[n];
    src.connect(g); g.connect(sfxCtx.destination);
    src.start();
}
["keydown", "mousedown", "touchstart"].forEach(function (e) { window.addEventListener(e, sfxInit, true); });

function setup() {
    // windowResized(); THIS IS CHEATING BRUV BSMAN
    setDopeCanvas();

    noStroke();
    //frameRate(1);

    lostsound = loadSound("lost.mp3");
    munchsound = loadSound("munch.mp3");
    maxsound = loadSound("max.mp3");

    maxsound.setVolume(.4);
    munchsound.setVolume(.4);
    lostsound.setVolume(.3);

    densitydivider = map(density, 1, 10, 120, 5);
    // print(width);
    dotcount = floor(width / densitydivider);
    // print(dotcount);
    for (let i = 0; i < dotcount; i++) {
        newDot();
    }

    noCursor();
}

function draw() {

    background(8, 0, 28);
    densitydivider = map(density, 1, 10, 100, 8);
    dotcount = floor(width / densitydivider);

    minsize = startminsize + score;
    maxsize = startmaxsize + score;

    // show the leaderboard with tab key
    // if (keyIsDown(9)) {
    //     showLeaderboard();
    // }

    if (began) {
        if (lost) {
            maxsound.stop();

            fill(255, 0, 0);
            textSize(180);
            textAlign(CENTER, CENTER);
            text("GAME OVER", width / 2, (height / 2) - 100);

            for (let i = 0; i < dots.length; i++) {
                dots[i].show();
                dots[i].move();
            }

            fill(245, 173, 5);
            textSize(40);
            text("Level: " + frozedensity, width / 2, (height / 2) + 190);
            fill(255);
            textSize(150);
            text("Score: " + score, width / 2, (height / 2) + 100);
            textSize(50);
            text("Space to Restart", width / 2, (height / 2));
            fill(245, 173, 5);
            textSize(50);
            textAlign(RIGHT, CENTER);
            text("Up/Down to change level: " + density, width - 15, height - 35);

            // ask for name
            if (lead) {
                lead = false;
                if (!theyCheated) lb.submit(score, frozedensity);
            }
        } else {
            if (paused) {
                for (let i = 0; i < dots.length; i++) {
                    dots[i].show();
                }
                fill(255);
                textSize(100);
                textAlign(CENTER, CENTER);
                text("Click To Resume", width / 2, height / 2);
                fill(255);
                textSize(100);
                textAlign(LEFT, TOP);
                text(score, 35, 35);

                fill(245, 173, 5);
                textSize(50);
                textAlign(RIGHT, CENTER);
                text("Level: " + density, width - 15, height - 35);
            } else {
                for (let i = 0; i < dots.length; i++) {
                    prox = dist(mouseX, mouseY, dots[i].x, dots[i].y);
                    touching = (dots[i].size / 2) + ((score + playersize) / 2);
                    if (prox <= touching) {
                        if ((dots[i].size > score + playersize) && !cheat) {
                            if (!lost) sfx('lost');
                            lost = true;
                        } else if (dots[i].size < score + playersize) {
                            score++;
                            sfx('munch');
                            dots.splice(i, 1);
                            newDot();
                        } else if (dots[i].size == score + playersize) {
                            print("A RARE SAME-SIZE DOT!!");
                        }

                    }

                    if (dots[i].x < -farout || dots[i].x > width + farout || dots[i].y < -farout || dots[i].y > height + farout) {
                        dots.splice(i, 1);
                        newDot();
                    }

                    dots[i].move();
                    dots[i].show();
                }

                fill(255);
                textSize(100);
                textAlign(LEFT, TOP);
                text(score, 35, 35);

                fill(245, 173, 5);
                textSize(50);
                textAlign(RIGHT, CENTER);
                text(density, width - 15, height - 35);
            }
        }

    } else {
        fill(255);
        textSize(100);
        textAlign(CENTER, CENTER);
        text("Eat to grow", width / 2, (height / 2) - height / 12);
        text("Space to start", width / 2, (height / 2) + height / 12);
        textSize(min(28, width / 30));
        fill(200);
        text("move the mouse to eat smaller dots, don't touch bigger ones \u00b7 L: leaderboard", width / 2, (height / 2) + height / 4);
        //textSize(150);
        // pause is cheating!
        // text("Click to pause", width / 2, (height / 2));

        fill(245, 173, 5);
        textSize(50);
        textAlign(RIGHT, CENTER);
        text("Up/Down to change level: " + density, width - 15, height - 35);
    }
    if (minsize / height > brokevalue) {
        lost = true;
        if (blinker < 10) {
            stroke(1);
            strokeWeight(2);
            fill(255, 255, 0);
            textSize(200);
            textAlign(CENTER, CENTER);
            text("You broke it!", (width / 2), (height / 2))
            noStroke();
            blinker++;
        } else if (blinker < 20) {
            blinker++;
        } else if (blinker >= 20) {
            blinker = 0;
        }
    }

    if (cheat) {
        fill(31, 102, 255);
        textSize(50);
        textAlign(RIGHT, TOP);
        text("Immortal Mode", width - 35, 30);
        theyCheated = true;
    }
    if (colorcheat) {
        fill(69, 230, 74);
        textSize(50);
        textAlign(RIGHT, TOP);
        text("Christmas Mode", width - 35, 80);
        theyCheated = true;
    }

    if (lost) {
        // fill(0);
        // stroke(255);
        // strokeWeight(2);
        // triangle(mouseX, mouseY, mouseX - 5, mouseY + 10, mouseX + 5, mouseY + 10);
        // noStroke();
        cursor(ARROW);
    }

    // player
    fill(255);
    stroke(0);
    strokeWeight(1);
    if (!paused && !lb.busy) circle(mouseX, mouseY, score + playersize);
    strokeWeight(2);

    // was gonna be for the 3d coin
    // push();
    // rotateX(frameCount * 0.01);
    // rotateZ(frameCount * 0.01);
    // cylinder(20, 50);
    // pop();
}

class Dot {
    constructor(x, y, xspeed, yspeed) {
        this.x = x;
        this.y = y;
        this.size = random(minsize, maxsize);
        this.bonus = random(99) == 0;

        if (!colorcheat) {
            this.r = random(50, 255);
            this.g = random(50, 255);
            this.b = random(50, 255);
        }
        this.xspeed = xspeed;
        this.yspeed = yspeed;
    }
    move() {
        this.x += this.xspeed;
        this.y += this.yspeed;
    }
    show() {
        if (colorcheat) {
            if (this.size > score + playersize) {
                this.r = 255;
                this.g = 0;
                this.b = 0;
            } else {
                this.r = 0;
                this.g = 255;
                this.b = 0;
            }
        }

        fill(this.r, this.g, this.b);
        if (this.bonus) fill(8, 0, 28);
        stroke(0);
        strokeWeight(2);
        noStroke();
        circle(this.x, this.y, this.size);
    }
}

function newDot() {
    let wallnum = random(0, 4);
    if (wallnum <= 1) {
        // top
        x = random(-farout, width + farout);
        y = random(-farout, -out);
        xspeed = random(-fastspeed, fastspeed);
        yspeed = random(slowspeed, fastspeed);
    } else if (wallnum <= 2) {
        // right
        x = random(width + out, width + farout);
        y = random(-farout, height + farout);
        xspeed = random(-slowspeed, -fastspeed);
        yspeed = random(-fastspeed, fastspeed);
    } else if (wallnum <= 3) {
        // bottom
        x = random(-farout, width + farout);
        y = random(height + out, height + farout);
        xspeed = random(-fastspeed, fastspeed);
        yspeed = random(-slowspeed, -fastspeed);
    } else if (wallnum <= 4) {
        // left
        x = random(-farout, -out);
        y = random(-farout, height + farout);
        xspeed = random(slowspeed, fastspeed);
        yspeed = random(-fastspeed, fastspeed);
    }

    var d = new Dot(x, y, xspeed, yspeed);
    dots.push(d);
}

function reset() {
    noCursor();

    lead = true;
    theyCheated = cheat || colorcheat;
    lb.hide();
    dots = [];
    score = 0;
    began = true;
    lost = false;
    paused = false;
    frozedensity = density;
    for (let i = 0; i < dotcount; i++) {
        newDot();
    }
    maxsound.loop();
}

function mousePressed() {
    if (!lost) {
        // pausing is cheating
        // paused = !paused;
    }
}

function keyPressed() {
    if (lb.busy) {
        return;
    } else {
        if (keyCode == 77) {
            toggleMute();
        }

        if (!began || lost) {
            if (keyCode == 38 && density < 10) {
                density++;
            } else if (keyCode == 40 && density > 1) {
                density--;
            } else if (keyCode == 32) {
                reset();
            }
        }

        if (keyIsDown(17) && keyIsDown(67)) {
            cheat = !cheat;
            print(cheat);
        }
        if (keyIsDown(17) && keyIsDown(86)) {
            colorcheat = !colorcheat;
            print(colorcheat);
        }
    }
}


function windowResized() {
    // setup();
    // it is naive to just call setup() on window resize
    // you need jesus
    // and                OML SIMILAR ERROR DIP STOP CHEATING
    setDopeCanvas(); // this is where god canv code lives now
    //a throne

    fastspeed = width / 300;
    slowspeed = fastspeed / 4;

    // var cnv = createCanvas(windowWidth, windowHeight - 2);
    // var cnvx = (windowWidth - width) / 2;
    // var cnvy = (windowHeight - height) / 2;
    // cnv.position(cnvx, cnvy);
}


function toggleMute() {
    // todo if you want, fader m toggle situation
    mute = !mute;

    if (mute) {
        maxsound.setVolume(0);
        // munchsound.setVolume(0);
        // lostsound.setVolume(0);
    } else {
        maxsound.setVolume(.4);
        munchsound.setVolume(.4);
        lostsound.setVolume(.3);
    }
}

// the throne
function setDopeCanvas() {
    // resize instead of re-creating: createCanvas() again re-appends the canvas to <body>,
    // which stacks it ON TOP of the name input -> "name?" box with no textbox
    if (cnv) resizeCanvas(windowWidth - 2, windowHeight - 2);
    else cnv = createCanvas(windowWidth - 2, windowHeight - 2);
    cnvx = (windowWidth - width) / 2;
    cnvy = (windowHeight - height) / 2;
    cnv.position(cnvx, cnvy);
}
