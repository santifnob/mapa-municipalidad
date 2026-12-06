const CONFIG_MAPA = {
  centro: [-32.8155, -61.3948], // Casco urbano de Cañada de Gómez, Santa Fe
  zoomInicial: 14,
  zoomDetalle: 16,
  minZoom: 13,
  maxZoom: 18,
  limitesUrbanos: [
    [-32.79355, -61.43529], // Noroeste
    [-32.83856, -61.35289]  // Sureste
  ]
};

// Diccionario centralizado (paleta institucional cdg.gob.ar)
const SECRETARIAS = {
  obras: {
    nombre: "Obras Públicas",
    subtitulo: "Obras finalizadas, en ejecución y proyectadas.",
    colorHex: "#F26522",
    headerClass: "bg-[#F26522]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 2L4 20h16L12 2zm0 5.5l2.5 5.5h-5L12 7.5zM8.2 16h7.6l1.1 2.5H7.1L8.2 16z"/></svg>`
  },
  servicios: {
    nombre: "Servicios Públicos",
    subtitulo: "Calles, iluminación, limpieza, recolección y espacios verdes.",
    colorHex: "#0284C7",
    headerClass: "bg-sky-600",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M9 21h6v-1H9v1zm3-19C8.1 2 5 5.1 5 9c0 2.4 1.2 4.5 3 5.7V17c0 .6.4 1 1 1h6c.6 0 1-.4 1-1v-2.3c1.8-1.2 3-3.3 3-5.7 0-3.9-3.1-7-7-7z"/></svg>`
  },
  cultura: {
    nombre: "Cultura",
    subtitulo: "Eventos, festivales, talleres y actividades en los barrios.",
    colorHex: "#6D2077",
    headerClass: "bg-[#6D2077]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zm-3 7a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm-3 7c-2.3 0-4.3-1.3-5.2-3.2h10.4c-.9 1.9-2.9 3.2-5.2 3.2z"/></svg>`
  },
  social: {
    nombre: "Promoción Social",
    subtitulo: "Ayudas económicas, programas de asistencia y acompañamiento.",
    colorHex: "#A91D64",
    headerClass: "bg-[#A91D64]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`
  },
  control: {
    nombre: "Control Urbano",
    subtitulo: "Seguridad ciudadana, tránsito, prevención y monitoreo.",
    colorHex: "#2E293A",
    headerClass: "bg-[#2E293A]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>`
  }
};

const ESTADOS_OBRA = {
  finalizada: {
    etiqueta: "Obra finalizada",
    texto: "✓ Obra finalizada",
    bgClass: "bg-emerald-600",
    dotColor: "#059669"
  },
  ejecucion: {
    etiqueta: "Obra en ejecución",
    texto: "⚙ Obra en ejecución",
    bgClass: "bg-[#F59E0B]",
    dotColor: "#F59E0B"
  },
  proyectada: {
    etiqueta: "Obra proyectada",
    texto: "📅 Obra proyectada",
    bgClass: "bg-[#A91D64]",
    dotColor: "#A91D64"
  }
};

// Cada obra incluye su propia traza/polígono GeoJSON a escala real del proyecto
const OBRAS_DATA = [
  {
    id: 1,
    secretaria: "obras",
    titulo: "Pavimentación B° Norte",
    descripcion: "Pavimentación de 12 cuadras, mejorando la circulación y la conectividad del barrio.",
    inversion: "$ 180.000.000",
    estado: "finalizada",
    lat: -32.8100,
    lng: -61.3952,
    imagenUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80",
    tieneVideo: true,
    geojson: {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-61.3976, -32.8087],
          [-61.3926, -32.8098],
          [-61.3932, -32.8116],
          [-61.3982, -32.8105],
          [-61.3976, -32.8087]
        ]]
      }
    }
  },
  {
    id: 2,
    secretaria: "servicios",
    titulo: "Reconversión Lumínica LED Centro",
    descripcion: "Recambio integral a luminarias LED de alta eficiencia en 3 cuadras de Bv. Centenario.",
    inversion: "$ 95.000.000",
    estado: "ejecucion",
    lat: -32.8154,
    lng: -61.3946,
    imagenUrl: "https://images.unsplash.com/photo-1542621334-a254cf47733d?auto=format&fit=crop&w=600&q=80",
    tieneVideo: false,
    geojson: {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [-61.3974, -32.8148],
          [-61.3946, -32.8154],
          [-61.3918, -32.8160]
        ]
      }
    }
  },
  {
    id: 3,
    secretaria: "cultura",
    titulo: "Escenario y Talleres Parque Municipal",
    descripcion: "Puesta en valor del anfiteatro al aire libre y ciclo anual de talleres barriales gratuitos.",
    inversion: "$ 64.000.000",
    estado: "finalizada",
    lat: -32.8186,
    lng: -61.4042,
    imagenUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80",
    tieneVideo: true,
    geojson: {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-61.4060, -32.8174],
          [-61.4024, -32.8181],
          [-61.4030, -32.8200],
          [-61.4066, -32.8193],
          [-61.4060, -32.8174]
        ]]
      }
    }
  },
  {
    id: 4,
    secretaria: "social",
    titulo: "Red de Gas y Acompañamiento B° Sur",
    descripcion: "Tendido de 2 cuadras de cañería de gas natural y ampliación del centro comunitario.",
    inversion: "$ 110.000.000",
    estado: "ejecucion",
    lat: -32.8238,
    lng: -61.3935,
    imagenUrl: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=600&q=80",
    tieneVideo: false,
    geojson: {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [-61.3952, -32.8234],
          [-61.3918, -32.8242]
        ]
      }
    }
  },
  {
    id: 5,
    secretaria: "control",
    titulo: "Anillo de Videovigilancia Acceso Oeste",
    descripcion: "Instalación de domos de monitoreo 360°, lectoras de patentes y señalización en 3 cuadras de Av. Santa Fe.",
    inversion: "$ 145.000.000",
    estado: "proyectada",
    lat: -32.8134,
    lng: -61.4105,
    imagenUrl: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=600&q=80",
    tieneVideo: false,
    geojson: {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [-61.4132, -32.8128],
          [-61.4078, -32.8140]
        ]
      }
    }
  },
  {
    id: 6,
    secretaria: "obras",
    titulo: "Cordón Cuneta y Desagües Sector Este",
    descripcion: "Construcción de cordón cuneta y desagües pluviales en 2 cuadras sobre calle Marconi.",
    inversion: "$ 215.000.000",
    estado: "proyectada",
    lat: -32.8168,
    lng: -61.3818,
    imagenUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80",
    tieneVideo: false,
    geojson: {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [-61.3813, -32.8154],
          [-61.3823, -32.8182]
        ]
      }
    }
  }
];