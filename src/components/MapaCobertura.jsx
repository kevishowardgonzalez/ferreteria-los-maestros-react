import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const punto = (import.meta.env.VITE_MAPA_PUNTO_REFERENCIAL ?? "").split(",").map(Number);
const coordenadas = punto.length === 2 && punto.every(Number.isFinite)
  && Math.abs(punto[0]) <= 90 && Math.abs(punto[1]) <= 180;
const referencias = {
  "la serena": { nombre: "La Serena", centro: [-29.9078, -71.2542], color: "#0a58ca" },
  coquimbo: { nombre: "Coquimbo", centro: [-29.9533, -71.3395], color: "#146c43" },
};

export default function MapaCobertura({ comunas }) {
  const contenedor = useRef(null);
  const listado = comunas?.join(", ") ?? "";
  const leyenda = comunas?.map((comuna) => referencias[comuna]?.nombre ?? comuna) ?? [];
  useEffect(() => {
    if (!coordenadas || !contenedor.current) return;
    const mapa = L.map(contenedor.current).setView(punto, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(mapa);
    const ubicaciones = [punto];
    for (const comuna of listado.split(", ")) {
      if (!Object.hasOwn(referencias, comuna)) continue;
      const referencia = referencias[comuna];
      L.circleMarker(referencia.centro, { color: referencia.color, radius: 11, fill: false })
        .addTo(mapa).bindTooltip(referencia.nombre);
      ubicaciones.push(referencia.centro);
    }
    L.circleMarker(punto, { color: "#a64b00", radius: 5, fillOpacity: 0.9 })
      .addTo(mapa).bindPopup("Ubicación académica referencial");
    if (ubicaciones.length > 1) {
      const encuadrar = () => mapa.fitBounds(ubicaciones, { padding: [28, 28], maxZoom: 12, animate: false });
      mapa.on("resize", encuadrar);
      encuadrar();
    }
    return () => mapa.remove();
  }, [listado]);
  return <section className="mt-3">
    <h3 className="h6">Cobertura académica de despacho</h3>
    {leyenda.length ? (
      <ul className="list-unstyled small mb-2" aria-label="Leyenda de cobertura académica">
        <li>● Ubicación referencial de la ferretería</li>
        {leyenda.map((comuna) => <li key={comuna}>○ Comuna habilitada para despacho · {comuna}</li>)}
      </ul>
    ) : <p>Cobertura pendiente de configuración.</p>}
    <p className="small">Los marcadores muestran lugares de referencia. La cobertura simulada se aplica a las comunas indicadas y el mapa no dibuja sus límites.</p>
    {coordenadas && <div ref={contenedor} className="w-100 rounded" style={{ height: 260 }}
      aria-label="Mapa interactivo de ubicación referencial y cobertura académica" />}
  </section>;
}
