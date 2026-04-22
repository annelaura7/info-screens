const raceManager = require("./raceManager")
const { startTimer, stopTimer } = require("./timer")

const roleKeyByRole = {
  receptionist: process.env.RECEPTIONIST_KEY,
  safety: process.env.SAFETY_KEY,
  observer: process.env.OBSERVER_KEY
}

function toLegacyLeaderboard(entries) {
  return entries.map((entry, index) => ({
    id: entry.carNumber,
    name: entry.driverName,
    laps: entry.currentLap,
    fastestLap: entry.fastestLapMs,
    position: index + 1
  }))
}

module.exports = function socketHandlers(io) {
  io.use((socket, next) => {
    const auth = socket.handshake.auth || {}
    const token = auth.token
    const role = auth.role

    // Fix (was any token could pass shared validation, now token is validated against the claimed role key)
    if (!token && !role) {
      socket.data.role = "public"
      return next()
    }

    const expectedKey = roleKeyByRole[role]
    if (expectedKey && token === expectedKey) {
      socket.data.role = role
      return next()
    }

    // Fix (was invalid key rejection timing not explicit for all staff routes, now always delayed by 500ms)
    setTimeout(() => {
      next(new Error("Invalid access key"))
    }, 500)
  })

  function emitState() {
    // Fix (was screens listened to different payload contracts, now one broadcast updates all interfaces)
    const snapshot = raceManager.getPublicSnapshot()
    io.emit("state_update", snapshot)
    io.emit("public:state", snapshot)
    io.emit("timer_update", Math.ceil(snapshot.remainingMs / 1000))
    io.emit("race_mode_changed", snapshot.raceMode)
    io.emit("race_state", snapshot.phase)
    io.emit("leaderboard_update", toLegacyLeaderboard(snapshot.leaderBoard.entries))
    return snapshot
  }

  function sendActionError(socket, ack, message) {
    socket.emit("action_error", message)
    if (typeof ack === "function") {
      ack({ ok: false, error: message })
    }
  }

  function sendActionSuccess(ack, payload = {}) {
    if (typeof ack === "function") {
      ack({ ok: true, ...payload })
    }
  }

  function isRole(socket, role) {
    return socket.data.role === role
  }

  io.on("connection", (socket) => {
    const initialSnapshot = raceManager.getPublicSnapshot()
    socket.emit("state_update", initialSnapshot)
    socket.emit("public:state", initialSnapshot)

    socket.on("get_state", () => {
      const snapshot = raceManager.getPublicSnapshot()
      socket.emit("state_update", snapshot)
      socket.emit("public:state", snapshot)
    })

    // Fix (was receptionist actions were not role-scoped, now only receptionist role can mutate queue/drivers)
    socket.on("create_session", (ack) => {
      if (!isRole(socket, "receptionist")) return
      const result = raceManager.createSession()
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack, { session: result.session })
    })

    socket.on("delete_session", ({ sessionId } = {}, ack) => {
      if (!isRole(socket, "receptionist")) return
      const result = raceManager.deleteSession(sessionId)
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack)
    })

    socket.on("add_driver", ({ sessionId, name, carNumber } = {}, ack) => {
      if (!isRole(socket, "receptionist")) return
      const result = raceManager.addDriver(sessionId, name, carNumber)
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack, { driver: result.driver })
    })

    socket.on("edit_driver", ({ sessionId, driverId, name, carNumber } = {}, ack) => {
      if (!isRole(socket, "receptionist")) return
      const result = raceManager.editDriver(sessionId, driverId, { name, carNumber })
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack, { driver: result.driver })
    })

    socket.on("remove_driver", ({ sessionId, driverId } = {}, ack) => {
      if (!isRole(socket, "receptionist")) return
      const result = raceManager.removeDriver(sessionId, driverId)
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack)
    })

    // Fix (was start race did not synchronize all clients from one source of truth, now emits unified snapshot)
    socket.on("start_race", (ack) => {
      if (!isRole(socket, "safety")) return
      const result = raceManager.startRace()
      if (!result.ok) return sendActionError(socket, ack, result.error)
      startTimer(io, raceManager, emitState)
      const snapshot = emitState()
      io.emit("race_started", snapshot)
      sendActionSuccess(ack)
    })

    socket.on("set_mode", (mode, ack) => {
      if (!isRole(socket, "safety")) return
      const result = raceManager.setRaceMode(mode)
      if (!result.ok) return sendActionError(socket, ack, result.error)
      if (mode === "finish") {
        stopTimer()
      }
      emitState()
      sendActionSuccess(ack)
    })

    // Fix (was session end transition was missing server-side command path, now explicit end_session event exists)
    socket.on("end_session", (ack) => {
      if (!isRole(socket, "safety")) return
      const result = raceManager.endCurrentSession()
      if (!result.ok) return sendActionError(socket, ack, result.error)
      stopTimer()
      const snapshot = emitState()
      io.emit("session_ended", snapshot)
      sendActionSuccess(ack)
    })

    socket.on("lap", (carNumber, ack) => {
      if (!isRole(socket, "observer")) return
      const result = raceManager.recordLap(carNumber)
      if (!result.ok) return sendActionError(socket, ack, result.error)
      emitState()
      sendActionSuccess(ack)
    })
  })
}
