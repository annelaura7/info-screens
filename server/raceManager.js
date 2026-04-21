// Fix (was dev mode not reliably detected on Windows scripts, now supports --dev and npm lifecycle checks)
const isDevelopment =
  process.env.NODE_ENV === "development" ||
  process.env.npm_lifecycle_event === "dev" ||
  process.argv.includes("--dev")

const raceDurationMs = (isDevelopment ? 60 : 600) * 1000

// Fix (was timer/state too minimal for all screens, now keeps full shared race/session snapshot data)
const state = {
  sessions: [],
  currentSessionId: null,
  lastEndedSessionId: null,
  raceMode: "danger",
  raceRunning: false,
  remainingMs: raceDurationMs,
  durationMs: raceDurationMs,
  showPaddockCall: false
}

let nextSessionId = 1
let nextSessionNumber = 1
let nextDriverId = 1

function normalizeName(name) {
  return String(name || "").trim()
}

function getState() {
  return state
}

function getCurrentSession() {
  if (!state.currentSessionId) return null
  return state.sessions.find((session) => session.id === state.currentSessionId) || null
}

function getQueuedSessions() {
  return state.sessions.filter((session) => session.status === "queued")
}

function getNextSession() {
  return getQueuedSessions()[0] || null
}

function getSessionById(sessionId) {
  return state.sessions.find((session) => session.id === Number(sessionId)) || null
}

function findAvailableCarNumber(session) {
  const used = new Set(session.drivers.map((driver) => driver.carNumber))
  let car = 1
  while (used.has(car)) {
    car += 1
  }
  return car
}

function isDuplicateName(session, name, excludeDriverId = null) {
  const target = name.toLowerCase()
  return session.drivers.some((driver) => {
    if (excludeDriverId && driver.id === Number(excludeDriverId)) {
      return false
    }
    return driver.name.toLowerCase() === target
  })
}

function isDuplicateCar(session, carNumber, excludeDriverId = null) {
  return session.drivers.some((driver) => {
    if (excludeDriverId && driver.id === Number(excludeDriverId)) {
      return false
    }
    return driver.carNumber === Number(carNumber)
  })
}

function createSession() {
  // Fix (was session id based on Date.now only, now uses incremental id + readable session label)
  const session = {
    id: nextSessionId++,
    label: `Session ${String(nextSessionNumber++).padStart(3, "0")}`,
    status: "queued",
    createdAt: Date.now(),
    startedAt: null,
    endedAt: null,
    drivers: []
  }

  state.sessions.push(session)
  return { ok: true, session }
}

function deleteSession(sessionId) {
  const session = getSessionById(sessionId)
  if (!session || session.status !== "queued") {
    return { ok: false, error: "Only upcoming sessions can be deleted." }
  }

  state.sessions = state.sessions.filter((item) => item.id !== session.id)
  return { ok: true }
}

function addDriver(sessionId, name, requestedCarNumber = null) {
  const session = getSessionById(sessionId)
  if (!session || session.status !== "queued") {
    return { ok: false, error: "Drivers can only be changed in upcoming sessions." }
  }

  const cleanedName = normalizeName(name)
  if (!cleanedName) {
    return { ok: false, error: "Driver name is required." }
  }

  // Fix (was duplicate driver names allowed, now duplicate names are blocked per session)
  if (isDuplicateName(session, cleanedName)) {
    return { ok: false, error: "Two drivers cannot have the same name in one race." }
  }

  const parsedCar = Number(requestedCarNumber)
  const shouldAssignRequestedCar = Number.isInteger(parsedCar) && parsedCar > 0
  // Fix (was only auto-assigned car order, now supports explicit car assignment with uniqueness validation)
  const carNumber = shouldAssignRequestedCar ? parsedCar : findAvailableCarNumber(session)

  if (isDuplicateCar(session, carNumber)) {
    return { ok: false, error: "Car number is already assigned in this session." }
  }

  const driver = {
    id: nextDriverId++,
    name: cleanedName,
    carNumber,
    currentLap: 0,
    fastestLapMs: null,
    lastCrossingAt: null
  }

  session.drivers.push(driver)
  session.drivers.sort((left, right) => left.carNumber - right.carNumber)

  return { ok: true, driver }
}

