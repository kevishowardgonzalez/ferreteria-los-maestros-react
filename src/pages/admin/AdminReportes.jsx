import DetalleReportes from "./DetalleReportes";
import MenuAdmin from "./MenuAdmin";
import { MetricasVentas } from "./MetricasAdmin";

export default function AdminReportes() {
  return <div className="panel-layout d-flex flex-column flex-md-row min-vh-100 bg-light"><MenuAdmin />
    <main className="flex-grow-1 p-4 overflow-auto">
      <h1 className="h4 fw-bold mb-3">Reporte de ventas</h1>
      <MetricasVentas />
      <DetalleReportes />
    </main>
  </div>;
}
