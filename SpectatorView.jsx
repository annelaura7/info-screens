 const SpectatorView = ({
  raceState,
  timer,
  racers,
  sendLap,
  formatTime,
  setView
}) => {
  return (
    <div>
      <h1>🏁 LIVE RACE</h1>

      <p>Status: {raceState}</p>
      <p>Timer: {formatTime(timer)}</p>

      <h2>Leaderboard</h2>

      {racers.map(r => (
        <div key={r.id}>
          #{r.position} {r.name} ({r.bestLap})
          <button onClick={() => sendLap(r.id)}>Lap</button>
        </div>
      ))}

      <button onClick={() => setView('control')}>
        Go to Control
      </button>
    </div>
  );
};

export default SpectatorView;