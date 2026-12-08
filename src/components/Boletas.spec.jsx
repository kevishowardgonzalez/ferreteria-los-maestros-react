import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { SesionContext } from "../hooks/useSesion";
import { respuestaSesion } from "../test/sesion";
import { confirmarCompra } from "../services/boletas";
import { obtenerOCrearIntento } from "../utils/intentoCompra";
import MisCompras from "../pages/cliente/MisCompras";
import CompraExitosa from "./CompraExitosa";
import PanelVentas from "./PanelVentas";

const boleta = {
  id: 24, usuarioNombre: "cuenta@example.test", fecha: "2026-12-06T18:00:00", estado: "EMITIDA",
  neto: 100, iva: 19, total: 119, detalles: [
    { id: 18, productoNombre: "Llave histórica", cantidad: 1, precioUnitario: 119, subtotal: 119 },
  ],
};
const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status });
const contexto = (rol = "CLIENTE", id) => ({
  usuario: respuestaSesion(rol, id ? { id, correo: "otra@example.test", token: "token-otra" } : {}),
  rechazarCredencial: vi.fn(),
});
const envolver = (pagina, ctx, path = "/") => <SesionContext.Provider value={ctx}>
  <MemoryRouter initialEntries={[path]}>{pagina}</MemoryRouter>
</SesionContext.Provider>;

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Boletas REST", () => {
  it("envía exclusivamente el UUID y conserva el estado HTTP 202", async () => {
    const fetch = vi.fn().mockResolvedValue(json({ operacionId: "uuid", estado: "RECUPERACION_PENDIENTE" }, 202));
    vi.stubGlobal("fetch", fetch);
    const resultado = await confirmarCompra("uuid", "jwt");
    expect(resultado.estadoHttp).toBe(202);
    const [ruta, solicitud] = fetch.mock.calls[0];
    expect(ruta).toMatch(/\/api\/v1\/boletas$/);
    expect(solicitud.headers.get("Authorization")).toBe("Bearer jwt");
    expect(JSON.parse(solicitud.body)).toEqual({ operacionId: "uuid" });
  });

  it("si no hay crypto.randomUUID no envía ni persiste un identificador", () => {
    vi.stubGlobal("crypto", {});
    expect(() => obtenerOCrearIntento("cliente@example.test")).toThrow(/localhost o mediante HTTPS/);
    expect(localStorage.length).toBe(0);
  });

  it("recarga el comprobante propio mediante mis-boletas e ignora un ID de otra cuenta", async () => {
    const fetch = vi.fn().mockImplementation((_ruta, opciones) => Promise.resolve(
      json(opciones.headers.get("Authorization") === "Bearer token-otra" ? [] : [boleta])));
    vi.stubGlobal("fetch", fetch);
    const { rerender } = render(envolver(<CompraExitosa />, contexto(), "/compra-exitosa?id=24"));
    expect(await screen.findByText("Llave histórica")).toBeInTheDocument();
    rerender(envolver(<CompraExitosa />, contexto("CLIENTE", 2), "/compra-exitosa?id=24"));
    expect(screen.queryByText("Llave histórica")).not.toBeInTheDocument();
    expect(await screen.findByText(/No hay un comprobante disponible/)).toBeInTheDocument();
    expect(fetch.mock.calls.every(([ruta]) => ruta.endsWith("/mis-boletas"))).toBe(true);
  });

  it("conserva boletas anuladas y muestra errores de historial sin datos simulados", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(json({ mensaje: "Temporalmente no disponible" }, 503))
      .mockResolvedValueOnce(json([{ ...boleta, estado: "ANULADA" }]));
    vi.stubGlobal("fetch", (ruta, ...args) => ruta.includes("/pedidos/") || ruta.includes("/cuentas-corrientes/") ? Promise.resolve(json(ruta.includes("cuentas-corrientes") ? { habilitada: false, saldo: 0, movimientos: [] } : [])) : fetch(ruta, ...args));
    render(envolver(<MisCompras />, contexto()));
    expect(await screen.findByRole("alert")).toHaveTextContent("Temporalmente no disponible");
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText(/#24.*ANULADA/)).toBeInTheDocument();
  });

  it("el vendedor abre el detalle y confirma una anulación sobre REST", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const anulada = { ...boleta, estado: "ANULADA" };
    const fetch = vi.fn().mockResolvedValueOnce(json([boleta])).mockResolvedValueOnce(json(boleta))
      .mockResolvedValueOnce(json(anulada)).mockResolvedValueOnce(json([anulada]));
    vi.stubGlobal("fetch", (ruta, ...args) => ruta.endsWith("/pedidos") ? Promise.resolve(json([])) : fetch(ruta, ...args));
    render(envolver(<PanelVentas />, contexto("VENDEDOR")));
    await userEvent.click(await screen.findByRole("button", { name: "Ver boleta #24" }));
    const detalle = await screen.findByRole("region", { name: "Boleta 24" });
    expect(within(detalle).getByText("Llave histórica")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Anular boleta" }));
    expect(await screen.findByText("Boleta anulada.")).toBeInTheDocument();
    expect(fetch.mock.calls[2][0]).toMatch(/\/24\/anular$/);
    expect(fetch.mock.calls[2][1].method).toBe("PUT");
    expect(screen.queryByRole("button", { name: "Anular boleta" })).not.toBeInTheDocument();
  });
});
