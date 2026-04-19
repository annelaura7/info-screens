# Racetrack Info Screens

A real-time racetrack management system built with **Node.js**, **Express**, and **Socket.IO**. Multiple interfaces allow staff to manage races and drivers to follow live updates — all communicating in real time.

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root. The server **will not start** without these:

```
RECEPTIONIST_KEY=your_receptionist_key
SAFETY_KEY=your_safety_key
OBSERVER_KEY=your_observer_key
```

These are the access codes used to log in to the staff interfaces.

### 3. Start the server

**Production** — 10 minute race timer:
```bash
npm start
```

**Development** — 1 minute race timer:
```bash
npm run dev
```

The server runs on port `3000` and is accessible from other devices on the same network (e.g. tablets, phones).

---

## Interface Routes

| Interface | Route | Persona | Access Key |
|-----------|-------|---------|------------|
| Front Desk | `/front-desk` | Receptionist | ✅ Required |
| Race Control | `/race-control` | Safety Official | ✅ Required |
| Lap-line Tracker | `/lap-line-tracker` | Lap-line Observer | ✅ Required |
| Leader Board | `/leader-board` | Guests | ❌ Open |
| Next Race | `/next-race` | Race Drivers | ❌ Open |
| Race Countdown | `/race-countdown` | Race Drivers | ❌ Open |
| Race Flags | `/race-flags` | Race Drivers | ❌ Open |

> ⚠️ Entering a wrong access key will be rejected after a 500ms delay and prompt you to try again.

---

## User Guide

### Front Desk — `/front-desk`
**Used by: Receptionist**

Manages race sessions before they go live.

- Click **Add Session** to create a new upcoming race
- Add drivers to a session by entering their name — car numbers are assigned automatically (Car 1, Car 2, etc.)
- Remove individual drivers or delete entire sessions as needed
- **Driver names must be unique** within a session — duplicates are not allowed
- Once a race is ready to start, the session **locks** and drivers can no longer be edited

---

### Race Control — `/race-control`
**Used by: Safety Official** | Designed for mobile

Controls the live race from start to finish.

1. Press **Start Race** to begin — the timer starts and race mode switches to **Safe**
2. Change the race mode at any time using the mode buttons:

| Button | Flag colour | Meaning |
|--------|-------------|---------|
| Safe | 🟢 Green | Track is clear |
| Hazard | 🟡 Yellow | Caution required |
| Danger | 🔴 Red | Serious hazard |
| Finish | ⬛⬜ Chequered | Race is over |

3. Once **Finish** is selected, press **End Session** to close the race and move to the next session

---

### Lap-line Tracker — `/lap-line-tracker`
**Used by: Lap-line Observer** | Designed for tablet (portrait & landscape)

Records lap times as cars cross the finish line.

1. Enter the observer access key to log in
2. When a race starts, a **large button appears for each car** in the session
3. **Tap the button** each time that car crosses the lap line — the leaderboard updates instantly via Socket.IO
4. Buttons are **disabled between races** and after a session ends — accidental taps are ignored
5. Buttons remain active during **Finish** mode — recording continues until the session is officially ended

---

### Leader Board — `/leader-board`
**Used by: Guests** | Public display

Shows live race standings.

- Displays **car number**, **driver name**, **current lap**, and **fastest lap time**
- Ordered by **fastest lap time** (best time at the top)
- Shows the **remaining race time** and **current flag colour**
- Updates in real time as laps are recorded

---

### Next Race — `/next-race`
**Used by: Race Drivers** | Public display

Shows drivers who are up next.

- Lists the **drivers and car numbers** for the upcoming race session
- Automatically switches to the next session when the current race starts
- Displays a **"Proceed to paddock"** message when the previous session ends

---

### ⏱Race Countdown — `/race-countdown`
**Used by: Race Drivers** | Public display

Shows the time remaining in the current race.

- Counts down from **10 minutes** (or **1 minute** in dev mode)
- Updates live via Socket.IO

---

### Race Flags — `/race-flags`
**Used by: Race Drivers** | Full-screen public display

Displays the current race mode as a full-screen flag colour.

| Mode | Display |
|------|---------|
| Safe | 🟢 Green |
| Hazard | 🟡 Yellow |
| Danger | 🔴 Red |
| Finish | ⬛⬜ Chequered |

---

# Student 4 - Public Displays

This folder contains the **Public Displays** implementation for racetrack info-screens:

- `/leader-board`
- `/next-race`
- `/race-countdown`
- `/race-flags`

Each public display includes a **Full screen** button and updates in real time via **Socket.IO**.

## 1) Setup

```bash
cd student4-public-displays
npm install
```

## 2) Environment variables

Required for optional write protection:

- `PUBLIC_DISPLAY_WRITE_KEY` - if set, write API endpoints require header `x-display-key`.

Optional:

- `PORT` - default `3000`.

Example:

```bash
PORT=3000
PUBLIC_DISPLAY_WRITE_KEY=8ded6076
```

## 3) Run

Production race duration is 10 minutes:

```bash
npm start
```

Development race duration is 1 minute:

```bash
npm run dev
```

## 4) Routes

- `http://localhost:3000/leader-board`
- `http://localhost:3000/next-race`
- `http://localhost:3000/race-countdown`
- `http://localhost:3000/race-flags`

Utility pages:

- `http://localhost:3000/` - route index
- `http://localhost:3000/demo-control` - local demo control (testing only)

## 5) User guide (quick flow)

1. Open all 4 public routes in separate tabs/screens.
2. Open `/demo-control`.
3. Click `Start Race`:
   - race mode becomes `Safe`
   - countdown starts
   - leaderboard switches to current session
   - next race shows the subsequent session
4. Click mode buttons `Safe/Hazard/Danger` to verify real-time flag changes.
5. Send lap events from demo form to update leaderboard laps and fastest lap times.
6. Click `Finish Race` or wait for timer to reach zero:
   - mode becomes `Finish`
   - mode cannot be changed to other values after finish
7. Click `End Session`:
   - mode becomes `Danger`
   - next race screen shows paddock call message
   - latest race results stay visible until next race start

## 6) Integration contract for team backend

Public displays receive full snapshots from Socket.IO event:

- `public:state`

Snapshot shape:

```json
{
  "raceMode": "safe|hazard|danger|finish",
  "phase": "queued|running|finished|ended",
  "remainingMs": 534321,
  "currentRace": {
    "sessionId": "RACE-101",
    "sessionLabel": "Session 101",
    "drivers": [{ "carNumber": 2, "driverName": "Elena" }]
  },
  "nextRace": {
    "sessionId": "RACE-102",
    "sessionLabel": "Session 102",
    "drivers": [{ "carNumber": 1, "driverName": "Avery" }],
    "callToPaddock": true
  },
  "leaderBoard": {
    "sessionLabel": "Session 101",
    "entries": [
      { "carNumber": 2, "driverName": "Elena", "currentLap": 3, "fastestLapMs": 63452 }
    ]
  },
  "lastRace": {
    "sessionLabel": "Session 100",
    "entries": []
  }
}
```

For backend integration without using demo controls, push updates through:

- `POST /api/public/state` (partial patch)
- `POST /api/public/lap` (`carNumber`, `lapMs`)
- `POST /api/public/action` (`seed`, `start`, `finish`, `end-session`, `set-mode`)

When `PUBLIC_DISPLAY_WRITE_KEY` is set, include:

`x-display-key: <PUBLIC_DISPLAY_WRITE_KEY>`

## 7) Notes

- This implementation is in-memory (MVP-level), so server restart resets state.
- `demo-control` is helper tooling and is not required in production.
