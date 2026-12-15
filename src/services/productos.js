import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

const ruta = "/api/v1/productos";

export function listarProductos(token, filtro = "", gestion = false) {
  const consulta = new URLSearchParams();
  if (filtro.trim()) consulta.set("filtro", filtro.trim());
  if (gestion) consulta.set("gestion", "true");
  return clienteHttp.get(URLS_API.productos, ruta + (consulta.size ? `?${consulta}` : ""), { token });
}

export function buscarProducto(id, token, gestion = false) {
  return clienteHttp.get(URLS_API.productos, `${ruta}/${encodeURIComponent(id)}${gestion ? "?gestion=true" : ""}`, { token });
}

export function crearProducto(datos, token) {
  return clienteHttp.post(URLS_API.productos, ruta, datos, { token });
}

export function actualizarProducto(id, datos, token) {
  return clienteHttp.put(URLS_API.productos, `${ruta}/${encodeURIComponent(id)}`, datos, { token });
}

export function eliminarProducto(id, token) {
  return clienteHttp.delete(URLS_API.productos, `${ruta}/${encodeURIComponent(id)}`, { token });
}