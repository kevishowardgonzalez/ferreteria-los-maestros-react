import GestionCuenta from "./GestionCuenta";
import ListaPedidos from "./ListaPedidos";
import { useEffect, useRef, useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { useBoletas } from "../hooks/useBoletas";
import { anularVenta, consultarVenta, listarVentas } from "../services/boletas";
import { formatearPrecio } from "../utils/precio";
import EstadoBoletas from "./EstadoBoletas";
import DetalleBoleta from "./DetalleBoleta";

export default function PanelVentas() {
  const { usuario } = useSesion();
  return <Ventas key={usuario?.token} />;
}

function Ventas() {
  const { usuario, rechazarCredencial } = useSesion();
  const { filas, cargando, error, recargar } = useBoletas(listarVentas);
  const [detalle, setDetalle] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const peticion = useRef(false);
  const vigente = useRef(false);

  useEffect(() => {
    vigente.current = true;
    return () => { vigente.current = false; };
  }, []);

  async function operar(id, anular = false) {
    if (peticion.current || !usuario) return;
    if (anular && !window.confirm("¿Confirmas la anulación de la boleta #" + id + "?")) return;
    const token = usuario.token;
    peticion.current = true;
    setOcupado(true);
    setMensaje("");
    try {
      const boleta = await (anular ? anularVenta(id, token) : consultarVenta(id, token));
      if (!vigente.current) return;
      if (boleta?.id !== id || !Array.isArray(boleta.detalles)) throw new Error("El detalle recibido es inválido.");
      setDetalle(boleta);
      if (anular) {
        setMensaje(boleta.estado === "ANULADA" ? "Boleta anulada."
          : "La devolución sigue pendiente. Puedes recuperar la anulación desde esta boleta.");
        recargar();
      }
    } catch (e) {
      if (!vigente.current) return;
      rechazarCredencial(e, token);
      setMensaje(e.message);
      if (anular) recargar();
    } finally {
      peticion.current = false;
      if (vigente.current) setOcupado(false);
    }
  }

  return <main className="flex-grow-1 p-4 overflow-auto">
    <h1 className="h4 fw-bold mb-3">Órdenes y boletas</h1>
    <ListaPedidos administrar />
    {usuario?.rol === "ADMIN" && <GestionCuenta />}
    {mensaje && <p role="status">{mensaje}</p>}
    <EstadoBoletas {...{ cargando, error, recargar }}>
      {filas.length === 0 ? <p>No hay ventas registradas.</p> : <div className="table-responsive">
        <table className="table table-hover">
          <thead><tr><th>Boleta</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>{filas.map((boleta) => <tr key={boleta.id}>
            <td>#{boleta.id}</td><td>{boleta.usuarioNombre}</td><td>{boleta.fecha.replace("T", " ")}</td>
            <td>{formatearPrecio(boleta.total)}</td><td>{boleta.estado}</td>
            <td><button type="button" className="btn btn-outline-primary btn-sm"
              disabled={ocupado} onClick={() => operar(boleta.id)}>Ver boleta #{boleta.id}</button></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </EstadoBoletas>
    {detalle && <div className="card p-3">
      <DetalleBoleta boleta={detalle} />
      {detalle.estado !== "ANULADA" && <button type="button" className="btn btn-outline-danger"
        disabled={ocupado} onClick={() => operar(detalle.id, true)}>
        {detalle.estado === "ANULACION_PENDIENTE" ? "Recuperar anulación" : "Anular boleta"}
      </button>}
    </div>}
  </main>;
}
