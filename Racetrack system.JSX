import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, StopCircle, Flag, Zap, AlertCircle, Trophy, Clock } from 'lucide-react';

const RacetrackSystem = () => {
  const [raceState, setRaceState] = useState('idle'); // idle, countdown, racing, finished
  const [racers, setRacers] = useState([
    { id: 1, name: 'Thunder Road', position: 1, lapTime: '1:23.4', bestLap: '1:22.1', speed: 185 },
    { id: 2, name: 'Velocity', position: 2, lapTime: '1:24.1', bestLap: '1:23.5', speed: 182 },
    { id: 3, name: 'Blaze', position: 3, lapTime: '1:25.2', bestLap: '1:24.0', speed: 178 },
    { id: 4, name: 'Turbo', position: 4, lapTime: '1:26.0', bestLap: '1:25.2', speed: 175 },
  ]);

  const [countdown, setCountdown] = useState(0);
  const [messages, setMessages] = useState([]);
  const [currentLap, setCurrentLap] = useState(1);
  const [totalLaps, setTotalLaps] = useState(5);
  const [raceTime, setRaceTime] = useState(0);
  const [view, setView] = useState('spectator'); // spectator or control
  const messageInputRef = useRef(null);

  // Simulate race progression
  useEffect(() => {
    if (raceState !== 'racing') return;

    const interval = setInterval(() => {
      setRaceTime(t => t + 1);

      // Simulate lap completion every 90 seconds
      if (raceTime > 0 && raceTime % 90 === 0) {
        const lapNum = Math.floor(raceTime / 90) + 1;
        if (lapNum <= totalLaps) {
          setCurrentLap(lapNum);
          addMessage(`LAP ${lapNum} START - All racers on track`, 'system');
        }
      }

      // Simulate position changes and speed variations
      setRacers(prev => prev.map(racer => ({
        ...racer,
        speed: Math.max(140, Math.min(195, racer.speed + (Math.random() - 0.5) * 8)),
        lapTime: `1:${20 + racer.position * 2 + Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}`,
      })));
    }, 1000);

    return () => clearInterval(interval);
  }, [raceState, raceTime, totalLaps]);

  // Countdown timer
  useEffect(() => {
    if (raceState !== 'countdown') return;

    if (countdown <= 0) {
      setRaceState('racing');
      addMessage('🚩 RACE STARTED!', 'system');
      setRaceTime(0);
      return;
    }

    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, raceState]);

  const startRace = () => {
    setRaceState('countdown');
    setCountdown(10);
    addMessage('Race will start in 10 seconds...', 'system');
  };

  const pauseRace = () => {
    setRaceState('paused');
    addMessage('⏸ RACE PAUSED', 'system');
  };

  const resumeRace = () => {
    setRaceState('racing');
    addMessage('▶ RACE RESUMED', 'system');
  };

  const endRace = () => {
    setRaceState('finished');
    addMessage(`🏆 RACE FINISHED - Winner: ${racers[0]?.name}!`, 'system');
  };

  const addMessage = (text, type = 'info') => {
    setMessages(prev => [...prev, { text, type, id: Date.now() }].slice(-8));
  };

  const broadcastMessage = (msg) => {
    if (msg.trim()) {
      addMessage(msg, 'broadcast');
      messageInputRef.current.value = '';
    }
  };

  const updateRacerPosition = (racerId, newPosition) => {
    setRacers(prev => {
      const updated = [...prev];
      const racer = updated.find(r => r.id === racerId);
      if (racer) racer.position = newPosition;
      return updated.sort((a, b) => a.position - b.position);
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // SPECTATOR VIEW
  if (view === 'spectator') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white font-mono overflow-hidden">
        {/* Animated background grid */}
        <div className="fixed inset-0 opacity-10 pointer-events-none">
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(0,255,255,.1) 25%, rgba(0,255,255,.1) 26%, transparent 27%, transparent 74%, rgba(0,255,255,.1) 75%, rgba(0,255,255,.1) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(0,255,255,.1) 25%, rgba(0,255,255,.1) 26%, transparent 27%, transparent 74%, rgba(0,255,255,.1) 75%, rgba(0,255,255,.1) 76%, transparent 77%, transparent)',
            backgroundSize: '50px 50px',
            animation: 'grid-shift 10s linear infinite',
          }} />
        </div>

        <style>{`
          @keyframes grid-shift {
            0% { transform: translateY(0); }
            100% { transform: translateY(50px); }
          }
          @keyframes pulse-glow {
            0%, 100% { text-shadow: 0 0 10px #00ffff, 0 0 20px #0088ff; }
            50% { text-shadow: 0 0 20px #00ffff, 0 0 40px #0088ff; }
          }
          @keyframes slide-up {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes scan-line {
            0% { transform: translateY(-100%); }
            100% { transform: translateY(100%); }
          }
          .pulse-title {
            animation: pulse-glow 2s ease-in-out infinite;
          }
          .message-in {
            animation: slide-up 0.4s ease-out;
          }
          .scan {
            animation: scan-line 8s linear infinite;
            pointer-events: none;
          }
        `}</style>

        {/* CRT Scan effect */}
        <div className="fixed inset-0 pointer-events-none opacity-5 scan" style={{
          background: 'linear-gradient(0deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '100% 4px',
        }} />

        <div className="relative z-10 max-w-7xl mx-auto p-8">
          {/* Header */}
          <div className="mb-8 border-b-2 border-cyan-400 pb-6">
            <h1 className="text-5xl font-black mb-2 pulse-title text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600">
              ⚡ APEX RACEWAY ⚡
            </h1>
            <div className="flex justify-between items-center text-cyan-300">
              <span className="text-lg">LIVE TIMING & SCORING</span>
              <div className="flex gap-6">
                <div className="text-right">
                  <div className="text-xs text-cyan-500">LAP</div>
                  <div className="text-2xl font-bold">{currentLap}/{totalLaps}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-cyan-500">ELAPSED</div>
                  <div className="text-2xl font-bold">{formatTime(raceTime)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-cyan-500">STATUS</div>
                  <div className={`text-2xl font-bold ${raceState === 'racing' ? 'text-green-400 animate-pulse' : raceState === 'finished' ? 'text-yellow-400' : 'text-orange-400'}`}>
                    {raceState === 'countdown' ? `${countdown}s` : raceState.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main leaderboard */}
          <div className="grid grid-cols-3 gap-6 mb-8">
            {/* Left column - Top 3 */}
            <div className="col-span-2">
              <div className="bg-slate-900 border-2 border-cyan-500 rounded-lg overflow-hidden backdrop-blur-sm bg-opacity-50">
                <div className="bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3 font-black text-lg tracking-wider">
                  🏁 LIVE POSITIONS
                </div>
                <div className="p-6 space-y-3">
                  {racers.map((racer, idx) => (
                    <div key={racer.id} className={`flex items-center gap-4 p-4 rounded-lg transition-all ${idx === 0 ? 'bg-yellow-900 border-2 border-yellow-400 scale-105' : idx === 1 ? 'bg-gray-700 border-2 border-gray-300' : idx === 2 ? 'bg-orange-900 border-2 border-orange-400' : 'bg-slate-800 border border-slate-600'}`}>
                      <div className="text-3xl font-black w-12 text-center">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : racer.position}
                      </div>
                      <div className="flex-1">
                        <div className="font-black text-lg">{racer.name}</div>
                        <div className="text-xs text-gray-300">Best: {racer.bestLap} | Speed: {Math.round(racer.speed)} mph</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-black text-cyan-300">{racer.lapTime}</div>
                        <div className="text-xs text-gray-400">last lap</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column - Info panels */}
            <div className="space-y-4">
              <div className="bg-slate-900 border-2 border-purple-500 rounded-lg p-4 backdrop-blur-sm bg-opacity-50">
                <div className="text-xs font-black text-purple-300 mb-3">CONDITIONS</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Track Temp</span>
                    <span className="text-purple-300">87°F</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Weather</span>
                    <span className="text-purple-300">Clear</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Visibility</span>
                    <span className="text-purple-300">Excellent</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border-2 border-green-500 rounded-lg p-4 backdrop-blur-sm bg-opacity-50">
                <div className="text-xs font-black text-green-300 mb-3">RACE INFO</div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Total Laps</span>
                    <span className="text-green-300">{totalLaps}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Distance</span>
                    <span className="text-green-300">45.2 km</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Leaders</span>
                    <span className="text-green-300">{racers[0]?.name}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Messages/Announcements */}
          <div className="bg-slate-900 border-2 border-orange-500 rounded-lg overflow-hidden backdrop-blur-sm bg-opacity-50">
            <div className="bg-gradient-to-r from-orange-600 to-red-600 px-6 py-3 font-black text-lg tracking-wider flex items-center gap-3">
              <AlertCircle size={24} /> RACE UPDATES
            </div>
            <div className="p-4 h-32 overflow-y-auto space-y-2">
              {messages.length === 0 && <div className="text-gray-500 text-sm">Waiting for race updates...</div>}
              {messages.map(msg => (
                <div key={msg.id} className={`text-sm message-in font-mono ${msg.type === 'system' ? 'text-cyan-300' : 'text-yellow-300'}`}>
                  <span className="text-gray-500">[{new Date(msg.id).toLocaleTimeString()}]</span> {msg.text}
                </div>
              ))}
            </div>
          </div>

          {/* Control buttons */}
          <div className="flex justify-center gap-4 mt-8">
            {['Control Panel', 'Spectator Mode'].map(text => (
              <button
                key={text}
                onClick={() => setView(text === 'Control Panel' ? 'control' : 'spectator')}
                className={`px-6 py-3 rounded-lg font-black text-sm transition-all ${view === (text === 'Control Panel' ? 'control' : 'spectator') ? 'bg-cyan-500 text-black scale-105' : 'bg-slate-700 text-cyan-300 hover:bg-slate-600'}`}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // CONTROL VIEW
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-red-950 to-slate-900 text-white font-mono overflow-hidden">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-10 pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(255,100,100,.1) 25%, rgba(255,100,100,.1) 26%, transparent 27%, transparent 74%, rgba(255,100,100,.1) 75%, rgba(255,100,100,.1) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(255,100,100,.1) 25%, rgba(255,100,100,.1) 26%, transparent 27%, transparent 74%, rgba(255,100,100,.1) 75%, rgba(255,100,100,.1) 76%, transparent 77%, transparent)',
          backgroundSize: '50px 50px',
        }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto p-8">
        {/* Header */}
        <div className="mb-8 border-b-2 border-red-400 pb-6">
          <h1 className="text-4xl font-black mb-2 text-red-400">🎛️ RACE CONTROL CENTER 🎛️</h1>
          <p className="text-red-300 text-sm">Manage race events and broadcast to spectators</p>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-8">
          {/* Race Control */}
          <div className="col-span-2 space-y-6">
            <div className="bg-slate-900 border-2 border-red-500 rounded-lg p-6 backdrop-blur-sm bg-opacity-50">
              <h2 className="text-xl font-black text-red-400 mb-6">RACE CONTROL</h2>

              <div className="space-y-4 mb-6">
                <div className="flex items-center gap-4">
                  <label className="w-24 text-sm font-bold">Status:</label>
                  <div className={`px-4 py-2 rounded font-black ${raceState === 'racing' ? 'bg-green-600 text-white' : raceState === 'countdown' ? 'bg-yellow-600 text-white' : raceState === 'finished' ? 'bg-purple-600 text-white' : 'bg-gray-600 text-white'}`}>
                    {raceState === 'countdown' ? `${countdown}s` : raceState.toUpperCase()}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="w-24 text-sm font-bold">Total Laps:</label>
                  <input
                    type="number"
                    value={totalLaps}
                    onChange={(e) => setTotalLaps(parseInt(e.target.value))}
                    className="w-20 px-3 py-2 bg-slate-800 border border-red-400 rounded text-white font-mono"
                    disabled={raceState === 'racing'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <button
                  onClick={startRace}
                  disabled={raceState !== 'idle'}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-4 py-3 rounded-lg font-black flex items-center justify-center gap-2 transition-all"
                >
                  <Play size={18} /> START
                </button>
                <button
                  onClick={pauseRace}
                  disabled={raceState !== 'racing'}
                  className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 px-4 py-3 rounded-lg font-black flex items-center justify-center gap-2 transition-all"
                >
                  <Pause size={18} /> PAUSE
                </button>
                <button
                  onClick={resumeRace}
                  disabled={raceState !== 'paused'}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-3 rounded-lg font-black flex items-center justify-center gap-2 transition-all"
                >
                  ▶ RESUME
                </button>
                <button
                  onClick={endRace}
                  disabled={raceState !== 'racing' && raceState !== 'paused'}
                  className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 px-4 py-3 rounded-lg font-black flex items-center justify-center gap-2 transition-all"
                >
                  <StopCircle size={18} /> END
                </button>
              </div>
            </div>

            {/* Racer Positions */}
            <div className="bg-slate-900 border-2 border-blue-500 rounded-lg p-6 backdrop-blur-sm bg-opacity-50">
              <h2 className="text-xl font-black text-blue-400 mb-4">RACER POSITIONS</h2>
              <div className="space-y-2">
                {racers.map(racer => (
                  <div key={racer.id} className="flex items-center gap-4 bg-slate-800 p-3 rounded border border-blue-400">
                    <span className="font-black text-lg w-8">{racer.position}</span>
                    <span className="flex-1 font-mono">{racer.name}</span>
                    <select
                      value={racer.position}
                      onChange={(e) => updateRacerPosition(racer.id, parseInt(e.target.value))}
                      className="px-2 py-1 bg-slate-700 border border-blue-400 rounded text-white text-sm font-mono"
                    >
                      {racers.map((_, i) => (
                        <option key={i + 1} value={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Broadcast Panel */}
          <div className="bg-slate-900 border-2 border-purple-500 rounded-lg p-6 backdrop-blur-sm bg-opacity-50 h-fit">
            <h2 className="text-lg font-black text-purple-400 mb-4">BROADCAST</h2>

            <textarea
              ref={messageInputRef}
              placeholder="Type announcement..."
              className="w-full h-24 px-3 py-2 bg-slate-800 border border-purple-400 rounded text-white font-mono text-sm mb-4 resize-none"
              onKeyPress={(e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                  broadcastMessage(messageInputRef.current.value);
                }
              }}
            />

            <button
              onClick={() => broadcastMessage(messageInputRef.current.value)}
              className="w-full bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg font-black transition-all mb-4"
            >
              📢 BROADCAST
            </button>

            <div className="text-xs text-gray-400 p-3 bg-slate-800 rounded border border-purple-400 max-h-48 overflow-y-auto">
              <div className="font-black mb-2 text-purple-300">Recent Messages:</div>
              {messages.map(msg => (
                <div key={msg.id} className="mb-2 text-gray-300">
                  <span className="text-purple-400">[{msg.type}]</span> {msg.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Control buttons */}
        <div className="flex justify-center gap-4">
          {['Control Panel', 'Spectator Mode'].map(text => (
            <button
              key={text}
              onClick={() => setView(text === 'Control Panel' ? 'control' : 'spectator')}
              className={`px-6 py-3 rounded-lg font-black text-sm transition-all ${view === (text === 'Control Panel' ? 'control' : 'spectator') ? 'bg-red-500 text-black scale-105' : 'bg-slate-700 text-red-300 hover:bg-slate-600'}`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RacetrackSystem;