function editDriver(sessionId, driverId, payload = {}) {
  const session = getSessionById(sessionId)
  if (!session || session.status !== "queued") {
    return { ok: false, error: "Drivers can only be edited in upcoming sessions." }
  }

  const driver = session.drivers.find((item) => item.id === Number(driverId))
  if (!driver) {
    return { ok: false, error: "Driver not found." }
  }

  if (Object.prototype.hasOwnProperty.call(payload, "name")) {
    const cleanedName = normalizeName(payload.name)
    if (!cleanedName) {
      return { ok: false, error: "Driver name is required." }
    }
    if (isDuplicateName(session, cleanedName, driver.id)) {
      return { ok: false, error: "Two drivers cannot have the same name in one race." }
    }
    driver.name = cleanedName
  }

  if (Object.prototype.hasOwnProperty.call(payload, "carNumber")) {
    const carNumber = Number(payload.carNumber)
    if (!Number.isInteger(carNumber) || carNumber <= 0) {
      return { ok: false, error: "Car number must be a positive integer." }
    }
    if (isDuplicateCar(session, carNumber, driver.id)) {
      return { ok: false, error: "Car number is already assigned in this session." }
    }
    driver.carNumber = carNumber
  }

  session.drivers.sort((left, right) => left.carNumber - right.carNumber)
  return { ok: true, driver }
}

function removeDriver(sessionId, driverId) {
  const session = getSessionById(sessionId)
  if (!session || session.status !== "queued") {
    return { ok: false, error: "Drivers can only be removed from upcoming sessions." }
  }

  const beforeCount = session.drivers.length
  session.drivers = session.drivers.filter((driver) => driver.id !== Number(driverId))

  if (session.drivers.length === beforeCount) {
    return { ok: false, error: "Driver not found." }
  }

  return { ok: true }
}

function startRace() {
  if (state.currentSessionId) {
    return { ok: false, error: "A race session is already active." }
  }

  // Fix (was race depended on mutable index state, now always starts the first queued upcoming session)
  const session = getNextSession()
  if (!session) {
    return { ok: false, error: "No upcoming race session available." }
  }
  if (session.drivers.length === 0) {
    return { ok: false, error: "Cannot start a session without drivers." }
  }

  session.status = "running"
  session.startedAt = Date.now()
  state.currentSessionId = session.id
  state.lastEndedSessionId = null
  state.showPaddockCall = false
  state.raceRunning = true
  state.raceMode = "safe"
  state.remainingMs = state.durationMs

  for (const driver of session.drivers) {
    driver.currentLap = 0
    driver.fastestLapMs = null
    driver.lastCrossingAt = null
  }

  return { ok: true, session }
}

function setRaceMode(mode) {
  const session = getCurrentSession()
  if (!session) {
    return { ok: false, error: "No active race session." }
  }

  const allowedModes = new Set(["safe", "hazard", "danger", "finish"])
  if (!allowedModes.has(mode)) {
    return { ok: false, error: "Invalid race mode." }
  }

  // Fix (was mode could be changed after finish, now finish mode is locked until session end)
  if (state.raceMode === "finish" && mode !== "finish") {
    return { ok: false, error: "Race mode is locked to Finish until the session ends." }
  }

  state.raceMode = mode
  if (mode === "finish") {
    state.raceRunning = false
  }

  return { ok: true }
}

function endCurrentSession() {
  const session = getCurrentSession()
  if (!session) {
    return { ok: false, error: "No active session to end." }
  }
  if (state.raceMode !== "finish") {
    return { ok: false, error: "Switch to Finish mode before ending the session." }
  }

  session.status = "ended"
  session.endedAt = Date.now()

  state.currentSessionId = null
  state.lastEndedSessionId = session.id
  state.showPaddockCall = true
  // Fix (was race end flow incomplete, now ending a session resets mode back to Danger as required)
  state.raceMode = "danger"
  state.raceRunning = false
  state.remainingMs = state.durationMs

  return { ok: true, session }
}

