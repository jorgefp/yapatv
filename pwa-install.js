(function() {
  var appName = document.body.getAttribute("data-app-name");
  var showOpenAfterInstall = document.body.hasAttribute("data-show-open-after-install");
  var button = document.querySelector("[data-pwa-install]");
  var openAppLink = document.querySelector("[data-open-app]");
  var progressPanel = document.querySelector("[data-progress-panel]");
  var downloadMessage = document.querySelector("[data-download-message]");
  var progressNote = document.querySelector("[data-progress-note]");
  var progress = document.querySelector("[data-progress]");
  var status = document.querySelector("[data-install-status]");
  var installPrompt = null;
  var timer = null;
  var startedAt = 0;
  var phase = "";
  var installed = false;

  function stopTimer() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function updateElapsedTime() {
    var seconds = Math.floor((Date.now() - startedAt) / 1000);
    status.textContent = phase + " Tiempo transcurrido: " + seconds + " s.";
  }

  function startProgress(message) {
    progressPanel.hidden = false;
    progress.removeAttribute("value");
    phase = message;
    startedAt = Date.now();
    updateElapsedTime();
    stopTimer();
    timer = window.setInterval(updateElapsedTime, 1000);
  }

  function finishInstallation() {
    installed = true;
    installPrompt = null;
    stopTimer();
    progressPanel.hidden = false;
    if (showOpenAfterInstall) {
      downloadMessage.hidden = false;
      downloadMessage.textContent = "¡" + appName + " ya se instaló!";
      progress.value = 100;
      button.hidden = true;
      status.textContent = "¿Quieres abrirla?";
      progressNote.textContent = "Instalación completada.";
      openAppLink.hidden = false;
      return;
    }
    downloadMessage.hidden = true;
    progress.value = 100;
    button.hidden = true;
    status.textContent = "¡" + appName + " se instaló! Gracias por instalarla.";
  }

  function showManualInstructions() {
    progressPanel.hidden = false;
    downloadMessage.hidden = false;
    progress.removeAttribute("value");
    status.textContent = /Android/i.test(navigator.userAgent || "")
      ? "Abre el menú de Chrome y elige “Instalar aplicación” o “Añadir a pantalla de inicio”."
      : "Abre el menú del navegador y elige “Instalar aplicación” (Chrome) o “Aplicaciones > Instalar este sitio como aplicación” (Edge).";
  }

  window.addEventListener("beforeinstallprompt", function(event) {
    event.preventDefault();
    installPrompt = event;
  });

  window.addEventListener("appinstalled", finishInstallation);

  button.addEventListener("click", function() {
    if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
      finishInstallation();
      return;
    }

    if (window.isSecureContext === false) {
      progressPanel.hidden = false;
      downloadMessage.hidden = true;
      progress.value = 0;
      status.textContent = "La instalación requiere HTTPS. En pruebas locales, usa localhost.";
      return;
    }

    if (!installPrompt) {
      showManualInstructions();
      return;
    }

    var prompt = installPrompt;
    installPrompt = null;
    button.disabled = true;
    startProgress("El navegador está preparando la instalación.");

    try {
      Promise.resolve(prompt.prompt()).then(function() {
        return prompt.userChoice;
      }).then(function(choice) {
        if (installed) {
          return;
        }
        if (choice.outcome === "accepted") {
          downloadMessage.hidden = false;
          phase = "Instalación aceptada; esperando que el navegador la termine.";
          updateElapsedTime();
          return;
        }
        stopTimer();
        downloadMessage.hidden = true;
        progress.value = 0;
        button.disabled = false;
        status.textContent = "Instalación cancelada. Puedes volver a intentarlo.";
      }).catch(function(error) {
        console.error("No se pudo completar la instalación:", error);
        stopTimer();
        downloadMessage.hidden = true;
        progress.value = 0;
        button.disabled = false;
        status.textContent = "No se pudo abrir la instalación. Usa el menú del navegador.";
      });
    } catch (error) {
      console.error("No se pudo abrir la instalación:", error);
      stopTimer();
      downloadMessage.hidden = true;
      progress.value = 0;
      button.disabled = false;
      status.textContent = "No se pudo abrir la instalación. Usa el menú del navegador.";
    }
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js").catch(function(error) {
      console.error("No se pudo registrar el Service Worker:", error);
      downloadMessage.hidden = true;
      progressPanel.hidden = false;
      status.textContent = "No se pudo preparar la aplicación sin conexión. Comprueba HTTPS y vuelve a cargar.";
    });
  }
})();
