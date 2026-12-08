function clave(correo) {
  return "ferreteria.compra.pendiente:" + correo.trim().toLowerCase();
}

export function datosIntento(correo) {
  const valor = localStorage.getItem(clave(correo));
  return valor?.startsWith("{") ? JSON.parse(valor) : { id: valor };
}

export function leerIntento(correo) {
  return datosIntento(correo).id;
}

export function obtenerOCrearIntento(correo, entrega, pago) {
  const anterior = leerIntento(correo);
  if (anterior) return anterior;
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("Para iniciar una compra, abre la tienda en localhost o mediante HTTPS.");
  }
  const id = globalThis.crypto.randomUUID();
  localStorage.setItem(clave(correo), entrega ? JSON.stringify({ id, entrega, pago }) : id);
  return id;
}

export function cerrarIntento(correo, id) {
  if (leerIntento(correo) === id) localStorage.removeItem(clave(correo));
}
