import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

const base = URLS_API.usuarios;
const ruta = "/api/v1/usuarios";

export const listarUsuarios = (token) => clienteHttp.get(base, ruta, { token });
export const crearUsuario = (datos, token) => clienteHttp.post(base, ruta, datos, { token });
export const editarUsuario = (id, datos, token) => clienteHttp.put(base, ruta + "/" + id, datos, { token });
export const desactivarUsuario = (id, token) => clienteHttp.delete(base, ruta + "/" + id, { token });
export const consultarPerfil = (token) => clienteHttp.get(base, ruta + "/me", { token });
export const editarPerfil = (datos, token) => clienteHttp.put(base, ruta + "/me", datos, { token });
