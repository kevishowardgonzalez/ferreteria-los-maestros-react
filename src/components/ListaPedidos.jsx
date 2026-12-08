import { useState } from "react";
import { useSesion } from "../hooks/useSesion";
import { useConsultaCuenta } from "../hooks/useConsultaCuenta";
import { URLS_API } from "../config/api";
import { clienteHttp } from "../services/clienteHttp";

const ruta = "/api/v1/pedidos";
const propios = (token) => clienteHttp.get(URLS_API.boletas, ruta + "/mis-pedidos", { token });
const gestion = (token) => clienteHttp.get(URLS_API.boletas, ruta, { token });
const etiquetas = {
  CONFIRMADO: "Confirmado", EN_PREPARACION: "En preparación", LISTO_PARA_RETIRO: "Listo para retiro",
  EN_DESPACHO: "En despacho", ENTREGADO: "Entregado", CANCELADO: "Cancelado",
};

function siguiente(pedido) {
  if (pedido.estado === "CONFIRMADO") return "EN_PREPARACION";
  if (pedido.estado === "EN_PREPARACION") {
    return pedido.entrega.modalidad === "RETIRO_EN_TIENDA" ? "LISTO_PARA_RETIRO" : "EN_DESPACHO";
  }
  if (["EN_DESPACHO", "LISTO_PARA_RETIRO"].includes(pedido.estado)) return "ENTREGADO";
}

export default function ListaPedidos({ administrar = false }) {
  const { usuario, rechazarCredencial } = useSesion();
  const { datos, error, cargando, recargar } = useConsultaCuenta(administrar ? gestion : propios);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  async function avanzar(pedido, estado) {
    if (ocupado) return;
    setOcupado(true);
    setAviso("");
    try {
      await clienteHttp.put(URLS_API.boletas, ruta + "/" + pedido.boletaId + "/estado", { estado },
        { token: usuario.token });
      recargar();
    } catch (falla) {
      rechazarCredencial(falla, usuario.token);
      setAviso(falla.message);
    } finally {
      setOcupado(false);
    }
  }
  return <section className="my-4">
    <h2 className="h4">Pedidos</h2>
    {cargando && <p role="status">Cargando pedidos…</p>}
    {(error || aviso) && <p role="alert">{error || aviso}</p>}
    {error && <button type="button" className="btn btn-outline-secondary" onClick={recargar}>Reintentar pedidos</button>}
    {datos?.length === 0 && <p>Aún no hay pedidos registrados.</p>}
    {datos?.map((pedido) => {
      const nuevo = siguiente(pedido);
      const retiro = pedido.entrega.modalidad === "RETIRO_EN_TIENDA";
      return <article className="card p-3 mb-2" key={pedido.operacionId}>
        <h3 className="h6">Pedido de boleta #{pedido.boletaId}</h3>
        <p>{etiquetas[pedido.estado]} · {retiro ? "Retiro en tienda" : "Despacho a domicilio"}</p>
        {pedido.pago === "CUENTA_CORRIENTE" && <p>Compra bajo cuenta corriente · pago a fin de mes</p>}
        {!retiro && <p>{pedido.entrega.calle} {pedido.entrega.numero}, {pedido.entrega.comuna}</p>}
        {administrar && <p>{pedido.correo}</p>}
        {administrar && nuevo && <button type="button" className="btn btn-outline-primary mt-2"
          disabled={ocupado} onClick={() => avanzar(pedido, nuevo)}>Marcar {etiquetas[nuevo].toLowerCase()}</button>}
      </article>;
    })}
  </section>;
}
