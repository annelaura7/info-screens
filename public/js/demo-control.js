(function demoControlPage() {
  const dumpEl = document.getElementById("stateDump");
  const lapForm = document.getElementById("lapForm");
  const carInput = document.getElementById("carInput");
  const lapInput = document.getElementById("lapInput");

  async function sendAction(action, mode) {
    const payload = { action };
    if (mode) payload.mode = mode;

    const response = await fetch("/api/public/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Action failed");
    }
  }

  async function sendLap(carNumber, lapMs) {
    const response = await fetch("/api/public/lap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ carNumber, lapMs })
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Lap update failed");
    }
  }

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await sendAction(button.dataset.action);
      } catch (error) {
        alert(error.message);
      }
    });
  });

  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await sendAction("set-mode", button.dataset.mode);
      } catch (error) {
        alert(error.message);
      }
    });
  });

  lapForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await sendLap(Number(carInput.value), Number(lapInput.value));
      lapForm.reset();
    } catch (error) {
      alert(error.message);
    }
  });

  window.publicDisplayStore.subscribe((state) => {
    dumpEl.textContent = JSON.stringify(state, null, 2);
  });
})();
