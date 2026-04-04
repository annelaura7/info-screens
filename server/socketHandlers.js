console.log("🔥 socketHandlers loaded")

const raceManager = require("./raceManager")
const { startTimer } = require("./timer")

module.exports = function socketHandlers(io) {

    io.on("connection", (socket) => {

        console.log("Client connected")

        // 🔥 Send initial state (important for UI)
        const session = raceManager.getCurrentSession()
        if (session) {
            const initialLeaderboard = session.drivers.map((d, index) => ({
                id: d.car,
                name: d.name || `Car ${d.car}`,
                laps: d.laps || 0,
                fastestLap: d.fastestLap || null,
                position: index + 1
            }))
            socket.emit("leaderboard_update", initialLeaderboard)
        } else {
            socket.emit("leaderboard_update", [])
        }

        // -------------------------------
        // 👤 Receptionist
        // -------------------------------

        socket.on("create_session", () => {
            raceManager.createSession()
            io.emit("state_update", raceManager.getState())
        })

        socket.on("add_driver", ({ sessionId, name }) => {
            raceManager.addDriver(sessionId, name)
            io.emit("state_update", raceManager.getState())
        })

        // -------------------------------
        // 🚦 Safety Official
        // -------------------------------

        socket.on("start_race", () => {

            raceManager.startRace()

            const state = raceManager.getState()

            // Start timer
            startTimer(io, state)

            io.emit("race_started", state)
        })

        socket.on("set_mode", (mode) => {

            const state = raceManager.getState()

            if (state.raceMode === "finish") return

            state.raceMode = mode

            io.emit("race_mode_changed", mode)
        })

        // -------------------------------
        // 🏁 Lap Observer
        // -------------------------------

        socket.on("lap", (carNumber) => {

            console.log("LAP EVENT RECEIVED:", carNumber)

            const state = raceManager.getState()
            const session = raceManager.getCurrentSession()

            if (!session || !state.raceRunning) return

            const driver = session.drivers.find(d => d.car === carNumber)
            if (!driver) return

            const now = Date.now()

            // Calculate lap time
            if (driver.lastLapStart) {
                const lapTime = now - driver.lastLapStart

                if (!driver.fastestLap || lapTime < driver.fastestLap) {
                    driver.fastestLap = lapTime
                }
            }

            driver.laps = (driver.laps || 0) + 1
            driver.lastLapStart = now

            // 🔥 Sort leaderboard (by laps desc)
            session.drivers.sort((a, b) => b.laps - a.laps)

            // 🔥 Transform data for frontend
            const leaderboard = session.drivers.map((d, index) => ({
                id: d.car,
                name: d.name || `Car ${d.car}`,
                laps: d.laps,
                fastestLap: d.fastestLap,
                position: index + 1
            }))

            // 🔥 Broadcast update
            io.emit("leaderboard_update", leaderboard)
        })

        // -------------------------------
        // 🔌 Disconnect
        // -------------------------------

        socket.on("disconnect", () => {
            console.log("Client disconnected")
        })

    })

}