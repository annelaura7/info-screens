(function raceFlagsPage() {
  const screenEl = document.getElementById("flagScreen");

  function applyMode(mode) {
    const allowedModes = new Set(["safe", "hazard", "danger", "finish"]);
    const normalized = allowedModes.has(mode) ? mode : "danger";

    screenEl.classList.remove("flag-safe", "flag-hazard", "flag-danger", "flag-finish");
    screenEl.classList.add(`flag-${normalized}`);
  }

  window.publicDisplayStore.subscribe((state) => applyMode(state.raceMode));
})();
