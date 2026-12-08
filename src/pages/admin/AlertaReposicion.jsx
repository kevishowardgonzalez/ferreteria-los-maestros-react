import { Link } from "react-router-dom";
import { useConsultaCuenta } from "../../hooks/useConsultaCuenta";
import { listarInventario } from "../../services/inventario";
import { stockCritico } from "../../utils/existencias";

export default function AlertaReposicion() {
  const { datos, error, cargando, recargar } = useConsultaCuenta(listarInventario);
  const pendientes = datos?.filter(stockCritico);
  return <section className="card p-3 mb-4">
    <h2 className="h5">Alertas de reposición</h2>
    {cargando && <p role="status">Consultando existencias…</p>}
    {error && <p role="alert">Inventario no disponible. {error}</p>}
    {pendientes && <p>Productos en o bajo el mínimo: {pendientes.length}</p>}
    {Boolean(pendientes?.length) && <div className="table-responsive">
      <table className="table">
        <thead><tr><th>Producto</th><th>SKU</th><th>Saldo actual</th><th>Stock mínimo</th></tr></thead>
        <tbody>{pendientes.map((item) => <tr key={item.productoId}>
          <td>{item.productoNombre}</td><td>{item.productoSku}</td><td>{item.stockActual}</td><td>{item.stockMinimo}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <div><button type="button" onClick={recargar} disabled={cargando} className="btn btn-outline-primary me-2">Actualizar alertas</button>
      <Link to="/admin/productos" className="btn btn-outline-secondary">Ir al mantenedor</Link></div>
  </section>;
}
