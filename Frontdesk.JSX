import { useState, useEffect } from "react";
import { io } from "socket.io-client";

// ─── Socket.IO Connection (replaces local store) ───
const socket = io("http://localhost:3000");

const CATEGORIES = ["Junior", "Amateur", "Pro", "VIP"];
const KART_COLORS = ["#FF3B30","#FF9500","#FFCC00","#34C759","#00C7BE","#30B0C7","#32ADE6","#0A84FF","#5E5CE6","#BF5AF2"];
const SESSION_DURATIONS = [10, 15, 20, 30];

function generateId(prefix, n) { return `${prefix}-${String(n).padStart(3,"0")}`; }

export default function FrontDesk() {
  const [tab, setTab] = useState("register");
  const [racers, setRacers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [nextRacerId, setNextRacerId] = useState(1);
  const [nextSessionId, setNextSessionId] = useState(1);
  const [form, setForm] = useState({ name: "", age: "", category: "Amateur", kart: "" });
  const [sessionForm, setSessionForm] = useState({ duration: 15, assignedRacers: [] });
  const [search, setSearch] = useState("");
  const [flash, setFlash] = useState(null);
  const [connected, setConnected] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // ─── Socket.IO Events ───

    // Server sends full state whenever anything changes
    socket.on("stateSync", (store) => {
      setRacers([...store.racers]);
      setSessions([...store.sessions]);
      setNextRacerId(store.nextRacerId);
      setNextSessionId(store.nextSessionId);
    });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    // Clock tick
    const interval = setInterval(() => setTick(t => t + 1), 1000);

    return () => {
      socket.off("stateSync");
      socket.off("connect");
      socket.off("disconnect");
      clearInterval(interval);
    };
  }, []);

  const showFlash = (msg, type = "success") => {
    setFlash({ msg, type });
    setTimeout(() => setFlash(null), 2800);
  };

  // ─── Register Racer — emit to server instead of local store ───
  const registerRacer = () => {
    if (!form.name.trim() || !form.age) return showFlash("Name and age required.", "error");
    const age = parseInt(form.age);
    if (age < 6 || age > 80) return showFlash("Age must be between 6–80.", "error");

    const racer = {
      id: generateId("RCR", nextRacerId),
      name: form.name.trim(),
      age,
      category: form.category,
      kart: form.kart || KART_COLORS[Math.floor(Math.random() * KART_COLORS.length)],
      registeredAt: Date.now(),
      laps: 0,
      bestTime: null,
      status: "waiting",
    };

    socket.emit("registerRacer", racer); // 👈 send to server
    setForm({ name: "", age: "", category: "Amateur", kart: "" });
    showFlash(`${racer.name} registered as ${racer.id}`);
  };

  // ─── Create Session — emit to server instead of local store ───
  const createSession = () => {
    if (sessionForm.assignedRacers.length === 0) return showFlash("Assign at least one racer.", "error");

    const session = {
      id: generateId("SES", nextSessionId),
      duration: sessionForm.duration,
      racers: sessionForm.assignedRacers,
      status: "queued",
      createdAt: Date.now(),
      startTime: null,
      endTime: null,
    };

    socket.emit("createSession", session); // 👈 send to server
    setSessionForm({ duration: 15, assignedRacers: [] });
    showFlash(`Session ${session.id} queued with ${session.racers.length} racer(s)`);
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
        {[["register","REGISTER RACER"],["sessions","SESSION QUEUE"],["roster","RACER ROSTER"],["history","SESSION LOG"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding: "14px 28px", fontSize: 11, letterSpacing: 3, cursor: "pointer", border: "none",
            background: tab === key ? "#FF3B30" : "transparent",
            color: tab === key ? "#000" : "#666",
            fontFamily: "'Courier New', monospace", fontWeight: tab === key ? "bold" : "normal",
            borderRight: "1px solid #1a1a1a",
            transition: "all 0.15s",
          }}>{label}</button>
        ))}
      </div>

      <div style={{ padding: "32px", maxWidth: 1100, margin: "0 auto" }}>

        {/* REGISTER TAB */}
        {tab === "register" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
            <div>
              <SectionTitle>NEW RACER REGISTRATION</SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <Field label="FULL NAME">
                  <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}
                    placeholder="Enter full name..." style={inputStyle} onKeyDown={e => e.key === "Enter" && registerRacer()} />
                </Field>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <Field label="AGE">
                    <input type="number" value={form.age} onChange={e => setForm(f => ({...f, age: e.target.value}))}
                      placeholder="--" min={6} max={80} style={inputStyle} />
                  </Field>
                  <Field label="CATEGORY">
                    <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value}))} style={inputStyle}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                </div>
                <Field label="KART COLOR">
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {KART_COLORS.map(c => (
                      <button key={c} onClick={() => setForm(f => ({...f, kart: c}))} style={{
                        width: 32, height: 32, background: c, border: form.kart === c ? "3px solid #fff" : "2px solid #333",
                        cursor: "pointer", borderRadius: 2, transition: "transform 0.1s",
                        transform: form.kart === c ? "scale(1.2)" : "scale(1)",
                      }} />
                    ))}
                  </div>
                </Field>
                <button onClick={registerRacer} style={{
                  padding: "14px", background: "#FF3B30", color: "#000", border: "none",
                  fontFamily: "'Courier New', monospace", fontSize: 13, letterSpacing: 3,
                  fontWeight: "bold", cursor: "pointer", marginTop: 8, textTransform: "uppercase",
                  transition: "background 0.15s",
                }}>
                  ⬛ REGISTER RACER
                </button>
              </div>
            </div>

            {/* Recent Racers */}
            <div>
              <SectionTitle>RECENTLY REGISTERED</SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto" }}>
                {[...racers].reverse().slice(0, 10).map(r => (
                  <RacerCard key={r.id} racer={r} />
                ))}
                {racers.length === 0 && <EmptyState>No racers registered yet.</EmptyState>}
              </div>
            </div>
          </div>
        )}

        {/* SESSION QUEUE TAB */}
        {tab === "sessions" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
            <div>
              <SectionTitle>CREATE NEW SESSION</SectionTitle>
              <Field label="DURATION">
                <div style={{ display: "flex", gap: 8 }}>
                  {SESSION_DURATIONS.map(d => (
                    <button key={d} onClick={() => setSessionForm(f => ({...f, duration: d}))} style={{
                      flex: 1, padding: "10px", background: sessionForm.duration === d ? "#FF9500" : "#111",
                      color: sessionForm.duration === d ? "#000" : "#888", border: "1px solid #333",
                      fontFamily: "'Courier New', monospace", fontSize: 13, fontWeight: "bold",
                      cursor: "pointer", letterSpacing: 2,
                    }}>{d}M</button>
                  ))}
                </div>
              </Field>
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 10, color: "#555", letterSpacing: 3, marginBottom: 10 }}>
                  SELECT RACERS ({sessionForm.assignedRacers.length} selected)
                </div>
                <div style={{ maxHeight: 240, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                  {racers.filter(r => r.status === "waiting").map(r => (
                    <div key={r.id} onClick={() => toggleRacerInSession(r.id)} style={{
                      padding: "10px 14px", background: sessionForm.assignedRacers.includes(r.id) ? "#1a1a00" : "#0e0e0e",
                      border: sessionForm.assignedRacers.includes(r.id) ? "1px solid #FF9500" : "1px solid #1e1e1e",
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 12,
                    }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: r.kart }} />
                      <span style={{ flex: 1, fontSize: 12, letterSpacing: 1 }}>{r.name}</span>
                      <span style={{ fontSize: 10, color: "#555" }}>{r.category}</span>
                      {sessionForm.assignedRacers.includes(r.id) && <span style={{ color: "#FF9500", fontSize: 12 }}>✓</span>}
                    </div>
                  ))}
                  {racers.filter(r => r.status === "waiting").length === 0 && (
                    <EmptyState>No waiting racers available.</EmptyState>
                  )}
                </div>
              </div>
              <button onClick={createSession} style={{
                marginTop: 20, width: "100%", padding: "14px", background: "#FF9500", color: "#000",
                border: "none", fontFamily: "'Courier New', monospace", fontSize: 13,
                letterSpacing: 3, fontWeight: "bold", cursor: "pointer",
              }}>
                ⬛ QUEUE SESSION
              </button>
            </div>

            {/* Active sessions */}
            <div>
              <SectionTitle>ACTIVE QUEUE</SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {activeSessions.map(s => {
                  const timeLeft = getSessionTimeLeft(s);
                  const pct = s.status === "active" ? Math.max(0, (timeLeft / (s.duration * 60)) * 100) : 100;
                  return (
                    <div key={s.id} style={{
                      background: "#0e0e0e", border: `1px solid ${s.status === "active" ? "#34C759" : "#333"}`,
                      padding: 16,
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: "bold", letterSpacing: 2 }}>{s.id}</span>
                        <StatusBadge status={s.status} />
                      </div>
                      <div style={{ fontSize: 10, color: "#555", marginBottom: 10 }}>
                        {s.duration}MIN · {s.racers.length} RACER(S)
                      </div>
                      {s.status === "active" && (
                        <>
                          <div style={{ background: "#111", height: 4, marginBottom: 6 }}>
                            <div style={{ height: "100%", background: "#34C759", width: `${pct}%`, transition: "width 1s" }} />
                          </div>
                          <div style={{ fontSize: 16, color: "#34C759", fontWeight: "bold", letterSpacing: 2 }}>
                            {formatTime(timeLeft)} REMAINING
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
                {activeSessions.length === 0 && <EmptyState>No active sessions.</EmptyState>}
              </div>
            </div>
          </div>
        )}

        {/* ROSTER TAB */}
        {tab === "roster" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <SectionTitle>RACER ROSTER</SectionTitle>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by name..." style={{ ...inputStyle, width: 240 }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
              {waitingRacers.map(r => <RacerCard key={r.id} racer={r} detailed />)}
              {waitingRacers.length === 0 && <EmptyState>No waiting racers found.</EmptyState>}
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === "history" && (
          <div>
            <SectionTitle>SESSION LOG</SectionTitle>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...sessions].reverse().map(s => (
                <div key={s.id} style={{
                  background: "#0e0e0e", border: "1px solid #1a1a1a",
                  padding: "12px 16px", display: "flex", alignItems: "center", gap: 24,
                }}>
                  <span style={{ fontSize: 12, fontWeight: "bold", letterSpacing: 2, minWidth: 100 }}>{s.id}</span>
                  <StatusBadge status={s.status} />
                  <span style={{ fontSize: 11, color: "#555" }}>{s.duration}MIN</span>
                  <span style={{ fontSize: 11, color: "#555" }}>{s.racers.length} RACER(S)</span>
                  <span style={{ fontSize: 11, color: "#333", marginLeft: "auto" }}>
                    {new Date(s.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
              {sessions.length === 0 && <EmptyState>No sessions logged.</EmptyState>}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ─── Sub Components (unchanged) ───
function SectionTitle({ children }) {
  return (
    <div style={{ fontSize: 10, letterSpacing: 4, color: "#FF3B30", borderBottom: "1px solid #1a1a1a",
      paddingBottom: 10, marginBottom: 20, textTransform: "uppercase" }}>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 10, letterSpacing: 3, color: "#555", marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  );
}

function EmptyState({ children }) {
  return <div style={{ color: "#333", fontSize: 12, letterSpacing: 2, padding: "20px 0" }}>{children}</div>;
}

function RacerCard({ racer, detailed }) {
  return (
    <div style={{
      background: "#0d0d0d", border: "1px solid #1e1e1e", padding: "12px 14px",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <div style={{ width: 12, height: 12, background: racer.kart, flexShrink: 0, borderRadius: 1 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, letterSpacing: 1 }}>{racer.name}</div>
        <div style={{ fontSize: 10, color: "#555", marginTop: 2, letterSpacing: 2 }}>
          {racer.id} · {racer.category} · AGE {racer.age}
        </div>
        {detailed && (
          <div style={{ fontSize: 10, color: "#333", marginTop: 2 }}>
            Registered {new Date(racer.registeredAt).toLocaleTimeString()}
          </div>
        )}
      </div>
      <StatusBadge status={racer.status} small />
    </div>
  );
}

function StatusBadge({ status, small }) {
  const map = {
    waiting: ["#FF9500", "WAITING"],
    active: ["#34C759", "ON TRACK"],
    finished: ["#555", "DONE"],
    queued: ["#30B0C7", "QUEUED"],
  };
  const [color, label] = map[status] || ["#444", status.toUpperCase()];
  return (
    <span style={{
      background: color + "22", color, border: `1px solid ${color}44`,
      fontSize: small ? 9 : 10, letterSpacing: 2, padding: small ? "2px 6px" : "3px 8px",
      whiteSpace: "nowrap",
    }}>{label}</span>
  );
}

const inputStyle = {
  background: "#0e0e0e", border: "1px solid #222", color: "#e8e8e0",
  padding: "10px 12px", fontFamily: "'Courier New', monospace", fontSize: 13,
  width: "100%", outline: "none", letterSpacing: 1,
  boxSizing: "border-box",
};