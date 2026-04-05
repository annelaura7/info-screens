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
