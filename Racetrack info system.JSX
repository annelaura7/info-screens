import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Flag, TrendingUp, Users, Clock, AlertCircle } from 'lucide-react';

const RacetrackSystem = () => {
  // Race state
  const [raceState, setRaceState] = useState('idle'); // idle, running, paused, finished
  const [currentLap, setCurrentLap] = useState(0);
  const [totalLaps, setTotalLaps] = useState(5);
  const [raceTimer, setRaceTimer] = useState(0);
  const [selectedRace, setSelectedRace] = useState(null);

  // Driver/competitor data
  const [competitors, setCompetitors] = useState([
    { id: 1, number: 7, name: 'Alex Rivera', position: 1, lapTime: '1:24.35', gap: '—', status: 'leading' },
    { id: 2, number: 14, name: 'Jordan Lake', position: 2, lapTime: '1:25.12', gap: '+0.77s', status: 'chasing' },
    { id: 3, number: 23, name: 'Morgan Steel', position: 3, lapTime: '1:25.89', gap: '+1.54s', status: 'racing' },
    { id: 4, number: 8, name: 'Casey Moon', position: 4, lapTime: '1:26.45', gap: '+2.10s', status: 'racing' },
    { id: 5, number: 42, name: 'Riley Cross', position: 5, lapTime: '1:27.02', gap: '+2.67s', status: 'racing' },
  ]);

  const [races, setRaces] = useState([
    { id: 1, name: 'Rookie Championship Heat 1', status: 'scheduled', time: '2:30 PM', competitors: 8 },
    { id: 2, name: 'Pro Series Main Event', status: 'up_next', time: '3:15 PM', competitors: 12 },
    { id: 3, name: 'Veteran Challenge', status: 'scheduled', time: '4:00 PM', competitors: 6 },
  ]);

  // Timer effect
  useEffect(() => {
    let interval;
    if (raceState === 'running') {
      interval = setInterval(() => {
        setRaceTimer(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [raceState]);

  // Format time display
  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Race control actions
  const startRace = () => {
    setRaceState('running');
    setCurrentLap(1);
  };

  const pauseRace = () => {
    setRaceState('paused');
  };

  const resumeRace = () => {
    setRaceState('running');
  };

  const resetRace = () => {
    setRaceState('idle');
    setCurrentLap(0);
    setRaceTimer(0);
    setCompetitors(competitors.map((c, i) => ({ ...c, position: i + 1, gap: i === 0 ? '—' : '+0.00s', status: 'idle' })));
  };

  const finishRace = () => {
    setRaceState('finished');
  };

  // Simulate lap progress
  const advanceLap = () => {
    if (currentLap < totalLaps) {
      setCurrentLap(currentLap + 1);
      // Simulate minor position changes
      setCompetitors(prev => {
        const updated = [...prev];
        if (Math.random() > 0.7 && currentLap < totalLaps) {
          const idx1 = Math.floor(Math.random() * 4);
          const idx2 = idx1 + 1;
          [updated[idx1].position, updated[idx2].position] = [updated[idx2].position, updated[idx1].position];
        }
        return updated;
      });
    }
  };

  const updateLapTime = (competitorId, newTime) => {
    setCompetitors(prev => prev.map(c =>
      c.id === competitorId ? { ...c, lapTime: newTime } : c
    ));
  };

  const switchRace = (raceId) => {
    setSelectedRace(raceId);
    resetRace();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white font-sans">
      {/* Header */}
      <header className="border-b border-orange-500/30 bg-black/40 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-black tracking-wider text-orange-500">🏁 SPEEDWAY</div>
            <div className="text-sm text-slate-400 font-mono">RACE CONTROL SYSTEM v1.0</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-500 font-mono">CONNECTED</div>
              <div className="text-lg font-bold text-green-400">●</div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Race Selector */}
        <div className="mb-8 bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
          <h2 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2">
            <Flag className="w-4 h-4" /> RACE SCHEDULE
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {races.map(race => (
              <button
                key={race.id}
                onClick={() => switchRace(race.id)}
                className={`p-4 rounded-lg text-left transition-all ${
                  selectedRace === race.id
                    ? 'bg-orange-500/20 border-2 border-orange-500'
                    : 'bg-slate-700/40 border border-slate-600 hover:border-orange-500/50'
                }`}
              >
                <div className="text-sm font-bold text-white">{race.name}</div>
                <div className="text-xs text-slate-400 mt-2 flex justify-between">
                  <span>{race.time}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    race.status === 'up_next' ? 'bg-red-500/30 text-red-200' : 'bg-slate-600/50 text-slate-300'
                  }`}>
                    {race.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8">
          {/* Left: Race Control Panel */}
          <div className="col-span-1 space-y-6">
            {/* Timer Display */}
            <div className="bg-gradient-to-br from-orange-900/30 to-red-900/30 border border-orange-500/50 rounded-lg p-6 text-center">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase">Elapsed Time</div>
              <div className="text-6xl font-black text-orange-400 font-mono tracking-wider mb-2">
                {formatTime(raceTimer)}
              </div>
              <div className="text-sm text-slate-400">
                LAP <span className="text-orange-400 font-bold text-lg">{currentLap}</span> / {totalLaps}
              </div>
            </div>

            {/* Race Status */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Race Status</div>
              <div className="space-y-3">
                <div className={`px-4 py-3 rounded-lg text-center font-bold text-sm ${
                  raceState === 'idle' ? 'bg-slate-700 text-slate-200' :
                  raceState === 'running' ? 'bg-green-500/20 text-green-300 animate-pulse' :
                  raceState === 'paused' ? 'bg-yellow-500/20 text-yellow-300' :
                  'bg-blue-500/20 text-blue-300'
                }`}>
                  {raceState === 'idle' ? '⊙ IDLE' :
                   raceState === 'running' ? '● LIVE' :
                   raceState === 'paused' ? '⏸ PAUSED' :
                   '✓ FINISHED'}
                </div>
              </div>
            </div>

            {/* Control Buttons */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4 space-y-3">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Controls</div>
              <div className="space-y-2">
                {raceState === 'idle' && (
                  <button
                    onClick={startRace}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4" /> START RACE
                  </button>
                )}
                {raceState === 'running' && (
                  <>
                    <button
                      onClick={pauseRace}
                      className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                    >
                      <Pause className="w-4 h-4" /> PAUSE
                    </button>
                    <button
                      onClick={advanceLap}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg text-sm"
                    >
                      + LAP
                    </button>
                  </>
                )}
                {raceState === 'paused' && (
                  <button
                    onClick={resumeRace}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4" /> RESUME
                  </button>
                )}
                {(raceState === 'running' || raceState === 'paused') && (
                  <>
                    {raceState === 'running' && currentLap === totalLaps && (
                      <button
                        onClick={finishRace}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                      >
                        <Flag className="w-4 h-4" /> FINISH RACE
                      </button>
                    )}
                    <button
                      onClick={resetRace}
                      className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 rounded-lg text-sm flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> RESET
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Quick Stats</div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Leading Gap:</span>
                  <span className="text-orange-400 font-bold">{competitors[1]?.gap || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Fastest Lap:</span>
                  <span className="text-green-400 font-bold">{Math.min(...competitors.map(c => parseFloat(c.lapTime))).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Standings Display (Spectator View) */}
          <div className="col-span-2">
            <div className="bg-gradient-to-br from-slate-800/70 to-slate-900/70 backdrop-blur border-2 border-orange-500/40 rounded-xl overflow-hidden">
              {/* Standings Header */}
              <div className="bg-gradient-to-r from-orange-600 to-red-600 px-8 py-5 border-b border-orange-400/30">
                <h1 className="text-4xl font-black tracking-wider">LIVE STANDINGS</h1>
                <p className="text-orange-100 text-sm mt-1 font-mono">Real-Time Race Position</p>
              </div>

              {/* Standings Table */}
              <div className="overflow-hidden">
                {/* Column Headers */}
                <div className="grid grid-cols-12 gap-4 px-8 py-4 bg-slate-950/50 border-b border-slate-700 font-mono text-xs uppercase text-slate-400 font-bold">
                  <div className="col-span-1">Pos</div>
                  <div className="col-span-1">#</div>
                  <div className="col-span-4">Driver</div>
                  <div className="col-span-2">Lap Time</div>
                  <div className="col-span-3">Gap to Lead</div>
                  <div className="col-span-1">Status</div>
                </div>

                {/* Standings Rows */}
                <div className="px-8 py-2 space-y-2">
                  {competitors.map((competitor, idx) => (
                    <div
                      key={competitor.id}
                      className={`grid grid-cols-12 gap-4 items-center px-6 py-5 rounded-lg transition-all ${
                        idx === 0
                          ? 'bg-gradient-to-r from-yellow-600/40 to-orange-600/40 border-2 border-yellow-400/50 shadow-lg shadow-yellow-600/20'
                          : idx === 1
                          ? 'bg-gradient-to-r from-gray-500/30 to-gray-600/30 border border-gray-400/30'
                          : idx === 2
                          ? 'bg-gradient-to-r from-amber-700/30 to-amber-600/30 border border-amber-600/30'
                          : 'bg-slate-700/30 border border-slate-600/30 hover:bg-slate-600/40'
                      }`}
                    >
                      {/* Position */}
                      <div className="col-span-1">
                        <span className="text-2xl font-black text-white">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${competitor.position}`}
                        </span>
                      </div>

                      {/* Number */}
                      <div className="col-span-1">
                        <div className="text-xl font-black bg-slate-800 rounded-md px-3 py-1 text-orange-400 text-center">
                          {competitor.number}
                        </div>
                      </div>

                      {/* Driver Name */}
                      <div className="col-span-4">
                        <div className="font-bold text-white text-sm">{competitor.name}</div>
                      </div>

                      {/* Lap Time */}
                      <div className="col-span-2">
                        <div className="font-mono text-sm text-green-300 font-bold">{competitor.lapTime}</div>
                      </div>

                      {/* Gap */}
                      <div className="col-span-3">
                        <div className={`font-mono text-sm font-bold ${
                          competitor.gap === '—' ? 'text-yellow-300' : 'text-slate-300'
                        }`}>
                          {competitor.gap}
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-span-1 text-right">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                          competitor.status === 'leading' ? 'bg-yellow-500/30 text-yellow-200' :
                          competitor.status === 'chasing' ? 'bg-orange-500/30 text-orange-200' :
                          'bg-slate-600/50 text-slate-300'
                        }`}>
                          {competitor.status === 'leading' ? '▲' :
                           competitor.status === 'chasing' ? '●' : '○'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Info */}
              <div className="bg-slate-950/50 border-t border-slate-700 px-8 py-4 grid grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2 text-slate-400">
                  <Clock className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">LAP {currentLap}/{totalLaps}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 justify-center">
                  <Users className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">{competitors.length} COMPETITORS</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 justify-end">
                  <TrendingUp className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">{raceState.toUpperCase()}</span>
                </div>
              </div>
            </div>

            {/* Debug/Demo Info */}
            {raceState === 'finished' && (
              <div className="mt-6 bg-purple-950/40 border-2 border-purple-500/50 rounded-lg p-6 text-center">
                <div className="text-5xl mb-3">🏆</div>
                <h2 className="text-2xl font-black text-purple-300 mb-2">RACE FINISHED!</h2>
                <p className="text-slate-300 text-sm mb-4">
                  Champion: <span className="font-bold text-purple-300">{competitors[0]?.name}</span>
                </p>
                <button
                  onClick={resetRace}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg"
                >
                  Start New Race
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Information Banner */}
        <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-lg p-6 flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-1" />
          <div className="text-sm text-slate-300">
            <p className="font-bold text-blue-300 mb-2">System Features:</p>
            <ul className="space-y-1 text-xs text-slate-400 font-mono">
              <li>✓ Real-time race control and timing</li>
              <li>✓ Live standings display for spectators</li>
              <li>✓ Multi-race scheduling system</li>
              <li>✓ Position and lap time tracking</li>
              <li>✓ Status indicators and visual feedback</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RacetrackSystem;
import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Flag, TrendingUp, Users, Clock, AlertCircle } from 'lucide-react';

const RacetrackSystem = () => {
  // Race state
  const [raceState, setRaceState] = useState('idle'); // idle, running, paused, finished
  const [currentLap, setCurrentLap] = useState(0);
  const [totalLaps, setTotalLaps] = useState(5);
  const [raceTimer, setRaceTimer] = useState(0);
  const [selectedRace, setSelectedRace] = useState(null);

  // Driver/competitor data
  const [competitors, setCompetitors] = useState([
    { id: 1, number: 7, name: 'Alex Rivera', position: 1, lapTime: '1:24.35', gap: '—', status: 'leading' },
    { id: 2, number: 14, name: 'Jordan Lake', position: 2, lapTime: '1:25.12', gap: '+0.77s', status: 'chasing' },
    { id: 3, number: 23, name: 'Morgan Steel', position: 3, lapTime: '1:25.89', gap: '+1.54s', status: 'racing' },
    { id: 4, number: 8, name: 'Casey Moon', position: 4, lapTime: '1:26.45', gap: '+2.10s', status: 'racing' },
    { id: 5, number: 42, name: 'Riley Cross', position: 5, lapTime: '1:27.02', gap: '+2.67s', status: 'racing' },
  ]);

  const [races, setRaces] = useState([
    { id: 1, name: 'Rookie Championship Heat 1', status: 'scheduled', time: '2:30 PM', competitors: 8 },
    { id: 2, name: 'Pro Series Main Event', status: 'up_next', time: '3:15 PM', competitors: 12 },
    { id: 3, name: 'Veteran Challenge', status: 'scheduled', time: '4:00 PM', competitors: 6 },
  ]);

  // Timer effect
  useEffect(() => {
    let interval;
    if (raceState === 'running') {
      interval = setInterval(() => {
        setRaceTimer(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [raceState]);

  // Format time display
  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Race control actions
  const startRace = () => {
    setRaceState('running');
    setCurrentLap(1);
  };

  const pauseRace = () => {
    setRaceState('paused');
  };

  const resumeRace = () => {
    setRaceState('running');
  };

  const resetRace = () => {
    setRaceState('idle');
    setCurrentLap(0);
    setRaceTimer(0);
    setCompetitors(competitors.map((c, i) => ({ ...c, position: i + 1, gap: i === 0 ? '—' : '+0.00s', status: 'idle' })));
  };

  const finishRace = () => {
    setRaceState('finished');
  };

  // Simulate lap progress
  const advanceLap = () => {
    if (currentLap < totalLaps) {
      setCurrentLap(currentLap + 1);
      // Simulate minor position changes
      setCompetitors(prev => {
        const updated = [...prev];
        if (Math.random() > 0.7 && currentLap < totalLaps) {
          const idx1 = Math.floor(Math.random() * 4);
          const idx2 = idx1 + 1;
          [updated[idx1].position, updated[idx2].position] = [updated[idx2].position, updated[idx1].position];
        }
        return updated;
      });
    }
  };

  const updateLapTime = (competitorId, newTime) => {
    setCompetitors(prev => prev.map(c =>
      c.id === competitorId ? { ...c, lapTime: newTime } : c
    ));
  };

  const switchRace = (raceId) => {
    setSelectedRace(raceId);
    resetRace();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white font-sans">
      {/* Header */}
      <header className="border-b border-orange-500/30 bg-black/40 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-black tracking-wider text-orange-500">🏁 SPEEDWAY</div>
            <div className="text-sm text-slate-400 font-mono">RACE CONTROL SYSTEM v1.0</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-500 font-mono">CONNECTED</div>
              <div className="text-lg font-bold text-green-400">●</div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Race Selector */}
        <div className="mb-8 bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-6">
          <h2 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2">
            <Flag className="w-4 h-4" /> RACE SCHEDULE
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {races.map(race => (
              <button
                key={race.id}
                onClick={() => switchRace(race.id)}
                className={`p-4 rounded-lg text-left transition-all ${
                  selectedRace === race.id
                    ? 'bg-orange-500/20 border-2 border-orange-500'
                    : 'bg-slate-700/40 border border-slate-600 hover:border-orange-500/50'
                }`}
              >
                <div className="text-sm font-bold text-white">{race.name}</div>
                <div className="text-xs text-slate-400 mt-2 flex justify-between">
                  <span>{race.time}</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    race.status === 'up_next' ? 'bg-red-500/30 text-red-200' : 'bg-slate-600/50 text-slate-300'
                  }`}>
                    {race.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8">
          {/* Left: Race Control Panel */}
          <div className="col-span-1 space-y-6">
            {/* Timer Display */}
            <div className="bg-gradient-to-br from-orange-900/30 to-red-900/30 border border-orange-500/50 rounded-lg p-6 text-center">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase">Elapsed Time</div>
              <div className="text-6xl font-black text-orange-400 font-mono tracking-wider mb-2">
                {formatTime(raceTimer)}
              </div>
              <div className="text-sm text-slate-400">
                LAP <span className="text-orange-400 font-bold text-lg">{currentLap}</span> / {totalLaps}
              </div>
            </div>

            {/* Race Status */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Race Status</div>
              <div className="space-y-3">
                <div className={`px-4 py-3 rounded-lg text-center font-bold text-sm ${
                  raceState === 'idle' ? 'bg-slate-700 text-slate-200' :
                  raceState === 'running' ? 'bg-green-500/20 text-green-300 animate-pulse' :
                  raceState === 'paused' ? 'bg-yellow-500/20 text-yellow-300' :
                  'bg-blue-500/20 text-blue-300'
                }`}>
                  {raceState === 'idle' ? '⊙ IDLE' :
                   raceState === 'running' ? '● LIVE' :
                   raceState === 'paused' ? '⏸ PAUSED' :
                   '✓ FINISHED'}
                </div>
              </div>
            </div>

            {/* Control Buttons */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4 space-y-3">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Controls</div>
              <div className="space-y-2">
                {raceState === 'idle' && (
                  <button
                    onClick={startRace}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4" /> START RACE
                  </button>
                )}
                {raceState === 'running' && (
                  <>
                    <button
                      onClick={pauseRace}
                      className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                    >
                      <Pause className="w-4 h-4" /> PAUSE
                    </button>
                    <button
                      onClick={advanceLap}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg text-sm"
                    >
                      + LAP
                    </button>
                  </>
                )}
                {raceState === 'paused' && (
                  <button
                    onClick={resumeRace}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4" /> RESUME
                  </button>
                )}
                {(raceState === 'running' || raceState === 'paused') && (
                  <>
                    {raceState === 'running' && currentLap === totalLaps && (
                      <button
                        onClick={finishRace}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all"
                      >
                        <Flag className="w-4 h-4" /> FINISH RACE
                      </button>
                    )}
                    <button
                      onClick={resetRace}
                      className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 rounded-lg text-sm flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> RESET
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-lg p-4">
              <div className="text-xs text-slate-400 font-mono mb-3 uppercase font-bold">Quick Stats</div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Leading Gap:</span>
                  <span className="text-orange-400 font-bold">{competitors[1]?.gap || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Fastest Lap:</span>
                  <span className="text-green-400 font-bold">{Math.min(...competitors.map(c => parseFloat(c.lapTime))).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Standings Display (Spectator View) */}
          <div className="col-span-2">
            <div className="bg-gradient-to-br from-slate-800/70 to-slate-900/70 backdrop-blur border-2 border-orange-500/40 rounded-xl overflow-hidden">
              {/* Standings Header */}
              <div className="bg-gradient-to-r from-orange-600 to-red-600 px-8 py-5 border-b border-orange-400/30">
                <h1 className="text-4xl font-black tracking-wider">LIVE STANDINGS</h1>
                <p className="text-orange-100 text-sm mt-1 font-mono">Real-Time Race Position</p>
              </div>

              {/* Standings Table */}
              <div className="overflow-hidden">
                {/* Column Headers */}
                <div className="grid grid-cols-12 gap-4 px-8 py-4 bg-slate-950/50 border-b border-slate-700 font-mono text-xs uppercase text-slate-400 font-bold">
                  <div className="col-span-1">Pos</div>
                  <div className="col-span-1">#</div>
                  <div className="col-span-4">Driver</div>
                  <div className="col-span-2">Lap Time</div>
                  <div className="col-span-3">Gap to Lead</div>
                  <div className="col-span-1">Status</div>
                </div>

                {/* Standings Rows */}
                <div className="px-8 py-2 space-y-2">
                  {competitors.map((competitor, idx) => (
                    <div
                      key={competitor.id}
                      className={`grid grid-cols-12 gap-4 items-center px-6 py-5 rounded-lg transition-all ${
                        idx === 0
                          ? 'bg-gradient-to-r from-yellow-600/40 to-orange-600/40 border-2 border-yellow-400/50 shadow-lg shadow-yellow-600/20'
                          : idx === 1
                          ? 'bg-gradient-to-r from-gray-500/30 to-gray-600/30 border border-gray-400/30'
                          : idx === 2
                          ? 'bg-gradient-to-r from-amber-700/30 to-amber-600/30 border border-amber-600/30'
                          : 'bg-slate-700/30 border border-slate-600/30 hover:bg-slate-600/40'
                      }`}
                    >
                      {/* Position */}
                      <div className="col-span-1">
                        <span className="text-2xl font-black text-white">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${competitor.position}`}
                        </span>
                      </div>

                      {/* Number */}
                      <div className="col-span-1">
                        <div className="text-xl font-black bg-slate-800 rounded-md px-3 py-1 text-orange-400 text-center">
                          {competitor.number}
                        </div>
                      </div>

                      {/* Driver Name */}
                      <div className="col-span-4">
                        <div className="font-bold text-white text-sm">{competitor.name}</div>
                      </div>

                      {/* Lap Time */}
                      <div className="col-span-2">
                        <div className="font-mono text-sm text-green-300 font-bold">{competitor.lapTime}</div>
                      </div>

                      {/* Gap */}
                      <div className="col-span-3">
                        <div className={`font-mono text-sm font-bold ${
                          competitor.gap === '—' ? 'text-yellow-300' : 'text-slate-300'
                        }`}>
                          {competitor.gap}
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-span-1 text-right">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                          competitor.status === 'leading' ? 'bg-yellow-500/30 text-yellow-200' :
                          competitor.status === 'chasing' ? 'bg-orange-500/30 text-orange-200' :
                          'bg-slate-600/50 text-slate-300'
                        }`}>
                          {competitor.status === 'leading' ? '▲' :
                           competitor.status === 'chasing' ? '●' : '○'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Info */}
              <div className="bg-slate-950/50 border-t border-slate-700 px-8 py-4 grid grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2 text-slate-400">
                  <Clock className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">LAP {currentLap}/{totalLaps}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 justify-center">
                  <Users className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">{competitors.length} COMPETITORS</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 justify-end">
                  <TrendingUp className="w-4 h-4 text-orange-400" />
                  <span className="font-mono">{raceState.toUpperCase()}</span>
                </div>
              </div>
            </div>

            {/* Debug/Demo Info */}
            {raceState === 'finished' && (
              <div className="mt-6 bg-purple-950/40 border-2 border-purple-500/50 rounded-lg p-6 text-center">
                <div className="text-5xl mb-3">🏆</div>
                <h2 className="text-2xl font-black text-purple-300 mb-2">RACE FINISHED!</h2>
                <p className="text-slate-300 text-sm mb-4">
                  Champion: <span className="font-bold text-purple-300">{competitors[0]?.name}</span>
                </p>
                <button
                  onClick={resetRace}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg"
                >
                  Start New Race
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Information Banner */}
        <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-lg p-6 flex items-start gap-4">
          <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-1" />
          <div className="text-sm text-slate-300">
            <p className="font-bold text-blue-300 mb-2">System Features:</p>
            <ul className="space-y-1 text-xs text-slate-400 font-mono">
              <li>✓ Real-time race control and timing</li>
              <li>✓ Live standings display for spectators</li>
              <li>✓ Multi-race scheduling system</li>
              <li>✓ Position and lap time tracking</li>
              <li>✓ Status indicators and visual feedback</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RacetrackSystem;