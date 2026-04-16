const Leaderboard = ({ racers, sendLap }) => {
  return (
    <div>
      <h2>Leaderboard</h2>

      {racers.map((racer) => (
        <div key={racer.id} style={{ marginBottom: 10 }}>
          #{racer.position} — {racer.name}
          <br />
          Best: {racer.bestLap}
        </div>
      ))}

      <h3>Lap Buttons</h3>
      {racers.map(r => (
        <button key={r.id} onClick={() => sendLap(r.id)}>
          {r.name}
        </button>
      ))}
    </div>
  );
};

export default Leaderboard;