import { Link, useSearchParams } from "react-router-dom";
import DetalleBoleta from "./DetalleBoleta";
import EstadoBoletas from "./EstadoBoletas";
import { useBoletas } from "../hooks/useBoletas";
import { listarMisBoletas } from "../services/boletas";

export default function CompraExitosa() {
  const [parametros] = useSearchParams();
  const { filas, cargando, error, recargar } = useBoletas(listarMisBoletas);
  const boleta = filas.find((fila) => String(fila.id) === parametros.get("id"));
  return <main className="container py-5">
    <h1 className="h2">Comprobante de compra</h1>
    <EstadoBoletas {...{ cargando, error, recargar }}>
      {boleta ? <DetalleBoleta boleta={boleta} /> : <p>No hay un comprobante disponible para esta cuenta.</p>}
    </EstadoBoletas>
    <Link to="/cliente/compras" className="btn btn-outline-primary">Mis compras</Link>{" "}
    <Link to="/carrito" className="btn btn-outline-secondary">Ver carrito</Link>
  </main>;
}
