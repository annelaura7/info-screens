(function exposeFormatters() {
  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${pad2(minutes)}:${pad2(seconds)}`;
  }

  function formatLap(ms) {
    if (!Number.isFinite(ms)) {
      return "--:--.---";
    }
    const minutes = Math.floor(ms / 60_000);
    const seconds = Math.floor((ms % 60_000) / 1000);
    const millis = Math.floor(ms % 1000);
    return `${pad2(minutes)}:${pad2(seconds)}.${String(millis).padStart(3, "0")}`;
  }

  function modeLabel(mode) {
    if (mode === "safe") return "Safe";
    if (mode === "hazard") return "Hazard";
    if (mode === "danger") return "Danger";
    if (mode === "finish") return "Finish";
    return "Unknown";
  }

  window.displayFormatters = {
    formatCountdown,
    formatLap,
    modeLabel
  };
})();
