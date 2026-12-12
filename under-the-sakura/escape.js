const afterHours = new URLSearchParams(location.search).get("mode") === "after-hours";
const interference = document.querySelector("#interference");
const transmissions = [
  "Emergency channel · Unidentified signal detected.",
  "Unknown voice · Station in range. Press E to identify it.",
  "Unknown voice · Follow my signal. Leave the gate alone.",
  "Unknown voice · The south gate is open. Stay with me."
];

if (afterHours) {
  document.body.classList.add("after-hours");
  document.title = "ADA Escape: After Hours";
  document.querySelector("#escape-title").textContent = document.title;
  document.querySelector(".escape-lede").textContent =
    "The campus is empty. Scan three stations, collect their tokens, and get to the south gate.";
  const modeLink = document.querySelector("#escape-mode");
  modeLink.href = "play.html";
  modeLink.textContent = "Play original";
  interference.hidden = false;
}

const canvas = document.querySelector("#campus-map");
const ctx = canvas.getContext("2d");
const roomDialog = document.querySelector("#room-dialog");
const roomContent = document.querySelector("#room-content");
const restartDialog = document.querySelector("#restart-dialog");
const guideDialog = document.querySelector("#guide-dialog");
const status = document.querySelector("#game-status");
const runButton = document.querySelector("#run-button");
const guidePathButton = document.querySelector("#guide-path-button");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const mapSize = { width: canvas.width, height: canvas.height };
const campusBuildings = [
  { id: "student", x: 62, y: 270, w: 142, h: 85, label: "STUDENT CENTER", marker: "SC", wall: "#776456", roof: "#403239", accent: "#e98cae" },
  { id: "d", x: 350, y: 73, w: 118, h: 105, label: "BUILDING D", marker: "D", wall: "#6d6a64", roof: "#37363b", accent: "#c5a5cc" },
  { id: "e", x: 525, y: 68, w: 310, h: 187, label: "E125 AUDITORIUM", marker: "E", wall: "#77535b", roof: "#382b37", accent: "#e5aa66" },
  { id: "b", x: 314, y: 264, w: 137, h: 92, label: "BUILDING B", marker: "B", wall: "#797065", roof: "#403941", accent: "#e5aa66" },
  { id: "a", x: 74, y: 368, w: 155, h: 127, label: "BUILDING A", marker: "A", wall: "#62736d", roof: "#30423d", accent: "#78b4b1" },
  { id: "c", x: 380, y: 385, w: 150, h: 107, label: "BUILDING C", marker: "C", wall: "#805763", roof: "#40303b", accent: "#e98cae" }
];
const rooms = [
  { id: "logic", x: 680, y: 275, name: "Logic Lab", project: portfolio.projects[0], color: "#e5aa66" },
  { id: "code", x: 460, y: 520, name: "Teaching Studio", project: portfolio.projects[1], color: "#e98cae" },
  { id: "ev3", x: 270, y: 510, name: "Robotics Lab", project: portfolio.projects[2], color: "#78b4b1" }
];
const exit = { x: 460, y: 575 };
const safeZones = [{ x: 40, y: 36, w: 820, h: 550 }];
const solidZones = [
  ...campusBuildings.map(({ x, y, w, h }) => ({ x: x - 5, y: y - 5, w: w + 10, h: h + 18 })),
  { x: 725, y: 385, w: 88, h: 68 }
];
const playerStart = { x: 50, y: 520 };
const player = { ...playerStart, direction: "down", moving: false };
const playerSkins = [
  { name: "Sakura", coat: "#b97798", dark: "#5c3448", trim: "#e3a8b8", bag: "#7e4c69" },
  { name: "Teal", coat: "#4f9b94", dark: "#285b59", trim: "#b1e4d7", bag: "#377b75" }
];
const held = new Set();
const collected = new Set();
const achievementsById = Object.fromEntries(portfolio.achievements.map(item => [item.id, item]));
const stationState = Object.fromEntries(rooms.map(room => [room.id, "undetected"]));
const stationArt = Object.fromEntries(portfolio.projects.map(project => {
  const image = new Image();
  image.src = project.art;
  image.addEventListener("load", () => drawMap(performance.now()));
  return [project.id, image];
}));
const missionDialog = document.querySelector("#mission-dialog");
const missionContent = document.querySelector("#mission-content");
const labels = {
  gardens: "ADA Gardens",
  studentCenter: "Student Center",
  buildingA: "Building A · EV3 Track",
  buildingB: "Building B",
  buildingC: "Building C · Teaching Studio",
  buildingD: "Building D",
  welcomeCenter: "Welcome Center",
  e125: "Building E · E125 Auditorium",
  hall: "Central Campus Path",
  logic: "E125 Auditorium · Logic Lab",
  code: "Building C · Teaching Studio",
  ev3: "Building A · EV3 Track",
  exit: "South Gate"
};
let nearby = null;
let returnFocus = canvas;
let missionReturnFocus = null;
let startedAt = null;
let elapsedMs = 0;
const checkpointKey = afterHours ? "ada-escape:after-hours:checkpoint:v1" : "ada-escape:checkpoint:v1";
function elapsedTime(now = performance.now()) {
  return elapsedMs + (startedAt === null ? 0 : Math.max(0, now - startedAt));
}
function stopClock() {
  elapsedMs = elapsedTime();
  startedAt = null;
}
function saveCheckpoint() {
  try {
    localStorage.setItem(checkpointKey, JSON.stringify({
      stations: stationState, x: player.x, y: player.y, skin: playerSkinIndex,
      elapsed: Math.round(elapsedTime()), won
    }));
  } catch {}
}
function restoreCheckpoint() {
  try {
    const saved = JSON.parse(localStorage.getItem(checkpointKey));
    if (!saved || !saved.stations || typeof saved.stations !== "object") return;
    for (const room of rooms) {
      const state = saved.stations[room.id];
      if (state === "discovered" || state === "solved") stationState[room.id] = state;
      if (state === "solved") collected.add(room.id);
    }
    if (Number.isFinite(saved.x) && Number.isFinite(saved.y) && canStand(saved.x, saved.y)) {
      player.x = saved.x;
      player.y = saved.y;
    }
    if (Number.isInteger(saved.skin) && playerSkins[saved.skin]) playerSkinIndex = saved.skin;
    if (Number.isSafeInteger(saved.elapsed) && saved.elapsed >= 0) elapsedMs = saved.elapsed;
    won = saved.won === true && collected.size === rooms.length;
    if (elapsedMs || collected.size) setStatus("Welcome back. Your campus progress has been restored.");
  } catch {}
}
let won = false;
let exitOpening = false;
let guideReturnFocus = null;
let autoWalkPath = [];
let autoWalkIndex = 0;
let autoWalkAction = null;
let guidePath = [];
let guidePathExpiresAt = 0;
let playerSkinIndex = 0;
let exitTimer = 0;
let lastFrame = performance.now();
let logicInputs = [0, 0];
let logicTests = new Set();
let boatCommands = [];
let robotCommands = [];
let robotRunId = 0;
let robotTimer = 0;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const text = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const floorPointInZone = (x, y) => safeZones.some(zone =>
  x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h
);
const pointInSolidZone = (x, y) => solidZones.some(zone =>
  x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h
);
const canStand = (x, y) => {
  const radius = 9;
  return [
    [x - radius, y - radius], [x + radius, y - radius],
    [x - radius, y + radius], [x + radius, y + radius]
  ].every(([px, py]) => floorPointInZone(px, py) && !pointInSolidZone(px, py));
};
const pathGrid = {
  step: 12,
  columns: Math.ceil(mapSize.width / 12),
  rows: Math.ceil(mapSize.height / 12)
};
const pathWalkability = new Uint8Array(pathGrid.columns * pathGrid.rows);

function cellPoint(index) {
  const column = index % pathGrid.columns;
  const row = Math.floor(index / pathGrid.columns);
  return { x: (column + 0.5) * pathGrid.step, y: (row + 0.5) * pathGrid.step };
}

function isWalkableCell(index) {
  if (!pathWalkability[index]) {
    const point = cellPoint(index);
    pathWalkability[index] = canStand(point.x, point.y) ? 1 : 2;
  }
  return pathWalkability[index] === 1;
}

function nearestWalkableCell(x, y) {
  let nearest = -1;
  let shortest = Infinity;
  for (let index = 0; index < pathWalkability.length; index++) {
    if (!isWalkableCell(index)) continue;
    const point = cellPoint(index);
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (distance < shortest) {
      shortest = distance;
      nearest = index;
    }
  }
  return nearest;
}

function findWalkPath(x, y) {
  const start = nearestWalkableCell(player.x, player.y);
  const destination = nearestWalkableCell(x, y);
  if (start < 0 || destination < 0) return null;

  const previous = new Int32Array(pathWalkability.length);
  previous.fill(-2);
  previous[start] = -1;
  const queue = new Int32Array(pathWalkability.length);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;

  while (head < tail && previous[destination] === -2) {
    const current = queue[head++];
    const column = current % pathGrid.columns;
    const row = Math.floor(current / pathGrid.columns);
    const neighbors = [
      column + 1 < pathGrid.columns ? current + 1 : -1,
      row + 1 < pathGrid.rows ? current + pathGrid.columns : -1,
      column > 0 ? current - 1 : -1,
      row > 0 ? current - pathGrid.columns : -1
    ];
    for (const neighbor of neighbors) {
      if (neighbor < 0 || previous[neighbor] !== -2 || !isWalkableCell(neighbor)) continue;
      previous[neighbor] = current;
      queue[tail++] = neighbor;
    }
  }
  if (previous[destination] === -2) return null;

  const path = [];
  for (let current = destination; current !== start; current = previous[current]) {
    path.push(cellPoint(current));
  }
  const first = cellPoint(start);
  if (player.x !== first.x || player.y !== first.y) path.push(first);
  return path.reverse();
}

function getLocation(x, y) {
  if (Math.hypot(x - exit.x, y - exit.y) < 52) return "exit";
  if (x > 500 && y < 325) return stationState.logic === "undetected" ? "e125" : "logic";
  if (x > 590 && y > 255) return "gardens";
  if (x >= 420 && x <= 510 && y >= 490 && y <= 545) return stationState.code === "undetected" ? "buildingC" : "code";
  if (x > 515 && y > 350 && y < 520) return stationState.code === "undetected" ? "buildingC" : "code";
  if (x < 300 && y > 340) return stationState.ev3 === "undetected" ? "buildingA" : "ev3";
  if (x >= 250 && x < 385 && y >= 180 && y < 215) return "welcomeCenter";
  if (x >= 285 && x < 480 && y < 235) return "buildingD";
  if (x >= 285 && x <= 475 && y < 365) return "buildingB";
  if (x < 250 && y < 365) return "studentCenter";
  return "hall";
}

