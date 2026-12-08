import { afterEach, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { SesionContext } from "../hooks/useSesion";
import { respuestaSesion } from "../test/sesion";
import ListaPedidos from "./ListaPedidos";
import GestionCuenta from "./GestionCuenta";
import ResumenCuenta from "./ResumenCuenta";
import MovimientoVendedor from "./MovimientoVendedor";
import AlertaReposicion from "../pages/admin/AlertaReposicion";
import { normalizarRun } from "../utils/run";

const json = (data, status = 200) => Response.json(data, { status });
const ficha = { productoId: 4, productoNombre: "Martillo", productoSku: "MAR-4", stockActual: 2, stockMinimo: 2 };
const pedido = { boletaId: 5, operacionId: "qa-5", estado: "EN_PREPARACION", correo: "cliente@example.test" };
const retiro = { modalidad: "RETIRO_EN_TIENDA" };
const despacho = { modalidad: "DESPACHO_A_DOMICILIO", calle: "Calle de prueba", numero: "10", comuna: "Coquimbo" };
const muestras = { habilitada: true, saldo: 1500, movimientos: [
  { id: 1, boletaId: 5, fecha: "2026-12-08T12:00:00", tipo: "CARGO", importe: 1500 },
] };

function abrir(componente, rol = "CLIENTE") {
  const sesion = { usuario: respuestaSesion(rol), rechazarCredencial: vi.fn() };
  render(<SesionContext.Provider value={sesion}><MemoryRouter>{componente}</MemoryRouter></SesionContext.Provider>);
  return sesion;
}

afterEach(() => vi.unstubAllGlobals());

it.each([
  [retiro, "Marcar listo para retiro", "LISTO_PARA_RETIRO", "Listo para retiro"],
  [despacho, "Marcar en despacho", "EN_DESPACHO", "En despacho"],
])("envía la transición logística correspondiente a la modalidad $modalidad", async (entrega, boton, estado, etiqueta) => {
  let actual = { ...pedido, entrega };
  const fetchApi = vi.fn(async (_url, opciones) => {
    if (opciones.method === "PUT") actual = { ...actual, ...JSON.parse(opciones.body) };
    return json(opciones.method === "GET" ? [actual] : actual);
  });
  vi.stubGlobal("fetch", fetchApi);
  const { usuario } = abrir(<ListaPedidos administrar />, "VENDEDOR");
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: boton }));
  expect(await screen.findByText(new RegExp(etiqueta + " ·"))).toBeInTheDocument();
  const [ruta, peticion] = fetchApi.mock.calls.find(([, opciones]) => opciones.method === "PUT");
  expect(ruta).toMatch(/\/pedidos\/5\/estado$/);
  expect(peticion.headers.get("Authorization")).toBe("Bearer " + usuario.token);
  expect(JSON.parse(peticion.body)).toEqual({ estado });
});

it("limita el historial del cliente a sus pedidos y omite acciones de gestión", async () => {
  const fetchApi = vi.fn(async () => json([{ ...pedido, entrega: despacho, pago: "CUENTA_CORRIENTE" }]));
  vi.stubGlobal("fetch", fetchApi);
  abrir(<ListaPedidos />);
  expect(await screen.findByText("Calle de prueba 10, Coquimbo")).toBeInTheDocument();
  expect(screen.getByText(/pago a fin de mes/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /marcar/i })).not.toBeInTheDocument();
  expect(fetchApi.mock.calls[0][0]).toMatch(/\/mis-pedidos$/);
});

