(function() {
  var promptEvent = null;
  var isAndroid = /Android/i.test(navigator.userAgent || "");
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
        showStatus(isAndroid
          ? "Abre el menú de Chrome y elige “Instalar aplicación” o “Añadir a pantalla de inicio”."
          : "Abre el menú del navegador y elige “Instalar YAPA Tv” (Chrome) o “Aplicaciones > Instalar este sitio como aplicación” (Edge).");
        return;
      }

      var installPrompt = promptEvent;
      promptEvent = null;
      try {
        Promise.resolve(installPrompt.prompt()).then(function() {
          return installPrompt.userChoice;
        }).then(function(choice) {
          showStatus(choice.outcome === "accepted"
            ? "Instalación iniciada."
            : "Instalación cancelada. Puedes intentarlo de nuevo desde este botón.");
        }).catch(function(error) {
          console.error("No se pudo completar la instalación:", error);
          showStatus("No se pudo abrir la instalación. Usa el menú del navegador para instalar YAPA Tv.");
        });
      } catch (error) {
        console.error("No se pudo abrir la instalación:", error);
        showStatus("No se pudo abrir la instalación. Usa el menú del navegador para instalar YAPA Tv.");
      }
    });
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js").catch(function(error) {
      console.error("No se pudo registrar el Service Worker:", error);
      showStatus("No se pudo preparar la instalación sin conexión. Comprueba que el sitio use HTTPS y vuelve a cargarlo.");
    });
  }
})();
