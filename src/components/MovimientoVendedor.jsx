import { useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { registrarMovimiento } from "../services/inventario";

export default function MovimientoVendedor({ fichas, recargar }) {
  const { usuario, rechazarCredencial } = useSesion();
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  async function registrar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const motivo = campos.get("motivo").trim();
    if (!motivo) {
      setMensaje({ error: true, texto: "Indica un motivo." });
      return;
    }
    setOcupado(true);
    try {
      await registrarMovimiento({ productoId: Number(campos.get("producto")), tipo: campos.get("tipo"),
        cantidad: Number(campos.get("cantidad")), motivo }, usuario.token);
      formulario.reset();
      recargar();
      setMensaje({ texto: "Movimiento registrado." });
    } catch (error) {
      rechazarCredencial(error, usuario.token);
      setMensaje({ error: true, texto: error.message });
    } finally {
      setOcupado(false);
    }
  }

  if (!fichas?.length) return null;
  return <form className="card p-3 mt-3" onSubmit={registrar}>
    <h2 className="h5">Registrar entrada o salida</h2>
    <label htmlFor="stock-producto">Producto</label>
    <select id="stock-producto" name="producto" className="form-select mb-2" required>
      {fichas.map((f) => <option value={f.productoId} key={f.productoId}>{f.productoNombre} · {f.productoSku}</option>)}
    </select>
    <label htmlFor="stock-tipo">Movimiento</label>
    <select id="stock-tipo" name="tipo" className="form-select mb-2"><option>ENTRADA</option><option>SALIDA</option></select>
    <label htmlFor="stock-cantidad">Cantidad</label>
    <input id="stock-cantidad" name="cantidad" type="number" min="1" max="2147483647" required className="form-control mb-2" />
    <label htmlFor="stock-motivo">Motivo</label>
    <input id="stock-motivo" name="motivo" required maxLength={255} className="form-control mb-2" />
    {mensaje && <p role={mensaje.error ? "alert" : "status"}>{mensaje.texto}</p>}
    <button className="btn btn-primary" disabled={ocupado}>Registrar movimiento</button>
  </form>;
}
