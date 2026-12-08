import ResumenCuenta from "../../components/ResumenCuenta";
import ListaPedidos from "../../components/ListaPedidos";
import DetalleBoleta from "../../components/DetalleBoleta";
import EstadoBoletas from "../../components/EstadoBoletas";
import { useBoletas } from "../../hooks/useBoletas";
import { listarMisBoletas } from "../../services/boletas";
import { formatearPrecio } from "../../utils/precio";

export default function MisCompras() {
  const { filas, cargando, error, recargar } = useBoletas(listarMisBoletas);
  return <main className="container py-5">
    <h1 className="h2">Mis compras</h1>
    <ListaPedidos />
    <ResumenCuenta />
    <EstadoBoletas {...{ cargando, error, recargar }}>
      {filas.length === 0 ? <p>Aún no tienes compras registradas.</p> : filas.map((boleta) =>
        <details key={boleta.id} className="card p-3 mb-3">
          <summary>#{boleta.id} · {boleta.fecha.replace("T", " ")} · {boleta.estado} · {formatearPrecio(boleta.total)}</summary>
          <div className="mt-3"><DetalleBoleta boleta={boleta} /></div>
        </details>)}
    </EstadoBoletas>
  </main>;
}
