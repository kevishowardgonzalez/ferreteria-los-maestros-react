import { formatearPrecio } from "../utils/precio";

export default function DetalleBoleta({ boleta }) {
  return <section aria-label={"Boleta " + boleta.id}>
    <h2 className="h5">Boleta #{boleta.id}</h2>
    <p>{boleta.fecha.replace("T", " ")} · {boleta.estado}</p>
    <div className="table-responsive">
      <table className="table">
        <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th></tr></thead>
        <tbody>{boleta.detalles.map((linea) => <tr key={linea.id}>
          <td>{linea.productoNombre}</td><td>{linea.cantidad}</td>
          <td>{formatearPrecio(linea.precioUnitario)}</td><td>{formatearPrecio(linea.subtotal)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <dl className="row">
      <dt className="col-6">Neto</dt><dd className="col-6">{formatearPrecio(boleta.neto)}</dd>
      <dt className="col-6">IVA</dt><dd className="col-6">{formatearPrecio(boleta.iva)}</dd>
      <dt className="col-6">Total</dt><dd className="col-6">{formatearPrecio(boleta.total)}</dd>
    </dl>
    <p className="small text-muted">Comprobante académico sin validez tributaria.</p>
  </section>;
}
