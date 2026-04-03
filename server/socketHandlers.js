console.log("🔥 socketHandlers loaded")
const raceManager = require("./raceManager")
const { startTimer } = require("./timer")

module.exports = function socketHandlers(io) {

    io.on("connection", (socket) => {

        console.log("Client connected")

        // --- Receptionist ---

        socket.on("create_session", () => {
            raceManager.createSession()
            io.emit("state_update", raceManager.getState())
        })

        socket.on("add_driver", ({ sessionId, name }) => {
            raceManager.addDriver(sessionId, name)
            io.emit("state_update", raceManager.getState())
        })

        // --- Safety Official ---

        socket.on("start_race", () => {

            raceManager.startRace()

            const state = raceManager.getState()

            startTimer(io, state)

            io.emit("race_started", state)
        })

        socket.on("set_mode", (mode) => {

            const state = raceManager.getState()

            if (state.raceMode === "finish") return

            state.raceMode = mode

            io.emit("race_mode_changed", mode)
        })

        // --- Lap Observer ---

        socket.on("lap_crossed", (carNumber) => {

            console.log("LAP EVENT RECEIVED:", carNumber)

            const state = raceManager.getState()
            const session = raceManager.getCurrentSession()

            if (!session || !state.raceRunning) return

            const driver = session.drivers.find(d => d.car === carNumber)
            if (!driver) return

            const now = Date.now()

            if (driver.lastLapStart) {
                const lapTime = now - driver.lastLapStart

                if (!driver.fastestLap || lapTime < driver.fastestLap) {
                    driver.fastestLap = lapTime
                }
            }

            driver.laps++
            driver.lastLapStart = now

            io.emit("leaderboard_update", session.drivers)
        })

    })

}