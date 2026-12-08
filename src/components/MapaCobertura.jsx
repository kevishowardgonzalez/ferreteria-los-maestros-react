import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const punto = (import.meta.env.VITE_MAPA_PUNTO_REFERENCIAL ?? "").split(",").map(Number);
const coordenadas = punto.length === 2 && punto.every(Number.isFinite)
  && Math.abs(punto[0]) <= 90 && Math.abs(punto[1]) <= 180;
const centros = { "la serena": [-29.9078, -71.2542], "coquimbo": [-29.9533, -71.3395] };

export default function MapaCobertura({ comunas }) {
  const contenedor = useRef(null);
  const listado = comunas?.join(", ") ?? "";
  useEffect(() => {
    if (!coordenadas || !contenedor.current) return;
    const mapa = L.map(contenedor.current).setView(punto, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(mapa);
    const ubicaciones = [punto];
    for (const comuna of listado.split(", ")) {
      if (!Object.hasOwn(centros, comuna)) continue;
      L.circleMarker(centros[comuna], { radius: 5 }).addTo(mapa).bindTooltip(comuna);
      ubicaciones.push(centros[comuna]);
    }
    L.circleMarker(punto, { color: "#a64b00", radius: 9 }).addTo(mapa).bindPopup("Ubicación académica referencial");
    if (ubicaciones.length > 1) mapa.fitBounds(ubicaciones, { padding: [28, 28], maxZoom: 12 });
    return () => mapa.remove();
  }, [listado]);
  return <section className="mt-3">
    <h3 className="h6">Cobertura académica de despacho</h3>
    <p>{listado ? "Comunas configuradas: " + listado + "." : "Cobertura pendiente de configuración."}</p>
    <p className="small">La ubicación es referencial y los marcadores indican comunas, sin delimitar sus fronteras.</p>
    {coordenadas && <div ref={contenedor} className="w-100 rounded" style={{ height: 260 }}
      aria-label="Mapa interactivo de ubicación referencial y cobertura académica" />}
  </section>;
}