function setStatus(message) {
  status.textContent = message;
}

function updateObjective() {
  const count = collected.size;
  document.querySelector("#token-count").textContent = String(count);
  document.querySelector("#log-count").textContent = `${count}/3`;
  renderTokenList();
  const remaining = rooms.filter(room => !collected.has(room.id));
  if (won) {
    document.querySelector("#objective-title").textContent = "Campus escape complete";
    document.querySelector("#objective-copy").textContent = "Open the mission log to revisit your projects, or start a new escape.";
  } else if (count === 3) {
    document.querySelector("#objective-title").textContent = "All tokens found";
    document.querySelector("#objective-copy").textContent = "All stations are solved. The south exit is now unlocked.";
  } else {
    document.querySelector("#objective-title").textContent = count === 0
      ? (remaining.some(room => stationState[room.id] === "discovered") ? "Solve your first station" : "Find your first station")
      : `${3 - count} access token${3 - count === 1 ? "" : "s"} to go`;
    document.querySelector("#objective-copy").textContent = count === 0
      ? "Follow the scanner, identify a hidden station, and solve its puzzle."
      : `Stations remaining: ${remaining.length}. Solve them in any order.`;
  }
}

function renderTokenList() {
  document.querySelector("#token-list").innerHTML = rooms.map((room, index) => {
    const prize = achievementsById[room.project.prizeId];
    const state = stationState[room.id];
    const title = state === "undetected" ? `Unknown Station 0${index + 1}` : room.project.title;
    const prizeLabel = state === "solved" ? `Prize: ${prize.title}`
      : state === "discovered" ? "Prize: solve to unlock" : "Scan to identify";
    return `<li class="token-card ${state === "solved" ? "is-earned" : ""}" data-token="${text(room.id)}">
      <span class="token-glyph" aria-hidden="true">${room.id === "logic" ? "⌁" : room.id === "code" ? "↗" : "⚙"}</span>
      <span class="token-copy"><strong>${text(title)}</strong><small>${text(prizeLabel)}</small></span>
      <span class="token-state">${text(state.toUpperCase())}</span>
    </li>`;
  }).join("");
}

function startClock() {
  if (startedAt === null && !won && !document.hidden) startedAt = performance.now();
}

