const raceManager = require("./raceManager")
const { startTimer } = require("./timer")

module.exports = function socketHandlers(io) {

    // ─── Auth middleware ──────────────────────────────────
    // Staff interfaces (front-desk, race-control, lap-line-tracker) must
    // provide a valid key via socket.auth.token.
    // Public displays (leader-board, next-race, etc.) connect without a token
    // and are allowed through — they only receive broadcast events.
    // Wrong keys are rejected after 500ms (as per spec).

    io.use((socket, next) => {
        const token = socket.handshake.auth?.token

        // No token = public display, allow through
        if (!token) {
            return next()
        }

        const validKeys = [
            process.env.RECEPTIONIST_KEY,
            process.env.SAFETY_KEY,
            process.env.OBSERVER_KEY
        ]

        if (validKeys.includes(token)) {
            next()
        } else {
            setTimeout(() => {
                next(new Error("Invalid access key"))
            }, 500)
        }
    })

    // ─── Connection ───────────────────────────────────────

    io.on("connection", (socket) => {

        console.log("Client connected")

        // Send full state on connect so all interfaces initialise correctly
        socket.emit("state_update", raceManager.getState())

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

        // Tracker requests state after login (handles late joiners)
        socket.on("get_state", () => {
            socket.emit("state_update", raceManager.getState())
        })

        // -------------------------------
        // 🚦 Safety Official
        // -------------------------------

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

        // -------------------------------
        // 🏁 Lap Observer
        // -------------------------------

        socket.on("lap", (carNumber) => {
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

            driver.laps = (driver.laps || 0) + 1
            driver.lastLapStart = now

            session.drivers.sort((a, b) => {
                if (a.fastestLap === null) return 1
                if (b.fastestLap === null) return -1
                return a.fastestLap - b.fastestLap
            })

            const leaderboard = session.drivers.map((d, index) => ({
                id: d.car,
                name: d.name || `Car ${d.car}`,
                laps: d.laps,
                fastestLap: d.fastestLap,
                position: index + 1
            }))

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