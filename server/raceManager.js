const state = {
    sessions: [],
    currentSessionIndex: -1,
    raceMode: "danger",
    raceRunning: false,
    timer: 0
}

function getState() {
    return state
}

function createSession() {
    const session = {
        id: Date.now(),
        drivers: []
    }

    state.sessions.push(session)

    // 🔥 FIX: set current session
    state.currentSessionIndex = state.sessions.length - 1
}

function addDriver(sessionId, name) {
    const session = state.sessions.find(s => s.id === sessionId)
    if (!session) return

    const carNumber = session.drivers.length + 1

    session.drivers.push({
        name,
        car: carNumber,
        laps: 0,
        fastestLap: null,
        lastLapStart: null
    })
}

function getCurrentSession() {
    if (state.currentSessionIndex < 0) return null
    return state.sessions[state.currentSessionIndex]
}

function startRace() {

    const session = getCurrentSession()
    if (!session) return

    state.raceRunning = true
    state.raceMode = "safe"
    state.timer = 0

    session.drivers.forEach(d => {
        d.laps = 0
        d.fastestLap = null
        d.lastLapStart = Date.now()
    })
}

module.exports = {
    getState,
    createSession,
    addDriver,
    startRace,
    getCurrentSession
}