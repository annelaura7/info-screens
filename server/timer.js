let interval

function startTimer(io, state) {

    // 🔥 FIX: prevent multiple timers
    if (interval) clearInterval(interval)

    const duration = process.env.NODE_ENV === "development" ? 60 : 600

    state.timer = duration

    // 🔥 notify frontend
    io.emit("race_state", "running")

    interval = setInterval(() => {

        if (!state.raceRunning) {
            clearInterval(interval)
            return
        }

        state.timer--

        io.emit("timer_update", state.timer)

        if (state.timer <= 0) {
            state.raceRunning = false
            state.raceMode = "finish"

            // 🔥 notify frontend
            io.emit("race_state", "finish")
            io.emit("race_finished")

            clearInterval(interval)
        }

    }, 1000)
}

module.exports = { startTimer }