let ball, obstacles = [], mode = "start", fireLine;
let launched = false, showCongrats = false;
let congratsTimer = 0;
let launchLineY;
let happyImg;
let jumpOffset = 0;
let bgm;
let hitSound;

function preload() {
  happyImg = loadImage("3333.PNG");
  bgm = loadSound("123.mp3"); //from https://pixabay.com/zh/sound-effects/search/%e5%bf%ab%e4%b9%90%e9%9f%b3%e4%b9%90/
  hitSound = loadSound('hit.mp3'); // impact sound
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  launchLineY = height - 200;
  resetGame();

  // Play background music (start if not already playing)
  if (!bgm.isPlaying()) {
    bgm.setVolume(0.3);   // The volume can be adjusted from 0 to 1
    bgm.loop();           // Loop play
  }
}

function draw() {
  background(220, 245, 220);

  if (mode === "start") {
    drawStartScreen(); // Show the start screen
  } else if (mode === "play") {
    drawCurveLine(); // Draw the curved dashed line
    if (!launched && fireLine) drawGuideLine(); // If aiming, draw guide line
    ball.update();
    ball.display();

    // Draw and check all obstacles
   for (let i = obstacles.length - 1; i >= 0; i--) {
  obstacles[i].display();
  if (ball.hits(obstacles[i])) {
    obstacles[i].hit();
    ball.bounce();
    hitSound.play();  // Play a sound on each impact
  }
      if (obstacles[i].life <= 0 && obstacles[i].size < 1) {
        obstacles.splice(i, 1); // Remove destroyed obstacle
      }
    }

    // If all obstacles are gone and ball is resting, show congratulations
    if (obstacles.length === 0 && !launched && ball.atRest()) {
      mode = "congrats";
      congratsTimer = millis();
    }

    // If ball is resting but game is not cleared, slide back along arc
    if (ball.atRest() && obstacles.length > 0) {
      ball.smoothBackAlongArc();
    }
  } else if (mode === "congrats") {
    drawCongrats(); // Show the congratulations screen
    if (millis() - congratsTimer > 2000) {
      mode = "start"; // Go back to start screen
      resetGame();
    }
  }
}

function drawStartScreen() {
  background(220, 245, 220); // Set background color for the start screen

  jumpOffset = sin(frameCount * 0.1) * 10; // Make image bounce up and down

  imageMode(CENTER); // Draw image from center
  image(happyImg, width / 2, height / 2 - 150 + jumpOffset, 100, 100); // Display jumping image

  fill(50); // Set text color
  textAlign(CENTER, CENTER); // Center the text horizontally and vertically
  textSize(width * 0.035);
  text("Control & Release", width / 2, height / 2 - 60); // Title text
  textSize(width * 0.025);
  text("Use the ball to crush your stress", width / 2, height / 2); // Subtitle
  text("Press to Start", width / 2, height / 2 + 60); // Instruction
}

function drawCurveLine() {
  stroke(100); // Set stroke color
  noFill(); // No fill for shape
  strokeWeight(1); // Thin line
  drawingContext.setLineDash([5, 5]); // Dashed line style

  beginShape();
  for (let x = 0; x <= width; x += 10) {
    // Generate arc-like y position using sine wave
    let y = launchLineY + 40 * sin((x / width) * PI);
    vertex(x, y); // Add curve point
  }
  endShape();
  drawingContext.setLineDash([]); // Reset dash to solid
}

function drawGuideLine() {
  stroke(0); // Black line
  strokeWeight(1);
  drawingContext.setLineDash([5, 5]); // Dashed aiming line
  line(fireLine.x1, fireLine.y1, fireLine.x2, fireLine.y2); // Draw guide from ball to mouse
  drawingContext.setLineDash([]); // Reset line dash
}

function drawCongrats() {
  fill(255); // White background for box
  stroke(120, 180, 120); // Green border
  strokeWeight(3);
  rectMode(CENTER); // Center the rectangle
  rect(width / 2, height / 2, width * 0.6, height * 0.2, 20); // Show message box

  fill(80, 130, 80); // Text color
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(width * 0.03);
  text("Congratulations and have a nice day!", width / 2, height / 2); // Message text
}

let justStarted = false; // Used to prevent firing immediately after start screen click

