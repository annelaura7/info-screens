(function leaderBoardPage() {
  const timerEl = document.getElementById("timer");
  const modeEl = document.getElementById("raceMode");
  const sessionEl = document.getElementById("sessionLabel");
  const rowsEl = document.getElementById("rows");

  function renderRows(entries) {
    rowsEl.innerHTML = "";
    if (!entries.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.className = "empty";
      td.colSpan = 5;
      td.textContent = "No lap data yet";
      tr.appendChild(td);
      rowsEl.appendChild(tr);
      return;
    }

    entries.forEach((entry, index) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${index + 1}</td>
        <td class="car-cell">#${entry.carNumber}</td>
        <td>${entry.driverName}</td>
        <td>${window.displayFormatters.formatLap(entry.fastestLapMs)}</td>
        <td>${entry.currentLap}</td>
      `;
      rowsEl.appendChild(tr);
    });
  }

  function updateView(data) {
    const list = (data.leaderBoard?.entries || []).slice();
    list.sort((a, b) => {
      const left = Number.isFinite(a.fastestLapMs) ? a.fastestLapMs : Number.POSITIVE_INFINITY;
      const right = Number.isFinite(b.fastestLapMs) ? b.fastestLapMs : Number.POSITIVE_INFINITY;
      if (left !== right) return left - right;
      return a.carNumber - b.carNumber;
    });

    const mode = data.raceMode || "danger";
    modeEl.textContent = `Mode: ${window.displayFormatters.modeLabel(mode)}`;
    modeEl.className = `pill mode-${mode}`;

    timerEl.textContent = window.displayFormatters.formatCountdown(data.remainingMs || 0);
    sessionEl.textContent = data.leaderBoard?.sessionLabel || "Waiting for race start...";
    renderRows(list);
  }

  window.publicDisplayStore.subscribe((state) => updateView(state));
})();
