const character = document.getElementById("character");
const block = document.getElementById("block");
const scoreValue = document.getElementById("scoreValue");
const bestValue = document.getElementById("bestValue");
const overlay = document.getElementById("overlay");
const finalScore = document.getElementById("finalScore");
const restartBtn = document.getElementById("restart");
let running = true;
let scoreStart = performance.now();
let rafId = null;
let jumpCount = 0;
let jumpResetId = null;

const BEST_KEY = "dino_jump_best_v1";
const getBest = () => Number.parseInt(localStorage.getItem(BEST_KEY) || "0", 10);
const setBest = (n) => localStorage.setItem(BEST_KEY, String(n));

function setOverlayVisible(visible) {
  overlay.classList.toggle("hidden", !visible);
}

function currentScore(now) {
  // ~10 points per second
  return Math.max(0, Math.floor((now - scoreStart) / 100));
}

function shrinkRect(rect, factor = 0.5) {
  const dw = rect.width * (1 - factor) * 0.5;
  const dh = rect.height * (1 - factor) * 0.5;
  return {
    left: rect.left + dw,
    right: rect.right - dw,
    top: rect.top + dh,
    bottom: rect.bottom - dh,
  };
}

function isOverlapping(a, b) {
  const aTight = shrinkRect(a, 0.5);
  const bTight = shrinkRect(b, 0.5);

  return !(
    aTight.right < bTight.left ||
    aTight.left > bTight.right ||
    aTight.bottom < bTight.top ||
    aTight.top > bTight.bottom
  );
}

function jump() {
  if (!running) return;
  if (jumpCount >= 2) return;

  // Restart the jump animation so the second jump "boosts" upward again
  character.classList.remove("jump");
  // force reflow
  // eslint-disable-next-line no-unused-expressions
  character.offsetWidth;
  character.classList.add("jump");

  jumpCount += 1;

  if (jumpResetId) window.clearTimeout(jumpResetId);
  // When the animation finishes, we're back on the ground → reset count
  jumpResetId = window.setTimeout(() => {
    character.classList.remove("jump");
    jumpCount = 0;
  }, 600);
}

function gameOver(score) {
  if (!running) return;
  running = false;

  block.style.animationPlayState = "paused";
  setOverlayVisible(true);
  finalScore.textContent = String(score);

  const best = getBest();
  if (score > best) setBest(score);
  bestValue.textContent = String(Math.max(score, best));

  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
}

function restart() {
  running = true;
  scoreStart = performance.now();
  scoreValue.textContent = "0";
  setOverlayVisible(false);
  character.classList.remove("jump");
  jumpCount = 0;

  // Restart cactus animation cleanly
  block.style.animation = "none";
  block.offsetHeight; // reflow
  block.style.animation = "";
  block.style.animationPlayState = "running";

  loop();
}

function loop() {
  const now = performance.now();
  const score = currentScore(now);
  scoreValue.textContent = String(score);

  const dinoRect = character.getBoundingClientRect();
  const cactusRect = block.getBoundingClientRect();

  // Tightened hit-boxes to avoid "ghost" collisions
  if (isOverlapping(dinoRect, cactusRect)) {
    gameOver(score);
    return;
  }

  rafId = requestAnimationFrame(loop);
}

function onAction(e) {
  // Prevent Space from scrolling the page
  if (e?.code === "Space" || e?.code === "ArrowUp") e.preventDefault();

  if (!running) return;
  jump();
}

// Init HUD
bestValue.textContent = String(getBest());
setOverlayVisible(false);

// Start the game loop
loop();

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") onAction(e);
});

document.addEventListener("pointerdown", (e) => {
  // Ignore clicks on the restart button (overlay handles it)
  if (e.target === restartBtn) return;
  onAction(e);
});

restartBtn.addEventListener("click", restart);

