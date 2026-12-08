import { useRef, useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { abonarCuenta, cuentaCorriente, habilitarCuenta } from "../services/entregas";
import { MovimientosCuenta } from "./ResumenCuenta";

export default function GestionCuenta() {
  const { usuario, rechazarCredencial } = useSesion();
  const [correo, setCorreo] = useState("");
  const [titular, setTitular] = useState("");
  const [datos, setDatos] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const intento = useRef(null);
  const token = usuario.token;

  async function operar(accion) {
    if (ocupado) return;
    setOcupado(true);
    setError("");
    try {
      const { resultado, cuenta } = await accion();
      setDatos(resultado);
      setTitular(cuenta);
    } catch (falla) {
      rechazarCredencial(falla, token);
      setError(falla.message);
    } finally {
      setOcupado(false);
    }
  }

  function consultar(e) {
    e.preventDefault();
    const cuenta = correo.trim();
    setDatos(null);
    void operar(async () => ({ resultado: await cuentaCorriente(cuenta, token), cuenta }));
  }

  function abonar(e) {
    e.preventDefault();
    const formulario = new FormData(e.currentTarget);
    const boleta = Number(formulario.get("boleta"));
    const importe = Number(formulario.get("importe"));
    if (intento.current?.boleta !== boleta || intento.current?.importe !== importe) {
      if (typeof globalThis.crypto?.randomUUID !== "function") {
        setError("Para registrar un abono, abre la aplicación en localhost o mediante HTTPS.");
        return;
      }
      intento.current = { boleta, importe, referencia: globalThis.crypto.randomUUID() };
    }
    void operar(async () => {
      await abonarCuenta(boleta, importe, intento.current.referencia, token);
      const resultado = await cuentaCorriente(titular, token);
      intento.current = null;
      return { resultado, cuenta: titular };
    });
  }

  return <section className="my-4">
    <h2 className="h4">Cuenta corriente</h2>
    <form onSubmit={consultar} className="mb-2">
      <label htmlFor="correoCuenta">Correo del cliente</label>
      <input id="correoCuenta" className="form-control mb-2" type="email" value={correo} required
        onChange={(e) => setCorreo(e.target.value)} />
      <button className="btn btn-outline-primary" disabled={ocupado}>Consultar cuenta</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {datos && <>
      <h3 className="h6">{titular}</h3>
      <MovimientosCuenta datos={datos} />
      <button className="btn btn-outline-secondary" type="button" disabled={ocupado} onClick={() =>
        operar(async () => ({ resultado: await habilitarCuenta(titular, !datos.habilitada, token), cuenta: titular }))}>
        {datos.habilitada ? "Deshabilitar" : "Habilitar"}
      </button>
      {datos.saldo > 0 && <form onSubmit={abonar} className="mt-3">
        <label htmlFor="boletaAbono">Boleta</label>
        <select id="boletaAbono" name="boleta" className="form-select" required>
          {datos.movimientos.filter((m) => m.tipo === "CARGO").map((m) =>
            <option key={m.id} value={m.boletaId}>Boleta #{m.boletaId}</option>)}
        </select>
        <label htmlFor="importeAbono">Abono en pesos</label>
        <input id="importeAbono" name="importe" type="number" min="1" max={datos.saldo} step="1" required className="form-control mb-2" />
        <button className="btn btn-primary" disabled={ocupado}>Registrar abono</button>
      </form>}
    </>}
  </section>;
}
