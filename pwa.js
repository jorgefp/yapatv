(function() {
  var tvButton = document.querySelector("[data-tv-apk]");
  var tvStatus = document.querySelector("[data-tv-apk-status]");

  if (tvButton && tvStatus) {
    tvButton.addEventListener("click", function() {
      tvStatus.textContent = "La descarga de la APK para Android TV estará disponible próximamente.";
    });
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("/service-worker.js").catch(function(error) {
      console.error("No se pudo registrar el Service Worker:", error);
    });
  }
})();
