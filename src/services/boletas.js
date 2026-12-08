import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

const ruta = "/api/v1/boletas";
const opciones = (token) => ({ token });

export function confirmarCompra(operacionId, token, entrega, pago) {
  return clienteHttp.post(URLS_API.boletas, ruta, { operacionId, ...(entrega && { entrega }), ...(pago && { pago }) }, { token, conEstado: true });
}

export function listarMisBoletas(token) {
  return clienteHttp.get(URLS_API.boletas, ruta + "/mis-boletas", opciones(token));
}

export function listarVentas(token) {
  return clienteHttp.get(URLS_API.boletas, ruta, opciones(token));
}

export function consultarVenta(id, token) {
  return clienteHttp.get(URLS_API.boletas, ruta + "/" + id, opciones(token));
}

export function anularVenta(id, token) {
  return clienteHttp.put(URLS_API.boletas, ruta + "/" + id + "/anular", undefined, opciones(token));
}
