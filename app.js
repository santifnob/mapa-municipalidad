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

// 3. Generador de pines personalizados (60x60px -> 50% más grandes)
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
    iconSize: [60, 60],
    iconAnchor: [30, 60]
  });
}

// 4. Capas independientes para zonas GeoJSON de obra y marcadores
const capaZonasObras = L.layerGroup().addTo(map);
const capaMarcadores = L.layerGroup().addTo(map);

const estadoFiltros = {
  secretaria: null,
  estado: null
};

let marcadorActivo = null;
let zonaActivaLayer = null;

function estiloZonaObra(obra, destacada = false) {
  const sec = SECRETARIAS[obra.secretaria] || SECRETARIAS.obras;
  const geomType = obra.geojson?.geometry?.type || "";
  const esLinea = geomType.includes("Line");

  if (esLinea) {
    return {
      color: sec.colorHex,
      weight: destacada ? 11 : 7,
      opacity: destacada ? 1 : 0.88,
      lineCap: "round",
      lineJoin: "round"
    };
  }

  return {
    color: "#ffffff",
    weight: destacada ? 3.5 : 2,
    opacity: 0.95,
    fillColor: sec.colorHex,
    fillOpacity: destacada ? 0.42 : 0.25
  };
}

function limpiarSeleccionActiva() {
  if (marcadorActivo) {
    const el = marcadorActivo.getElement()?.querySelector(".map-pin");
    if (el) el.classList.remove("is-active");
    marcadorActivo = null;
  }
  if (zonaActivaLayer && zonaActivaLayer.obraRef) {
    zonaActivaLayer.setStyle(estiloZonaObra(zonaActivaLayer.obraRef, false));
    zonaActivaLayer = null;
  }
}

function seleccionarObra(obra, marker, zonaLayer) {
  limpiarSeleccionActiva();

  marcadorActivo = marker;
  const pinEl = marker.getElement()?.querySelector(".map-pin");
  if (pinEl) pinEl.classList.add("is-active");

  if (zonaLayer) {
    zonaActivaLayer = zonaLayer;
    zonaLayer.setStyle(estiloZonaObra(obra, true));
    zonaLayer.bringToFront();
  }

  abrirModalObra(obra);
}

