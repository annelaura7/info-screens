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

module.exports = {
    getState,
    createSession,
    addDriver
}