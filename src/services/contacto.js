import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

export const enviarContacto = (datos) => clienteHttp.post(URLS_API.contacto, "/api/contactos", datos);
export const listarContactos = (token) => clienteHttp.get(URLS_API.contacto, "/api/contactos", { token });
