const player = document.getElementById("player");

const scoreDisplay = document.getElementById("score");
const enemyCount = document.getElementById("enemyCount");
const timeAlive = document.getElementById("timeAlive");
const finalTime = document.getElementById("finalTime");

const homeScreen = document.getElementById("homeScreen");
const pauseScreen = document.getElementById("pauseScreen");
const gameOverScreen = document.getElementById("gameOverScreen");

const playBtn = document.getElementById("playBtn");
const resumeBtn = document.getElementById("resumeBtn");
const restartBtn = document.getElementById("restartBtn");
const restartGameBtn = document.getElementById("restartGameBtn");
const menuBtn = document.getElementById("menuBtn");
const pauseBtn = document.getElementById("pauseBtn");
const settingsBtn = document.getElementById("settingsBtn");
const closeSettingsBtn = document.getElementById("closeSettings");
const endGameBtn = document.getElementById("endGameBtn");

const joystickBase = document.getElementById("joystickBase");
const joystickStick = document.getElementById("joystickStick");

const enemySlider = document.getElementById("enemySlider");
const speedSlider = document.getElementById("speedSlider");
const diffSlider = document.getElementById("diffSlider");

const enemyValue = document.getElementById("enemyValue");
const speedValue = document.getElementById("speedValue");
const diffValue = document.getElementById("diffValue");
const volumeSlider = document.getElementById("volumeSlider");

const bgMusic = new Audio("sounds/background.mp3");
bgMusic.loop = true;

const coinSound = new Audio("sounds/coin.mp3");

const gameOverSound = new Audio("sounds/over.mp3");

let maxEnemies = parseInt(enemySlider.value);
let rateofdifficultyIncrease = parseInt(diffSlider.value);
let ralativePlayerSpeed = parseFloat(speedSlider.value);

enemySlider.oninput = () => {
  maxEnemies = parseInt(enemySlider.value);
  enemyValue.textContent = maxEnemies;
};

speedSlider.oninput = () => {
  ralativePlayerSpeed = parseFloat(speedSlider.value);
  speedValue.textContent = ralativePlayerSpeed;
};

diffSlider.oninput = () => {
  rateofdifficultyIncrease = parseInt(diffSlider.value);
  diffValue.textContent = rateofdifficultyIncrease;
};

let joystickActive = false;
let joystickX = 0;
let joystickY = 0;

const finalScore = document.getElementById("finalScore");

let playerX;
let playerY;

let score = 0;
let gameTime = 0;

let enemies = [];
let target = null;

let gameRunning = false;
let paused = false;

let keys = {};

let highScore = localStorage.getItem("highScore") || 0;
document.getElementById("highScore").textContent = highScore;

function getTopBarHeight() {
  return document.getElementById("topBar").offsetHeight;
}

const SAFE_SPAWN_DISTANCE = 300;
const TOP_BAR_HEIGHT = getTopBarHeight();

/* INPUT */

settingsBtn.onclick = () => {
  pauseScreen.classList.add("hidden");
  homeScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  document.getElementById("settingsScreen").classList.remove("hidden");
};

closeSettingsBtn.onclick = () => {
  document.getElementById("settingsScreen").classList.add("hidden");
  homeScreen.classList.remove("hidden");
};

closeSettingsBtn.onclick = () => {
  document.getElementById("settingsScreen").classList.add("hidden");
  homeScreen.classList.remove("hidden");
};

document.addEventListener("keydown", (e) => {
  keys[e.key] = true;

  if (e.key === "p" && gameRunning) {
    paused = !paused;

    pauseScreen.classList.toggle("hidden");
  }
});

document.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

/* MOBILE */

document.addEventListener("touchstart", (e) => {
  if (!gameRunning || paused) return;

  let touch = e.touches[0];

  joystickActive = true;

  let x = touch.clientX;
  let y = touch.clientY;

  joystickBase.style.left = x - 50 + "px";
  joystickBase.style.top = y - 50 + "px";

  joystickBase.style.display = "block";
});

document.addEventListener("touchmove", (e) => {
  if (!joystickActive) return;

  e.preventDefault();

  let rect = joystickBase.getBoundingClientRect();
  let touch = e.touches[0];

  let x = touch.clientX - rect.left - rect.width / 2;
  let y = touch.clientY - rect.top - rect.height / 2;

  let maxDist = 40;

  let dist = Math.sqrt(x * x + y * y);

  if (dist > maxDist) {
    x = (x / dist) * maxDist;
    y = (y / dist) * maxDist;
  }

  joystickStick.style.left = x + rect.width / 2 - 25 + "px";
  joystickStick.style.top = y + rect.height / 2 - 25 + "px";

  joystickX = x / maxDist;
  joystickY = y / maxDist;
});

document.addEventListener("touchend", () => {
  joystickActive = false;

  joystickX = 0;
  joystickY = 0;

  joystickStick.style.left = "35px";
  joystickStick.style.top = "35px";

  joystickBase.style.display = "none";
});

/* TARGET */

class Target {
  constructor() {
    this.element = document.createElement("div");
    this.element.classList.add("target");

    document.body.appendChild(this.element);

    this.respawn();
  }

  respawn() {
    this.x = Math.random() * (window.innerWidth - 20);
    this.y =
      Math.random() * (window.innerHeight - 20 - TOP_BAR_HEIGHT) +
      TOP_BAR_HEIGHT;

    this.update();
  }

  update() {
    this.element.style.left = this.x + "px";
    this.element.style.top = this.y + "px";
  }

  remove() {
    this.element.remove();
  }
}

/* ENEMY */