function centrarPinSinTapar(lat, lng) {
  const headerEl = document.getElementById("app-header");
  const panelEl = document.getElementById("obra-modal-panel");
  const sidebarEl = document.getElementById("sidebar-secretarias");

  const headerHeight = headerEl ? headerEl.offsetHeight : 72;
  const modalHeight = panelEl ? panelEl.offsetHeight : 260;
  const viewportHeight = window.innerHeight;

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
  capaZonasObras.clearLayers();
  capaMarcadores.clearLayers();
  marcadorActivo = null;
  zonaActivaLayer = null;

  lista.forEach((obra) => {
    const marker = L.marker([obra.lat, obra.lng], {
      icon: crearPinPersonalizado(obra.secretaria)
    }).addTo(capaMarcadores);

    let zonaLayer = null;

    if (obra.geojson) {
      zonaLayer = L.geoJSON(obra.geojson, {
        style: () => estiloZonaObra(obra, false)
      }).addTo(capaZonasObras);

      zonaLayer.obraRef = obra;
      zonaLayer.bindTooltip(obra.titulo, {
        sticky: true,
        className: "text-xs font-semibold"
      });

      zonaLayer.on("mouseover", () => {
        if (zonaActivaLayer !== zonaLayer) {
          zonaLayer.setStyle(estiloZonaObra(obra, true));
        }
      });

      zonaLayer.on("mouseout", () => {
        if (zonaActivaLayer !== zonaLayer) {
          zonaLayer.setStyle(estiloZonaObra(obra, false));
        }
      });

      zonaLayer.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        seleccionarObra(obra, marker, zonaLayer);
      });
    }

    marker.on("click", (e) => {
      L.DomEvent.stopPropagation(e);
      seleccionarObra(obra, marker, zonaLayer);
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

  if (obrasFiltradas.length === 1) {
    map.flyTo([obrasFiltradas[0].lat, obrasFiltradas[0].lng], 15.5, { duration: 0.5 });
  } else if (obrasFiltradas.length > 1) {
    const bounds = L.latLngBounds(obrasFiltradas.map((o) => [o.lat, o.lng]));
    map.flyToBounds(bounds, { padding: [90, 90], maxZoom: 15, duration: 0.5 });
  }
}

// 5. Renderizado de Secretarías y Estados (Escritorio + Móvil vertical con cruz de cierre)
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

function construirFiltrosEstado() {
  const contenedorEscritorio = document.getElementById("lista-referencias");
  const contenedorMovil = document.getElementById("lista-estados-movil");
  contenedorEscritorio.innerHTML = "";
  contenedorMovil.innerHTML = "";

  Object.entries(ESTADOS_OBRA).forEach(([key, est]) => {
    const cantidad = OBRAS_DATA.filter((o) => o.estado === key).length;
    const iconoEstado = key === "finalizada" ? "✓" : key === "ejecucion" ? "⚙" : "•";

    // A) Píldora para la barra inferior de escritorio (con cruz × visible cuando está activo)
    const pillDesktop = document.createElement("button");
    pillDesktop.type = "button";
    pillDesktop.dataset.estado = key;
    pillDesktop.className = "estado-pill flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-[#2E293A] hover:bg-gray-100 transition-all cursor-pointer border border-transparent";
    pillDesktop.innerHTML = `
      <span class="w-4 h-4 rounded-full flex items-center justify-center text-white text-[9px] shrink-0" style="background-color: ${est.dotColor}">
        ${iconoEstado}
      </span>
      <span>${est.etiqueta}</span>
      <span class="estado-clear-x hidden ml-0.5 w-4 h-4 rounded-full text-white items-center justify-center text-[11px] font-black leading-none" style="background-color: ${est.dotColor}" title="Quitar filtro">
        &times;
      </span>
    `;
    pillDesktop.addEventListener("click", () => {
      estadoFiltros.estado = (estadoFiltros.estado === key) ? null : key;
      aplicarFiltros();
    });
    contenedorEscritorio.appendChild(pillDesktop);

    // B) Tarjeta vertical para el cajón lateral en móvil (con cruz × visible cuando está activo)
    const cardMovil = document.createElement("button");
    cardMovil.type = "button";
    cardMovil.dataset.estado = key;
    cardMovil.className = "estado-pill w-full text-left px-3 py-2 rounded-xl border border-gray-200/90 bg-white hover:bg-gray-50 active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer shadow-sm";
    cardMovil.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0" style="background-color: ${est.dotColor}">
          ${iconoEstado}
        </span>
        <span class="font-bold text-xs text-[#2E293A] truncate">${est.etiqueta}</span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="estado-count text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600">${cantidad}</span>
        <span class="estado-clear-x hidden w-5 h-5 rounded-full text-white items-center justify-center text-xs font-black leading-none shadow-sm" style="background-color: ${est.dotColor}" title="Quitar filtro">
          &times;
        </span>
      </div>
    `;
    cardMovil.addEventListener("click", () => {
      estadoFiltros.estado = (estadoFiltros.estado === key) ? null : key;
      aplicarFiltros();
      cerrarSidebarMovil();
    });
    contenedorMovil.appendChild(cardMovil);
  });
}

function actualizarUIFiltros() {
  const btnLimpiar = document.getElementById("btn-limpiar-filtro");
  const badgeMovil = document.getElementById("badge-filtro-movil");

  const cantidadFiltrosActivos = (estadoFiltros.secretaria ? 1 : 0) + (estadoFiltros.estado ? 1 : 0);
  btnLimpiar.classList.toggle("hidden", cantidadFiltrosActivos === 0);

  if (cantidadFiltrosActivos > 0) {
    badgeMovil.textContent = cantidadFiltrosActivos;
    badgeMovil.classList.remove("hidden");
  } else {
    badgeMovil.classList.add("hidden");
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
    const est = ESTADOS_OBRA[key];
    const activo = estadoFiltros.estado === key;
    const atenuado = estadoFiltros.estado && !activo;

    pill.style.borderColor = activo ? est.dotColor : "";
    pill.style.backgroundColor = activo ? `${est.dotColor}14` : "";
    pill.classList.toggle("opacity-55", atenuado);

    const clearX = pill.querySelector(".estado-clear-x");
    if (clearX) {
      clearX.classList.toggle("hidden", !activo);
      clearX.classList.toggle("flex", activo);
    }

    const countBadge = pill.querySelector(".estado-count");
    if (countBadge) {
      countBadge.classList.toggle("hidden", activo);
    }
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

// 6. Control del Modal de Obra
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
  limpiarSeleccionActiva();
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
construirFiltrosEstado();
renderizarObras(OBRAS_DATA);