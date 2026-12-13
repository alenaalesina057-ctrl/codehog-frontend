// Buying a skin and making it active. After the action the page reloads,
// so the server redraws the hedgehog.
(() => {
  const API_BASE_URL = window.API_BASE_URL || "/codehog/hog";

  document.querySelectorAll(".product").forEach((card) => {
    const sku = card.dataset.sku;
    const message = card.querySelector(".message");

    const run = async (url, button) => {
      button.disabled = true;
      try {
        const response = await fetch(url, { method: "POST", credentials: "include" });
        const data = await response.json();
        if (!response.ok) throw responseError(response, data);
        location.reload();
      } catch (error) {
        button.disabled = false;
        if (isNetworkError(error)) {
          showError(errorText(error), () => run(url, button));
        } else {
          message.textContent = errorText(error);
        }
      }
    };

    const buyButton = card.querySelector(".buy-btn");
    if (buyButton) buyButton.onclick = () => run(`${API_BASE_URL}/shop/buy/${sku}`, buyButton);

    const equipButton = card.querySelector(".equip-btn");
    if (equipButton) equipButton.onclick = () => run(`${API_BASE_URL}/shop/equip/${sku}`, equipButton);
  });
})();
