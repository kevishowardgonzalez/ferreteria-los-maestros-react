function clave(correo) {
  return "ferreteria.compra.pendiente:" + correo.trim().toLowerCase();
}

export function leerIntento(correo) {
  return localStorage.getItem(clave(correo));
}

export function obtenerOCrearIntento(correo) {
  const anterior = leerIntento(correo);
  if (anterior) return anterior;
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("Para iniciar una compra, abre la tienda en localhost o mediante HTTPS.");
  }
  const id = globalThis.crypto.randomUUID();
  localStorage.setItem(clave(correo), id);
  return id;
}

export function cerrarIntento(correo, id) {
  if (leerIntento(correo) === id) localStorage.removeItem(clave(correo));
}
