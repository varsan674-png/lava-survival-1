const canvas = document.getElementById("game-canvas");
const gameStatus = document.getElementById("game-status");
const levelLabel = document.getElementById("level-label");
const startMenu = document.getElementById("start-menu");
const playButton = document.getElementById("play-button");
const pauseButton = document.getElementById("pause-button");
const restartButton = document.getElementById("restart-button");
const nextLevelButton = document.getElementById("next-level-button");
const hudLevel = document.getElementById("hud-level");
const hudScore = document.getElementById("hud-score");
const hudSurvived = document.getElementById("hud-survived");
const hudRemaining = document.getElementById("hud-remaining");
const hudGuidance = document.getElementById("hud-guidance");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas could not be found.");
}

if (!(gameStatus instanceof HTMLElement)) {
  throw new Error("The game status element could not be found.");
}

if (!(levelLabel instanceof HTMLElement)) {
  throw new Error("The level label could not be found.");
}

if (!(startMenu instanceof HTMLElement)) {
  throw new Error("The start menu could not be found.");
}

if (!(playButton instanceof HTMLButtonElement)) {
  throw new Error("The play button could not be found.");
}

if (!(pauseButton instanceof HTMLButtonElement)) {
  throw new Error("The pause button could not be found.");
}

if (!(restartButton instanceof HTMLButtonElement)) {
  throw new Error("The restart button could not be found.");
}

if (!(nextLevelButton instanceof HTMLButtonElement)) {
  throw new Error("The next-level button could not be found.");
}

if (
  !(hudLevel instanceof HTMLElement) ||
  !(hudScore instanceof HTMLElement) ||
  !(hudSurvived instanceof HTMLElement) ||
  !(hudRemaining instanceof HTMLElement) ||
  !(hudGuidance instanceof HTMLElement)
) {
  throw new Error("The game HUD could not be found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("A 2D canvas context is not available.");
}

const width = canvas.width;
const height = canvas.height;
const gravity = 1300;
const normalSpeed = 250;
const sprintSpeed = 340;
const jumpSpeed = 510;
const levels = [
  {
    name: "Training climb",
    roundDuration: 30,
    lavaRiseSpeed: 1.8,
    platforms: [
      { x: 0, y: 484, width: 360, rescue: false },
      { x: 220, y: 426, width: 250, rescue: false },
      { x: 455, y: 368, width: 250, rescue: false },
      { x: 245, y: 310, width: 250, rescue: false },
      { x: 480, y: 252, width: 250, rescue: false },
      { x: 270, y: 194, width: 320, rescue: true },
    ],
    obstacles: [],
  },
  {
    name: "Precision climb",
    roundDuration: 30,
    lavaRiseSpeed: 2.2,
    platforms: [
      { x: 0, y: 484, width: 300, rescue: false },
      { x: 225, y: 418, width: 160, rescue: false },
      { x: 485, y: 352, width: 145, rescue: false },
      { x: 235, y: 286, width: 145, rescue: false },
      { x: 540, y: 220, width: 140, rescue: false },
      { x: 760, y: 154, width: 150, rescue: true },
    ],
    obstacles: [
      { startX: 525, minX: 500, maxX: 600, y: 320, width: 28, height: 32, speed: 55, direction: 1 },
      { startX: 630, minX: 585, maxX: 645, y: 188, width: 28, height: 32, speed: 65, direction: -1 },
    ],
  },
];
let currentLevelIndex = 0;
let platforms = levels[currentLevelIndex].platforms;
let obstacles = [];
let roundDuration = levels[currentLevelIndex].roundDuration;
let lavaRiseSpeed = levels[currentLevelIndex].lavaRiseSpeed;
const stars = Array.from({ length: 45 }, (_, index) => ({
  x: (index * 197 + 83) % width,
  y: (index * 89 + 29) % 300,
  radius: index % 4 === 0 ? 2 : 1,
}));
const keys = new Set();
const player = {
  x: 64,
  y: platforms[0].y - 40,
  width: 30,
  height: 40,
  velocityX: 0,
  velocityY: 0,
  facing: 1,
  grounded: true,
  jumpQueued: false,
  walkTime: 0,
};
const sky = context.createLinearGradient(0, 0, 0, height);
sky.addColorStop(0, "#172554");
sky.addColorStop(0.62, "#312e4b");
sky.addColorStop(1, "#7c2d12");

let state = "playing";
let lavaY = height - 20;
let remainingTime = roundDuration;
let elapsedTime = 0;
let reachedRescue = false;
let lastFrameTime = 0;
let gameTime = 0;
let audioContext = null;
let warnedAudioUnavailable = false;

const soundEffects = {
  jump: { startFrequency: 280, endFrequency: 620, duration: 0.14, volume: 0.08, type: "triangle" },
  land: { startFrequency: 190, endFrequency: 95, duration: 0.12, volume: 0.07, type: "sine" },
  lava: { startFrequency: 110, endFrequency: 62, duration: 0.42, volume: 0.08, type: "sawtooth" },
  gameOver: { startFrequency: 240, endFrequency: 55, duration: 0.62, volume: 0.1, type: "triangle" },
};

function activateAudio() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextConstructor) {
    if (!warnedAudioUnavailable) {
      console.warn("Web Audio is unavailable; sound effects are disabled.");
      warnedAudioUnavailable = true;
    }
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.warn("Could not resume game audio.", error);
    });
  }

  return audioContext;
}