function updateClock(now) {
  const seconds = Math.floor(elapsedTime(now) / 1000);
  const minutes = Math.floor(seconds / 60);
  const clock = document.querySelector("#timer");
  const value = `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  if (clock.textContent !== value) clock.textContent = value;
}

function roundedRect(context, x, y, width, height, radius, fill, stroke) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.stroke();
  }
}

function drawLightPool(x, y, radius, tint = "255, 210, 145") {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(${tint}, 0.24)`);
  glow.addColorStop(0.42, `rgba(${tint}, 0.11)`);
  glow.addColorStop(1, `rgba(${tint}, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawTree(x, y, scale = 1, blossoms = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  ctx.fillStyle = "#17131a";
  ctx.beginPath();
  ctx.ellipse(5, 10, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#684733";
  ctx.fillRect(-4, -10, 10, 23);
  ctx.fillStyle = "#a36b43";
  ctx.fillRect(-1, -8, 3, 17);
  ctx.fillStyle = "#244034";
  ctx.fillRect(-20, -34, 40, 28);
  ctx.fillRect(-15, -43, 30, 16);
  ctx.fillRect(-27, -28, 16, 20);
  ctx.fillRect(11, -29, 16, 21);
  ctx.fillStyle = "#376349";
  ctx.fillRect(-14, -38, 27, 16);
  ctx.fillRect(-22, -25, 17, 12);
  ctx.fillRect(7, -27, 16, 13);
  ctx.fillStyle = "#699263";
  ctx.fillRect(-11, -35, 8, 4);
  ctx.fillRect(4, -31, 7, 4);
  ctx.fillStyle = "#193329";
  ctx.fillRect(-17, -12, 8, 5);
  ctx.fillRect(11, -13, 8, 5);
  if (blossoms) {
    ctx.fillStyle = "#f3b4ca";
    ctx.fillRect(-17, -31, 4, 4);
    ctx.fillRect(7, -38, 4, 4);
    ctx.fillRect(16, -22, 4, 4);
    ctx.fillStyle = "#ffe1a3";
    ctx.fillRect(-4, -26, 3, 3);
  }
  ctx.restore();
}

function drawLamp(x, y, accent = "#ffd693") {
  drawLightPool(x, y - 5, 58, "255, 207, 142");
  ctx.fillStyle = "#17131b";
  ctx.fillRect(x - 3, y - 2, 7, 17);
  ctx.fillStyle = "#796454";
  ctx.fillRect(x - 2, y - 8, 4, 17);
  ctx.fillStyle = accent;
  ctx.fillRect(x - 5, y - 13, 10, 7);
  ctx.fillStyle = "#fff2ca";
  ctx.fillRect(x - 2, y - 12, 4, 3);
}

function drawBench(x, y, width = 30) {
  ctx.fillStyle = "#16121a";
  ctx.fillRect(x + 2, y + 7, width, 6);
  ctx.fillStyle = "#5b392e";
  ctx.fillRect(x, y, width, 7);
  ctx.fillStyle = "#ad734d";
  ctx.fillRect(x + 2, y + 1, width - 4, 2);
  ctx.fillStyle = "#382b2d";
  ctx.fillRect(x + 4, y + 7, 3, 7);
  ctx.fillRect(x + width - 7, y + 7, 3, 7);
}

function drawCampusBuilding(building) {
  const { x, y, w, h, label, marker, wall, roof, accent } = building;
  ctx.fillStyle = "#111019";
  ctx.fillRect(x + 8, y + 14, w, h);
  ctx.fillStyle = wall;
  ctx.fillRect(x, y + 5, w - 9, h - 17);
  ctx.beginPath();
  ctx.moveTo(x + w - 18, y + 8);
  ctx.lineTo(x + w + 4, y + 17);
  ctx.lineTo(x + w + 4, y + h - 3);
  ctx.lineTo(x + w - 18, y + h - 12);
  ctx.closePath();
  ctx.fillStyle = "#211c25";
  ctx.fill();
  ctx.fillStyle = roof;
  ctx.fillRect(x + 9, y + 12, w - 34, h - 48);
  ctx.fillStyle = "#ffffff0c";
  for (let roofY = y + 20; roofY < y + h - 47; roofY += 16) {
    ctx.fillRect(x + 15, roofY, w - 47, 2);
  }
  ctx.fillStyle = accent;
  ctx.fillRect(x + 10, y + 10, w - 36, 4);
  ctx.fillStyle = wall;
  ctx.fillRect(x + 5, y + h - 37, w - 19, 20);
  const windowCount = Math.max(1, Math.floor((w - 36) / 42));
  const windowGap = (w - 28) / windowCount;
  for (let index = 0; index < windowCount; index++) {
    const windowX = x + 11 + index * windowGap + (windowGap - 14) / 2;
    ctx.fillStyle = "#17141b";
    ctx.fillRect(windowX - 2, y + h - 33, 18, 13);
    ctx.fillStyle = "#81979a";
    ctx.fillRect(windowX, y + h - 31, 14, 9);
    ctx.fillStyle = index % 2 ? "#f0d496" : accent;
    ctx.fillRect(windowX + 2, y + h - 29, 4, 5);
  }
  const plaqueWidth = Math.min(w - 26, label.length * 7 + 34);
  const plaqueX = x + (w - plaqueWidth) / 2;
  ctx.fillStyle = "#17131c";
  ctx.fillRect(plaqueX, y + 19, plaqueWidth, 20);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(plaqueX + 1, y + 20, plaqueWidth - 2, 18);
  ctx.fillStyle = accent;
  ctx.font = "700 9px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(marker, plaqueX + 10, y + 33);
  ctx.fillStyle = "#fff1e9";
  ctx.font = "700 9px ui-monospace, monospace";
  ctx.fillText(label, plaqueX + plaqueWidth / 2 + 7, y + 33);
  const doorX = x + w / 2 - 11;
  ctx.fillStyle = "#17121a";
  ctx.fillRect(doorX - 4, y + h - 24, 30, 14);
  ctx.fillStyle = "#583f43";
  ctx.fillRect(doorX, y + h - 27, 22, 15);
  ctx.fillStyle = "#e8c98f";
  ctx.fillRect(doorX + 16, y + h - 21, 2, 2);
  ctx.fillStyle = "#81736b";
  ctx.fillRect(doorX - 7, y + h - 9, 36, 4);
  ctx.fillStyle = "#b5a394";
  ctx.fillRect(doorX - 4, y + h - 5, 30, 3);
}

function strokeCampusPath(drawPath, width) {
  ctx.save();
  ctx.beginPath();
  drawPath(ctx);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#191820";
  ctx.lineWidth = width + 10;
  ctx.stroke();
  ctx.strokeStyle = "#48474a";
  ctx.lineWidth = width + 4;
  ctx.stroke();
  ctx.strokeStyle = "#716a65";
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([2, 15]);
  ctx.strokeStyle = "#a39483";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawCampusPaths() {
  strokeCampusPath(path => {
    path.moveTo(35, 520);
    path.lineTo(270, 520);
    path.quadraticCurveTo(290, 465, 270, 405);
    path.quadraticCurveTo(263, 370, 280, 345);
    path.lineTo(282, 300);
    path.quadraticCurveTo(278, 260, 304, 232);
    path.lineTo(476, 232);
    path.quadraticCurveTo(513, 239, 520, 275);
    path.lineTo(665, 275);
  }, 38);
  strokeCampusPath(path => {
    path.moveTo(270, 520);
    path.lineTo(465, 520);
  }, 35);
  strokeCampusPath(path => {
    path.moveTo(405, 230);
    path.lineTo(405, 205);
  }, 25);
  strokeCampusPath(path => {
    path.moveTo(499, 289);
    path.quadraticCurveTo(550, 329, 559, 385);
    path.lineTo(560, 520);
    path.lineTo(465, 520);
    path.lineTo(460, 584);
  }, 35);
  strokeCampusPath(path => {
    path.moveTo(560, 445);
    path.quadraticCurveTo(636, 425, 690, 382);
    path.quadraticCurveTo(749, 340, 825, 365);
    path.quadraticCurveTo(852, 414, 806, 478);
    path.quadraticCurveTo(767, 531, 834, 557);
  }, 30);
  strokeCampusPath(path => {
    path.moveTo(665, 275);
    path.quadraticCurveTo(746, 271, 809, 320);
    path.quadraticCurveTo(844, 345, 825, 382);
  }, 26);
}

function drawAdaGardenGround() {
  ctx.beginPath();
  ctx.moveTo(590, 255);
  ctx.quadraticCurveTo(690, 221, 820, 273);
  ctx.quadraticCurveTo(873, 318, 857, 419);
  ctx.quadraticCurveTo(876, 502, 818, 576);
  ctx.quadraticCurveTo(715, 598, 634, 540);
  ctx.quadraticCurveTo(592, 486, 616, 417);
  ctx.quadraticCurveTo(578, 334, 590, 255);
  ctx.closePath();
  ctx.fillStyle = "#496944";
  ctx.fill();
  ctx.strokeStyle = "#9caa78";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "#71885d";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#263c43";
  ctx.beginPath();
  ctx.ellipse(771, 424, 48, 34, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d2bd8e";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "#6495a0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(771, 424, 38, 25, -0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#74a881";
  ctx.beginPath();
  ctx.ellipse(758, 414, 9, 5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(785, 435, 7, 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawAdaGardenProps(now) {
  for (let i = 0; i < 13; i++) {
    const x = 625 + (i * 47) % 220;
    const y = 290 + (i * 67) % 260;
    if (x > 718 && x < 820 && y > 382 && y < 466) continue;
    ctx.fillStyle = i % 2 ? "#e9b4c6" : "#f1d491";
    ctx.fillRect(x, y, 3, 3);
    ctx.fillStyle = "#8baa6e";
    ctx.fillRect(x + 2, y + 3, 2, 3);
  }
  drawTree(625, 340, 0.95, true);
  drawTree(838, 305, 1.05);
  drawTree(840, 492, 0.98, true);
  drawTree(641, 532, 0.95);
  drawTree(821, 548, 0.88, true);
  drawBench(672, 335, 34);
  drawBench(802, 477, 34);
  drawLamp(635, 398);
  drawLamp(831, 389, "#f7c8d6");
  drawCampusSign(684, 292, "G", "ADA GARDENS", "#9dbe79");
  if (!reducedMotion.matches) {
    const glintX = 757 + Math.sin(now / 480) * 22;
    ctx.fillStyle = "#d9eff0";
    ctx.fillRect(Math.round(glintX), 419, 3, 2);
  }
}

function drawCat(x, y, scale, now, coat, markings) {
  const idle = reducedMotion.matches ? 0 : Math.round(Math.sin(now / 310) * 2);
  const tail = reducedMotion.matches ? 0 : Math.round(Math.sin(now / 190) * 4);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + idle));
  ctx.scale(scale, scale);
  ctx.fillStyle = "#141018";
  ctx.beginPath();
  ctx.ellipse(0, 7, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = markings;
  ctx.fillRect(-17, -4, 7, 5);
  ctx.fillRect(-14, -8, 8, 5 + tail);
  ctx.fillStyle = coat;
  ctx.fillRect(-13, -7, 20, 13);
  ctx.fillRect(3, -11, 12, 12);
  ctx.beginPath();
  ctx.moveTo(4, -10); ctx.lineTo(5, -17); ctx.lineTo(10, -11);
  ctx.moveTo(11, -11); ctx.lineTo(16, -17); ctx.lineTo(16, -9);
  ctx.fill();
  ctx.fillStyle = "#eedcc6";
  ctx.fillRect(-8, -8, 6, 8);
  ctx.fillRect(5, -2, 8, 4);
  ctx.fillRect(-11, 4, 5, 5);
  ctx.fillRect(1, 4, 5, 5);
  ctx.fillStyle = "#25202a";
  ctx.fillRect(7, -7, 2, 2);
  ctx.fillRect(12, -7, 2, 2);
  ctx.fillStyle = "#e9a1aa";
  ctx.fillRect(9, -3, 3, 2);
  ctx.fillStyle = "#f4d493";
  ctx.fillRect(3, 9, 6, 2);
  ctx.restore();
}

function drawCrow(x, y, now, flying = false) {
  const flap = flying && !reducedMotion.matches ? Math.round(Math.sin(now / 72) * 5) : 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = "#17141b";
  ctx.fillRect(-8, -3, 14, 8);
  ctx.fillRect(2, -7, 8, 8);
  ctx.fillRect(8, -5, 5, 3);
  ctx.fillStyle = "#2e3037";
  ctx.fillRect(-7, -6 - flap, 10, 4 + Math.max(flap, 0));
  ctx.fillRect(0, -4 + Math.min(flap, 0), 9, 4 + Math.max(-flap, 0));
  ctx.fillStyle = "#dcae67";
  ctx.fillRect(12, -4, 4, 2);
  ctx.fillStyle = "#dbb879";
  ctx.fillRect(-3, 5, 1, 4);
  ctx.fillRect(3, 5, 1, 4);
  ctx.restore();
}

function drawCampusWildlife(now) {
  const wander = reducedMotion.matches ? 0 : Math.sin(now / 850) * 11;
  const bob = reducedMotion.matches ? 0 : Math.sin(now / 290) * 2;
  drawCat(681 + wander, 324 + bob, 0.9, now, "#c98f64", "#69463e");
  drawCat(815 - wander * 0.65, 519 - bob, 0.78, now, "#e1d6c1", "#49414d");
  drawCrow(302, 211, now);
  const flight = (now / 5200) % 1;
  drawCrow(447 + flight * 240, 296 + (reducedMotion.matches ? 0 : Math.sin(now / 240) * 9), now, true);
}

function drawProjectBanner(projectId, x, y, width, height) {
  const image = stationArt[projectId];
  if (!image?.complete || !image.naturalWidth) return;
  ctx.fillStyle = "#1a1420";
  ctx.fillRect(x - 5, y - 5, width + 10, height + 10);
  ctx.drawImage(image, 0, image.height * 0.1, image.width, image.height * 0.8, x, y, width, height);
}

function drawCampusBackground() {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, mapSize.width, mapSize.height);
  const ground = ctx.createLinearGradient(0, 0, 900, 620);
  ground.addColorStop(0, "#3d563a");
  ground.addColorStop(0.5, "#33513a");
  ground.addColorStop(1, "#293f34");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 900, 620);
  for (let i = 0; i < 310; i++) {
    const x = (i * 127 + 23) % 890;
    const y = (i * 79 + 9) % 610;
    ctx.fillStyle = i % 5 === 0 ? "#789461" : i % 3 === 0 ? "#466b4d" : "#294333";
    ctx.fillRect(x, y, i % 4 === 0 ? 4 : 2, i % 4 === 0 ? 2 : 3);
    if (i % 13 === 0) {
      ctx.fillStyle = "#e7b6c4";
      ctx.fillRect(x + 5, y + 1, 2, 2);
    }
  }

  ctx.fillStyle = "#29282e";
  ctx.fillRect(0, 0, 34, 620);
  ctx.fillStyle = "#77716d";
  ctx.fillRect(33, 0, 4, 620);
  ctx.fillStyle = "#c69b58";
  for (let y = 18; y < 610; y += 38) ctx.fillRect(17, y, 3, 15);
  drawAdaGardenGround();
  drawCampusPaths();
  campusBuildings.forEach(drawCampusBuilding);
}

let backgroundLayer;
function drawMap(now) {
  if (!backgroundLayer) {
    drawCampusBackground();
    backgroundLayer = document.createElement("canvas");
    backgroundLayer.width = canvas.width;
    backgroundLayer.height = canvas.height;
    backgroundLayer.getContext("2d").drawImage(canvas, 0, 0);
  } else {
    ctx.drawImage(backgroundLayer, 0, 0);
  }
  drawAdaGardenProps(now);
  drawCampusProps();
  drawCampusWildlife(now);
  if (stationState.logic !== "undetected") drawLogicDetails();
  if (stationState.code !== "undetected") drawTeachingDetails();
  if (stationState.ev3 !== "undetected") drawRoboticsDetails();
  drawExit();
  if (afterHours) drawNightLighting();
  drawScannerGuide(now);
  drawRoomMarkers();
  drawNavigationPath(now);
  drawAutoWalkTarget();
  drawPlayer(now);
  drawRobotGuide(now);
  if (exitOpening) drawExitEffect(now);
  drawCampusFrame();
}

function drawNightLighting() {
  const distanceToGate = Math.hypot(player.x - exit.x, player.y - exit.y);
  const blackout = collected.size === rooms.length ? Math.max(0, 1 - distanceToGate / 250) : 0;
  const light = ctx.createRadialGradient(player.x, player.y, 28, player.x, player.y, 220);
  light.addColorStop(0, "rgba(5, 8, 22, 0)");
  light.addColorStop(1, `rgba(5, 8, 22, ${0.38 + blackout * 0.42})`);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (collected.size === rooms.length) {
    const gateLight = ctx.createRadialGradient(exit.x, exit.y, 4, exit.x, exit.y, 48);
    gateLight.addColorStop(0, "rgba(253, 214, 135, 0.42)");
    gateLight.addColorStop(1, "rgba(253, 214, 135, 0)");
    ctx.fillStyle = gateLight;
    ctx.fillRect(exit.x - 48, exit.y - 48, 96, 96);
  }
}

function drawCampusFrame() {
  ctx.strokeStyle = "#141019";
  ctx.lineWidth = 12;
  ctx.strokeRect(4, 4, 892, 612);
  ctx.strokeStyle = "#bc90a3";
  ctx.lineWidth = 2;
  ctx.strokeRect(9, 9, 882, 602);
  ctx.strokeStyle = "#f3d09b";
  ctx.lineWidth = 3;
  for (const [x, y, dx, dy] of [[13, 13, 1, 1], [887, 13, -1, 1], [13, 607, 1, -1], [887, 607, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 16);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 16, y);
    ctx.stroke();
  }
}

function drawCampusSign(x, y, marker, label, accent) {
  const width = Math.max(70, label.length * 6 + 30);
  ctx.fillStyle = "#141019";
  ctx.fillRect(x + 3, y + 4, width, 19);
  ctx.fillStyle = "#211924";
  ctx.fillRect(x, y, width, 18);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, 16);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 4, y + 4, 12, 10);
  ctx.fillStyle = "#201621";
  ctx.font = "700 7px ui-monospace, monospace";
  ctx.fillText(marker, x + 6, y + 11);
  ctx.fillStyle = "#fff1e9";
  ctx.font = "700 8px ui-monospace, monospace";
  ctx.fillText(label, x + 20, y + 12);
}

function drawCampusProps() {
  drawTree(246, 326, 0.78, true);
  drawTree(244, 424, 0.72);
  drawTree(270, 472, 0.65, true);
  drawTree(479, 326, 0.78);
  drawTree(544, 350, 0.72, true);
  drawTree(365, 543, 0.76);
  drawLamp(250, 388);
  drawLamp(477, 371, "#f7c8d6");
  drawLamp(541, 527);
  drawBench(240, 304, 34);
  drawCampusSign(228, 555, "LIB", "LIBRARY", "#e5aa66");
  drawCampusSign(260, 190, "W", "WELCOME CENTER", "#78b4b1");
}

function drawLogicDetails() {
  drawProjectBanner("logic", 561, 111, 250, 51);
  const x = 603, y = 192;
  ctx.strokeStyle = "#e5aa66";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y + 8); ctx.lineTo(x + 48, y + 8); ctx.lineTo(x + 68, y + 28);
  ctx.moveTo(x, y + 52); ctx.lineTo(x + 48, y + 52); ctx.lineTo(x + 68, y + 30);
  ctx.moveTo(x + 68, y + 29); ctx.lineTo(x + 120, y + 29);
  ctx.stroke();
  ctx.fillStyle = "#6a4139";
  ctx.fillRect(x + 17, y - 5, 23, 22);
  ctx.strokeStyle = "#f0bf78";
  ctx.strokeRect(x + 17, y - 5, 23, 22);
  ctx.fillStyle = "#6a4139";
  ctx.fillRect(x + 17, y + 40, 23, 22);
  ctx.strokeRect(x + 17, y + 40, 23, 22);
  ctx.fillStyle = "#2a1b29";
  ctx.fillRect(x + 68, y + 12, 44, 37);
  ctx.strokeStyle = "#f0bf78";
  ctx.strokeRect(x + 68, y + 12, 44, 37);
  ctx.fillStyle = "#f4c578";
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.fillText("AND", x + 76, y + 35);
  ctx.fillStyle = collected.has("logic") ? "#ffe39b" : "#513844";
  ctx.fillRect(x + 128, y + 22, 18, 15);
}

function drawTeachingDetails() {
  drawProjectBanner("code", 395, 400, 118, 36);
  ctx.strokeStyle = "#be788f";
  ctx.lineWidth = 4;
  ctx.strokeRect(394, 447, 122, 34);
  ctx.strokeStyle = "#f3c6d3";
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 2;
  ctx.strokeRect(403, 454, 104, 20);
  ctx.setLineDash([]);
  ctx.fillStyle = "#f5d6e0";
  ctx.font = "700 8px ui-monospace, monospace";
  ctx.fillText("PLAN · TRY · REFLECT", 397, 442);
  ctx.fillStyle = "#f4d18e";
  ctx.fillRect(438, 458, 8, 6);
  ctx.fillRect(445, 454, 7, 7);
  ctx.fillRect(452, 458, 8, 6);
}

function drawRoboticsDetails() {
  drawProjectBanner("ev3", 79, 468, 254, 44);
  ctx.strokeStyle = "#d9c39d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(79, 536); ctx.lineTo(312, 536); ctx.lineTo(312, 547); ctx.lineTo(105, 547);
  ctx.stroke();
  ctx.strokeStyle = "#72abae";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#efe4d5";
  ctx.fillRect(157, 521, 43, 20);
  ctx.strokeStyle = "#6db1b5";
  ctx.strokeRect(157, 521, 43, 20);
  ctx.fillStyle = "#344b57";
  ctx.fillRect(164, 525, 22, 8);
  ctx.strokeStyle = "#91c8c9";
  ctx.strokeRect(164, 525, 22, 8);
  ctx.fillStyle = "#e68383";
  ctx.fillRect(153, 525, 4, 12);
  ctx.fillRect(200, 525, 4, 12);
  ctx.fillStyle = "#ecedf0";
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.fillText("EV3 TRACK", 230, 534);
}

function drawExit() {
  const open = collected.size === 3;
  const glow = open ? "#f5d593" : "#6e5268";
  drawLightPool(460, 558, open ? 96 : 46, open ? "255, 216, 146" : "193, 139, 165");
  ctx.fillStyle = "#16121a";
  ctx.fillRect(421, 541, 79, 48);
  ctx.fillStyle = "#5a4650";
  ctx.fillRect(427, 547, 66, 34);
  ctx.fillStyle = "#342630";
  for (let x = 432; x < 490; x += 10) ctx.fillRect(x, 552, 5, 24);
  ctx.fillStyle = "#231a28";
  ctx.fillRect(429, 545, 62, 36);
  ctx.fillStyle = glow;
  ctx.fillRect(429, 545, 62, 3);
  ctx.fillRect(431, 547, 58, 4);
  ctx.fillRect(431, 577, 58, 4);
  ctx.fillRect(431, 547, 4, 34);
  ctx.fillRect(485, 547, 4, 34);
  ctx.fillStyle = "#e6c286";
  ctx.fillRect(426, 542, 6, 5);
  ctx.fillRect(488, 542, 6, 5);
  ctx.fillStyle = open ? "#ffe9b2" : "#bd849c";
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(open ? "EXIT OPEN" : "EXIT · 3 TOKENS", 460, 538);
  ctx.textAlign = "left";
}

function nearestUnsolvedStation(x = player.x, y = player.y) {
  return rooms
    .filter(room => stationState[room.id] !== "solved")
    .map(room => ({ room, distance: Math.hypot(room.x - x, room.y - y) }))
    .sort((a, b) => a.distance - b.distance)[0] || null;
}

function drawScannerGuide(now) {
  const target = nearestUnsolvedStation();
  if (!target) return;
  const dx = target.room.x - player.x, dy = target.room.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (!distance) return;
  const visibleLength = Math.min(distance - 22, 145);
  ctx.fillStyle = "#f3d09b";
  for (let offset = 32; offset < visibleLength; offset += 19) {
    const pulse = reducedMotion.matches ? 0 : Math.round(Math.sin(now / 170 + offset) * 2);
    ctx.fillRect(
      Math.round(player.x + dx / distance * offset),
      Math.round(player.y + dy / distance * offset + pulse),
      4,
      4
    );
  }
}

function drawRoomMarkers() {
  for (const room of rooms) {
    const stationStatus = stationState[room.id];
    if (stationStatus === "undetected") continue;
    const earned = stationStatus === "solved";
    const pulse = reducedMotion.matches ? 0 : Math.sin(performance.now() / 360) * 2;
    ctx.fillStyle = "#211722";
    ctx.fillRect(room.x - 15 - pulse, room.y - 15 - pulse, 30 + pulse * 2, 30 + pulse * 2);
    ctx.fillStyle = earned ? "#efd29b" : room.color;
    ctx.fillRect(room.x - 11, room.y - 11, 22, 22);
    ctx.fillStyle = "#241823";
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(earned ? "✓" : "!", room.x, room.y + 5);
  }
  ctx.textAlign = "left";
}

function drawAutoWalkTarget() {
  if (!autoWalkPath.length) return;
  const target = autoWalkPath[autoWalkPath.length - 1];
  ctx.strokeStyle = "#f4bfd0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f4bfd0";
  ctx.fillRect(target.x - 2, target.y - 2, 4, 4);
}

function drawNavigationPath(now) {
  if (!guidePath.length || now >= guidePathExpiresAt) return;
  const destination = guidePath[guidePath.length - 1];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  guidePath.forEach(point => ctx.lineTo(point.x, point.y));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = "#201723";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = "#f3bdd0";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#ffe4a6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(destination.x, destination.y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(now) {
  const bob = player.moving && !reducedMotion.matches ? Math.round(Math.sin(now / 48) * 2) : 0;
  const skin = playerSkins[playerSkinIndex];
  ctx.fillStyle = "#130f18";
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + 4, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#37223b";
  ctx.fillRect(player.x - 8, player.y - 14 + bob, 7, 17);
  ctx.fillRect(player.x + 1, player.y - 14 + bob, 7, 17);
  ctx.fillStyle = "#b47b60";
  ctx.fillRect(player.x - 8, player.y + bob, 7, 3);
  ctx.fillRect(player.x + 1, player.y + bob, 7, 3);
  ctx.fillStyle = "#f0d7b6";
  ctx.fillRect(player.x - 9, player.y + bob, 7, 3);
  ctx.fillRect(player.x + 1, player.y + bob, 7, 3);
  ctx.fillStyle = skin.dark;
  ctx.fillRect(player.x - 12, player.y - 27 + bob, 5, 14);
  ctx.fillStyle = skin.coat;
  ctx.fillRect(player.x - 10, player.y - 27 + bob, 20, 15);
  ctx.fillRect(player.x - 7, player.y - 31 + bob, 14, 5);
  ctx.fillStyle = skin.trim;
  ctx.fillRect(player.x - 8, player.y - 24 + bob, 8, 2);
  ctx.fillStyle = skin.bag;
  ctx.fillRect(player.x + 5, player.y - 25 + bob, 4, 10);
  ctx.fillStyle = "#f0c39b";
  ctx.fillRect(player.x - 7, player.y - 42 + bob, 14, 13);
  ctx.fillStyle = "#513046";
  ctx.fillRect(player.x - 9, player.y - 44 + bob, 18, 7);
  ctx.fillRect(player.x - 11, player.y - 39 + bob, 4, 8);
  ctx.fillStyle = "#7e4e67";
  ctx.fillRect(player.x - 7, player.y - 44 + bob, 10, 3);
  ctx.fillStyle = "#f7e8d9";
  if (player.direction !== "up") {
    ctx.fillRect(player.x - 3, player.y - 38 + bob, 2, 2);
    ctx.fillRect(player.x + 2, player.y - 38 + bob, 2, 2);
  }
  ctx.fillStyle = "#302039";
  ctx.fillRect(player.x + (player.direction === "left" ? -11 : 9), player.y - 23 + bob, 3, 10);
  ctx.fillStyle = "#f5d894";
  ctx.fillRect(player.x + (player.direction === "left" ? -12 : 9), player.y - 21 + bob, 3, 4);
}

function drawRobotGuide(now) {
  const side = player.direction === "left" ? 18 : -18;
  const x = Math.round(player.x + side);
  const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(now / 260) * 1.5);
  const y = Math.round(player.y - 7 + bob);
  ctx.fillStyle = "#15121b";
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c283c";
  ctx.fillRect(x - 7, y - 6, 14, 13);
  ctx.fillStyle = "#5a526d";
  ctx.fillRect(x - 5, y - 9, 10, 4);
  ctx.fillStyle = "#80d0c0";
  ctx.fillRect(x - 5, y - 3, 10, 5);
  ctx.fillStyle = "#f3bfd0";
  ctx.fillRect(x - 3, y - 2, 2, 2);
  ctx.fillRect(x + 2, y - 2, 2, 2);
  ctx.fillStyle = "#e6bd77";
  ctx.fillRect(x - 1, y - 12, 2, 4);
  ctx.fillRect(x - 2, y - 13, 4, 2);
  ctx.fillStyle = "#72647f";
  ctx.fillRect(x - 5, y + 7, 3, 3);
  ctx.fillRect(x + 2, y + 7, 3, 3);
}

function drawExitEffect(now) {
  const phase = reducedMotion.matches ? 1 : Math.min(1, (now - exitOpening) / 1400);
  ctx.fillStyle = `rgba(255, 213, 147, ${0.08 + Math.sin(now / 80) * 0.035})`;
  ctx.fillRect(419, 531 - phase * 25, 82, 70 + phase * 25);
  for (let i = 0; i < 17; i++) {
    const x = 425 + (i * 29 % 70);
    const y = 578 - ((now / 8 + i * 31) % 100);
    ctx.fillStyle = i % 2 ? "#f4c9d8" : "#ffe1a3";
    ctx.fillRect(x, y, 3, 3);
  }
}

function updateNear() {
  let next = null;
  let shortest = 42;
  for (const room of rooms) {
    const distance = Math.hypot(player.x - room.x, player.y - room.y);
    if (distance < shortest) {
      shortest = distance;
      next = room;
    }
  }
  const exitDistance = Math.hypot(player.x - exit.x, player.y - exit.y);
  if (exitDistance < shortest) next = { id: "exit", name: "South Gate", distance: exitDistance };
  const changed = (nearby?.id || "") !== (next?.id || "");
  nearby = next;
  const cue = document.querySelector("#map-cue");
  const interact = document.querySelector("#interact-button");
  const scan = document.querySelector("#scan-button");
  cue.hidden = !nearby || won;
  interact.disabled = !nearby || won;
  if (nearby && !won) {
    const state = nearby.id === "exit" ? "exit" : stationState[nearby.id];
    const cueText = nearby.id === "exit" && collected.size < 3
      ? `Exit locked · ${3 - collected.size} token${collected.size === 2 ? "" : "s"} still needed`
      : nearby.id === "exit" ? "Press Enter to leave campus"
        : state === "undetected" ? "Hidden station · Scan signal"
          : state === "discovered" ? `${nearby.name} identified · press Enter to open`
            : `${nearby.name} solved · see Mission Log`;
    if (cue.textContent !== cueText) cue.textContent = cueText;
    const buttonText = nearby.id === "exit" ? "Open exit"
      : state === "discovered" ? `Enter ${nearby.name}` : state === "solved" ? "Station solved" : "Scan station";
    if (interact.dataset.label !== buttonText) {
      interact.innerHTML = `<span class="action-key" aria-hidden="true">A</span><span>${text(buttonText)}</span>`;
      interact.setAttribute("aria-label", `Action: ${buttonText}. Press Enter or Space.`);
      interact.dataset.label = buttonText;
    }
  } else if (interact.dataset.label !== "Action") {
    interact.innerHTML = `<span class="action-key" aria-hidden="true">A</span><span>Action</span>`;
    interact.setAttribute("aria-label", "Action. Press Enter or Space.");
    interact.dataset.label = "Action";
  }
  const stationInRange = nearby && nearby.id !== "exit";
  const stationStatus = stationInRange ? stationState[nearby.id] : "";
  const scanLabel = stationStatus === "discovered" ? "Open puzzle"
    : stationStatus === "solved" ? "Solved" : "Scan";
  if (scan.textContent !== `${scanLabel} E`) scan.innerHTML = `${scanLabel} <kbd>E</kbd>`;
  scan.disabled = !stationInRange || stationStatus === "solved" || won;
  document.querySelector("#location-label").textContent = labels[getLocation(player.x, player.y)];
  if (changed && next && next.id !== "exit") {
    const stationStatus = stationState[next.id];
    setStatus(stationStatus === "undetected"
      ? `An unknown signal is close. Press E or Scan to identify the station.`
      : stationStatus === "discovered"
        ? `${next.name} identified. Press Enter to open its puzzle.`
        : `${next.name} solved. Its project recap is in the Mission Log.`);
  }
  if (changed && next?.id === "exit") {
    setStatus(collected.size === 3
      ? "All three tokens are ready. Find the south gate to make your escape."
      : `The south gate needs all three tokens. ${3 - collected.size} still to find.`);
  }
  updateScanner();
}

function compassDirection(dx, dy) {
  const horizontal = Math.abs(dx) < 18 ? "" : dx > 0 ? "east" : "west";
  const vertical = Math.abs(dy) < 18 ? "" : dy > 0 ? "south" : "north";
  return vertical && horizontal ? `${vertical}-${horizontal}` : vertical || horizontal || "nearby";
}

function updateScanner() {
  if (afterHours) {
    const transmission = won ? "Emergency channel · Signal lost." : transmissions[collected.size];
    if (interference.textContent !== transmission) interference.textContent = transmission;
  }
  const target = nearestUnsolvedStation();
  const reading = document.querySelector("#signal-reading");
  const bearing = document.querySelector("#scanner-bearing");
  const clue = document.querySelector("#scanner-clue");
  const meter = document.querySelector("#signal-meter");
  let strength = 0;
  let detail = "All stations solved. Head south to the exit.";
  let bearingText = "Bearing: South exit";
  let meterText = "No active signal";
  if (target) {
    strength = target.distance < 90 ? 3 : target.distance < 250 ? 2 : 1;
    meterText = strength === 3 ? "Strong signal" : strength === 2 ? "Medium signal" : "Weak signal";
    bearingText = `Bearing: ${compassDirection(target.room.x - player.x, target.room.y - player.y)}`;
    if (stationState[target.room.id] === "undetected") {
      detail = target.room.project.clue;
    } else {
      detail = `${target.room.name} identified. Reach it to open the puzzle.`;
    }
    if (nearby?.id === target.room.id && stationState[target.room.id] === "undetected") {
      detail = "Station in scan range. Press E or tap Scan to identify it.";
    }
  }
  if (reading.textContent !== meterText.toUpperCase()) reading.textContent = meterText.toUpperCase();
  if (bearing.textContent !== bearingText) bearing.textContent = bearingText;
  if (clue.textContent !== detail) clue.textContent = detail;
  const value = String(strength);
  if (meter.getAttribute("aria-valuenow") !== value) {
    meter.setAttribute("aria-valuenow", value);
    meter.querySelectorAll("span").forEach((segment, index) => {
      segment.classList.toggle("is-active", index < strength);
    });
  }
  const valueText = `${meterText}; ${bearingText.replace("Bearing: ", "")}`;
  if (meter.getAttribute("aria-valuetext") !== valueText) meter.setAttribute("aria-valuetext", valueText);
}

function scanStation() {
  if (!nearby || nearby.id === "exit" || won || exitOpening) {
    setStatus("No station is close enough to scan. Follow the handheld scanner’s bearing.");
    return;
  }
  startClock();
  if (stationState[nearby.id] === "undetected") {
    stationState[nearby.id] = "discovered";
    saveCheckpoint();
    updateObjective();
    updateNear();
    drawMap(performance.now());
    setStatus(`${nearby.name} discovered. Press Enter to open the station puzzle.`);
    return;
  }
  if (stationState[nearby.id] === "discovered") {
    openRoom(nearby, document.activeElement);
    return;
  }
  setStatus(`${nearby.name} is already solved. Open Mission Log for its project recap.`);
}

function openMissionLog(opener) {
  missionReturnFocus = opener;
  missionContent.innerHTML = `<p class="eyebrow">ADA ESCAPE · FIELD NOTES</p>
    <h2 id="mission-title">Mission log</h2>
    <p class="mission-intro">Find each hidden station by following its courtyard clue. Scan to identify it, solve the challenge, and collect its access token.</p>
    <div class="mission-entries">${rooms.map((room, index) => {
      const state = stationState[room.id];
      const stationName = state === "undetected" ? `Unknown Station 0${index + 1}` : room.name;
      const entry = `<article class="mission-entry mission-${state}">
        <div class="mission-entry-heading"><h3>${text(stationName)}</h3><span>${text(state.charAt(0).toUpperCase() + state.slice(1))}</span></div>
        <p class="mission-clue"><strong>Campus clue:</strong> ${text(room.project.clue)}</p>
        ${state === "discovered" ? `<p>Station identified. Approach its entrance and press Enter to open the puzzle.</p>` : ""}
        ${state === "solved" ? `<p><strong>Project:</strong> ${text(room.project.summary)}</p>
          <p><strong>My contribution:</strong> ${text(room.project.contribution)}</p>
          <p class="project-links"><a href="${text(projectURL(room.project))}">Full project page ↗</a> · <a href="${text(room.project.video)}" target="_blank" rel="noopener noreferrer">Watch project video ↗</a>${room.project.backupVideo ? ` · <a href="${text(room.project.backupVideo)}" target="_blank" rel="noopener noreferrer">Vimeo backup ↗</a>` : ""}</p>` : ""}
      </article>`;
      return entry;
    }).join("")}</div>`;
  missionDialog.showModal();
  document.querySelector("[data-close-mission]").focus();
}

function movePlayer(dx, dy) {
  if (won || exitOpening) return;
  if (dx) player.direction = dx < 0 ? "left" : "right";
  if (dy) player.direction = dy < 0 ? "up" : "down";
  const x = player.x, y = player.y;
  if (canStand(player.x + dx, player.y)) player.x += dx;
  if (canStand(player.x, player.y + dy)) player.y += dy;
  player.moving = x !== player.x || y !== player.y;
  if (player.moving) startClock();
}

function cancelAutoWalk() {
  autoWalkPath = [];
  autoWalkIndex = 0;
  autoWalkAction = null;
  guidePath = [];
}

function finishAutoWalk() {
  const action = autoWalkAction;
  cancelAutoWalk();
  updateNear();
  action?.();
}

function advanceAutoWalk(dt) {
  if (dt <= 0) return;
  if (autoWalkIndex >= autoWalkPath.length) {
    finishAutoWalk();
    return;
  }
  const target = autoWalkPath[autoWalkIndex];
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = dt * (held.has("run") ? 0.3 : 0.16);
  const moveX = Math.abs(dx) <= distance ? dx : Math.sign(dx) * distance;
  const moveY = Math.abs(dy) <= distance ? dy : Math.sign(dy) * distance;
  movePlayer(moveX, moveY);
  if (target.x === player.x && target.y === player.y) {
    autoWalkIndex++;
    if (autoWalkIndex >= autoWalkPath.length) finishAutoWalk();
  } else if (!player.moving) {
    cancelAutoWalk();
    setStatus("That spot is blocked. Click another campus point or use the movement controls.");
  }
}

function beginAutoWalk(x, y, onArrival) {
  cancelAutoWalk();
  guidePath = [];
  const path = findWalkPath(x, y);
  if (!path) {
    setStatus("There is no clear route to that spot. Click another campus point or use the movement controls.");
    return;
  }
  autoWalkPath = path;
  autoWalkAction = onArrival || null;
  if (path.length) {
    setStatus("Walking to your selected campus spot. Use the movement controls to change direction.");
  } else {
    finishAutoWalk();
  }
}

function showNavigationPath() {
  cancelAutoWalk();
  const target = nearestUnsolvedStation();
  const destination = target ? target.room : exit;
  const path = findWalkPath(destination.x, destination.y);
  if (!path) {
    setStatus("The robot guide cannot find a clear route. Use the movement controls to explore.");
    return;
  }
  guidePath = [{ x: player.x, y: player.y }, ...path];
  guidePathExpiresAt = performance.now() + 3000;
  setStatus(target
    ? `Robot guide marked a route to ${target.room.name} for three seconds.`
    : "All stations are solved. The robot guide marked a route to the South Gate.");
}

function setRunActive(active) {
  if (active) held.add("run");
  else held.delete("run");
  runButton.setAttribute("aria-pressed", String(held.has("run")));
}

function useMapStation(room) {
  updateNear();
  if (nearby?.id !== room.id) return;
  if (stationState[room.id] === "undetected") {
    scanStation();
  } else if (stationState[room.id] === "discovered") {
    openRoom(room, canvas);
  } else {
    openMissionLog(canvas);
  }
}

function handleCampusMapClick(event) {
  if (roomDialog.open || missionDialog.open || restartDialog.open || guideDialog.open || won || exitOpening) return;
  const bounds = canvas.getBoundingClientRect();
  const x = clamp((event.clientX - bounds.left) * mapSize.width / bounds.width, 0, mapSize.width);
  const y = clamp((event.clientY - bounds.top) * mapSize.height / bounds.height, 0, mapSize.height);
  canvas.focus({ preventScroll: true });

  const clickedRoom = rooms.find(room => Math.hypot(x - room.x, y - room.y) < 24);
  const building = campusBuildings.find(item =>
    x >= item.x - 6 && x <= item.x + item.w + 6 && y >= item.y && y <= item.y + item.h
  );
  const stationId = clickedRoom?.id || ({ a: "ev3", c: "code", e: "logic" })[building?.id];
  const station = rooms.find(room => room.id === stationId);
  if (station) {
    if (Math.hypot(player.x - station.x, player.y - station.y) < 42) {
      useMapStation(station);
    } else {
      beginAutoWalk(station.x, station.y);
    }
    return;
  }

  if (Math.hypot(x - exit.x, y - exit.y) < 34) {
    const useExit = () => {
      updateNear();
      if (nearby?.id === "exit") interact(canvas);
    };
    if (Math.hypot(player.x - exit.x, player.y - exit.y) < 52) {
      useExit();
    } else {
      beginAutoWalk(exit.x, exit.y, useExit);
    }
    return;
  }
  beginAutoWalk(x, y);
}

function tick(now) {
  const dt = Math.min(now - lastFrame, 50);
  lastFrame = now;
  player.moving = false;
  if (guidePath.length && now >= guidePathExpiresAt) guidePath = [];
  if (!roomDialog.open && !missionDialog.open && !restartDialog.open && !guideDialog.open && !won && !exitOpening) {
    const dx = Number(held.has("right")) - Number(held.has("left"));
    const dy = Number(held.has("down")) - Number(held.has("up"));
    if (dx || dy) {
      cancelAutoWalk();
      guidePath = [];
      const scale = dx && dy ? Math.SQRT1_2 : 1;
      const speed = held.has("run") ? 0.3 : 0.16;
      movePlayer(dx * dt * speed * scale, dy * dt * speed * scale);
    } else if (autoWalkPath.length) {
      advanceAutoWalk(dt);
    }
  }
  if (player.moving || held.size) updateNear();
  updateClock(now);
  drawMap(now);
  requestAnimationFrame(tick);
}

function escapeProjectPanel(project) {
  const prize = achievementsById[project.prizeId];
  return `<section class="project-note">
    <figure><img src="${text(project.art)}" alt="${text(project.caption)}"><figcaption>${text(project.caption)}</figcaption></figure>
    <h3>${text(project.title)}</h3>
    <p>${text(project.team)}</p>
    <p><strong>My contribution:</strong> ${text(project.contribution)}</p>
    <p><strong>Tools:</strong> ${text(project.tools.join(", "))}</p>
    <p class="prize-banner">Escape prize: <strong>${text(prize.title)}</strong></p>
    <p class="project-links"><a href="${text(project.video)}" target="_blank" rel="noopener noreferrer">Watch project video ↗</a>${project.backupVideo ? ` · <a href="${text(project.backupVideo)}" target="_blank" rel="noopener noreferrer">Vimeo backup ↗</a>` : ""} · <a href="${text(projectURL(project))}">Full project details ↗</a></p>
  </section>`;
}

function openRoom(room, opener) {
  if (roomDialog.open || restartDialog.open || won) return;
  startClock();
  returnFocus = opener || canvas;
  if (room.id === "logic") logicTests.add(logicInputs.join(""));
  roomContent.innerHTML = room.id === "logic"
    ? logicMarkup(room)
    : room.id === "code" ? teachingMarkup(room) : roboticsMarkup(room);
  roomDialog.showModal();
  bindRoom(room.id);
  const firstAction = roomContent.querySelector("button");
  (firstAction || document.querySelector("[data-close-room]")).focus();
}

function dialogHeader(room, subtitle) {
  return `<p class="eyebrow">${text(room.name.toUpperCase())} · CAMPUS PUZZLE</p>
    <h2 id="room-title">${text(room.name)}</h2>
    <p class="room-instructions">${subtitle}</p>`;
}

function logicMarkup(room) {
  const combinations = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const table = combinations.map(([a, b]) =>
    `<span class="${logicTests.has(`${a}${b}`) ? "tested" : ""}">${a} AND ${b} = ${a & b}${logicTests.has(`${a}${b}`) ? " ✓" : ""}</span>`
  ).join("");
  return dialogHeader(room, "Test all four switch combinations. The AND gate turns its LED on only when both inputs are 1.")
    + `<div class="logic-console">
      <div class="switch-row">
        <button type="button" class="switch-control" data-switch="0" aria-pressed="${logicInputs[0] === 1}">Switch A · ${logicInputs[0]}</button>
        <button type="button" class="switch-control" data-switch="1" aria-pressed="${logicInputs[1] === 1}">Switch B · ${logicInputs[1]}</button>
      </div>
      <div class="circuit-flow"><span>A, B</span><strong>AND</strong><span>LED</span><output id="logic-led" class="${logicInputs[0] & logicInputs[1] ? "led-on" : ""}" aria-live="polite">${logicInputs[0] & logicInputs[1] ? "ON · 1" : "OFF · 0"}</output></div>
      <p class="truth-label">Tested input/output combinations</p><div class="truth-table" id="truth-table">${table}</div>
      <p class="puzzle-feedback" id="logic-feedback" role="status">${logicTests.size} of 4 combinations tested.</p>
      <div class="dialog-actions"><button type="button" class="button ghost" data-hint>Hint</button><button type="button" class="button ghost" data-retry>Retry puzzle</button></div>
      <p class="hint-text" data-hint-text tabindex="-1" hidden>Set the switches to 0/0, 0/1, 1/0, and 1/1 one at a time. Watch the LED as each combination is recorded.</p>
    </div>${escapeProjectPanel(room.project)}`;
}

function teachingMarkup(room) {
  return dialogHeader(room, "Build a short command sequence to guide a paper boat across the 5 × 5 grid. Reach the golden dock without crossing a barrier.")
    + `<div class="puzzle-board" id="boat-grid" role="img" aria-label="Five by five grid. Launch at column 1, row 4. Destination at column 3, row 2. Barriers block the path."></div>
      <p class="grid-coordinates">Start: column 1, row 4 · Dock: column 3, row 2</p>
      <div class="command-buttons" aria-label="Add a direction command">
        <button type="button" data-boat-command="right">→ East</button><button type="button" data-boat-command="up">↑ North</button>
        <button type="button" data-boat-command="left">← West</button><button type="button" data-boat-command="down">↓ South</button>
      </div>
      <p class="sequence-readout" id="boat-sequence" aria-live="polite">Sequence is empty.</p>
      <p class="puzzle-feedback" id="boat-feedback" role="status">Choose up to six commands, then run them.</p>
      <div class="dialog-actions"><button type="button" class="button ghost" data-undo>Undo</button><button type="button" class="button primary" data-run-boat>Run sequence</button><button type="button" class="button ghost" data-hint>Hint</button><button type="button" class="button ghost" data-retry>Retry puzzle</button></div>
      <p class="hint-text" data-hint-text tabindex="-1" hidden>Try East, East, North, North. The route reaches column 3, row 2.</p>
      ${escapeProjectPanel(room.project)}`;
}

function roboticsMarkup(room) {
  return dialogHeader(room, "Program the EV3 with forward and turn commands. Run it on the marked 6 × 5 track and finish at the glowing square.")
    + `<div class="robot-track" id="robot-grid" role="img" aria-label="Six columns by five rows. Robot starts at column 1, row 5 facing east. Finish is column 5, row 3."></div>
      <p class="grid-coordinates">Track: start column 1, row 5 · finish column 5, row 3 · straight command moves two squares</p>
      <div class="command-buttons robot-command-buttons" aria-label="Add a robot route command">
        <button type="button" data-robot-command="forward">Forward ×2</button><button type="button" data-robot-command="left">Turn left</button><button type="button" data-robot-command="right">Turn right</button>
      </div>
      <p class="sequence-readout" id="robot-sequence" aria-live="polite">No commands selected.</p>
      <progress id="robot-progress" max="6" value="0" aria-label="Robot route progress"></progress>
      <p class="puzzle-feedback" id="robot-feedback" role="status">Choose a route and start the robot.</p>
      <div class="dialog-actions"><button type="button" class="button primary" data-run-robot>Start robot</button><button type="button" class="button ghost" data-reset-robot>Reset robot</button><button type="button" class="button ghost" data-undo>Undo</button><button type="button" class="button ghost" data-hint>Hint</button><button type="button" class="button ghost" data-retry>Retry puzzle</button></div>
      <p class="hint-text" data-hint-text tabindex="-1" hidden>Try Forward ×2, Turn left, Forward ×2, Turn right, Forward ×2.</p>
      ${escapeProjectPanel(room.project)}`;
}

function awardToken(roomId, feedback) {
  if (collected.has(roomId)) {
    feedback.textContent = "This access token is already yours. You can retry the challenge or close the room.";
    return;
  }
  const room = rooms.find(item => item.id === roomId);
  const prize = achievementsById[room.project.prizeId];
  collected.add(roomId);
  stationState[roomId] = "solved";
  saveCheckpoint();
  updateObjective();
  updateNear();
  feedback.textContent = `Token unlocked! Achievement prize: ${prize.title}.`;
  if (afterHours) feedback.textContent += ` ${transmissions[collected.size]}`;
  setStatus(`${room.project.title} cleared. You earned the ${prize.title} achievement prize.`);
  drawMap(performance.now());
}

function bindRoom(roomId) {
  if (roomId === "logic") bindLogic();
  if (roomId === "code") bindTeaching();
  if (roomId === "ev3") bindRobotics();
  roomContent.querySelector("[data-hint]").addEventListener("click", () => {
    const hint = roomContent.querySelector("[data-hint-text]");
    hint.hidden = !hint.hidden;
    if (!hint.hidden) hint.focus?.();
  });
  roomContent.querySelector("[data-retry]").addEventListener("click", () => {
    if (roomId === "logic") {
      logicInputs = [0, 0];
      logicTests.clear();
      logicTests.add("00");
    } else if (roomId === "code") {
      boatCommands = [];
    } else {
      robotCommands = [];
      robotRunId++;
      clearTimeout(robotTimer);
    }
    const room = rooms.find(item => item.id === roomId);
    roomContent.innerHTML = room.id === "logic" ? logicMarkup(room)
      : room.id === "code" ? teachingMarkup(room) : roboticsMarkup(room);
    bindRoom(room.id);
    roomContent.querySelector("button")?.focus();
    setStatus(`${rooms.find(room => room.id === roomId).name} puzzle reset. Your earned tokens are unchanged.`);
  });
}

function bindLogic() {
  const feedback = document.querySelector("#logic-feedback");
  roomContent.querySelectorAll("[data-switch]").forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.switch);
    logicInputs[index] = 1 - logicInputs[index];
    const [a, b] = logicInputs;
    const output = a & b;
    logicTests.add(`${a}${b}`);
    button.textContent = `Switch ${index === 0 ? "A" : "B"} · ${logicInputs[index]}`;
    button.setAttribute("aria-pressed", String(Boolean(logicInputs[index])));
    const led = document.querySelector("#logic-led");
    led.textContent = output ? "ON · 1" : "OFF · 0";
    led.classList.toggle("led-on", Boolean(output));
    document.querySelector("#truth-table").innerHTML = [[0, 0], [0, 1], [1, 0], [1, 1]]
      .map(([left, right]) => `<span class="${logicTests.has(`${left}${right}`) ? "tested" : ""}">${left} AND ${right} = ${left & right}${logicTests.has(`${left}${right}`) ? " ✓" : ""}</span>`)
      .join("");
    feedback.textContent = `${logicTests.size} of 4 combinations tested. Current output: ${output}.`;
    if (logicTests.size === 4) awardToken("logic", feedback);
  }));
}

const boatPath = new Set(["0,3", "1,3", "2,3", "2,2", "2,1", "3,1", "4,1"]);
const boatBarriers = new Set(["1,2", "3,2", "3,3"]);
function renderBoatGrid(x, y) {
  const grid = document.querySelector("#boat-grid");
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 25 }, (_, index) => {
    const col = index % 5, row = Math.floor(index / 5);
    const key = `${col},${row}`;
    const isStart = col === 0 && row === 3;
    const isGoal = col === 2 && row === 1;
    const marker = col === x && row === y ? "⛵" : isGoal ? "✦" : isStart ? "⚓" : boatBarriers.has(key) ? "■" : "";
    return `<span class="${boatPath.has(key) ? "on-route" : ""} ${boatBarriers.has(key) ? "barrier" : ""} ${isGoal ? "destination" : ""}">${marker}</span>`;
  }).join("");
}

function renderBoatSequence() {
  const names = { right: "East", up: "North", left: "West", down: "South" };
  document.querySelector("#boat-sequence").textContent = boatCommands.length
    ? `Commands: ${boatCommands.map(command => names[command]).join(" → ")}`
    : "Sequence is empty.";
  roomContent.querySelectorAll("[data-boat-command]").forEach(button => {
    button.disabled = boatCommands.length >= 6;
  });
  roomContent.querySelector("[data-undo]").disabled = boatCommands.length === 0;
}

function bindTeaching() {
  renderBoatGrid(0, 3);
  renderBoatSequence();
  roomContent.querySelectorAll("[data-boat-command]").forEach(button => button.addEventListener("click", () => {
    if (boatCommands.length < 6) {
      boatCommands.push(button.dataset.boatCommand);
      renderBoatSequence();
      document.querySelector("#boat-feedback").textContent = "Command added. Run the sequence when ready.";
    }
  }));
  roomContent.querySelector("[data-undo]").addEventListener("click", () => {
    boatCommands.pop();
    renderBoatSequence();
    document.querySelector("#boat-feedback").textContent = "Last command removed. Edit your route.";
  });
  roomContent.querySelector("[data-run-boat]").addEventListener("click", () => {
    let x = 0, y = 3;
    for (let index = 0; index < boatCommands.length; index++) {
      const [dx, dy] = ({ right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] })[boatCommands[index]];
      const nextX = x + dx, nextY = y + dy;
      if (nextX < 0 || nextX > 4 || nextY < 0 || nextY > 4 || boatBarriers.has(`${nextX},${nextY}`)) {
        renderBoatGrid(x, y);
        document.querySelector("#boat-feedback").textContent = `Run stopped at command ${index + 1}, column ${x + 1}, row ${y + 1}: the boat reached a barrier. Edit your sequence and retry.`;
        return;
      }
      x = nextX;
      y = nextY;
    }
    renderBoatGrid(x, y);
    if (x === 2 && y === 1) {
      awardToken("code", document.querySelector("#boat-feedback"));
    } else {
      document.querySelector("#boat-feedback").textContent = `Run ended at column ${x + 1}, row ${y + 1}. The boat has not reached the dock. Edit the commands and run again.`;
    }
  });
}

const robotStart = { x: 0, y: 4, direction: "right" };
const robotGoal = { x: 4, y: 2 };
let robotPosition = { ...robotStart };
function renderRobotGrid(x, y, direction) {
  const grid = document.querySelector("#robot-grid");
  if (!grid) return;
  const directions = { right: "→", up: "↑", left: "←", down: "↓" };
  grid.innerHTML = Array.from({ length: 30 }, (_, index) => {
    const col = index % 6, row = Math.floor(index / 6);
    const isRobot = col === x && row === y;
    const isGoal = col === robotGoal.x && row === robotGoal.y;
    return `<span class="${isRobot ? "robot-position" : ""} ${isGoal ? "robot-goal" : ""}">${isRobot ? `🤖${directions[direction]}` : isGoal ? "✦" : ""}</span>`;
  }).join("");
}

function renderRobotSequence() {
  const names = { forward: "Forward ×2", left: "Turn left", right: "Turn right" };
  document.querySelector("#robot-sequence").textContent = robotCommands.length
    ? `Route: ${robotCommands.map(command => names[command]).join(" → ")}`
    : "No commands selected.";
  roomContent.querySelectorAll("[data-robot-command]").forEach(button => {
    button.disabled = robotCommands.length >= 7;
  });
  roomContent.querySelector("[data-undo]").disabled = robotCommands.length === 0;
}

function bindRobotics() {
  robotPosition = { ...robotStart };
  renderRobotGrid(robotPosition.x, robotPosition.y, robotPosition.direction);
  renderRobotSequence();
  roomContent.querySelectorAll("[data-robot-command]").forEach(button => button.addEventListener("click", () => {
    if (robotCommands.length < 7) {
      robotCommands.push(button.dataset.robotCommand);
      renderRobotSequence();
      document.querySelector("#robot-feedback").textContent = "Command added. Start the robot when ready.";
    }
  }));
  roomContent.querySelector("[data-undo]").addEventListener("click", () => {
    robotCommands.pop();
    renderRobotSequence();
    document.querySelector("#robot-feedback").textContent = "Last route command removed.";
  });
  roomContent.querySelector("[data-reset-robot]").addEventListener("click", () => {
    robotRunId++;
    clearTimeout(robotTimer);
    robotPosition = { ...robotStart };
    document.querySelector("#robot-progress").value = 0;
    renderRobotGrid(robotPosition.x, robotPosition.y, robotPosition.direction);
    document.querySelector("#robot-feedback").textContent = "Robot reset. Your route is unchanged.";
  });
  roomContent.querySelector("[data-run-robot]").addEventListener("click", runRobot);
}

function runRobot() {
  const feedback = document.querySelector("#robot-feedback");
  const progress = document.querySelector("#robot-progress");
  const runId = ++robotRunId;
  clearTimeout(robotTimer);
  robotPosition = { ...robotStart };
  progress.value = 0;
  renderRobotGrid(robotPosition.x, robotPosition.y, robotPosition.direction);
  if (!robotCommands.length) {
    feedback.textContent = "Choose route commands before starting the robot.";
    return;
  }
  const moves = [];
  let routeFailure = "";
  for (let commandIndex = 0; commandIndex < robotCommands.length; commandIndex++) {
    const command = robotCommands[commandIndex];
    if (command === "left" || command === "right") {
      const order = ["up", "right", "down", "left"];
      const current = order.indexOf(robotPosition.direction);
      const next = (current + (command === "right" ? 1 : 3)) % 4;
      robotPosition.direction = order[next];
      moves.push({ turn: order[next], commandIndex });
      continue;
    }
    const vector = ({ right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] })[robotPosition.direction];
    for (let step = 1; step <= 2; step++) {
      const x = robotPosition.x + vector[0], y = robotPosition.y + vector[1];
      if (x < 0 || x >= 6 || y < 0 || y >= 5) {
        routeFailure = `Run stopped at command ${commandIndex + 1}, column ${robotPosition.x + 1}, row ${robotPosition.y + 1}: the robot reached the track edge. Reset or edit the route.`;
        break;
      }
      robotPosition.x = x;
      robotPosition.y = y;
      moves.push({ x, y, direction: robotPosition.direction, commandIndex });
    }
    if (routeFailure) break;
  }
  progress.max = Math.max(1, moves.length);
  robotPosition = { ...robotStart };
  feedback.textContent = "Robot running the marked track…";
  const delay = reducedMotion.matches ? 0 : 280;
  let step = 0;
  const advance = () => {
    if (runId !== robotRunId || !roomDialog.open) return;
    if (step >= moves.length) {
      if (routeFailure) {
        feedback.textContent = routeFailure;
        return;
      }
      const reached = robotPosition.x === robotGoal.x && robotPosition.y === robotGoal.y;
      feedback.textContent = reached
        ? "Robot reached the finish! The EV3 access token is yours."
        : `Run stopped at column ${robotPosition.x + 1}, row ${robotPosition.y + 1}. The robot missed the finish. Edit and retry.`;
      if (reached) awardToken("ev3", feedback);
      return;
    }
    const move = moves[step];
    if (move.turn) {
      robotPosition.direction = move.turn;
    } else {
      robotPosition.x = move.x;
      robotPosition.y = move.y;
      robotPosition.direction = move.direction;
    }
    step++;
    progress.value = step;
    renderRobotGrid(robotPosition.x, robotPosition.y, robotPosition.direction);
    robotTimer = window.setTimeout(advance, delay);
  };
  advance();
}

function interact(opener) {
  if (!nearby || won || exitOpening) return;
  startClock();
  if (nearby.id === "exit") {
    if (collected.size < 3) {
      setStatus(`The exit is locked. Find ${3 - collected.size} more access token${collected.size === 2 ? "" : "s"} first.`);
      return;
    }
    escapeCampus();
    return;
  }
  if (stationState[nearby.id] === "undetected") {
    scanStation();
    return;
  }
  if (stationState[nearby.id] === "solved") {
    openMissionLog(document.querySelector("#mission-log"));
    return;
  }
  openRoom(nearby, opener);
}

function escapeCampus() {
  if (won || exitOpening) return;
  exitOpening = performance.now();
  clearTimeout(exitTimer);
  setStatus("The south gate unlocks. Durru makes a final dash into the evening…");
  const delay = reducedMotion.matches ? 0 : 1450;
  exitTimer = window.setTimeout(() => {
    stopClock();
    won = true;
    updateClock(performance.now());
    updateObjective();
    updateNear();
    saveCheckpoint();
    exitOpening = false;
    showWin();
  }, delay);
}

function showWin() {
  returnFocus = canvas;
  const earned = rooms.map(room => {
    const prize = achievementsById[room.project.prizeId];
    return `<li><span aria-hidden="true">✦</span><span>${text(prize.title)}<small>Unlocked in the ${text(room.name)}</small></span></li>`;
  }).join("");
  roomContent.innerHTML = `<p class="eyebrow">CAMPUS ESCAPE COMPLETE</p>
    <h2 id="room-title">${afterHours ? "You escaped. The signal didn’t." : "You made it, Durru!"}</h2>
    <p class="room-instructions">The last lights of campus glow behind you. You collected all three tokens in ${text(document.querySelector("#timer").textContent)}.</p>
    <ul class="win-prizes">${earned}</ul>
    <div class="dialog-actions"><a class="button primary" href="projects.html">Explore all projects ↗</a><a class="button ghost" href="about.html">About Durru</a></div>`;
  roomDialog.showModal();
  roomContent.querySelector("a").focus();
}

function resetGame() {
  clearTimeout(exitTimer);
  clearTimeout(robotTimer);
  robotRunId++;
  held.clear();
  setRunActive(false);
  cancelAutoWalk();
  playerSkinIndex = 0;
  collected.clear();
  rooms.forEach(room => { stationState[room.id] = "undetected"; });
  player.x = playerStart.x;
  player.y = playerStart.y;
  player.direction = "down";
  startedAt = null;
  elapsedMs = 0;
  won = false;
  exitOpening = false;
  logicInputs = [0, 0];
  logicTests.clear();
  boatCommands = [];
  robotCommands = [];
  robotPosition = { ...robotStart };
  document.querySelector("#objective-title").textContent = "Find your first station";
  document.querySelector("#timer").textContent = "00:00";
  document.querySelector("#map-note").textContent = "Click or tap the map to walk. Click Buildings A, C, or E to reach a station; click again when close to scan or open it.";
  updateObjective();
  updateNear();
  saveCheckpoint();
  setStatus("Escape restarted. Explore any room to begin.");
  canvas.focus();
}

const keyDirections = {
  arrowup: "up", w: "up", arrowdown: "down", s: "down",
  arrowleft: "left", a: "left", arrowright: "right", d: "right"
};
document.addEventListener("keydown", event => {
  if (guideDialog.open) {
    if (event.key === "Escape") {
      event.preventDefault();
      guideDialog.close();
    }
    return;
  }
  if (roomDialog.open || missionDialog.open || restartDialog.open) {
    if (event.key === "Escape" && (roomDialog.open || missionDialog.open)) {
      event.preventDefault();
      if (roomDialog.open) roomDialog.close();
      if (missionDialog.open) missionDialog.close();
    }
    return;
  }
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  const isTextControl = event.target.closest("input,select,textarea,[contenteditable=true]");
  const isLink = event.target.closest("a");
  if (keyDirections[key] && !isTextControl && !isLink) {
    event.preventDefault();
    held.add(keyDirections[key]);
    startClock();
  } else if ((key === "shift" || key === "b") && !isTextControl && !isLink) {
    event.preventDefault();
    setRunActive(true);
  } else if (key === "g" && !event.repeat && !isTextControl && !isLink) {
    event.preventDefault();
    showNavigationPath();
  } else if (key === "c" && !event.repeat && !isTextControl && !isLink) {
    event.preventDefault();
    playerSkinIndex = (playerSkinIndex + 1) % playerSkins.length;
    setStatus(`Outfit changed to ${playerSkins[playerSkinIndex].name}.`);
  } else if (key === "e" && !event.repeat && !isTextControl && !isLink) {
    event.preventDefault();
    scanStation();
  } else if ((event.key === "Enter" || event.code === "Space") && nearby && !event.repeat && !isTextControl && !isLink
    && !event.target.closest("button")) {
    event.preventDefault();
    interact(document.activeElement);
  }
});
document.addEventListener("keyup", event => {
  const key = event.key.toLowerCase();
  held.delete(keyDirections[key]);
  if (key === "shift" || key === "b") setRunActive(false);
});
window.addEventListener("blur", () => {
  held.clear();
  cancelAutoWalk();
  runButton.setAttribute("aria-pressed", "false");
});

document.querySelectorAll("[data-move]").forEach(button => {
  const direction = button.dataset.move;
  let pressedAt = 0;
  button.addEventListener("pointerdown", event => {
    cancelAutoWalk();
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    held.add(direction);
    pressedAt = performance.now();
    startClock();
  });
  button.addEventListener("pointerup", () => {
    if (held.has(direction) && performance.now() - pressedAt < 160) {
      const distance = 28;
      movePlayer(direction === "left" ? -distance : direction === "right" ? distance : 0,
        direction === "up" ? -distance : direction === "down" ? distance : 0);
    }
    held.delete(direction);
    updateNear();
  });
  ["pointercancel", "lostpointercapture"].forEach(name => button.addEventListener(name, () => held.delete(direction)));
  button.addEventListener("click", event => {
    if (event.detail === 0) {
      cancelAutoWalk();
      const distance = 28;
      movePlayer(direction === "left" ? -distance : direction === "right" ? distance : 0,
        direction === "up" ? -distance : direction === "down" ? distance : 0);
      updateNear();
    }
  });
});

canvas.addEventListener("click", handleCampusMapClick);
document.querySelector("#map-cue").addEventListener("click", () => interact(canvas));
document.querySelector("#interact-button").addEventListener("click", event => interact(event.currentTarget));
document.querySelector("#guide-path-button").addEventListener("click", showNavigationPath);
runButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  runButton.setPointerCapture(event.pointerId);
  setRunActive(true);
});
["pointerup", "pointercancel", "lostpointercapture"].forEach(name => {
  runButton.addEventListener(name, () => setRunActive(false));
});
runButton.addEventListener("click", event => {
  if (event.detail === 0) setRunActive(!held.has("run"));
});
document.querySelector("#scan-button").addEventListener("click", scanStation);
document.querySelector("#mission-log").addEventListener("click", event => openMissionLog(event.currentTarget));
const guideButton = document.querySelector("#open-guide");
guideButton.addEventListener("click", event => {
  guideReturnFocus = event.currentTarget;
  guideDialog.showModal();
  document.querySelector("[data-close-guide]").focus();
});
document.querySelectorAll("[data-close-guide]").forEach(button => {
  button.addEventListener("click", () => guideDialog.close());
});
guideDialog.addEventListener("close", () => {
  const target = guideReturnFocus?.isConnected ? guideReturnFocus : canvas;
  target.focus();
});
document.querySelector("[data-close-room]").addEventListener("click", () => roomDialog.close());
roomDialog.addEventListener("close", () => {
  clearTimeout(robotTimer);
  robotRunId++;
  const target = returnFocus?.isConnected && !returnFocus.disabled ? returnFocus : canvas;
  target.focus();
});
document.querySelector("[data-close-mission]").addEventListener("click", () => missionDialog.close());
missionDialog.addEventListener("close", () => {
  const target = missionReturnFocus?.isConnected && !missionReturnFocus.disabled ? missionReturnFocus : canvas;
  target.focus();
});
document.querySelector("#restart-game").addEventListener("click", () => {
  restartDialog.returnValue = "cancel";
  restartDialog.showModal();
  restartDialog.querySelector('button[value="cancel"]').focus();
});
restartDialog.addEventListener("close", () => {
  if (restartDialog.returnValue === "restart") resetGame();
  else document.querySelector("#restart-game").focus();
});

let clockWasRunning = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clockWasRunning = startedAt !== null;
    stopClock();
    saveCheckpoint();
  } else if (clockWasRunning) {
    startClock();
    clockWasRunning = false;
  }
});
window.addEventListener("pagehide", saveCheckpoint);
restoreCheckpoint();
updateObjective();
updateNear();
updateClock(performance.now());
const stationId = new URLSearchParams(location.search).get("station");
const destinationRoom = rooms.find(room => room.id === stationId);
if (destinationRoom) {
  if (won) openMissionLog(canvas);
  else beginAutoWalk(destinationRoom.x, destinationRoom.y, () => useMapStation(destinationRoom));
}
requestAnimationFrame(tick);