class Enemy {
  constructor(type) {
    this.type = type;

    this.spawn();

    this.element = document.createElement("div");
    this.element.classList.add("enemy", type);

    document.body.appendChild(this.element);

    this.dirX = (Math.random() - 0.5) * 2;
    this.dirY = (Math.random() - 0.5) * 2;
    this.spawnTime = gameTime;
    this.update();
  }

  spawn() {
    let valid = false;

    while (!valid) {
      this.x = Math.random() * (window.innerWidth - 22);
      this.y =
        Math.random() * (window.innerHeight - 22 - TOP_BAR_HEIGHT) +
        TOP_BAR_HEIGHT;

      let dx = this.x - playerX;
      let dy = this.y - playerY;

      if (Math.sqrt(dx * dx + dy * dy) > SAFE_SPAWN_DISTANCE) {
        valid = true;
      }
    }
  }

  move(speed) {
    if (this.type === "follow") {
      let dx = playerX - this.x;
      let dy = playerY - this.y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 1;

      this.x += (dx / dist) * speed;
      this.y += (dy / dist) * speed;
    }

    if (this.type === "fixed") {
      this.x += this.dirX * speed;
      this.y += this.dirY * speed;

      if (this.x <= 0 || this.x >= window.innerWidth - 22) this.dirX *= -1;

      if (this.y <= TOP_BAR_HEIGHT || this.y >= window.innerHeight - 22)
        this.dirY *= -1;
    }

    if (this.type === "random") {
      this.x += (Math.random() - 0.5) * speed * 4;
      this.y += (Math.random() - 0.5) * speed * 4;
    }

    this.update();
  }

  update() {
    this.element.style.left = this.x + "px";
    this.element.style.top = this.y + "px";
  }

  remove() {
    this.element.remove();
  }
}

/* COLLISION */

function isColliding(a, b) {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  );
}

/* START GAME */

function startGame() {
  score = 0;
  gameTime = 0;
  scoreDisplay.textContent = "Score: 0";

  playerX = window.innerWidth / 2;
  playerY = window.innerHeight / 2;
  bgMusic.play();

  enemies.forEach((e) => e.remove());
  enemies = [];

  if (target) target.remove();

  target = new Target();

  homeScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");

  gameRunning = true;
  paused = false;
}

playBtn.onclick = startGame;
pauseBtn.onclick = () => {
  if (!gameRunning) return;
  paused = !paused;

  if (paused) bgMusic.pause();
  else bgMusic.play();

  pauseScreen.classList.remove("hidden");
};

resumeBtn.onclick = () => {
  paused = false;
  bgMusic.play();
  pauseScreen.classList.add("hidden");
};

restartBtn.onclick = startGame;

restartGameBtn.onclick = startGame;

menuBtn.onclick = () => {
  gameOverScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
};

endGameBtn.onclick = () => {
  gameRunning = false;
  paused = false;
  bgMusic.pause();
  gameOverScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
  pauseScreen.classList.add("hidden");
};

/* SPAWN ENEMIES */

setInterval(() => {
  if (!gameRunning || paused) return;

  if (enemies.length >= maxEnemies) return;

  let types = ["follow", "fixed", "random"];

  let type = types[Math.floor(Math.random() * 3)];

  enemies.push(new Enemy(type));
}, 1500);

/* GAME LOOP */

function gameLoop() {
  requestAnimationFrame(gameLoop);

  if (!gameRunning || paused) return;

  gameTime += 0.016;

  let difficulty = 1 + Math.floor(gameTime / rateofdifficultyIncrease);

  let enemySpeed = 2 + difficulty * 0.8;

  let playerSpeed = enemySpeed * ralativePlayerSpeed;

  /* PLAYER MOVE */

  if (keys["ArrowRight"]) playerX += playerSpeed;
  if (keys["ArrowLeft"]) playerX -= playerSpeed;
  if (keys["ArrowUp"]) playerY -= playerSpeed;
  if (keys["ArrowDown"]) playerY += playerSpeed;

  playerX += joystickX * playerSpeed;
  playerY += joystickY * playerSpeed;

  playerX = Math.max(0, Math.min(playerX, window.innerWidth - 25));

  playerY = Math.max(
    TOP_BAR_HEIGHT,
    Math.min(playerY, window.innerHeight - 25),
  );

  player.style.left = playerX + "px";
  player.style.top = playerY + "px";

  let playerRect = player.getBoundingClientRect();

  /* ENEMIES */

  for (let i = enemies.length - 1; i >= 0; i--) {
    let enemy = enemies[i];

    if (gameTime - enemy.spawnTime > 10) {
      enemy.remove();
      enemies.splice(i, 1);
      continue;
    }
    enemy.move(enemySpeed);

    let enemyRect = enemy.element.getBoundingClientRect();

    if (isColliding(playerRect, enemyRect)) {
      gameRunning = false;

      gameOverSound.play();
      bgMusic.pause();
      finalScore.textContent = score;
      finalTime.textContent = Math.floor(gameTime);

      if (score > highScore) {
        highScore = score;
        localStorage.setItem("highScore", highScore);
      }

      document.getElementById("highScore").textContent = highScore;

      gameOverScreen.classList.remove("hidden");
    }
  }

  /* TARGET */

  let targetRect = target.element.getBoundingClientRect();

  if (isColliding(playerRect, targetRect)) {
    score++;
    coinSound.currentTime = 0.01;
    coinSound.play();
    scoreDisplay.textContent = "Score: " + score;

    target.respawn();
  }

  /* UI */

  enemyCount.textContent = "Enemies: " + enemies.length;
  timeAlive.textContent = "Time: " + Math.floor(gameTime);
}

gameLoop();