function playSound(name) {
  const audio = activateAudio();
  const effect = soundEffects[name];

  if (!audio || !effect) {
    return;
  }

  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const startTime = audio.currentTime;
  const endTime = startTime + effect.duration;

  oscillator.type = effect.type;
  oscillator.frequency.setValueAtTime(effect.startFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(effect.endFrequency, endTime);
  volume.gain.setValueAtTime(0.0001, startTime);
  volume.gain.exponentialRampToValueAtTime(effect.volume, startTime + 0.015);
  volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
  oscillator.connect(volume);
  volume.connect(audio.destination);
  oscillator.start(startTime);
  oscillator.stop(endTime);
}

function setStatus(message) {
  gameStatus.textContent = message;
  syncActionButtons();
}

function syncActionButtons() {
  const hasNextLevel = currentLevelIndex < levels.length - 1;
  const canContinue = state === "won" && hasNextLevel;
  pauseButton.hidden = state !== "playing" && state !== "paused";
  pauseButton.textContent = state === "paused" ? "Resume" : "Pause";
  restartButton.hidden = state === "menu";
  restartButton.textContent =
    state === "won" && !hasNextLevel ? "Play Again" : `Restart Level ${currentLevelIndex + 1}`;
  nextLevelButton.hidden = !canContinue;

  if (canContinue) {
    nextLevelButton.textContent = `Continue to Level ${currentLevelIndex + 2}`;
  }
}

function startLevel(levelIndex) {
  currentLevelIndex = levelIndex;
  const level = levels[currentLevelIndex];
  platforms = level.platforms;
  obstacles = level.obstacles.map((obstacle) => ({
    ...obstacle,
    x: obstacle.startX,
  }));
  roundDuration = level.roundDuration;
  lavaRiseSpeed = level.lavaRiseSpeed;

  player.x = 64;
  player.y = platforms[0].y - player.height;
  player.velocityX = 0;
  player.velocityY = 0;
  player.facing = 1;
  player.grounded = true;
  player.jumpQueued = false;
  player.walkTime = 0;
  lavaY = height - 20;
  remainingTime = roundDuration;
  elapsedTime = 0;
  reachedRescue = false;
  gameTime = 0;
  state = "playing";
  startMenu.hidden = true;
  keys.clear();
  const levelTitle = `Level ${currentLevelIndex + 1}: ${level.name}`;
  levelLabel.textContent = levelTitle;
  setStatus(levelTitle);
  canvas.focus();
}

function restartGame() {
  startLevel(currentLevelIndex);
}

function continueToNextLevel() {
  if (state === "won" && currentLevelIndex < levels.length - 1) {
    startLevel(currentLevelIndex + 1);
  }
}

function togglePause() {
  if (state !== "playing" && state !== "paused") {
    return;
  }

  state = state === "playing" ? "paused" : "playing";
  setStatus(state === "paused" ? "Paused" : `Level ${currentLevelIndex + 1}: ${levels[currentLevelIndex].name}`);
}

function handleKeyDown(event) {
  const key = event.code;
  const handledKeys = [
    "KeyA",
    "KeyD",
    "KeyW",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "Space",
    "ShiftLeft",
    "ShiftRight",
    "Escape",
    "KeyR",
    "Enter",
  ];

  if (handledKeys.includes(key)) {
    event.preventDefault();
    activateAudio();
  }

  if (key === "Enter" && state === "won" && currentLevelIndex < levels.length - 1) {
    continueToNextLevel();
    return;
  }

  if (key === "KeyR" && state !== "playing" && state !== "menu") {
    restartGame();
    return;
  }

  if (key === "Escape" && (state === "playing" || state === "paused")) {
    togglePause();
    return;
  }

  if (state !== "playing") {
    return;
  }

  keys.add(key);
  if (
    !event.repeat &&
    player.grounded &&
    ["KeyW", "ArrowUp", "Space"].includes(key)
  ) {
    player.jumpQueued = true;
  }
}

function handleKeyUp(event) {
  keys.delete(event.code);
}

function lavaSurfaceYAt(x, time) {
  return lavaY + Math.sin(time * 3 + x * 0.025) * 5 +
    Math.sin(time * 5 - x * 0.045) * 2;
}

function playerTouchesLava(time) {
  const playerBottom = player.y + player.height;

  for (let x = player.x; x <= player.x + player.width; x += 4) {
    if (playerBottom >= lavaSurfaceYAt(x, time)) {
      return true;
    }
  }

  return false;
}

function updateObstacles(deltaTime) {
  for (const obstacle of obstacles) {
    obstacle.x += obstacle.speed * obstacle.direction * deltaTime;

    if (obstacle.x < obstacle.minX) {
      obstacle.x = obstacle.minX;
      obstacle.direction = 1;
    } else if (obstacle.x > obstacle.maxX) {
      obstacle.x = obstacle.maxX;
      obstacle.direction = -1;
    }
  }
}

function playerTouchesObstacle() {
  return obstacles.some((obstacle) =>
    player.x < obstacle.x + obstacle.width &&
    player.x + player.width > obstacle.x &&
    player.y < obstacle.y + obstacle.height &&
    player.y + player.height > obstacle.y
  );
}

function update(deltaTime, time) {
  if (state !== "playing") {
    return;
  }

  remainingTime = Math.max(0, remainingTime - deltaTime);
  elapsedTime = Math.min(roundDuration, elapsedTime + deltaTime);
  lavaY = Math.max(0, lavaY - lavaRiseSpeed * deltaTime);
  updateObstacles(deltaTime);

  const movingLeft = keys.has("KeyA") || keys.has("ArrowLeft");
  const movingRight = keys.has("KeyD") || keys.has("ArrowRight");
  const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const movement = Number(movingRight) - Number(movingLeft);
  const wasGrounded = player.grounded;

  player.velocityX = movement * (sprinting ? sprintSpeed : normalSpeed);
  if (movement !== 0) {
    player.facing = movement;
  }
  player.x = Math.max(
    0,
    Math.min(width - player.width, player.x + player.velocityX * deltaTime),
  );
  player.walkTime += movement !== 0 && player.grounded ? deltaTime * 12 : 0;

  if (player.jumpQueued && player.grounded) {
    player.velocityY = -jumpSpeed;
    player.grounded = false;
    player.jumpQueued = false;
    playSound("jump");
  }

  const previousBottom = player.y + player.height;
  player.velocityY += gravity * deltaTime;
  player.y += player.velocityY * deltaTime;
  player.grounded = false;

  if (player.velocityY >= 0) {
    let landingPlatform = null;

    for (const platform of platforms) {
      const currentBottom = player.y + player.height;
      const overlapsPlatform =
        player.x + player.width > platform.x &&
        player.x < platform.x + platform.width;

      if (
        overlapsPlatform &&
        previousBottom <= platform.y &&
        currentBottom >= platform.y
      ) {
        if (!landingPlatform || platform.y < landingPlatform.y) {
          landingPlatform = platform;
        }
      }
    }

    if (landingPlatform) {
      player.y = landingPlatform.y - player.height;
      player.velocityY = 0;
      player.grounded = true;
      if (!wasGrounded) {
        playSound("land");
      }

      if (landingPlatform.rescue && !reachedRescue) {
        reachedRescue = true;
        setStatus("At the rescue point — hold on!");
      }
    }
  }

  if (playerTouchesObstacle()) {
    state = "lost";
    playSound("gameOver");
    setStatus("Hit a moving blocker — press R to retry");
  } else if (playerTouchesLava(time)) {
    state = "lost";
    playSound("lava");
    playSound("gameOver");
    setStatus("Caught by the lava — press R to retry");
  } else if (player.y > height) {
    state = "lost";
    playSound("gameOver");
    setStatus("Caught by the lava — press R to retry");
  } else if (remainingTime === 0) {
    if (reachedRescue) {
      state = "won";
      setStatus(
        currentLevelIndex < levels.length - 1
          ? `Level complete — press Enter for Level ${currentLevelIndex + 2}`
          : "Rescued! Press R to play again",
      );
    } else {
      state = "lost";
      playSound("gameOver");
      setStatus("Rescue missed — press R to retry");
    }
  }
}

function drawBackground(time) {
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  for (const star of stars) {
    context.globalAlpha = 0.55 + Math.sin(time * 2 + star.x) * 0.25;
    context.fillStyle = "#fff7ed";
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;

  context.fillStyle = "rgb(15 23 42 / 18%)";
  context.beginPath();
  context.moveTo(0, 345);
  context.lineTo(145, 220);
  context.lineTo(285, 345);
  context.lineTo(440, 190);
  context.lineTo(630, 345);
  context.lineTo(785, 225);
  context.lineTo(960, 355);
  context.lineTo(960, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();
}

function drawPlatforms() {
  for (const platform of platforms) {
    context.fillStyle = platform.rescue ? "#047857" : "#475569";
    context.fillRect(platform.x, platform.y, platform.width, 18);

    context.fillStyle = platform.rescue ? "#34d399" : "#94a3b8";
    context.fillRect(platform.x, platform.y, platform.width, 7);

    if (platform.rescue) {
      context.fillStyle = "#a7f3d0";
      context.font = "700 14px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText("RESCUE", platform.x + platform.width / 2, platform.y - 12);
    }
  }
}

function drawObstacles(time) {
  for (const obstacle of obstacles) {
    context.fillStyle = "#7f1d1d";
    context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    context.strokeStyle = "#fca5a5";
    context.lineWidth = 2;
    context.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);

    context.fillStyle = "#facc15";
    context.fillRect(obstacle.x + 5, obstacle.y + 6, 6, 4);
    context.fillRect(obstacle.x + obstacle.width - 11, obstacle.y + 6, 6, 4);
    context.fillStyle = "#fecaca";
    const lightY = obstacle.y + 19 + Math.sin(time * 8) * 2;
    context.fillRect(obstacle.x + 7, lightY, obstacle.width - 14, 5);
  }
}

function drawLavaGlow(time) {
  for (let x = 90; x < width; x += 195) {
    const surfaceY = lavaSurfaceYAt(x, time);
    const pulse = 0.75 + Math.sin(time * 2.4 + x) * 0.25;
    const glow = context.createRadialGradient(x, surfaceY, 4, x, surfaceY, 88);
    glow.addColorStop(0, `rgba(251, 146, 60, ${0.2 * pulse})`);
    glow.addColorStop(1, "rgba(251, 146, 60, 0)");
    context.fillStyle = glow;
    context.fillRect(x - 88, surfaceY - 88, 176, 176);
  }
}

function drawLava(time) {
  context.beginPath();
  context.moveTo(0, lavaSurfaceYAt(0, time));
  for (let x = 12; x <= width; x += 12) {
    context.lineTo(x, lavaSurfaceYAt(x, time));
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();

  const lava = context.createLinearGradient(0, lavaY, 0, height);
  lava.addColorStop(0, "#fb923c");
  lava.addColorStop(0.18, "#ea580c");
  lava.addColorStop(1, "#9a3412");
  context.fillStyle = lava;
  context.fill();

  context.save();
  context.shadowColor = "#fb923c";
  context.shadowBlur = 28;
  context.beginPath();
  for (let x = 0; x <= width; x += 12) {
    const waveY = lavaSurfaceYAt(x, time);
    if (x === 0) {
      context.moveTo(x, waveY);
    } else {
      context.lineTo(x, waveY);
    }
  }
  context.strokeStyle = "rgba(249, 115, 22, 0.9)";
  context.lineWidth = 10;
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = "#fed7aa";
  context.lineWidth = 2;
  context.stroke();
  context.restore();

  for (let index = 0; index < 14; index += 1) {
    const x = (index * 83 + time * (12 + index % 3 * 5)) % width;
    const rise = (time * (20 + index % 4 * 7) + index * 17) % 76;
    const y = lavaSurfaceYAt(x, time) - rise;
    context.globalAlpha = 1 - rise / 90;
    context.fillStyle = index % 3 === 0 ? "#fff7ae" : "#fdba74";
    context.shadowColor = "#fb923c";
    context.shadowBlur = 8;
    context.beginPath();
    context.arc(x, y, index % 3 === 0 ? 2.5 : 1.5, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  context.shadowBlur = 0;

  for (let index = 0; index < 8; index += 1) {
    const x = (index * 139 + time * (25 + index * 2)) % width;
    const y = lavaY + 22 + ((index * 47 + time * 20) % Math.max(24, height - lavaY - 24));
    context.fillStyle = "rgb(255 237 213 / 55%)";
    context.beginPath();
    context.arc(x, y, 2 + (index % 3), 0, Math.PI * 2);
    context.fill();
  }
}

function drawPlayer() {
  const centerX = player.x + player.width / 2;
  const step = player.grounded && player.velocityX !== 0
    ? Math.sin(player.walkTime) * 3
    : 0;

  context.fillStyle = "rgb(2 6 23 / 35%)";
  context.beginPath();
  context.ellipse(centerX, player.y + player.height, 13, 3, 0, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.translate(centerX, player.y);
  context.scale(player.facing, 1);

  context.fillStyle = "#713f12";
  context.fillRect(-14, 15, 8, 14);
  context.fillStyle = "#fbbf24";
  context.fillRect(-13, 17, 5, 7);

  context.fillStyle = "#1d4ed8";
  context.fillRect(-7, 27 + step, 6, 10);
  context.fillRect(2, 27 - step, 6, 10);
  context.fillStyle = "#172554";
  context.fillRect(-8, 36 + step, 8, 4);
  context.fillRect(1, 36 - step, 8, 4);

  context.fillStyle = "#ea580c";
  context.fillRect(-9, 14, 18, 15);
  context.fillStyle = "#fdba74";
  context.fillRect(-7, 16, 14, 3);

  context.fillStyle = "#fed7aa";
  context.fillRect(-12, 17, 4, 10);
  context.fillRect(8, 17, 4, 10);
  context.fillRect(-5, 4, 10, 13);
  context.beginPath();
  context.arc(0, 9, 8, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#451a03";
  context.fillRect(-8, 3, 15, 5);
  context.fillRect(-8, 6, 3, 4);
  context.fillStyle = "#1f2937";
  context.fillRect(3, 9, 2, 2);

  context.restore();
}

function updateHud() {
  const textUpdates = [
    [hudLevel, `Level ${currentLevelIndex + 1}: ${levels[currentLevelIndex].name}`],
    [hudScore, String(Math.floor(elapsedTime + 1e-9))],
    [hudSurvived, formatTime(elapsedTime)],
    [hudRemaining, formatTime(remainingTime, true)],
    [hudGuidance, reachedRescue ? "Stay safe at the rescue point" : "Climb above the lava"],
  ];

  for (const [element, text] of textUpdates) {
    if (element.textContent !== text) {
      element.textContent = text;
    }
  }
}

function formatTime(seconds, roundUp = false) {
  const totalSeconds = Math.max(
    0,
    roundUp ? Math.ceil(seconds - 1e-9) : Math.floor(seconds + 1e-9),
  );
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function drawOverlay() {
  if (state !== "paused" && state !== "won" && state !== "lost") {
    return;
  }

  context.fillStyle = "rgb(2 6 23 / 68%)";
  context.fillRect(0, 0, width, height);
  context.textAlign = "center";
  context.fillStyle = state === "won" ? "#6ee7b7" : "#f8fafc";
  context.font = "700 38px system-ui, sans-serif";
  const hasNextLevel = currentLevelIndex < levels.length - 1;
  const title = state === "paused"
    ? "Paused"
    : state === "won"
      ? hasNextLevel ? "Level Complete!" : "Rescued!"
      : "Game Over";
  context.fillText(title, width / 2, height / 2 - 8);
  context.fillStyle = "#e2e8f0";
  context.font = "18px system-ui, sans-serif";
  context.fillText(
    state === "paused"
      ? "Press Esc to continue"
      : state === "won" && hasNextLevel
        ? `Press Enter for Level ${currentLevelIndex + 2}`
        : "Press R to play again",
    width / 2,
    height / 2 + 28,
  );
}

function render(time) {
  drawBackground(time);
  drawPlatforms();
  drawLavaGlow(time);
  drawLava(time);
  drawObstacles(time);
  drawPlayer();
  updateHud();
  drawOverlay();
}

function gameLoop(timestamp) {
  const deltaTime = lastFrameTime === 0
    ? 0
    : Math.min((timestamp - lastFrameTime) / 1000, 0.05);
  lastFrameTime = timestamp;

  if (state === "playing") {
    gameTime += deltaTime;
  }

  update(deltaTime, gameTime);
  render(gameTime);
  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", handleKeyDown);
document.addEventListener("keyup", handleKeyUp);
playButton.addEventListener("click", () => {
  activateAudio();
  startLevel(currentLevelIndex);
});
pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", () => {
  activateAudio();
  restartGame();
});
nextLevelButton.addEventListener("click", () => {
  activateAudio();
  continueToNextLevel();
});
state = "menu";
setStatus("Ready to play");
playButton.focus();
requestAnimationFrame(gameLoop);
