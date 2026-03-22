const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const isDevMode = process.argv.includes("--dev");
const raceDurationMs = isDevMode ? 60_000 : 600_000;
const port = Number(process.env.PORT || 3000);
const writeKey = process.env.PUBLIC_DISPLAY_WRITE_KEY || "";

const demoQueue = [
  {
    sessionId: "RACE-101",
    sessionLabel: "Session 101",
    drivers: [
      { carNumber: 2, driverName: "Elena" },
      { carNumber: 5, driverName: "Mason" },
      { carNumber: 7, driverName: "Harper" },
      { carNumber: 11, driverName: "Nikolai" }
    ]
  },
  {
    sessionId: "RACE-102",
    sessionLabel: "Session 102",
    drivers: [
      { carNumber: 1, driverName: "Avery" },
      { carNumber: 3, driverName: "Liam" },
      { carNumber: 8, driverName: "Sofia" },
      { carNumber: 12, driverName: "Kira" }
    ]
  },
  {
    sessionId: "RACE-103",
    sessionLabel: "Session 103",
    drivers: [
      { carNumber: 4, driverName: "Noah" },
      { carNumber: 6, driverName: "James" },
      { carNumber: 9, driverName: "Mia" },
      { carNumber: 10, driverName: "Lucas" }
    ]
  }
];

const state = {
  raceMode: "danger",
  phase: "queued",
  remainingMs: raceDurationMs,
  startedAt: null,
  endsAt: null,
  currentRace: null,
  nextRace: { ...demoQueue[0], callToPaddock: false },
  leaderBoard: {
    sessionLabel: "No race started",
    entries: []
  },
  lastRace: null
};

let upcomingQueue = demoQueue.slice(1).map((session) => ({ ...session }));
let timerId = null;

app.use(express.json());
app.use("/assets", express.static(path.join(__dirname, "public")));

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizePatch(patch) {
  if (!patch || typeof patch !== "object") {
    return {};
  }

  const next = {};
  if (typeof patch.raceMode === "string") {
    next.raceMode = patch.raceMode;
  }
  if (typeof patch.phase === "string") {
    next.phase = patch.phase;
  }
  if (typeof patch.remainingMs === "number") {
    next.remainingMs = Math.max(0, patch.remainingMs);
  }
  if (patch.currentRace && typeof patch.currentRace === "object") {
    next.currentRace = patch.currentRace;
  }
  if (patch.nextRace && typeof patch.nextRace === "object") {
    next.nextRace = patch.nextRace;
  }
  if (patch.leaderBoard && typeof patch.leaderBoard === "object") {
    next.leaderBoard = patch.leaderBoard;
  }
  if (patch.lastRace && typeof patch.lastRace === "object") {
    next.lastRace = patch.lastRace;
  }
  return next;
}

function publicSnapshot() {
  return {
    raceMode: state.raceMode,
    phase: state.phase,
    remainingMs: state.remainingMs,
    startedAt: state.startedAt,
    endsAt: state.endsAt,
    currentRace: state.currentRace,
    nextRace: state.nextRace,
    leaderBoard: state.leaderBoard,
    lastRace: state.lastRace,
    updatedAt: Date.now()
  };
}

function emitState() {
  io.emit("public:state", publicSnapshot());
}

function ensureWriteAccess(req, res, next) {
  if (!writeKey) {
    return next();
  }
  const incoming = req.headers["x-display-key"];
  if (incoming !== writeKey) {
    return res.status(401).json({ error: "Invalid write key" });
  }
  return next();
}

function stopRaceTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function applyFinish() {
  state.phase = "finished";
  state.raceMode = "finish";
  state.remainingMs = 0;
  state.endsAt = Date.now();
  stopRaceTimer();
}

function startRaceTimer() {
  stopRaceTimer();
  timerId = setInterval(() => {
    const remaining = Math.max(0, state.endsAt - Date.now());
    state.remainingMs = remaining;
    if (remaining <= 0) {
      applyFinish();
    }
    emitState();
  }, 1000);
}

function resetDemo() {
  upcomingQueue = demoQueue.slice(1).map((session) => ({ ...session }));
  state.raceMode = "danger";
  state.phase = "queued";
  state.remainingMs = raceDurationMs;
  state.startedAt = null;
  state.endsAt = null;
  state.currentRace = null;
  state.nextRace = { ...demoQueue[0], callToPaddock: false };
  state.lastRace = null;
  state.leaderBoard = {
    sessionLabel: "No race started",
    entries: []
  };
  stopRaceTimer();
}

