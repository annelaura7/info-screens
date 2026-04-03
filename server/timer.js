let interval

function startTimer(io, state) {

    const duration = process.env.NODE_ENV === "dev" ? 60 : 600

    state.timer = duration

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

            io.emit("race_finished")
            clearInterval(interval)
        }

    }, 1000)
}

module.exports = { startTimer }