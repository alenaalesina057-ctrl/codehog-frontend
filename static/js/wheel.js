// Wheel of fortune: the server picks the prize, the browser only animates it.
(() => {
  const API_BASE_URL = window.API_BASE_URL || "/codehog/hog";
  const SPIN_DURATION_MS = 4300;

  const modal = document.getElementById("wheel-modal");
  if (!modal) return;
  const wheel = document.getElementById("wheel");
  const spinButton = document.getElementById("spin-btn");
  const result = document.getElementById("wheel-result");
  const balance = document.getElementById("balance");

  let angle = 0;
  let spinning = false;

  document.getElementById("open-wheel").onclick = () => modal.classList.add("visible");
  document.getElementById("close-wheel").onclick = () => modal.classList.remove("visible");
  modal.onclick = (event) => { if (event.target === modal) modal.classList.remove("visible"); };

  spinButton.onclick = async () => {
    if (spinning) return;
    spinning = true;
    spinButton.disabled = true;

    let data;
    try {
      const response = await fetch(`${API_BASE_URL}/wheel/spin`, {
        method: "POST",
        credentials: "include",
      });
      data = await response.json();
      if (!response.ok) throw responseError(response, data);
    } catch (error) {
      spinning = false;
      spinButton.disabled = false;
      if (isNetworkError(error)) {
        showError(errorText(error), () => spinButton.click());
      } else {
        result.textContent = errorText(error);
      }
      return;
    }

    const centers = (wheel.dataset.sectorCenters || "").split(",").map(Number);
    const sectorIndex = Number(data.sector);
    if (!Number.isInteger(sectorIndex) || sectorIndex < 0 || sectorIndex >= centers.length || !Number.isFinite(centers[sectorIndex])) {
      spinning = false;
      spinButton.disabled = data.spins_left <= 0;
      result.textContent = "Не удалось определить сектор. Попробуйте обновить страницу.";
      return;
    }

    // The server returns a zero-based sector index. Align that sector's
    // actual weighted centre with the fixed pointer at the top of the wheel.
    const target = ((-90 - centers[sectorIndex]) % 360 + 360) % 360;
    const current = ((angle % 360) + 360) % 360;
    const delta = (target - current + 360) % 360;
    angle += 360 * 5 + delta;
    wheel.style.transform = `rotate(${angle}deg)`;

    setTimeout(() => {
      result.textContent = t("wheel.result", { coins: data.coins_won, spins: data.spins_left });
      if (balance) balance.textContent = data.coins;
      spinButton.disabled = data.spins_left <= 0;
      spinning = false;
    }, SPIN_DURATION_MS);
  };
})();
