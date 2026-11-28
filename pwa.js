(function() {
  var tvButton = document.querySelector("[data-tv-apk]");
  var tvStatus = document.querySelector("[data-tv-apk-status]");
  var cellularButton = document.querySelector("[data-cellular-install]");
  var cellularStatus = document.querySelector("[data-cellular-install-status]");
  var installPrompt = null;
  var installed = false;

  if (tvButton && tvStatus) {
    tvButton.addEventListener("click", function() {
      tvStatus.textContent = "La descarga de la APK para Android TV estará disponible próximamente.";
    });
  }

  if (cellularButton && cellularStatus) {
    window.addEventListener("beforeinstallprompt", function(event) {
      event.preventDefault();
      installPrompt = event;
    });

    window.addEventListener("appinstalled", function() {
      installed = true;
      installPrompt = null;
      cellularButton.disabled = true;
      cellularStatus.textContent = "YAPA Tv Celular se instaló correctamente.";
    });

    cellularButton.addEventListener("click", function() {
      if (!window.isSecureContext) {
        cellularStatus.textContent = "La instalación requiere HTTPS. En pruebas locales, usa localhost.";
        return;
      }

      if (installed) {
        cellularStatus.textContent = "YAPA Tv Celular ya está instalada. Ábrela desde tu pantalla de inicio.";
        return;
      }

      if (!installPrompt) {
        cellularStatus.textContent = /iPhone|iPad|iPod/i.test(navigator.userAgent || "")
          ? "Este navegador no muestra la instalación automática. En Safari, pulsa Compartir y elige “Añadir a pantalla de inicio”."
          : "Este navegador no muestra la instalación automática. Abre su menú y elige “Instalar aplicación” o “Añadir a pantalla de inicio”.";
        return;
      }

      var prompt = installPrompt;
      installPrompt = null;
      cellularButton.disabled = true;
      cellularStatus.textContent = "Confirma la instalación en el aviso del navegador.";

      try {
        Promise.resolve(prompt.prompt()).then(function() {
          return prompt.userChoice;
        }).then(function(choice) {
          if (installed) {
            return;
          }
          if (choice.outcome === "accepted") {
            cellularStatus.textContent = "Instalación aceptada. El navegador la está terminando.";
            return;
          }
          cellularButton.disabled = false;
          cellularStatus.textContent = "Instalación cancelada. Puedes volver a intentarlo.";
        }).catch(function(error) {
          console.error("No se pudo completar la instalación de YAPA Tv Celular:", error);
          cellularButton.disabled = false;
          cellularStatus.textContent = "No se pudo abrir la instalación. Usa el menú del navegador.";
        });
      } catch (error) {
        console.error("No se pudo abrir la instalación de YAPA Tv Celular:", error);
        cellularButton.disabled = false;
        cellularStatus.textContent = "No se pudo abrir la instalación. Usa el menú del navegador.";
      }
    });
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js").catch(function(error) {
      console.error("No se pudo registrar el Service Worker:", error);
    });
  }
})();
