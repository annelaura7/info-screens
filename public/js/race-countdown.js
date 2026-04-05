(function countdownPage() {
  const clockEl = document.getElementById("clock");
  const phaseEl = document.getElementById("phase");
  const barEl = document.getElementById("bar");

  let totalMs = null;

  function phaseLabel(phase) {
    if (phase === "queued") return "Queued";
    if (phase === "running") return "Race in progress";
    if (phase === "finished") return "Finish mode";
    if (phase === "ended") return "Session ended";
    return "Waiting";
  }

  function render(state) {
    const remaining = Number(state.remainingMs || 0);
    clockEl.textContent = window.displayFormatters.formatCountdown(remaining);
    phaseEl.textContent = phaseLabel(state.phase);

    if (state.phase === "running" && (totalMs === null || remaining > totalMs)) {
      totalMs = remaining;
    }
    if (state.phase !== "running" && state.phase !== "finished") {
      totalMs = Math.max(totalMs || 0, remaining || 0);
    }

    if (totalMs && totalMs > 0) {
      const progress = Math.max(0, Math.min(100, (remaining / totalMs) * 100));
      barEl.style.width = `${progress}%`;
    } else {
      barEl.style.width = "0%";
    }
  }

  window.publicDisplayStore.subscribe((state) => render(state));
})();
