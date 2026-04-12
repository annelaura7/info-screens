// tracker.js — Lap Observer logic (Student 3)

let socket;
let raceRunning = false;

// ─── Login ───────────────────────────────────────────────

function login() {
    const key = document.getElementById('access-key').value.trim();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';

    // Connect to the server with the access key
    socket = io({ auth: { token: key } });

    socket.on('connect', () => {
        document.getElementById('login-screen').hidden = true;
        document.getElementById('tracker-screen').hidden = false;
    });

    // Wrong key → show error after 500ms (as required)
    socket.on('connect_error', () => {
        setTimeout(() => {
            errorEl.textContent = 'Incorrect access key. Try again.';
            socket.disconnect();
        }, 500);
    });

    // ─── Listen for events from the server ───

    // Session or driver list changed → rebuild buttons
    socket.on('state_update', (state) => {
        buildButtons(state);
    });

    // Race started → enable buttons, rebuild in case session changed
    socket.on('race_started', (state) => {
        raceRunning = true;
        setStatus('Race Running', 'running');
        buildButtons(state);
    });

    // Race finished (timer hit 0) → disable all buttons
    // FIX: server emits "race_finished", NOT "session_ended"
    socket.on('race_finished', () => {
        raceRunning = false;
        setStatus('Session Ended', 'ended');
        setButtonsDisabled(true);
    });
}

// ─── Build car buttons from session data ─────────────────

function buildButtons(state) {
    const session = state.sessions[state.currentSessionIndex];
    const container = document.getElementById('car-buttons');
    const noSessionMsg = document.getElementById('no-session-msg');

    // No session or no drivers → show placeholder message
    if (!session || session.drivers.length === 0) {
        container.innerHTML = '';
        container.appendChild(noSessionMsg);
        noSessionMsg.hidden = false;
        return;
    }

    noSessionMsg.hidden = true;
    container.innerHTML = '';

    // Create one button per driver
    session.drivers.forEach((driver) => {
        const btn = document.createElement('button');
        btn.className = 'car-btn';
        btn.dataset.car = driver.car;   // used for flash effect
        btn.disabled = !raceRunning;     // disabled until race starts

        btn.innerHTML = `
            <span class="car-num">Car ${driver.car}</span>
            <span class="driver-name">${driver.name}</span>
        `;

        btn.onclick = () => recordLap(driver.car);
        container.appendChild(btn);
    });
}

// ─── Record a lap ────────────────────────────────────────

function recordLap(carNumber) {
    // Safety check: only send if connected and race is running
    if (!socket || !socket.connected || !raceRunning) return;

    socket.emit('lap', carNumber);
    console.log('Lap recorded for Car', carNumber);

    // Brief visual flash so the operator knows the tap registered
    flashButton(carNumber);
}

function flashButton(carNumber) {
    const btn = document.querySelector(`[data-car="${carNumber}"]`);
    if (!btn) return;

    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 300);
}

// ─── Helpers ─────────────────────────────────────────────

function setButtonsDisabled(disabled) {
    document.querySelectorAll('.car-btn').forEach(btn => {
        btn.disabled = disabled;
    });
}

function setStatus(text, className) {
    const el = document.getElementById('race-status');
    el.textContent = text;
    el.className = 'status-badge ' + className;
}