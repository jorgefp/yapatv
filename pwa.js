(function() {
  var promptEvent = null;
  var buttons = document.querySelectorAll("[data-pwa-install]");
  var statuses = document.querySelectorAll("[data-pwa-status]");

  function showStatus(message) {
    statuses.forEach(function(status) {
      status.textContent = message;
    });
  }

  window.addEventListener("beforeinstallprompt", function(event) {
    event.preventDefault();
    promptEvent = event;
  });

  window.addEventListener("appinstalled", function() {
    promptEvent = null;
    showStatus("YAPA Tv ya está instalada.");
  });

  buttons.forEach(function(button) {
    button.addEventListener("click", function() {
      if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
        showStatus("YAPA Tv ya está instalada.");
        return;
      }

      if (!window.isSecureContext) {
        showStatus("La instalación requiere HTTPS. En pruebas locales, usa localhost.");
        return;
      }

      if (!promptEvent) {
        showStatus("Si no aparece el aviso, abre el menú de tu navegador y elige “Instalar aplicación” o “Añadir a pantalla de inicio”.");
        return;
      }

      var installPrompt = promptEvent;
      promptEvent = null;
      installPrompt.prompt();
      installPrompt.userChoice.then(function(choice) {
        showStatus(choice.outcome === "accepted"
          ? "Instalación iniciada."
          : "Instalación cancelada. Puedes intentarlo de nuevo desde este botón.");
      });
    });
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js").catch(function(error) {
      console.error("No se pudo registrar el Service Worker:", error);
      showStatus("No se pudo preparar la instalación sin conexión. Comprueba que el sitio use HTTPS y vuelve a cargarlo.");
    });
  }
})();
