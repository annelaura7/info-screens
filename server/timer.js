let interval = null

function stopTimer() {
  if (interval) {
    clearInterval(interval)
    interval = null
  }
}

function startTimer(io, raceManager, emitState) {
  // Fix (was multiple timer intervals could overlap, now every start clears previous interval first)
  stopTimer()

  interval = setInterval(() => {
    const tickResult = raceManager.tickTimer(1000)

    if (tickResult === "idle") {
      stopTimer()
      return
    }

    emitState()

    // Fix (was finish transition not consistently broadcast, now timeout emits finish events and stops timer)
    if (tickResult === "finished") {
      io.emit("race_finished")
      io.emit("race_state", "finish")
      stopTimer()
    }
  }, 1000)
}

module.exports = {
  startTimer,
  stopTimer
}
