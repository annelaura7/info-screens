(function nextRacePage() {
  const sessionEl = document.getElementById("sessionLabel");
  const currentEl = document.getElementById("currentRace");
  const cardsEl = document.getElementById("cards");
  const calloutEl = document.getElementById("callout");

  function renderDrivers(drivers) {
    cardsEl.innerHTML = "";
    if (!drivers || drivers.length === 0) {
      const msg = document.createElement("p");
      msg.className = "empty";
      msg.textContent = "No driver assignments available.";
      cardsEl.appendChild(msg);
      return;
    }

    for (const driver of drivers) {
      const card = document.createElement("article");
      card.className = "driver-card";
      card.innerHTML = `
        <div class="car">CAR #${driver.carNumber}</div>
        <div class="name">${driver.driverName}</div>
      `;
      cardsEl.appendChild(card);
    }
  }

  function updateView(state) {
    const nextRace = state.nextRace;
    const currentRace = state.currentRace;

    sessionEl.textContent = nextRace?.sessionLabel
      ? `Upcoming: ${nextRace.sessionLabel}`
      : "No upcoming race configured.";

    currentEl.textContent = currentRace?.sessionLabel
      ? `Current race: ${currentRace.sessionLabel}`
      : "Current race: none";

    renderDrivers(nextRace?.drivers || []);
    calloutEl.classList.toggle("active", Boolean(nextRace?.callToPaddock));
  }

  window.publicDisplayStore.subscribe((state) => updateView(state));
})();
