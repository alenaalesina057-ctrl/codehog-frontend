// Error toast: a clear message and a "Retry" button instead of a raw system error.
// Retry is offered only for a lost connection or a server failure (status 500+).
(() => {
  window.isNetworkError = (error) => error instanceof TypeError || (error && error.status >= 500);

  window.errorText = (error) => {
    if (error instanceof TypeError) return t("common.no_connection");
    return (error && error.message) || t("common.error");
  };

  let toast = null;

  const closeToast = () => {
    if (toast) toast.remove();
    toast = null;
  };

  window.showError = (message, retry) => {
    closeToast();
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "alert");

    const text = document.createElement("span");
    text.textContent = message;
    toast.append(text);

    if (retry) {
      const retryButton = document.createElement("button");
      retryButton.className = "btn";
      retryButton.textContent = t("common.retry");
      retryButton.onclick = () => { closeToast(); retry(); };
      toast.append(retryButton);
    }

    const closeButton = document.createElement("button");
    closeButton.className = "toast-close";
    closeButton.setAttribute("aria-label", t("common.close"));
    closeButton.textContent = "✕";
    closeButton.onclick = closeToast;
    toast.append(closeButton);

    document.body.append(toast);
  };

  window.responseError = (response, data) => {
    const error = new Error((data && data.detail) || t("common.request_failed"));
    error.status = response.status;
    return error;
  };
})();
