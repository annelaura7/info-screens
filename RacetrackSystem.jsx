import React, { useState, useEffect, useRef } from 'react';
import socket from "./socket";

import SpectatorView from "./SpectatorView";
import Controls from "./Controls";

const RacetrackSystem = () => {
   console.log("RacetrackSystem running");
   
  const socketRef = useRef(socket);

  const [raceState, setRaceState] = useState('idle');
  const [racers, setRacers] = useState([]);
  const [timer, setTimer] = useState(0);
  const [view, setView] = useState('spectator');

  const messageInputRef = useRef(null);

  useEffect(() => {
    socketRef.current.on("race_state", setRaceState);
    socketRef.current.on("timer_update", setTimer);

    socketRef.current.on("leaderboard_update", (data) => {
      const mapped = (data || []).map(d => ({
        id: d.id,
        name: d.name,
        position: d.position,
        bestLap: d.fastestLap
          ? `${(d.fastestLap / 1000).toFixed(2)}s`
          : "-"
      }));

      setRacers(mapped);
    });

    return () => {
      socketRef.current.off();
    };
  }, []);

  const sendLap = (id) => socketRef.current.emit("lap", id);

  const startRace = () => socketRef.current.emit("start_race");
  const pauseRace = () => socketRef.current.emit("set_mode", "pause");
  const resumeRace = () => socketRef.current.emit("set_mode", "safe");
  const endRace = () => socketRef.current.emit("set_mode", "finish");

  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  if (view === 'spectator') {
    return (
      <SpectatorView
        raceState={raceState}
        timer={timer}
        racers={racers}
        sendLap={sendLap}
        formatTime={formatTime}
        setView={setView}
      />
    );
  }

  return (
    <Controls
      raceState={raceState}
      timer={timer}
      startRace={startRace}
      pauseRace={pauseRace}
      resumeRace={resumeRace}
      endRace={endRace}
      formatTime={formatTime}
      messageInputRef={messageInputRef}
      setView={setView}
    />
  );
};

export default RacetrackSystem;