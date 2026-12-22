/* КЛЮЧ-ХАУС — закрытие информационного уведомления.
   Это не сбор согласия на аналитические/рекламные cookie. */
(() => {
  const KEY = "kh-cookie-notice-dismissed-v1";
  const banner = document.getElementById("khCookieNotice");
  const dismiss = document.getElementById("khCookieDismiss");
  if (!banner || !dismiss) return;

  let dismissed = false;
  try {
    dismissed = localStorage.getItem(KEY) === "1";
  } catch (error) {
    // При запрете localStorage уведомление показывается при каждом посещении.
  }

  if (!dismissed) banner.hidden = false;

  dismiss.addEventListener("click", () => {
    banner.hidden = true;
    try {
      localStorage.setItem(KEY, "1");
    } catch (error) {
      // Скрываем только до перезагрузки, если хранилище недоступно.
    }
  });
})();
