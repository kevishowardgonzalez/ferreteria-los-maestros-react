import { useConsultaCuenta } from "../../hooks/useConsultaCuenta";
import { listarUsuarios } from "../../services/usuarios";
import { listarCategorias } from "../../services/categorias";
import { listarProductos } from "../../services/productos";
import { listarInventario } from "../../services/inventario";
import { listarVentas } from "../../services/boletas";

const productosGestion = (token) => listarProductos(token, "", true);
const entero = (valor) => valor.toLocaleString("es-CL");
export function resumirVentas(boletas) {
  const emitidas = boletas.filter((b) => b.estado === "EMITIDA");
  const anuladas = boletas.filter((b) => b.estado === "ANULADA");
  return { emitidas: emitidas.length, anuladas: anuladas.length,
    pendientes: boletas.length - emitidas.length - anuladas.length,
    ingresos: emitidas.reduce((total, item) => total + BigInt(item.total), 0n) };
}

function Metricas({ consultar, calcular }) {
  const { datos, cargando, error, recargar } = useConsultaCuenta(consultar);
  return <div className="card shadow-sm p-3 h-100">
    {cargando && <p role="status">Cargando indicadores…</p>}
    {error && <div role="alert"><p>{error}</p><button type="button" onClick={recargar}>Reintentar</button></div>}
    {datos && <dl className="mb-0">{calcular(datos).map(([etiqueta, valor]) =>
      <div key={etiqueta} className="d-flex justify-content-between gap-2">
        <dt>{etiqueta}</dt><dd>{valor}</dd>
      </div>)}</dl>}
  </div>;
}

export function MetricasVentas() {
  return <Metricas consultar={listarVentas} calcular={(boletas) => {
    const r = resumirVentas(boletas);
    return [["Boletas vigentes", entero(r.emitidas)], ["Boletas anuladas", entero(r.anuladas)],
      ["Anulaciones pendientes", entero(r.pendientes)], ["Ingresos vigentes", "$" + entero(r.ingresos)]];
  }} />;
}

export default function MetricasAdmin() {
  return <div className="row row-cols-1 row-cols-lg-3 g-3 mb-4">
    <div className="col"><Metricas consultar={productosGestion} calcular={(d) => [["Productos", entero(d.length)]]} /></div>
    <div className="col"><Metricas consultar={listarCategorias} calcular={(d) => [["Categorías", entero(d.length)]]} /></div>
    <div className="col"><Metricas consultar={listarUsuarios} calcular={(d) => [["Usuarios", entero(d.length)]]} /></div>
    <div className="col"><Metricas consultar={listarInventario} calcular={(d) => [
      ["Unidades en inventario", entero(d.reduce((total, i) => total + BigInt(i.stockActual), 0n))],
      ["Fichas con stock crítico", entero(d.filter((i) => i.stockActual <= i.stockMinimo).length)],
    ]} /></div>
    <div className="col"><MetricasVentas /></div>
  </div>;
}
