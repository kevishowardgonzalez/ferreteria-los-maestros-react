import { useConsultaCuenta } from "../hooks/useConsultaCuenta";
import { miCuentaCorriente } from "../services/entregas";
import { formatearPrecio } from "../utils/precio";

export function MovimientosCuenta({ datos }) {
  return <>
    <p>Cuenta {datos.habilitada ? "habilitada" : "deshabilitada"}. Saldo: {formatearPrecio(datos.saldo)}.</p>
    <ul>{datos.movimientos.map((m) => <li key={m.id}>
      {m.fecha.slice(0, 10)} · {m.tipo} · Boleta #{m.boletaId} · {formatearPrecio(m.importe)}
    </li>)}</ul>
  </>;
}

export default function ResumenCuenta() {
  const { datos, error, cargando } = useConsultaCuenta(miCuentaCorriente);
  return <section className="my-4">
    <h2 className="h4">Cuenta corriente</h2>
    {cargando && <p role="status">Consultando cuenta corriente…</p>}
    {error && <p role="alert">{error}</p>}
    {datos && <MovimientosCuenta datos={datos} />}
  </section>;
}
