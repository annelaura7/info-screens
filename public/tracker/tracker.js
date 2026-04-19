// tracker.js — Lap Observer (Student 3)

let socket = null;
let raceRunning = false;

// ─── Login ────────────────────────────────────────────────

function login() {
    const input = document.getElementById('access-key');
    const key = input.value.trim();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';

    // Prevent double-connecting if button clicked twice
    if (socket && socket.connected) return;

    socket = io({ auth: { token: key } });

    socket.on('connect', () => {
        document.getElementById('login-screen').hidden = true;
        document.getElementById('tracker-screen').hidden = false;
        // Ask server for current state in case session already exists
        socket.emit('get_state');
    });

    // Wrong key → show error after 500ms delay (as required by spec)
    socket.on('connect_error', () => {
        setTimeout(() => {
            errorEl.textContent = 'Incorrect access key. Try again.';
            socket.disconnect();
            socket = null;
        }, 500);
    });

    // ─── Server events ───────────────────────────────────

    // Full state update (session created, driver added, or get_state response)
    socket.on('state_update', (state) => {
        buildButtons(state);
    });

    // Race started → enable buttons
    socket.on('race_started', (state) => {
        raceRunning = true;
        setStatus('Race Running', 'running');
        buildButtons(state);
    });

    // Safety official changed the mode (safe / hazard / danger / finish)
    socket.on('race_mode_changed', (mode) => {
        if (mode === 'finish') {
            setStatus('Finish Mode', 'finish');
            // Buttons stay active — Safety Official still needs to end the session
        }
    });

    // Timer ran out → race finished (timer hit zero)
    socket.on('race_finished', () => {
        raceRunning = false;
        setStatus('Session Ended', 'ended');
        setButtonsDisabled(true);
    });

    // Safety Official manually ended the session after finish mode
    socket.on('session_ended', (state) => {
        raceRunning = false;
        setStatus('Waiting for race...', 'waiting');
        buildButtons(state);
    });
}

// ─── Enter key on login input ─────────────────────────────

document.getElementById('access-key').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') login();
});

// ─── Build car buttons from state ────────────────────────

function buildButtons(state) {
    const container = document.getElementById('car-buttons');
    const noSessionMsg = document.getElementById('no-session-msg');

    const sessions = state?.sessions;
    const index = state?.currentSessionIndex;
    const session = (Array.isArray(sessions) && index >= 0) ? sessions[index] : null;

    if (!session || session.drivers.length === 0) {
        container.innerHTML = '';
        noSessionMsg.hidden = false;
        container.appendChild(noSessionMsg);
        return;
    }

    noSessionMsg.hidden = true;
    container.innerHTML = '';

    session.drivers.forEach((driver) => {
        const btn = document.createElement('button');
        btn.className = 'car-btn';
        btn.dataset.car = driver.car;
        btn.disabled = !raceRunning;

        btn.innerHTML = `
            <span class="car-num">Car ${driver.car}</span>
            <span class="driver-name">${driver.name}</span>
        `;

        btn.addEventListener('click', () => recordLap(driver.car));
        container.appendChild(btn);
    });
}

// ─── Record a lap ─────────────────────────────────────────

function recordLap(carNumber) {
    if (!socket || !raceRunning) return;
    socket.emit('lap', carNumber);
}

// ─── Update status badge ──────────────────────────────────

function setStatus(text, cssClass) {
    const badge = document.getElementById('race-status');
    badge.textContent = text;
    badge.className = 'status-badge ' + cssClass;
}

// ─── Enable / disable all car buttons ────────────────────

function setButtonsDisabled(disabled) {
    document.querySelectorAll('.car-btn').forEach(btn => {
        btn.disabled = disabled;
    });
}