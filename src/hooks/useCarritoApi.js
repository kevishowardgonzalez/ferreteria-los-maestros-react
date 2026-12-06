import { useEffect, useRef, useState } from "react";
import { agregarItem, cambiarItem, eliminarItem, listarCarrito, vaciarItems } from "../services/carrito";

function productoDeCarrito(item) {
  return { id: item.productoId, nombre: item.productoNombre, precio: item.precioUnitario,
    cantidad: item.cantidad, imagenUrl: item.imagenUrl };
}

function reemplazar(filas, item) {
  const producto = productoDeCarrito(item);
  return filas.some((fila) => fila.id === producto.id)
    ? filas.map((fila) => fila.id === producto.id ? producto : fila)
    : [...filas, producto];
}

export function useCarritoApi(token, rechazarCredencial) {
  const [resultado, setResultado] = useState(null);
  const peticion = useRef(null);
  const [ocupado, setOcupado] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!token) return;
    let vigente = true;
    listarCarrito(token).then((filas) => {
      if (vigente) setResultado({ token, filas: filas.map(productoDeCarrito), error: "" });
    }).catch((error) => {
      if (!vigente) return;
      rechazarCredencial(error, token);
      setResultado({ token, filas: [], error: error.message });
    });
    return () => { vigente = false; };
  }, [token, revision, rechazarCredencial]);

  async function mutar(solicitud, actualizar) {
    if (!token || peticion.current?.token === token || resultado?.token !== token) return;
    const operacion = { token };
    peticion.current = operacion;
    setOcupado(token);
    try {
      const respuesta = await solicitud();
      if (peticion.current !== operacion) return;
      setResultado((actual) => actual?.token === token
        ? { token, filas: actualizar(actual.filas, respuesta), error: "" } : actual);
    } catch (error) {
      if (peticion.current !== operacion) return;
      rechazarCredencial(error, token);
      setResultado((actual) => actual?.token === token ? { ...actual, error: error.message } : actual);
    } finally {
      if (peticion.current === operacion) {
        peticion.current = null;
        setOcupado(null);
      }
    }
  }

  return {
    carrito: resultado && resultado.token === token ? resultado.filas : [],
    cargando: Boolean(token && resultado?.token !== token),
    ocupado: Boolean(token && ocupado === token),
    error: resultado && resultado.token === token ? resultado.error : "",
    recargar: () => {
      setResultado(null);
      setRevision((n) => n + 1);
    },
    agregarAlCarrito: (producto) => mutar(() => agregarItem(producto.id, token), reemplazar),
    cambiarCantidad: (id, cantidad) => mutar(() => cambiarItem(id, cantidad, token), reemplazar),
    eliminarDelCarrito: (id) => mutar(() => eliminarItem(id, token), (filas) => filas.filter((fila) => fila.id !== id)),
    vaciarCarrito: () => mutar(() => vaciarItems(token), () => []),
  };
}
