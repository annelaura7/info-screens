const raceManager = require("./raceManager")
const { startTimer } = require("./timer")

function socketHandlers(io) {

    io.on("connection", socket => {

        console.log("Client connected")

        socket.on("create_session", () => {

            raceManager.createSession()

            io.emit("state_update", raceManager.getState())

        })

        socket.on("add_driver", ({ sessionId, name }) => {

            raceManager.addDriver(sessionId, name)

            io.emit("state_update", raceManager.getState())

        })

        socket.on("start_race", () => {

            const state = raceManager.getState()

            state.raceRunning = true
            state.raceMode = "safe"

            startTimer(io, state)

            io.emit("race_started", state)

        })

        socket.on("lap_crossed", carNumber => {

            const state = raceManager.getState()

            const session = state.sessions[state.currentSessionIndex]

            if (!session) return

            const driver = session.drivers.find(d => d.car === carNumber)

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

module.exports = socketHandlers