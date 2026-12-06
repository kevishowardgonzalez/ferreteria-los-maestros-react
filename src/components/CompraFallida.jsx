import { Link, useLocation } from "react-router-dom";
import { useSesion } from "../hooks/useSesion";
import { leerIntento } from "../utils/intentoCompra";

export default function CompraFallida() {
  const { usuario } = useSesion();
  const { state } = useLocation();
  const rechazoSimulado = state?.pagoSimuladoRechazado === true;
  let pendiente;
  try {
    pendiente = usuario?.correo && leerIntento(usuario.correo);
  } catch {
    pendiente = true;
  }
  return <main className="container py-5">
    <h1 className="h2">{pendiente ? "Resultado pendiente"
      : rechazoSimulado ? "Pago simulado rechazado" : "Estado de la compra"}</h1>
    <p>{pendiente ? "Recupera el intento desde Checkout antes de iniciar otra compra."
      : rechazoSimulado ? "La simulación rechazó el pago antes de solicitar una boleta. Tu carrito se conserva."
        : "Consulta tus compras o vuelve a Checkout para revisar el estado."}</p>
    <Link to="/checkout" className="btn btn-primary">Volver a Checkout</Link>
  </main>;
}
