//----\/\/\/\/---A VERY COMPLICATED SLIDE PUZZLE---\/\/\/\/----
// 
// by eli

var wid, num, blank;
var pos = [];
var winstring = "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0";
// var reversewinstring = "0,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1";
var reversewinstring = "nope";
var fader = 255;
var timefader = 255;
var winfadeint = 5;
var posstring;
var time = 0;
var moveTimer = true;
let timedecimal = 0;

var lead = true;
let theyCheated;
const lb = Leaderboard({
    sheet: "numberpuzzlein", title: "15 Puzzle", order: "asc",
    cols: [{ label: "time", value: r => Leaderboard.time(r[1]) }],
});

var keydowntimer = 0;


function setup() {
    var cnv = createCanvas((window.innerHeight - 22) / 8 * 12, window.innerHeight - 22);
    var x = (windowWidth - width) / 2;
    var y = ((windowHeight - height) / 2);
    cnv.position(x, y);

    wid = floor(height / 4);
    for (var i = 1; i < 16; i++) {
        append(pos, i);
    }

    textFont('Helvetica');

    append(pos, 0);

    mixit();
}

function draw() {
    if (/*keyIsDown(UP_ARROW) || keyIsDown(LEFT_ARROW) || keyIsDown(DOWN_ARROW) || keyIsDown(RIGHT_ARROW) || */
    keyIsDown(32) && !lb.busy) {
        keydowntimer ++;
    } else {
        keydowntimer = 0;
    }

    // in 1/60 seconds
    const repeattime = 30;
    if ((keydowntimer % repeattime) == repeattime-1) { moveFromInput(); }

    if (theyCheated) {
        //they cheated

        // legit works lol
        //window.close();

        fill(255, 0, 0);
        textAlign(CENTER, CENTER);
        stroke(0);
        strokeWeight(2);
        textSize(11);
        text("so you think you can get away with cheating", width / 2, height / 2 - 15);
        text("virus installing......", width / 2, height / 2);
        text("installed", width / 2, height / 2 + 15);
    }

    background(0);
    noStroke();
    instructions()
    timer();
    textAlign(CENTER, CENTER);

    posstring = pos.toString();

    for (var row = 0; row < 4; row++) {
        for (var col = 0; col < 4; col++) {
            num = pos[row + col * 4];
            if (num == 0) {
                fill(0);
            } else if (num % 2 != 0) {
                fill(255);
            } else if (num % 2 == 0) {
                fill(255, 0, 0);
            }

            rect(row * wid, col * wid, wid - 6, wid - 10);

            if (num == 0) {
                fill(0, 100);
            } else if (num % 2 != 0) {
                fill(255, 80);
            } else if (num % 2 == 0) {
                fill(255, 0, 0, 80);
            }
            rect(row * wid, col * wid, wid - 1, wid - 1);

            if (num == 0) {
                fill(0);
            } else if (num % 2 != 0) {
                fill(255, 0, 0);
            } else if (num % 2 == 0) {
                fill(255);
            }

            noStroke();
            textSize(height / 6);
            text(num, row * wid + .5 * wid, col * wid + .5 * wid);
        }
    }

    textSize(height / 4.4);
    textAlign(LEFT);
    noStroke();
    if (posstring == winstring) {
        fill(255, 150, 0, fader);
        text("WINNER!", 0, .55 * height / 4);
        fill(160, 255, 140, fader);
        text("WINNER!", 0, 1.55 * height / 4);
        fill(80, 60, 255, fader);
        text("WINNER!", 0, 2.55 * height / 4);
        fill(100, 160, 200, fader);
        text("WINNER!", 0, 3.55 * height / 4);
        fader -= winfadeint;
        if (fader < 0) {
            winfadeint = -5;
        } else if (fader > 260) {
            winfadeint = 5;
        }

        // ask for name
        if (lead) {
            lead = false;
            if (!theyCheated) lb.submit(time);
        }
    } else if (posstring == reversewinstring && false) {
        // rotation not working :( ig todo
        push();
        angleMode(DEGREES);
        rotate(180);
        fill(255, 150, 0, fader);
        text("WINNER!", 0, .55 * height / 4);
        fill(160, 255, 140, fader);
        text("WINNER!", 0, 1.55 * height / 4);
        fill(80, 60, 255, fader);
        text("WINNER!", 0, 2.55 * height / 4);
        fill(100, 160, 200, fader);
        text("WINNER!", 0, 3.55 * height / 4);
        pop();
        fader -= winfadeint;
        if (fader < 0) {
            winfadeint = -5;
        } else if (fader > 260) {
            winfadeint = 5;
        }

    } else {
        fader = 255;
        timefader = 255;
    }

}

