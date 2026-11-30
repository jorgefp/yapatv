(function() {
  var tvButton = document.querySelector("[data-tv-apk]");
  var tvStatus = document.querySelector("[data-tv-apk-status]");

  if (tvButton && tvStatus) {
    tvButton.addEventListener("click", function() {
      tvStatus.textContent = "Aún no hay una APK disponible para Android TV. Por ahora puedes descargar la versión para celular.";
    });
  }
})();