function mousePressed() {
  if (mode === "start") {
    mode = "play"; // Switch to play mode
    justStarted = true; // First click after start, ignore fire
  } else if (mode === "play" && !launched && !justStarted) {
    // Start aiming by saving current and target mouse position
    fireLine = { x1: ball.x, y1: ball.y, x2: mouseX, y2: mouseY };
  }
}

function mouseDragged() {
  if (mode === "play" && !launched && fireLine) {
    // Update aiming direction while dragging
    fireLine.x2 = mouseX;
    fireLine.y2 = mouseY;
  }
}

function mouseReleased() {
  if (justStarted) {
    justStarted = false; // Ignore this release if just entered play mode
    return;
  }

  if (mode === "play" && !launched && fireLine) {
    // Calculate direction and power from aiming line
    let dx = fireLine.x1 - fireLine.x2;
    let dy = fireLine.y1 - fireLine.y2;

    if (abs(dx) < 1 && abs(dy) < 1) {
      // If mouse barely moved, give default weak push
      dx = random(-10, 10);
      dy = -10;
    }

    ball.launch(dx * 0.5, dy * 0.5); // Launch with adjusted force
    launched = true; // Mark as launched
    fireLine = null; // Clear aiming line
  }
}

function resetGame() {
  obstacles = []; // Clear previous obstacles
  for (let i = 0; i < 6; i++) {
    // Generate new obstacles with random size/position/shape
    let x = random(width * 0.2, width * 0.8);
    let y = random(height * 0.1, launchLineY - 100);
    let s = random(70, 100);
    let shape = random(["circle", "rect"]);
    obstacles.push(new Obstacle(x, y, s, shape));
  }
  ball = new Ball(width / 2, launchLineY - 10); // Create new ball at bottom center
  launched = false; // Ball is not launched yet
}

class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0; // Horizontal speed
    this.vy = 0; // Vertical speed
    this.r = 12; // Radius
  }

  update() {
    if (launched) {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += 0.3; // Simulate gravity

      if (this.x < this.r || this.x > width - this.r) this.vx *= -1; // Bounce off walls
      if (this.y < this.r) this.vy *= -1; // Bounce off top

      if (this.y > launchLineY - this.r) {
        // Stop ball when it hits the bottom line
        this.y = launchLineY - this.r;
        this.vx = 0;
        this.vy = 0;
        launched = false;
      }
    }
  }

  display() {
    noFill();
    stroke(0);
    strokeWeight(3);
    ellipse(this.x, this.y, this.r * 2); // Draw the ball
  }

  launch(vx, vy) {
    this.vx = vx;
    this.vy = vy; // Set initial launch speed
  }

  bounce() {
    this.vy *= -1; // Reverse vertical direction
    this.vx += random(-1, 1); // Add small randomness to horizontal bounce
  }

  hits(ob) {
    let d = dist(this.x, this.y, ob.x, ob.y); // Distance to obstacle center
    return d < this.r + ob.size / 2; // Return true if touching
  }

  atRest() {
    return !launched && this.vx === 0 && this.vy === 0; // Ball is not moving
  }

  smoothBackAlongArc() {
    let progress = map(this.x, 0, width, 0, PI); // Map x to angle on arc
    this.y = launchLineY + 40 * sin(progress); // Move along curve
    this.x = lerp(this.x, width / 2, 0.05); // Smoothly move x toward center
  }
}

class Obstacle {
  constructor(x, y, size, shape) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.shape = shape;
    this.life = 2; // Takes 2 hits to destroy
    this.alpha = 255; // Fully opaque
    this.c = color(random(100, 160), random(160, 210), random(100, 160)); // Random greenish color
  }

  display() {
    noStroke();
    if (this.life === 1) this.alpha = 120; // Semi-transparent if hit once
    fill(red(this.c), green(this.c), blue(this.c), this.alpha); // Keep original color but reduce alpha

 
if (this.shape === "circle") {
  ellipse(this.x, this.y, this.size);
} else {
  rectMode(CENTER);
  push();                  // Save the current coordinate status
  translate(this.x, this.y);   // Move to the center of the block
  rotate(frameCount * 0.05);   // Rotate based on time
  rect(0, 0, this.size, this.size); // Draw the rotated cube
  pop();                   // Restore coordinate status
}
    if (this.life <= 0) this.size *= 0.92; // Gradually shrink after destroyed
  }

  hit() {
    if (this.life > 0) this.life--; // Reduce life by 1
  }
}