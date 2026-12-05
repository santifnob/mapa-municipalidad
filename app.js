// 1. Inicializar mapa orientado al Norte y restringido al casco urbano de Cañada de Gómez
const limitesCiudad = L.latLngBounds(CONFIG_MAPA.limitesUrbanos);

const map = L.map("map", {
  zoomControl: false,
  minZoom: CONFIG_MAPA.minZoom,
  maxZoom: CONFIG_MAPA.maxZoom,
  maxBounds: limitesCiudad,
  maxBoundsViscosity: 1.0
}).setView(CONFIG_MAPA.centro, CONFIG_MAPA.zoomInicial);

L.control.zoom({ position: "bottomleft" }).addTo(map);

// 2. Capa base satelital + etiquetas de calles
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
  maxZoom: CONFIG_MAPA.maxZoom
}).addTo(map);

L.tileLayer("https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png", {
  subdomains: "abcd",
  maxZoom: CONFIG_MAPA.maxZoom
}).addTo(map);

// 3. Capa escalable de límites barriales (GeoJSON)
let capaBarrios = null;

function cargarLimitesGeoJSON(geojsonData) {
  if (capaBarrios) map.removeLayer(capaBarrios);

  capaBarrios = L.geoJSON(geojsonData, {
    style: (feature) => ({
      color: "#ffffff",
      weight: 2,
      opacity: 0.9,
      fillColor: feature.properties.color || "#A91D64",
      fillOpacity: 0.22
    }),
    onEachFeature: (feature, layer) => {
      if (feature.properties?.nombre) {
        layer.bindTooltip(feature.properties.nombre, {
          sticky: true,
          className: "text-xs font-semibold"
        });
      }
    }
  }).addTo(map);
}

// 4. Generador de pines personalizados tipo gota con borde blanco
function crearPinPersonalizado(secretariaKey) {
  const sec = SECRETARIAS[secretariaKey] || SECRETARIAS.obras;
  const html = `
    <div class="map-pin" style="--pin-color: ${sec.colorHex}">
      <div class="map-pin-icon">
        ${sec.svgIcon}
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-leaflet-pin",
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });
}

// 5. Renderizado de puntos y control del Modal
let marcadorActivo = null;

function limpiarMarcadorActivo() {
  if (marcadorActivo) {
    const el = marcadorActivo.getElement()?.querySelector(".map-pin");
    if (el) el.classList.remove("is-active");
    marcadorActivo = null;
  }
}

function centrarPinSinTapar(lat, lng) {
  const headerEl = document.getElementById("app-header");
  const panelEl = document.getElementById("obra-modal-panel");

  const headerHeight = headerEl ? headerEl.offsetHeight : 72;
  const modalHeight = panelEl ? panelEl.offsetHeight : 260;
  const viewportHeight = window.innerHeight;

  // Zona vertical libre entre el header superior y el modal inferior
  const areaLibreTop = headerHeight;
  const areaLibreBottom = viewportHeight - modalHeight;
  const targetY = (areaLibreTop + areaLibreBottom) / 2;

  const targetZoom = Math.max(map.getZoom(), CONFIG_MAPA.zoomDetalle);
  const offsetY = (viewportHeight / 2) - targetY;

  const point = map.project([lat, lng], targetZoom);
  point.y += offsetY;

  const targetCenter = map.unproject(point, targetZoom);
  map.flyTo(targetCenter, targetZoom, { duration: 0.55 });
}

function renderizarObras(lista) {
  lista.forEach((obra) => {
    const marker = L.marker([obra.lat, obra.lng], {
      icon: crearPinPersonalizado(obra.secretaria)
    }).addTo(map);

    marker.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      limpiarMarcadorActivo();
      marcadorActivo = marker;
      const pinEl = marker.getElement()?.querySelector(".map-pin");
      if (pinEl) pinEl.classList.add("is-active");

      abrirModalObra(obra);
    });
  });
}

const modal = document.getElementById("obra-modal");

function abrirModalObra(obra) {
  const sec = SECRETARIAS[obra.secretaria] || SECRETARIAS.obras;
  const est = ESTADOS_OBRA[obra.estado] || ESTADOS_OBRA.finalizada;

  const header = document.getElementById("modal-header");
  header.className = `${sec.headerClass} text-white px-4 py-2.5 flex items-center justify-between shrink-0`;
  document.getElementById("modal-icon").innerHTML = sec.svgIcon;
  document.getElementById("modal-secretaria").textContent = sec.nombre;

  document.getElementById("modal-img").src = obra.imagenUrl;
  document.getElementById("modal-titulo").textContent = obra.titulo;
  document.getElementById("modal-descripcion").textContent = obra.descripcion;
  document.getElementById("modal-inversion").textContent = obra.inversion;

  const videoBadge = document.getElementById("modal-video-badge");
  videoBadge.classList.toggle("hidden", !obra.tieneVideo);

  const estadoBar = document.getElementById("modal-estado-bar");
  estadoBar.className = `${est.bgClass} text-white text-center py-2 px-4 text-xs sm:text-sm font-bold tracking-wide flex items-center justify-center gap-1.5 shrink-0`;
  document.getElementById("modal-estado-texto").textContent = est.texto;

  modal.classList.remove("hidden");
  modal.classList.add("flex");

  // Esperamos un frame para medir el alto real renderizado del modal y centrar el pin encima
  requestAnimationFrame(() => {
    centrarPinSinTapar(obra.lat, obra.lng);
  });
}

function cerrarModalObra() {
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  limpiarMarcadorActivo();
}

document.getElementById("modal-close").addEventListener("click", cerrarModalObra);
map.on("click", cerrarModalObra);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModalObra();
});

// Inicialización
cargarLimitesGeoJSON(LIMITES_BARRIOS_GEOJSON);
renderizarObras(OBRAS_DATA);