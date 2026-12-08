import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

export const enviarContacto = (datos, token) => clienteHttp.post(URLS_API.contacto, "/api/contactos", datos, { token });
export const listarContactos = (token) => clienteHttp.get(URLS_API.contacto, "/api/contactos", { token });
