(function bindFullscreenButtons() {
  const buttons = document.querySelectorAll("[data-fullscreen]");

  async function toggle() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }

  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      toggle().catch(() => {});
    });
  }
})();
