import { useEffect, useState } from "react";
import { useSesion } from "./useSesion";

export function useConsultaCuenta(consultar) {
  const { usuario, rechazarCredencial } = useSesion();
  const token = usuario?.token;
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!token) return;
    let vigente = true;
    consultar(token).then((datos) => {
      if (vigente) setResultado({ token, revision, datos });
    }).catch((error) => {
      if (!vigente) return;
      rechazarCredencial(error, token);
      setResultado({ token, revision, error: error.message });
    });
    return () => { vigente = false; };
  }, [consultar, token, revision, rechazarCredencial]);

  const actual = resultado?.token === token && resultado?.revision === revision ? resultado : null;
  return { datos: actual?.datos, error: actual?.error, cargando: Boolean(token && !actual),
    recargar: () => setRevision((n) => n + 1) };
}
