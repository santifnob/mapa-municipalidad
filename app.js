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

// 2. Capa base satelital + etiquetas oficiales de calles y lugares
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
  maxZoom: CONFIG_MAPA.maxZoom
}).addTo(map);

L.tileLayer("https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: CONFIG_MAPA.maxZoom,
  opacity: 0.85
}).addTo(map);

L.tileLayer("https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: CONFIG_MAPA.maxZoom
}).addTo(map);

// 3. Capa escalable de límites barriales (GeoJSON)
let capaBarrios = null;

function cargarLimitesGeoJSON(geojsonData) {
  if (capaBarrios) map.removeLayer(capaBarrios);

  const paletaFallback = ["#F59E0B", "#0284C7", "#6D2077", "#A91D64", "#F26522"];
  let idx = 0;

  capaBarrios = L.geoJSON(geojsonData, {
    style: (feature) => {
      const fill = feature.properties?.color || paletaFallback[idx++ % paletaFallback.length];
      return {
        color: "#ffffff",
        weight: 2,
        opacity: 0.9,
        fillColor: fill,
        fillOpacity: 0.2
      };
    },
    onEachFeature: (feature, layer) => {
      const props = feature.properties || {};
      const nombre = props.nombre || props.NOMBRE || props.barrio || props.BARRIO || props.name;

      if (nombre) {
        layer.bindTooltip(nombre, {
          sticky: true,
          className: "text-xs font-semibold"
        });
      }

      layer.on({
        mouseover: (e) => {
          e.target.setStyle({ fillOpacity: 0.35, weight: 3 });
        },
        mouseout: (e) => {
          capaBarrios.resetStyle(e.target);
        }
      });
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

// 5. Estado de filtros y renderizado de marcadores
const estadoFiltros = {
  secretaria: null, // null = todas las secretarías
  estado: null      // null = todos los estados
};

const capaMarcadores = L.layerGroup().addTo(map);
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
  const sidebarEl = document.getElementById("sidebar-secretarias");

  const headerHeight = headerEl ? headerEl.offsetHeight : 72;
  const modalHeight = panelEl ? panelEl.offsetHeight : 260;
  const viewportHeight = window.innerHeight;

  // En escritorio (md >= 768px), descontamos el ancho del panel derecho para centrar el pin en el área libre
  const sidebarWidth = (window.innerWidth >= 768 && sidebarEl) ? (sidebarEl.offsetWidth + 16) : 0;

  const areaLibreTop = headerHeight;
  const areaLibreBottom = viewportHeight - modalHeight;
  const targetY = (areaLibreTop + areaLibreBottom) / 2;

  const targetZoom = Math.max(map.getZoom(), CONFIG_MAPA.zoomDetalle);
  const offsetY = (viewportHeight / 2) - targetY;
  const offsetX = sidebarWidth / 2;

  const point = map.project([lat, lng], targetZoom);
  point.y += offsetY;
  point.x += offsetX;

  const targetCenter = map.unproject(point, targetZoom);
  map.flyTo(targetCenter, targetZoom, { duration: 0.55 });
}

function renderizarObras(lista) {
  capaMarcadores.clearLayers();
  marcadorActivo = null;

  lista.forEach((obra) => {
    const marker = L.marker([obra.lat, obra.lng], {
      icon: crearPinPersonalizado(obra.secretaria)
    }).addTo(capaMarcadores);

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

function aplicarFiltros() {
  cerrarModalObra();

  const obrasFiltradas = OBRAS_DATA.filter((obra) => {
    const coincideSecretaria = !estadoFiltros.secretaria || obra.secretaria === estadoFiltros.secretaria;
    const coincideEstado = !estadoFiltros.estado || obra.estado === estadoFiltros.estado;
    return coincideSecretaria && coincideEstado;
  });

  renderizarObras(obrasFiltradas);
  actualizarUIFiltros();

  // Si hay más de 1 obra filtrada, encuadrar suavemente; si hay 1, centrarla
  if (obrasFiltradas.length === 1) {
    map.flyTo([obrasFiltradas[0].lat, obrasFiltradas[0].lng], 15, { duration: 0.5 });
  } else if (obrasFiltradas.length > 1) {
    const bounds = L.latLngBounds(obrasFiltradas.map((o) => [o.lat, o.lng]));
    map.flyToBounds(bounds, { padding: [90, 90], maxZoom: 15, duration: 0.5 });
  }
}

// 6. Renderizado y eventos del Sidebar "Explorá por Secretaría" y "Referencias"
function construirSidebarSecretarias() {
  const contenedor = document.getElementById("lista-secretarias");
  contenedor.innerHTML = "";

  Object.entries(SECRETARIAS).forEach(([key, sec]) => {
    const cantidad = OBRAS_DATA.filter((o) => o.secretaria === key).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.secretaria = key;
    btn.className = "secretaria-card w-full text-left p-2.5 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50 active:scale-[0.99] transition-all flex items-center gap-3 cursor-pointer shadow-sm";

    btn.innerHTML = `
      <div class="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center text-white shadow-sm" style="background-color: ${sec.colorHex}">
        <div class="scale-125">${sec.svgIcon}</div>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-1">
          <span class="font-extrabold text-sm text-[#2E293A] truncate">${sec.nombre}</span>
          <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">${cantidad}</span>
        </div>
        <p class="text-[11px] text-gray-500 leading-snug line-clamp-2 mt-0.5">${sec.subtitulo}</p>
      </div>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="w-4 h-4 text-gray-400 shrink-0">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    `;

    btn.addEventListener("click", () => {
      estadoFiltros.secretaria = (estadoFiltros.secretaria === key) ? null : key;
      aplicarFiltros();
      cerrarSidebarMovil();
    });

    contenedor.appendChild(btn);
  });
}

function construirBarraReferencias() {
  const contenedor = document.getElementById("lista-referencias");
  contenedor.innerHTML = "";

  Object.entries(ESTADOS_OBRA).forEach(([key, est]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.estado = key;
    btn.className = "estado-pill flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold text-[#2E293A] hover:bg-gray-100 transition-all cursor-pointer border border-transparent";

    btn.innerHTML = `
      <span class="w-3.5 h-3.5 rounded-full flex items-center justify-center text-white text-[9px] shrink-0" style="background-color: ${est.dotColor}">
        ${key === "finalizada" ? "✓" : key === "ejecucion" ? "⚙" : "•"}
      </span>
      <span>${est.etiqueta}</span>
    `;

    btn.addEventListener("click", () => {
      estadoFiltros.estado = (estadoFiltros.estado === key) ? null : key;
      aplicarFiltros();
    });

    contenedor.appendChild(btn);
  });
}

function actualizarUIFiltros() {
  const btnLimpiar = document.getElementById("btn-limpiar-filtro");
  const labelMovil = document.getElementById("label-filtro-movil");
  const hayFiltro = Boolean(estadoFiltros.secretaria || estadoFiltros.estado);

  btnLimpiar.classList.toggle("hidden", !hayFiltro);

  if (estadoFiltros.secretaria) {
    labelMovil.textContent = SECRETARIAS[estadoFiltros.secretaria].nombre;
  } else {
    labelMovil.textContent = "Secretarías";
  }

  document.querySelectorAll(".secretaria-card").forEach((card) => {
    const key = card.dataset.secretaria;
    const activa = estadoFiltros.secretaria === key;
    const atenuada = estadoFiltros.secretaria && !activa;

    card.style.borderColor = activa ? SECRETARIAS[key].colorHex : "";
    card.style.boxShadow = activa ? `0 0 0 2px ${SECRETARIAS[key].colorHex}33` : "";
    card.classList.toggle("opacity-55", atenuada);
  });

  document.querySelectorAll(".estado-pill").forEach((pill) => {
    const key = pill.dataset.estado;
    const activo = estadoFiltros.estado === key;
    const atenuado = estadoFiltros.estado && !activo;

    pill.classList.toggle("bg-gray-100", activo);
    pill.classList.toggle("border-gray-300", activo);
    pill.classList.toggle("opacity-50", atenuado);
  });
}

// Control drawer móvil
const sidebarEl = document.getElementById("sidebar-secretarias");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function abrirSidebarMovil() {
  sidebarEl.classList.remove("translate-x-full");
  sidebarBackdrop.classList.remove("hidden");
}

function cerrarSidebarMovil() {
  sidebarEl.classList.add("translate-x-full");
  sidebarBackdrop.classList.add("hidden");
}

document.getElementById("btn-abrir-sidebar-movil").addEventListener("click", abrirSidebarMovil);
document.getElementById("btn-cerrar-sidebar-movil").addEventListener("click", cerrarSidebarMovil);
sidebarBackdrop.addEventListener("click", cerrarSidebarMovil);

document.getElementById("btn-limpiar-filtro").addEventListener("click", () => {
  estadoFiltros.secretaria = null;
  estadoFiltros.estado = null;
  aplicarFiltros();
});

// 7. Control del Modal de Obra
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
  if (e.key === "Escape") {
    cerrarModalObra();
    cerrarSidebarMovil();
  }
});

// Inicialización
construirSidebarSecretarias();
construirBarraReferencias();
cargarLimitesGeoJSON(LIMITES_BARRIOS_GEOJSON);
renderizarObras(OBRAS_DATA);