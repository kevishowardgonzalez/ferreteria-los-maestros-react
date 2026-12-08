import { useState } from "react";
import { useConsultaCuenta } from "../../hooks/useConsultaCuenta";
import { listarVentas } from "../../services/boletas";
import { formatearPrecio } from "../../utils/precio";

export function productosVendidos(ventas) {
  const productos = new Map();
  for (const venta of ventas.filter((b) => b.estado === "EMITIDA")) {
    for (const linea of venta.detalles) {
      const previo = productos.get(linea.productoId);
      productos.set(linea.productoId, { nombre: linea.productoNombre, cantidad: (previo?.cantidad ?? 0n) + BigInt(linea.cantidad) });
    }
  }
  return [...productos].sort((a, b) => a[1].cantidad > b[1].cantidad ? -1 : a[1].cantidad < b[1].cantidad ? 1 : 0);
}

export default function DetalleReportes() {
  const { datos, cargando, error, recargar } = useConsultaCuenta(listarVentas);
  const [cliente, setCliente] = useState("");
  return <section className="mt-4">
    {cargando && <p role="status">Consultando ventas…</p>}
    {error && <p role="alert">{error} <button type="button" onClick={recargar}>Reintentar</button></p>}
    {datos && <>
      <h2 className="h5">Productos más vendidos en ventas vigentes</h2>
      {productosVendidos(datos).length === 0 ? <p>Sin ventas vigentes.</p> : <ol>
        {productosVendidos(datos).map(([id, fila]) => <li key={id}>{fila.nombre} · {fila.cantidad.toLocaleString("es-CL")} unidades</li>)}
      </ol>}
      <h2 className="h5 mt-3">Historial por cliente</h2>
      <label htmlFor="reporteCliente">Cliente</label>
      <select id="reporteCliente" value={cliente} onChange={(e) => setCliente(e.target.value)} className="form-select mb-2">
        <option value="">Selecciona un cliente</option>
        {[...new Set(datos.map((b) => b.usuarioCorreo))].sort().map((c) => <option key={c}>{c}</option>)}
      </select>
      <ul>{datos.filter((b) => b.usuarioCorreo === cliente).map((b) =>
        <li key={b.id}>Boleta #{b.id} · {b.fecha.slice(0, 10)} · {b.estado} · {formatearPrecio(b.total)}</li>)}</ul>
    </>}
  </section>;
}