function swap(arr, a, b) {
    [arr[a], arr[b]] = [arr[b], arr[a]];
}

function mixit() {
    var b;
    var rand;
    for (var i = 0; i < 9999; i++) {
        blank = pos.indexOf(0);
        rand = floor(random(4));
        if (rand == 0) {
            b = blank + 4;
        } else if (rand == 1) {
            b = blank - 4;
        } else if (rand == 2 && blank % 4 != 3) {
            b = blank + 1;
        } else if (rand == 3 && blank % 4 != 0) {
            b = blank - 1;
        }

        if (b >= 0 && b < 16) {
            swap(pos, blank, b);
        }
    }
}

function instructions() {
    textSize(height / 15.616);
    fill(255);
    textAlign(CENTER, TOP);
    text("Instructions:", width - (width - 4 * wid) / 2, height / 4);
    textSize(height / 23.425);
    text("The goals is to", width - (width - 4 * wid) / 2, 1.8 * height / 5);
    text("arrange the", width - (width - 4 * wid) / 2, 1.8 * height / 5 + 50);
    text("numbers in order", width - (width - 4 * wid) / 2, 1.8 * height / 5 + 100);
    text("as fast as you can", width - (width - 4 * wid) / 2, 1.8 * height / 5 + 150);

    text("Arrows: Move", width - (width - 4 * wid) / 2, 3.2 * height / 5 + 25);
    text("L: Leaderboard", width - (width - 4 * wid) / 2, 3.2 * height / 5 + 65);

    text("Space Bar: Reset", width - (width - 4 * wid) / 2, 3.2 * height / 5 + 105);
}

function timer() {
    textSize(height / 8);
    fill(0, 255, 0, timefader);
    textAlign(CENTER, TOP);
    noStroke();

    let timedecimalstring = "";
    if (timedecimal < 10) {
        timedecimalstring = "0" + round(timedecimal);
    } else {
        timedecimalstring = round(timedecimal);
    }

    if (floor(time) < 10) {
        text("0:" + "0" + floor(time) + "." + timedecimalstring, width - (width - 4 * wid) / 2, 50);
    } else if (floor(time) < 60) {
        text("0:" + floor(time) + "." + timedecimalstring, width - (width - 4 * wid) / 2, 50);
    } else if (floor(time) % 60 < 10) {
        text(floor(time / 60) + ":" + "0" + floor(time) % 60 + "." + timedecimalstring, width - (width - 4 * wid) / 2, 50);
    } else {
        text(floor(time / 60) + ":" + floor(time) % 60 + "." + timedecimalstring, width - (width - 4 * wid) / 2, 50);
    }

    if (posstring != winstring && posstring != reversewinstring) {
        if (moveTimer) {
            time = time + deltaTime / 1000;
            timedecimal = round(time * 100) - 100 * floor(round(time * 100) / 100);
        }
    } else {
        timefader -= 10;
    }
    if (timefader < -70) {
        timefader = 255;
    }
}

function keyPressed() {
    if (lb.busy) return;
    if (keyIsDown(17) && keyIsDown(67)) {
        print("cheater! no lead");
        //moveTimer = !moveTimer;
        pos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];
        theyCheated = true;
    } else {
        moveFromInput();
    }
}

function moveFromInput() {
    blank = pos.indexOf(0);
    var b;

    if (keyIsPressed && !lb.busy) {
        if (keyCode == UP_ARROW) {
            b = blank + 4;
        } else if (keyCode == DOWN_ARROW) {
            b = blank - 4;
        } else if (keyCode == LEFT_ARROW && blank % 4 != 3) {
            b = blank + 1;
        } else if (keyCode == RIGHT_ARROW && blank % 4 != 0) {
            b = blank - 1;
        } else if (keyCode == 32) {
            time = 0;
            timefader = 255;
            lead = true;
            theyCheated = false;
            mixit();
        }

        if (b >= 0 && b < 16) {
            swap(pos, blank, b);
        }
    }
}

function keyReleased() {
}

function windowResized() {
    // setup();
    // erases time
}