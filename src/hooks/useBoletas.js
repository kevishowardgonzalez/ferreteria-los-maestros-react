import { useEffect, useState } from "react";
import { useSesion } from "./useSesion";

export function useBoletas(consultar) {
  const { usuario, rechazarCredencial } = useSesion();
  const token = usuario?.token;
  const [resultado, setResultado] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!token) return;
    let vigente = true;
    consultar(token).then((filas) => {
      if (!vigente) return;
      if (!Array.isArray(filas) || filas.some((boleta) => !Number.isSafeInteger(boleta?.id)
          || typeof boleta.fecha !== "string" || !Array.isArray(boleta.detalles))) {
        throw new Error("La respuesta de Boletas no contiene un historial válido.");
      }
      setResultado({ token, revision, filas, error: "" });
    }).catch((error) => {
      if (!vigente) return;
      rechazarCredencial(error, token);
      setResultado({ token, revision, filas: [], error: error.message });
    });
    return () => { vigente = false; };
  }, [token, revision, consultar, rechazarCredencial]);

  const actual = resultado?.token === token && resultado?.revision === revision ? resultado : null;
  return { filas: actual?.filas ?? [], error: actual?.error, cargando: Boolean(token && !actual),
    recargar: () => setRevision((n) => n + 1) };
}
