import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

const base = URLS_API.carrito;
const ruta = "/api/v1/carrito";

export const listarCarrito = (token) => clienteHttp.get(base, ruta, { token });
export const agregarItem = (productoId, token) => clienteHttp.post(base, ruta, { productoId, cantidad: 1 }, { token });
export const cambiarItem = (productoId, cantidad, token) => clienteHttp.put(
  base, `${ruta}/${encodeURIComponent(productoId)}?${new URLSearchParams({ cantidad })}`, undefined, { token },
);
export const eliminarItem = (productoId, token) => clienteHttp.delete(base, `${ruta}/${encodeURIComponent(productoId)}`, { token });
export const vaciarItems = (token) => clienteHttp.delete(base, ruta, { token });
