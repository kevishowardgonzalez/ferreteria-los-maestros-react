import { useEffect, useState } from "react";
import { listarCategoriasActivas } from "../services/categorias";
import { listarProductos } from "../services/productos";

export function useProductos(tokenGestion, gestion, rechazarCredencial) {
  const [resultado, setResultado] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [categoria, setCategoria] = useState("Todas");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorCategorias, setErrorCategorias] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!tokenGestion) return;
    let vigente = true;
    setCargando(true);
    setError("");
    listarProductos(tokenGestion, "", gestion)
      .then((datos) => { if (vigente) setResultado({ tokenGestion, gestion, datos }); })
      .catch((error) => {
        if (!vigente) return;
        setResultado({ tokenGestion, gestion, datos: [] });
        if (tokenGestion) rechazarCredencial(error, tokenGestion);
        setError(error.message);
      })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [revision, tokenGestion, gestion, rechazarCredencial]);

  useEffect(() => {
    let vigente = true;
    if (!tokenGestion) return;
    setErrorCategorias("");
    listarCategoriasActivas(tokenGestion)
      .then((datos) => {
        if (!vigente) return;
        setCategorias(datos);
        setCategoria((actual) => datos.some(({ id }) => String(id) === actual) ? actual : "Todas");
      })
      .catch((error) => { if (vigente) setErrorCategorias(error.message); });
    return () => { vigente = false; };
  }, [revision, tokenGestion]);

  const perteneceALaVista = resultado?.tokenGestion === tokenGestion && resultado?.gestion === gestion;
  const productos = perteneceALaVista ? resultado.datos : [];
  const visibles = categoria === "Todas" ? productos : productos.filter((item) => String(item.categoriaId) === categoria);
  const recargar = () => setRevision((actual) => actual + 1);
  return { productos, categorias, categoria, setCategoria, visibles, cargando: cargando || !perteneceALaVista,
    error: perteneceALaVista ? error : "", errorCategorias, recargar, revision };
}
