const canvas = document.getElementById("game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas could not be found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("A 2D canvas context is not available.");
}

context.fillStyle = "#0b1220";
context.fillRect(0, 0, canvas.width, canvas.height);

context.fillStyle = "#fb923c";
context.font = "700 32px system-ui, sans-serif";
context.textAlign = "center";
context.fillText("Lava Survival", canvas.width / 2, canvas.height / 2 - 12);

context.fillStyle = "#d1d5db";
context.font = "18px system-ui, sans-serif";
context.fillText("Game setup ready", canvas.width / 2, canvas.height / 2 + 24);
