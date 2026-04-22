let socket = null;
let latestState = null;

const loginScreen = document.getElementById("login-screen");
const trackerScreen = document.getElementById("tracker-screen");
const keyInput = document.getElementById("access-key");
const loginError = document.getElementById("login-error");
const carButtons = document.getElementById("car-buttons");
const noSessionMsg = document.getElementById("no-session-msg");
const raceStatus = document.getElementById("race-status");

function setStatus(text, cssClass) {
  raceStatus.textContent = text;
  raceStatus.className = `status-badge ${cssClass}`;
}

function canRecordLaps(state) {
  // Fix (was lap input depended on partial flags, now tracker enables laps only for active race and allowed modes)
  return Boolean(state.currentRace?.sessionId) && ["safe", "hazard", "finish"].includes(state.raceMode);
}

function renderButtons(state) {
  latestState = state;
  const drivers = state.currentRace?.drivers || [];
  const enabled = canRecordLaps(state);

  if (!state.currentRace?.sessionId || drivers.length === 0) {
    carButtons.innerHTML = "";
    noSessionMsg.hidden = false;
    noSessionMsg.textContent = "No active race. Waiting for Race Control...";
    carButtons.appendChild(noSessionMsg);
    return;
  }

  noSessionMsg.hidden = true;
  carButtons.innerHTML = "";

  for (const driver of drivers) {
    const button = document.createElement("button");
    button.className = "car-btn";
    button.disabled = !enabled;
    button.innerHTML = `
      <span class="car-num">Car ${driver.carNumber}</span>
      <span class="driver-name">${driver.driverName}</span>
    `;

    // Fix (was lap buttons were not consistently tied to server authorization/state, now every tap is acked by server)
    button.addEventListener("click", () => {
      if (!socket || !enabled) return;
      socket.emit("lap", Number(driver.carNumber), (response) => {
        if (!response || response.ok) {
          return;
        }
      });
    });

    carButtons.appendChild(button);
  }
}

function renderState(state) {
  if (!state.currentRace?.sessionId) {
    setStatus("Waiting for race...", "waiting");
  } else if (state.raceMode === "finish") {
    setStatus("Finish mode", "finish");
  } else if (canRecordLaps(state)) {
    setStatus("Lap tracking active", "running");
  } else {
    setStatus("Tracking paused", "waiting");
  }

  renderButtons(state);
}

function login() {
  const key = keyInput.value.trim();
  loginError.textContent = "";

  if (!key) {
    loginError.textContent = "Access key is required.";
    return;
  }

  if (socket && socket.connected) {
    return;
  }

  // Fix (was observer UI could connect without explicit role scoping, now observer role is sent during auth)
  socket = io({ auth: { token: key, role: "observer" } });

  socket.on("connect", () => {
    loginScreen.hidden = true;
    trackerScreen.hidden = false;
    socket.emit("get_state");
  });

  socket.on("connect_error", () => {
    loginError.textContent = "Incorrect access key. Try again.";
    socket.disconnect();
    socket = null;
  });

  socket.on("state_update", (state) => {
    renderState(state);
  });

  socket.on("action_error", () => {
    if (latestState) {
      renderState(latestState);
    }
  });
}

document.getElementById("access-key").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    login();
  }
});

window.login = login;