function createEntriesFromRace(race) {
  return (race.drivers || []).map((driver) => ({
    carNumber: driver.carNumber,
    driverName: driver.driverName,
    currentLap: 0,
    fastestLapMs: null
  }));
}

function startRace() {
  if (!state.nextRace) {
    return false;
  }

  const selectedRace = deepClone(state.nextRace);
  delete selectedRace.callToPaddock;

  state.currentRace = selectedRace;
  state.nextRace = upcomingQueue.length > 0 ? { ...upcomingQueue.shift(), callToPaddock: false } : null;
  state.leaderBoard = {
    sessionLabel: selectedRace.sessionLabel,
    entries: createEntriesFromRace(selectedRace)
  };
  state.phase = "running";
  state.raceMode = "safe";
  state.startedAt = Date.now();
  state.endsAt = state.startedAt + raceDurationMs;
  state.remainingMs = raceDurationMs;

  startRaceTimer();
  return true;
}

function finishRace() {
  if (state.phase !== "running" && state.phase !== "finished") {
    return false;
  }
  applyFinish();
  return true;
}

function endSession() {
  if (state.phase !== "finished") {
    return false;
  }

  state.lastRace = deepClone(state.leaderBoard);
  state.phase = "ended";
  state.raceMode = "danger";
  state.currentRace = null;
  state.startedAt = null;
  state.endsAt = null;
  state.remainingMs = 0;
  state.leaderBoard = deepClone(state.lastRace);

  if (state.nextRace) {
    state.nextRace.callToPaddock = true;
  }
  return true;
}

function setMode(mode) {
  const allowedModes = new Set(["safe", "hazard", "danger", "finish"]);
  if (!allowedModes.has(mode)) {
    return false;
  }
  if (state.phase === "finished" || state.phase === "ended") {
    return false;
  }
  state.raceMode = mode;
  if (mode === "finish") {
    applyFinish();
  }
  return true;
}

function recordLap(carNumber, lapMs) {
  if (state.phase !== "running" && state.phase !== "finished") {
    return false;
  }
  if (!Number.isFinite(carNumber) || !Number.isFinite(lapMs) || lapMs <= 0) {
    return false;
  }

  const entry = state.leaderBoard.entries.find((item) => item.carNumber === carNumber);
  if (!entry) {
    return false;
  }

  entry.currentLap += 1;
  if (entry.fastestLapMs === null || lapMs < entry.fastestLapMs) {
    entry.fastestLapMs = lapMs;
  }
  return true;
}

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/leader-board", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "leader-board.html"));
});

app.get("/next-race", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "next-race.html"));
});

app.get("/race-countdown", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "race-countdown.html"));
});

app.get("/race-flags", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "race-flags.html"));
});

app.get("/demo-control", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "demo-control.html"));
});

app.get("/api/public/state", (_req, res) => {
  res.json(publicSnapshot());
});

app.post("/api/public/state", ensureWriteAccess, (req, res) => {
  const patch = normalizePatch(req.body);
  Object.assign(state, patch);
  emitState();
  res.json(publicSnapshot());
});

app.post("/api/public/lap", ensureWriteAccess, (req, res) => {
  const carNumber = Number(req.body?.carNumber);
  const lapMs = Number(req.body?.lapMs);
  const ok = recordLap(carNumber, lapMs);
  if (!ok) {
    return res.status(400).json({ error: "Invalid lap update for current state" });
  }
  emitState();
  return res.json(publicSnapshot());
});

app.post("/api/public/action", ensureWriteAccess, (req, res) => {
  const action = req.body?.action;
  let ok = false;

  if (action === "seed") {
    resetDemo();
    ok = true;
  }
  if (action === "start") {
    ok = startRace();
  }
  if (action === "finish") {
    ok = finishRace();
  }
  if (action === "end-session") {
    ok = endSession();
  }
  if (action === "set-mode") {
    ok = setMode(req.body?.mode);
  }

  if (!ok) {
    return res.status(400).json({ error: "Action rejected for current state" });
  }
  emitState();
  return res.json(publicSnapshot());
});

io.on("connection", (socket) => {
  socket.emit("public:state", publicSnapshot());
  socket.on("disconnect", () => {});
});

resetDemo();
server.listen(port, () => {
  console.log(`Public displays server running on http://localhost:${port}`);
  console.log(`Race duration for this run: ${Math.round(raceDurationMs / 1000)} seconds`);
});
