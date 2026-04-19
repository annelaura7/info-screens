import { useState, useEffect } from "react";
import { io } from "socket.io-client";

// ─── Socket.IO Connection (replaces local store) ───
const socket = io(process.env.REACT_APP_API_URL);

const CATEGORIES = ["Junior", "Amateur", "Pro", "VIP"];
const KART_COLORS = ["#FF3B30","#FF9500","#FFCC00","#34C759","#00C7BE","#30B0C7","#32ADE6","#0A84FF","#5E5CE6","#BF5AF2"];
const SESSION_DURATIONS = [10, 15, 20, 30];

function generateId(prefix, n) { return `${prefix}-${String(n).padStart(3,"0")}`; }

export default function FrontDesk() {
  const [tab, setTab] = useState("register");
  const [racers, setRacers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState({ name: "", age: "", category: "Amateur", kart: "" });
  const [sessionForm, setSessionForm] = useState({ duration: 15, assignedRacers: [] });
  const [search, setSearch] = useState("");
  const [flash, setFlash] = useState(null);
  const [connected, setConnected] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Connection status
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    // Initial data from server
    socket.on("init", ({ racers, sessions }) => {
      setRacers(racers);
      setSessions(sessions);
    });

    // Live updates
    socket.on("racersUpdated", (updatedRacers) => {
      setRacers(updatedRacers);
    });

    socket.on("sessionsUpdated", (updatedSessions) => {
      setSessions(updatedSessions);
    });

    // Cleanup (VERY important)
    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("init");
      socket.off("racersUpdated");
      socket.off("sessionsUpdated");
    };
  }, []);

  // ─── Search Filtering ───
  useEffect(() => {
    const filteredRacers = racers.filter(racer => 
      racer.name.toLowerCase().includes(search.toLowerCase())
    );
    setRacers(filteredRacers);
  }, [search]); // Dependency on `search` only

  const showFlash = (msg, type = "success") => {
    setFlash({ msg, type });
    setTimeout(() => setFlash(null), 2800);
  };

  // ─── Register Racer — emit to server instead of local store ───
  const registerRacer = () => {
    if (!form.name.trim() || !form.age)
      return showFlash("Name and age required.", "error");

    const age = parseInt(form.age);
    if (age < 6 || age > 80)
      return showFlash("Age must be between 6–80.", "error");

    const racer = {
      name: form.name.trim(),
      age,
      category: form.category,
      kart: form.kart || KART_COLORS[Math.floor(Math.random() * KART_COLORS.length)],
    };

    socket.emit('registerRacer', racer, (response) => {
      if (response.error) {
        return showFlash(response.error, 'error');
      }
      showFlash(`${racer.name} registered`);
    });
  };

  // ─── Create Session — emit to server instead of local store ───
  const createSession = () => {
    if (sessionForm.assignedRacers.length === 0)
      return showFlash("Assign at least one racer.", "error");

    socket.emit("createSession", {
      duration: sessionForm.duration,
      racerIds: sessionForm.assignedRacers,
    });

    setSessionForm({ duration: 15, assignedRacers: [] });
  };

  const toggleRacerInSession = (id) => {
    setSessionForm(prev => ({
      ...prev,
      assignedRacers: prev.assignedRacers.includes(id)
        ? prev.assignedRacers.filter(r => r !== id)
        : [...prev.assignedRacers, id]
    }));
  };

  const waitingRacers = racers.filter(r => r.status === "waiting" && r.name.toLowerCase().includes(search.toLowerCase()));
  const activeSessions = sessions.filter(s => s.status !== "finished");

  const getSessionTimeLeft = (s) => {
    if (s.status !== "active" || !s.startTime) return null;
    const elapsed = (Date.now() - s.startTime) / 1000;
    return Math.max(0, s.duration * 60 - elapsed);
  };

  const formatTime = (secs) => {
    if (secs === null) return "--";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${String(s).padStart(2,"0")}`;
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0a0a0f",
      fontFamily: "'Courier New', monospace", color: "#e8e8e0",
      backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(255,255,255,0.03) 39px, rgba(255,255,255,0.03) 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(255,255,255,0.03) 39px, rgba(255,255,255,0.03) 40px)",
    }}>

      {/* Flash */}
      {flash && (
        <div style={{
          position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
          background: flash.type === "error" ? "#FF3B30" : "#34C759",
          color: "#000", padding: "10px 24px", fontWeight: "bold", fontSize: 13,
          letterSpacing: 2, zIndex: 9999,
          boxShadow: "0 4px 32px rgba(0,0,0,0.5)",
          borderLeft: `4px solid ${flash.type === "error" ? "#900" : "#1a7a38"}`,
        }}>
          {flash.type === "error" ? "⚠ " : "✓ "}{flash.msg}
        </div>
      )}

      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #1a0000 0%, #0a0a0f 100%)",
        borderBottom: "2px solid #FF3B30", padding: "20px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 6, color: "#FF3B30", marginBottom: 4 }}>APEX MOTORSPORT COMPLEX</div>
          <div style={{ fontSize: 28, fontWeight: "bold", letterSpacing: 4, textTransform: "uppercase" }}>
            ▶ FRONT DESK
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          {/* Connection status indicator */}
          <div style={{ fontSize: 10, letterSpacing: 2, marginBottom: 4 }}>
            <span style={{
              display: "inline-block", width: 8, height: 8, borderRadius: "50%",
              background: connected ? "#34C759" : "#FF3B30", marginRight: 6,
            }} />
            {connected ? "CONNECTED" : "DISCONNECTED"}
          </div>
          <div style={{ fontSize: 10, color: "#666", letterSpacing: 2 }}>SYSTEM CLOCK</div>
          <div style={{ fontSize: 20, color: "#FF9500", fontWeight: "bold", letterSpacing: 3 }}>
            {new Date().toLocaleTimeString()}
          </div>
          <div style={{ fontSize: 10, color: "#555", marginTop: 2 }}>
            {racers.length} RACERS · {activeSessions.length} ACTIVE SESSIONS
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div style={{ display: "flex", borderBottom: "1px solid #222", background: "#080808" }}>
        {[["register","REGISTER
