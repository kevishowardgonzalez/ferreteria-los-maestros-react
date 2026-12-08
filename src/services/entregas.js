import { URLS_API } from "../config/api";
import { clienteHttp } from "./clienteHttp";

export const consultarCobertura = (token) => clienteHttp.get(URLS_API.boletas, "/api/v1/pedidos/cobertura", { token });
export const miCuentaCorriente = (token) => clienteHttp.get(URLS_API.boletas, "/api/v1/cuentas-corrientes/me", { token });
export const cuentaCorriente = (correo, token) => clienteHttp.get(URLS_API.boletas,
  "/api/v1/cuentas-corrientes?correo=" + encodeURIComponent(correo), { token });
export const habilitarCuenta = (correo, habilitada, token) => clienteHttp.put(URLS_API.boletas,
  "/api/v1/cuentas-corrientes", { correo, habilitada }, { token });
export const abonarCuenta = (boletaId, importe, referencia, token) => clienteHttp.post(URLS_API.boletas,
  "/api/v1/cuentas-corrientes/" + boletaId + "/abonos", { importe, referencia }, { token });
