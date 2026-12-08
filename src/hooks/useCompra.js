import { useEffect, useRef, useState } from "react";
import { confirmarCompra } from "../services/boletas";
import { cerrarIntento, datosIntento, leerIntento, obtenerOCrearIntento } from "../utils/intentoCompra";

function restaurar(correo) {
  try {
    return { id: correo ? leerIntento(correo) : null, mensaje: "" };
  } catch {
    return { id: null, mensaje: "El navegador impide recuperar el intento de compra guardado." };
  }
}

function esBoleta(boleta) {
  return Number.isSafeInteger(boleta?.id) && boleta.id > 0
    && typeof boleta.fecha === "string" && typeof boleta.estado === "string"
    && Number.isSafeInteger(boleta.total) && Number.isSafeInteger(boleta.neto)
    && Number.isSafeInteger(boleta.iva) && Array.isArray(boleta.detalles);
}

export function useCompra(usuario, rechazarCredencial, alEmitir, alConfirmar) {
  const correo = usuario?.rol === "CLIENTE" ? usuario.correo : null;
  const token = correo ? usuario.token : null;
  const [resultado, setResultado] = useState(() => restaurar(correo));
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const vigente = useRef(false);

  useEffect(() => {
    vigente.current = true;
    return () => { vigente.current = false; };
  }, []);

  async function procesar(entrega, pago) {
    if (!correo || !token || enviando.current) return;
    enviando.current = true;
    setOcupado(true);
    let id = null;
    try {
      id = obtenerOCrearIntento(correo, entrega, pago);
      setResultado({ id });
      const intento = datosIntento(correo);
      const { estadoHttp, datos: respuesta } = await confirmarCompra(id, token, intento.entrega, intento.pago);
      if (!vigente.current) return;

      if ([200, 201].includes(estadoHttp) && respuesta?.operacionId === id && esBoleta(respuesta.boleta)
          && ["CONFIRMADA", "LIMPIEZA_PENDIENTE"].includes(respuesta.estado)) {
        alEmitir?.();
        if (respuesta.estado === "CONFIRMADA") {
          cerrarIntento(correo, id);
          setResultado({ id: null });
          alConfirmar(respuesta.boleta.id);
        } else {
          setResultado({ id, mensaje: respuesta.mensaje, boleta: respuesta.boleta.id });
        }
      } else {
        const mensaje = estadoHttp === 202 && respuesta?.operacionId === id && respuesta.estado === "RECUPERACION_PENDIENTE"
          ? respuesta.mensaje : "";
        setResultado({ id, mensaje: mensaje || "El resultado sigue pendiente. Recupera el mismo intento." });
      }
    } catch (error) {
      if (!vigente.current) return;
      rechazarCredencial?.(error, token);
      if (id && [400, 422].includes(error.estado)) {
        cerrarIntento(correo, id);
        setResultado({ id: null, mensaje: error.message, rechazo: true });
      } else if (id && error.estado === 409 && error.datos?.operacionId === id && error.datos.estado === "RECHAZADA") {
        cerrarIntento(correo, id);
        setResultado({ id: null, mensaje: error.message, rechazo: true });
      } else if (!id) {
        setResultado({ id: null, mensaje: error.message });
      } else {
        const mensaje = error.estado === 401 ? "Vuelve a iniciar sesión para recuperar tu intento."
          : error.estado === 403 ? error.message
            : error.estado === 409 ? error.message + " Recupera el mismo intento."
              : "El resultado sigue pendiente. Recupera el mismo intento cuando haya conexión.";
        setResultado({ id, mensaje });
      }
    } finally {
      enviando.current = false;
      if (vigente.current) setOcupado(false);
    }
  }

  return { resultado, ocupado, procesar };
}