function recordLap(carNumber) {
  const session = getCurrentSession()
  if (!session) {
    return { ok: false, error: "No active session." }
  }

  if (!["safe", "hazard", "finish"].includes(state.raceMode)) {
    return { ok: false, error: "Laps are disabled in current mode." }
  }

  const parsedCarNumber = Number(carNumber)
  const driver = session.drivers.find((item) => item.carNumber === parsedCarNumber)
  if (!driver) {
    return { ok: false, error: "Driver for selected car was not found." }
  }

  const now = Date.now()
  if (driver.lastCrossingAt) {
    const lapMs = now - driver.lastCrossingAt
    if (driver.fastestLapMs === null || lapMs < driver.fastestLapMs) {
      driver.fastestLapMs = lapMs
    }
  }

  driver.currentLap += 1
  driver.lastCrossingAt = now

  return { ok: true, driver }
}

function tickTimer(stepMs = 1000) {
  if (!state.raceRunning) {
    return "idle"
  }

  state.remainingMs = Math.max(0, state.remainingMs - stepMs)
  // Fix (was timer timeout handling inconsistent, now timeout always transitions mode to Finish)
  if (state.remainingMs === 0) {
    state.raceRunning = false
    state.raceMode = "finish"
    return "finished"
  }

  return "running"
}

function buildLeaderBoardEntries(session) {
  if (!session) return []

  const sorted = [...session.drivers].sort((left, right) => {
    const leftValue = Number.isFinite(left.fastestLapMs) ? left.fastestLapMs : Number.POSITIVE_INFINITY
    const rightValue = Number.isFinite(right.fastestLapMs) ? right.fastestLapMs : Number.POSITIVE_INFINITY
    if (leftValue !== rightValue) return leftValue - rightValue
    if (left.currentLap !== right.currentLap) return right.currentLap - left.currentLap
    return left.carNumber - right.carNumber
  })

  return sorted.map((driver) => ({
    carNumber: driver.carNumber,
    driverName: driver.name,
    currentLap: driver.currentLap,
    fastestLapMs: driver.fastestLapMs
  }))
}

function mapDriversForDisplay(drivers) {
  return drivers.map((driver) => ({
    driverId: driver.id,
    carNumber: driver.carNumber,
    driverName: driver.name,
    currentLap: driver.currentLap,
    fastestLapMs: driver.fastestLapMs
  }))
}

function getPublicSnapshot() {
  const currentSession = getCurrentSession()
  const nextSession = getNextSession()
  const lastEndedSession = state.lastEndedSessionId
    ? getSessionById(state.lastEndedSessionId)
    : null

  // Fix (was clients expected different state shapes, now a unified snapshot supports all interfaces)
  const phase = currentSession
    ? state.raceMode === "finish"
      ? "finished"
      : "running"
    : state.lastEndedSessionId
      ? "ended"
      : "queued"

  return {
    raceMode: state.raceMode,
    raceRunning: state.raceRunning,
    phase,
    remainingMs: state.remainingMs,
    durationMs: state.durationMs,
    currentRace: currentSession
      ? {
          sessionId: currentSession.id,
          sessionLabel: currentSession.label,
          drivers: mapDriversForDisplay(currentSession.drivers)
        }
      : null,
    nextRace: nextSession
      ? {
          sessionId: nextSession.id,
          sessionLabel: nextSession.label,
          drivers: mapDriversForDisplay(nextSession.drivers),
          callToPaddock: state.showPaddockCall
        }
      : {
          sessionId: null,
          sessionLabel: null,
          drivers: [],
          callToPaddock: state.showPaddockCall
        },
    leaderBoard: {
      sessionLabel: currentSession?.label || lastEndedSession?.label || "",
      entries: buildLeaderBoardEntries(currentSession || lastEndedSession)
    },
    lastRace: lastEndedSession
      ? {
          sessionId: lastEndedSession.id,
          sessionLabel: lastEndedSession.label,
          entries: buildLeaderBoardEntries(lastEndedSession)
        }
      : null,
    sessions: state.sessions.map((session) => ({
      id: session.id,
      label: session.label,
      status: session.status,
      drivers: mapDriversForDisplay(session.drivers)
    })),
    upcomingSessions: getQueuedSessions().map((session) => ({
      id: session.id,
      label: session.label,
      status: session.status,
      drivers: mapDriversForDisplay(session.drivers)
    }))
  }
}

module.exports = {
  getState,
  createSession,
  deleteSession,
  addDriver,
  editDriver,
  removeDriver,
  getCurrentSession,
  startRace,
  setRaceMode,
  endCurrentSession,
  recordLap,
  tickTimer,
  getPublicSnapshot
}
