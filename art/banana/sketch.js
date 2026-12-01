var go = false;
var cols = [255, 255, 255];
var pause = false;
var img;
var backsound;
var cnv, cnvx, cnvy;

// no preload(): p5 shows "Loading..." until preload assets finish (the mp3 is big).
// load in background instead — banana appears as soon as the png arrives
function setup() {
  windowResized();
  frameRate(20);
  img = loadImage("banana.png");
  backsound = loadSound("bananarave.mp3");
}

function draw() {
  background(255);

  if (frameCount % 60 === 0 && !pause) {
    frameRate(random(5, 25));
  }

  if (go && !pause) {
    cols[0] = random(0, 255);
    cols[1] = random(0, 255);
    cols[2] = random(0, 255);
  }

  if (go) {
    background(cols[0], cols[1], cols[2]);
  }

  if (img && img.width > 1) {
    imageMode(CENTER);
    image(img, width / 2, height / 2, width / 5, width / 5);
  }
}

function handleClick(x, y) {
  // make sure coordinates are valid
  x = constrain(floor(x), 0, width - 1);
  y = constrain(floor(y), 0, height - 1);

  var colAr = get(x, y);
  var totalrgbnum = colAr[0] + colAr[1] + colAr[2] + colAr[3];

  // white bg = 255*4 = 1020, anything less means we hit the banana
  if (totalrgbnum < 1020) {
    go = !go;
    if (backsound && backsound.isLoaded()) {
      if (go) {
        backsound.loop();
      } else {
        backsound.pause();
      }
    }
  }
}

// desktop clicks
function mousePressed() {
  handleClick(mouseX, mouseY);
}

// mobile taps
function touchStarted() {
  if (touches.length > 0) {
    handleClick(touches[0].x, touches[0].y);
  } else {
    handleClick(mouseX, mouseY);
  }
  // prevent default browser touch behavior (scrolling, zoom, etc.)
  return false;
}

function keyPressed() {
  if (keyCode === 32) {
    pause = !pause;
  }
}

function windowResized() {
  cnv = createCanvas(windowWidth, windowHeight - 0.1);
  cnvx = (windowWidth - width) / 2;
  cnvy = (windowHeight - 0.1 - height) / 2;
  cnv.position(cnvx, cnvy);
}