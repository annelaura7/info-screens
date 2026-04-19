import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, StopCircle, AlertCircle } from 'lucide-react';
import socket from "../socket";

const RacetrackSystem = () => {
  const socketRef = useRef(socket);

  // 🔥 BACKEND STATE
  const [raceState, setRaceState] = useState('idle');
  const [racers, setRacers] = useState([]);
  const [timer, setTimer] = useState(0);

  // 🧠 LOCAL UI STATE (preserved)
  const [messages, setMessages] = useState([]);
  const [view, setView] = useState('spectator');

  const messageInputRef = useRef(null);

  // 🔥 SOCKET CONNECTION
  useEffect(() => {
    socketRef.current.on("connect", () => {
      console.log("✅ Connected:", socketRef.current.id);
    });

    socketRef.current.on("leaderboard_update", (data) => {
      console.log("📊 leaderboard:", data);

      // 🔁 Map backend → UI format
      const mapped = data.map(d => ({
        id: d.id,
        name: d.name,
        position: d.position,
        lapTime: d.fastestLap
          ? `${(d.fastestLap / 1000).toFixed(2)}s`
          : "-",
        bestLap: d.fastestLap
          ? `${(d.fastestLap / 1000).toFixed(2)}s`
          : "-",
        speed: 160 + Math.random() * 20
      }));

      setRacers(mapped);
    });

    socketRef.current.on("race_state", (state) => {
      console.log("🏁 state:", state);
      setRaceState(state);
    });

    socketRef.current.on("timer_update", (time) => {
      setTimer(time);
    });

    return () => {
      socketRef.current.off("leaderboard_update");
      socketRef.current.off("race_state");
      socketRef.current.off("timer_update");
    };
  }, []);

  // 🎮 CONTROLS → BACKEND
  const startRace = () => socketRef.current.emit("start_race");
  const pauseRace = () => socketRef.current.emit("set_mode", "pause");
  const resumeRace = () => socketRef.current.emit("set_mode", "safe");
  const endRace = () => socketRef.current.emit("set_mode", "finish");

  // 🏎 LAP BUTTON (important)
  const sendLap = (carId) => {
    socketRef.current.emit("lap", carId);
  };

  // 🧠 MESSAGE SYSTEM (unchanged)
  const addMessage = (text, type = 'info') => {
    setMessages(prev => [...prev, { text, type, id: Date.now() }].slice(-8));
  };

  const broadcastMessage = (msg) => {
    if (msg.trim()) {
      addMessage(msg, 'broadcast');
      messageInputRef.current.value = '';
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // =========================
  // 👁 SPECTATOR VIEW
  // =========================
  if (view === 'spectator') {
    return (
      <div className="p-6 text-white">
        <h1 className="text-3xl mb-4">🏁 LIVE RACE</h1>

        <div className="mb-4">
          <strong>Status:</strong> {raceState}
          <br />
          <strong>Timer:</strong> {formatTime(timer)}
        </div>

        <div className="mb-6">
          <h2>Leaderboard</h2>

          {racers.map((racer) => (
            <div key={racer.id} style={{ marginBottom: 10 }}>
              #{racer.position} — {racer.name}
              <br />
              Best: {racer.bestLap}
            </div>
          ))}
        </div>

        {/* Lap buttons */}
        <div>
          <h3>Lap Buttons</h3>
          {[1, 2, 3, 4, 5, 6, 7, 8].map(car => (
            <button key={car} onClick={() => sendLap(car)}>
              Car {car}
            </button>
          ))}
        </div>

        <button onClick={() => setView('control')}>Go to Control</button>
      </div>
    );
  }

  // =========================
  // 🎛 CONTROL VIEW
  // =========================
  return (
    <div className="p-6 text-white">
      <h1 className="text-3xl mb-4">🎛 Control Panel</h1>

      <div className="mb-4">
        Status: {raceState}
        <br />
        Timer: {formatTime(timer)}
      </div>

      <div className="mb-4">
        <button onClick={startRace}><Play /> Start</button>
        <button onClick={pauseRace}><Pause /> Pause</button>
        <button onClick={resumeRace}>Resume</button>
        <button onClick={endRace}><StopCircle /> End</button>
      </div>

      <div>
        <textarea ref={messageInputRef} placeholder="Message..." />
        <button onClick={() => broadcastMessage(messageInputRef.current.value)}>
          Broadcast
        </button>
      </div>

      <button onClick={() => setView('spectator')}>
        Back to Spectator
      </button>
    </div>
  );
};

export default RacetrackSystem;