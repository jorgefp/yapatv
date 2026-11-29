(function() {
  var isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var dashboard = document.querySelector("[data-device-dashboard]");

  if (!isStandalone || !dashboard) {
    return;
  }

  document.body.classList.add("standalone");
  dashboard.hidden = false;

  var processorModel = dashboard.querySelector("[data-processor-model]");
  var processorCores = dashboard.querySelector("[data-processor-cores]");
  var videoDecoders = dashboard.querySelector("[data-video-decoders]");
  var memory = dashboard.querySelector("[data-memory]");
  var storage = dashboard.querySelector("[data-storage]");
  var onlineStatus = dashboard.querySelector("[data-online-status]");
  var connectionType = dashboard.querySelector("[data-connection-type]");
  var connectionQuality = dashboard.querySelector("[data-connection-quality]");
  var publicIp = dashboard.querySelector("[data-public-ip]");
  var refreshPublicIp = dashboard.querySelector("[data-refresh-public-ip]");
  var connection = navigator.connection;

  processorModel.textContent = "El navegador no expone el modelo exacto del procesador.";
  processorCores.textContent = Number.isFinite(navigator.hardwareConcurrency)
    ? String(navigator.hardwareConcurrency)
    : "No disponible en este navegador";
  memory.textContent = Number.isFinite(navigator.deviceMemory)
    ? "Aproximadamente " + navigator.deviceMemory + " GB"
    : "No disponible en este navegador";

  function formatBytes(bytes) {
    var units = ["B", "KB", "MB", "GB"];
    var value = bytes;
    var unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    return value.toFixed(unit > 1 ? 1 : 0) + " " + units[unit];
  }

  function updateConnection() {
    onlineStatus.textContent = navigator.onLine ? "Conectado" : "Sin conexión";
    if (!connection) {
      connectionType.textContent = "No disponible en este navegador";
      connectionQuality.textContent = "No disponible en este navegador";
      return;
    }
    var typeLabels = {
      wifi: "Wi-Fi",
      cellular: "Datos móviles",
      ethernet: "Ethernet",
      bluetooth: "Bluetooth",
      wimax: "WiMAX",
      none: "Sin conexión",
      other: "Otro",
      unknown: "Desconocido"
    };
    connectionType.textContent = typeLabels[connection.type] ||
      connection.type || "No informado por el navegador";
    var quality = connection.effectiveType || "";
    if (Number.isFinite(connection.downlink)) {
      quality += (quality ? " · " : "") + connection.downlink + " Mbps estimados";
    }
    connectionQuality.textContent = quality || "No disponible";
  }

  function loadVideoDecoders() {
    if (!navigator.mediaCapabilities ||
        typeof navigator.mediaCapabilities.decodingInfo !== "function") {
      videoDecoders.textContent = "Este navegador no informa compatibilidad de decodificación.";
      return;
    }

    var formats = [
      { name: "H.264 (AVC)", contentType: 'video/mp4; codecs="avc1.42E01E"' },
      { name: "VP9", contentType: 'video/webm; codecs="vp09.00.10.08"' },
      { name: "AV1", contentType: 'video/mp4; codecs="av01.0.04M.08"' },
      { name: "HEVC", contentType: 'video/mp4; codecs="hvc1.1.6.L93.B0"' }
    ];

    Promise.all(formats.map(function(format) {
      return navigator.mediaCapabilities.decodingInfo({
        type: "file",
        video: {
          contentType: format.contentType,
          width: 1920,
          height: 1080,
          bitrate: 5000000,
          framerate: 30
        }
      }).then(function(result) {
        return {
          name: format.name,
          supported: result.supported,
          smooth: result.smooth,
          powerEfficient: result.powerEfficient
        };
      }).catch(function() {
        return { name: format.name, supported: false };
      });
    })).then(function(results) {
      videoDecoders.replaceChildren();
      results.forEach(function(result) {
        var item = document.createElement("li");
        if (!result.supported) {
          item.textContent = result.name + ": no compatible o sin información";
        } else {
          var details = [];
          if (result.smooth) {
            details.push("reproducción fluida estimada");
          }
          if (result.powerEfficient) {
            details.push("eficiente en energía");
          }
          item.textContent = result.name + ": compatible" +
            (details.length ? " (" + details.join(", ") + ")" : "");
        }
        videoDecoders.appendChild(item);
      });
    }).catch(function(error) {
      console.error("No se pudieron consultar los formatos de video:", error);
      videoDecoders.textContent = "No se pudo consultar la compatibilidad de video.";
    });
  }

  function loadStorageEstimate() {
    if (!navigator.storage || typeof navigator.storage.estimate !== "function") {
      storage.textContent = "Estimación no disponible en este navegador.";
      return;
    }
    navigator.storage.estimate().then(function(estimate) {
      if (!Number.isFinite(estimate.usage) || !Number.isFinite(estimate.quota)) {
        storage.textContent = "Estimación no disponible.";
        return;
      }
      storage.textContent = formatBytes(estimate.usage) + " usados de " +
        formatBytes(estimate.quota) + " asignados a YAPA Tv";
    }).catch(function(error) {
      console.error("No se pudo consultar el almacenamiento del navegador:", error);
      storage.textContent = "No se pudo consultar el almacenamiento.";
    });
  }

  function loadPublicIp() {
    publicIp.textContent = "Consultando…";
    var controller = new AbortController();
    var timeout = window.setTimeout(function() {
      controller.abort();
    }, 8000);
    fetch("https://api64.ipify.org?format=json", {
      cache: "no-store",
      signal: controller.signal
    })
      .then(function(response) {
        if (!response.ok) {
          throw new Error("El servicio de IP respondió con HTTP " + response.status);
        }
        return response.json();
      })
      .then(function(result) {
        if (typeof result.ip !== "string" || !result.ip.trim()) {
          throw new Error("El servicio de IP devolvió una respuesta inválida");
        }
        publicIp.textContent = result.ip;
      })
      .catch(function(error) {
        console.error("No se pudo consultar la IP pública:", error);
        publicIp.textContent = "No disponible";
      })
      .then(function() {
        window.clearTimeout(timeout);
      });
  }

  updateConnection();
  loadVideoDecoders();
  loadStorageEstimate();
  loadPublicIp();

  window.addEventListener("online", updateConnection);
  window.addEventListener("offline", updateConnection);
  if (connection && typeof connection.addEventListener === "function") {
    connection.addEventListener("change", updateConnection);
  }
  refreshPublicIp.addEventListener("click", loadPublicIp);
})();
