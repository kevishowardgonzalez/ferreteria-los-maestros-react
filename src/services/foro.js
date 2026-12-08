import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

const base = URLS_API.foro;
const ruta = "/api/v1/foro";

export const listarPublicaciones = (token) => clienteHttp.get(base, ruta, { token });
export const publicar = (datos, token) => clienteHttp.post(base, ruta, datos, { token });
export const comentar = (id, datos, token) => clienteHttp.post(base, ruta + "/" + id + "/comentarios", datos, { token });
export const eliminarPublicacion = (id, token) => clienteHttp.delete(base, ruta + "/" + id, { token });
