const Controls = ({
  raceState,
  timer,
  startRace,
  pauseRace,
  resumeRace,
  endRace,
  formatTime,
  messageInputRef,
  setView
}) => {
  return (
    <div>
      <h1>🎛 Control Panel</h1>

      <p>Status: {raceState}</p>
      <p>Timer: {formatTime(timer)}</p>

      <button onClick={startRace}>Start</button>
      <button onClick={pauseRace}>Pause</button>
      <button onClick={resumeRace}>Resume</button>
      <button onClick={endRace}>End</button>

      <textarea ref={messageInputRef} />

      <button onClick={() => setView('spectator')}>
        Back
      </button>
    </div>
  );
};

export default Controls;