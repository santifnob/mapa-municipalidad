const CONFIG_MAPA = {
  centro: [-32.8155, -61.3948], // Casco urbano de Cañada de Gómez, Santa Fe
  zoomInicial: 14,
  zoomDetalle: 16,
  minZoom: 13,
  maxZoom: 18,
  // Límites del casco urbano (con margen inferior para centrar obras del sur sobre el modal)
  limitesUrbanos: [
    [-32.79355, -61.43529], // Suroeste (zona Autopista RN 9 / Oeste)
    [-32.83856, -61.35289]  // Noreste (zona Norte / Este)
  ]
};

// Diccionario centralizado (alineado a los tonos institucionales de cdg.gob.ar)
const SECRETARIAS = {
  obras: {
    nombre: "Obras Públicas",
    colorHex: "#F26522", // Naranja institucional cdg
    headerClass: "bg-[#F26522]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 2L4 20h16L12 2zm0 5.5l2.5 5.5h-5L12 7.5zM8.2 16h7.6l1.1 2.5H7.1L8.2 16z"/></svg>`
  },
  servicios: {
    nombre: "Servicios Públicos",
    colorHex: "#0284C7", // Azul celeste
    headerClass: "bg-sky-600",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M9 21h6v-1H9v1zm3-19C8.1 2 5 5.1 5 9c0 2.4 1.2 4.5 3 5.7V17c0 .6.4 1 1 1h6c.6 0 1-.4 1-1v-2.3c1.8-1.2 3-3.3 3-5.7 0-3.9-3.1-7-7-7z"/></svg>`
  },
  cultura: {
    nombre: "Cultura",
    colorHex: "#6D2077", // Violeta institucional cdg
    headerClass: "bg-[#6D2077]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zm-3 7a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm-3 7c-2.3 0-4.3-1.3-5.2-3.2h10.4c-.9 1.9-2.9 3.2-5.2 3.2z"/></svg>`
  },
  social: {
    nombre: "Promoción Social",
    colorHex: "#A91D64", // Magenta institucional cdg
    headerClass: "bg-[#A91D64]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`
  },
  control: {
    nombre: "Control Urbano",
    colorHex: "#2E293A", // Carbón institucional cdg
    headerClass: "bg-[#2E293A]",
    svgIcon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>`
  }
};

const ESTADOS_OBRA = {
  finalizada: { texto: "✓ Obra finalizada", bgClass: "bg-emerald-600" },
  ejecucion:  { texto: "⚙ Obra en ejecución", bgClass: "bg-[#F59E0B]" },
  proyectada: { texto: "📅 Obra proyectada", bgClass: "bg-[#A91D64]" }
};

// Polígono GeoJSON de muestra (escalable para reemplazar por el archivo oficial de barrios)
const LIMITES_BARRIOS_GEOJSON = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        nombre: "Barrio Norte (Muestra)",
        color: "#F59E0B"
      },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-61.4025, -32.8065],
          [-61.3880, -32.8065],
          [-61.3880, -32.8135],
          [-61.4025, -32.8135],
          [-61.4025, -32.8065]
        ]]
      }
    }
  ]
};

// Puntos en el mapa (Entrega 1: 1 punto inicial)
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
    tieneVideo: true
  }
];