it("muestra un 403 JSON en pedidos y conserva el estado anterior", async () => {
  vi.stubGlobal("fetch", vi.fn(async (_ruta, opciones) => opciones.method === "PUT"
    ? json({ mensaje: "No tienes permiso para esta operación." }, 403)
    : json([{ ...pedido, entrega: retiro }])));
  const { usuario, rechazarCredencial } = abrir(<ListaPedidos administrar />, "VENDEDOR");
  await userEvent.click(await screen.findByRole("button", { name: /marcar listo/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No tienes permiso");
  expect(screen.getByText(/En preparación · Retiro/)).toBeInTheDocument();
  expect(rechazarCredencial).toHaveBeenCalledWith(expect.objectContaining({ estado: 403 }), usuario.token);
});

it("permite a ADMIN habilitar la cuenta y reintentar un abono con la misma referencia", async () => {
  let cuenta = { ...muestras, habilitada: false };
  const intentos = [];
  const fetchApi = vi.fn(async (ruta, opciones) => {
    if (opciones.method === "PUT") {
      expect(JSON.parse(opciones.body)).toEqual({ correo: "cliente@example.test", habilitada: true });
      cuenta = { ...cuenta, habilitada: true };
    }
    if (ruta.endsWith("/abonos")) {
      intentos.push(JSON.parse(opciones.body));
      if (intentos.length === 1) throw new TypeError("Enlace interrumpido");
      cuenta = { ...cuenta, saldo: 1200 };
      return new Response(null, { status: 201 });
    }
    return json(cuenta);
  });
  vi.stubGlobal("fetch", fetchApi);
  abrir(<GestionCuenta />, "ADMIN");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Correo del cliente"), "cliente@example.test");
  await user.click(screen.getByRole("button", { name: "Consultar cuenta" }));
  expect(await screen.findByText(/Cuenta deshabilitada/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Habilitar" }));
  expect(await screen.findByText(/Cuenta habilitada/)).toBeInTheDocument();
  await user.type(screen.getByLabelText("Abono en pesos"), "300");
  await user.click(screen.getByRole("button", { name: "Registrar abono" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/no fue posible conectar/i);
  await user.click(screen.getByRole("button", { name: "Registrar abono" }));
  expect(await screen.findByText(/Saldo:.*1\.200/)).toBeInTheDocument();
  expect(intentos).toEqual([
    { importe: 300, referencia: expect.any(String) },
    { importe: 300, referencia: intentos[0].referencia },
  ]);
});

it("consulta y muestra el saldo propio y su movimiento", async () => {
  const fetchApi = vi.fn(async () => json(muestras));
  vi.stubGlobal("fetch", fetchApi);
  abrir(<ResumenCuenta />);
  expect(await screen.findByText(/Saldo:.*1\.500/)).toBeInTheDocument();
  expect(screen.getByText(/CARGO · Boleta #5/)).toBeInTheDocument();
  expect(fetchApi.mock.calls[0][0]).toMatch(/\/cuentas-corrientes\/me$/);
});

it("VENDEDOR no puede elegir AJUSTE y envía un motivo junto con la salida", async () => {
  const fetchApi = vi.fn(async () => json(ficha));
  vi.stubGlobal("fetch", fetchApi);
  const recargar = vi.fn();
  abrir(<MovimientoVendedor fichas={[ficha]} recargar={recargar} />, "VENDEDOR");
  const user = userEvent.setup();
  expect(within(screen.getByLabelText("Movimiento")).queryByRole("option", { name: "AJUSTE" })).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("Movimiento"), "SALIDA");
  await user.type(screen.getByLabelText("Cantidad"), "1");
  await user.type(screen.getByLabelText("Motivo"), "Merma de prueba");
  await user.click(screen.getByRole("button", { name: "Registrar movimiento" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Movimiento registrado.");
  expect(JSON.parse(fetchApi.mock.calls[0][1].body)).toEqual({
    productoId: 4, tipo: "SALIDA", cantidad: 1, motivo: "Merma de prueba",
  });
  expect(recargar).toHaveBeenCalledOnce();
});

it("incluye en reposición los productos justo en el umbral y vuelve a consultar", async () => {
  const fetchApi = vi.fn()
    .mockResolvedValueOnce(json([ficha, { ...ficha, productoId: 8, productoNombre: "Llave", stockActual: 9 }]))
    .mockResolvedValueOnce(json([]));
  vi.stubGlobal("fetch", fetchApi);
  abrir(<AlertaReposicion />, "ADMIN");
  expect(await screen.findByText("MAR-4")).toBeInTheDocument();
  expect(screen.queryByText("Llave")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Actualizar alertas" }));
  expect(await screen.findByText(/mínimo: 0/)).toBeInTheDocument();
  expect(screen.queryByText("MAR-4")).not.toBeInTheDocument();
});

it("normaliza el RUN con K y rechaza dígito incorrecto y formato ambiguo", () => {
  expect(normalizarRun(" 202-k ")).toBe("202-K");
  expect(normalizarRun("202-2")).toBeNull();
  expect(normalizarRun("2.02-K")).toBeNull();
});
