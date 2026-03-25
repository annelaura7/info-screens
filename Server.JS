const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// ─── Serve static files ───
app.use("/front-desk", express.static(path.join(__dirname, "public/front-desk")));
app.use("/race-control", express.static(path.join(__dirname, "public/race-control")));

// ─── Shared State (single source of truth) ───
const store = {
  sessions: [],
  racers: [],
  nextSessionId: 1,
  nextRacerId: 1,
};

// ─── Socket.IO ───
io.on("connection", (socket) => {
  console.log(`✅ Client connected: ${socket.id}`);

  // Send current state immediately to the newly connected client
  socket.emit("stateSync", store);

  // ── Front Desk: Register a new racer ──
  socket.on("registerRacer", (racer) => {
    store.racers.push(racer);
    store.nextRacerId++;
    console.log(`👤 Racer registered: ${racer.name} (${racer.id})`);
    io.emit("stateSync", store); // broadcast to ALL clients
  });

  // ── Front Desk: Create a new session ──
  socket.on("createSession", (session) => {
    store.sessions.push(session);
    store.nextSessionId++;
    console.log(`📋 Session created: ${session.id}`);
    io.emit("stateSync", store);
  });

  // ── Race Control: Start a session ──
  socket.on("startSession", (sessionId) => {
    const session = store.sessions.find(s => s.id === sessionId);
    if (session) {
      session.status = "active";
      session.startTime = Date.now();
      console.log(`▶ Session started: ${sessionId}`);
    }
    io.emit("stateSync", store);
  });

  // ── Race Control: Pause a session ──
  socket.on("pauseSession", (sessionId) => {
    const session = store.sessions.find(s => s.id === sessionId);
    if (session) {
      session.status = "paused";
      console.log(`⏸ Session paused: ${sessionId}`);
    }
    io.emit("stateSync", store);
  });

  // ── Race Control: End a session ──
  socket.on("endSession", (sessionId) => {
    const session = store.sessions.find(s => s.id === sessionId);
    if (session) {
      session.status = "finished";
      session.endTime = Date.now();
      // Mark all racers in this session as finished
      session.racers.forEach(racerId => {
        const racer = store.racers.find(r => r.id === racerId);
        if (racer) racer.status = "finished";
      });
      console.log(`■ Session ended: ${sessionId}`);
    }
    io.emit("stateSync", store);
  });

  // ── Race Control: Record a lap ──
  socket.on("recordLap", ({ racerId, lapMs }) => {
    const racer = store.racers.find(r => r.id === racerId);
    if (racer) {
      racer.laps++;
      racer.lastTime = lapMs;
      if (!racer.bestTime || lapMs < racer.bestTime) {
        racer.bestTime = lapMs;
      }
      console.log(`◯ Lap recorded: ${racer.name} — ${racer.laps} laps`);
    }
    io.emit("stateSync", store);
  });

  // ── Race Control: Apply penalty ──
  socket.on("applyPenalty", (racerId) => {
    const racer = store.racers.find(r => r.id === racerId);
    if (racer) {
      racer.penalties = (racer.penalties || 0) + 1;
      console.log(`⚑ Penalty applied: ${racer.name} (total: ${racer.penalties})`);
    }
    io.emit("stateSync", store);
  });

  // ── Race Control: Show flag ──
  socket.on("showFlag", ({ text, color }) => {
    console.log(`🚩 Flag: ${text}`);
    io.emit("flagEvent", { text, color }); // broadcast flag to all screens
  });

  // ── Disconnect ──
  socket.on("disconnect", () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
});

// ─── Start Server ───
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`\n🏁 Racetrack server running at http://localhost:${PORT}`);
  console.log(`   Front Desk  → http://localhost:${PORT}/front-desk`);
  console.log(`   Race Control → http://localhost:${PORT}/race-control\n`);
});